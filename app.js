'use strict';

/* ------------------------------------------------------------------
   Fryseren – oversikt over hva som ligger i fryseren.
   Alt lagres lokalt på telefonen (IndexedDB). Ingen server.
   Hver vare har feltet `storage` ('fryser'), slik at kjøleskap
   kan legges til senere uten å endre datamodellen.
------------------------------------------------------------------- */

const STORAGE = 'fryser';

// Veiledende holdbarhet i fryser (−18 °C), i måneder. Kan endres i Innstillinger.
const CATEGORIES = [
  { id: 'kjottdeig', name: 'Kjøttdeig', emoji: '🍔', months: 3 },
  { id: 'storfe',    name: 'Storfe',    emoji: '🥩', months: 10 },
  { id: 'svin',      name: 'Svin',      emoji: '🐖', months: 6 },
  { id: 'lam',       name: 'Lam',       emoji: '🐑', months: 9 },
  { id: 'kylling',   name: 'Kylling',   emoji: '🍗', months: 9 },
  { id: 'vilt',      name: 'Vilt',      emoji: '🦌', months: 10 },
  { id: 'polser',    name: 'Pølser og bacon', emoji: '🌭', months: 2 },
  { id: 'mager-fisk',name: 'Hvit fisk', emoji: '🐟', months: 6 },
  { id: 'fet-fisk',  name: 'Laks og fet fisk', emoji: '🍣', months: 3 },
  { id: 'skalldyr',  name: 'Skalldyr',  emoji: '🦐', months: 3 },
  { id: 'gronnsaker',name: 'Grønnsaker',emoji: '🥦', months: 10 },
  { id: 'baer',      name: 'Bær og frukt', emoji: '🫐', months: 10 },
  { id: 'brod',      name: 'Brød og bakst', emoji: '🍞', months: 3 },
  { id: 'rester',    name: 'Middag og rester', emoji: '🍲', months: 3 },
  { id: 'is',        name: 'Is og dessert', emoji: '🍨', months: 2 },
  { id: 'annet',     name: 'Annet',     emoji: '📦', months: 6 },
];
const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));

/* ---------------- Innstillinger ---------------- */
const SETTINGS_KEY = 'fryseren.settings';
const settings = Object.assign(
  { warnDays: 14, shelf: {} },
  JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
);
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
const shelfMonths = catId => settings.shelf[catId] ?? CAT[catId]?.months ?? 6;

/* ---------------- Database ---------------- */
const DB_NAME = 'fryseren';
const STORE = 'items';
const dbPromise = new Promise((resolve, reject) => {
  const req = indexedDB.open(DB_NAME, 1);
  req.onupgradeneeded = () => {
    const db = req.result;
    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

async function dbRun(mode, fn) {
  const db = await dbPromise;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req ? req.result : undefined);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
const dbAll = () => dbRun('readonly', s => s.getAll());
const dbPut = item => dbRun('readwrite', s => s.put(item));
const dbDelete = id => dbRun('readwrite', s => s.delete(id));

// Be om at data ikke slettes automatisk av nettleseren
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

/* ---------------- Hjelpefunksjoner ---------------- */
const $ = sel => document.querySelector(sel);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

const pad = n => String(n).padStart(2, '0');
const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const todayISO = () => toISO(new Date());
function addMonths(iso, months) {
  const d = fromISO(iso);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISO(d);
}
function addDays(iso, days) { const d = fromISO(iso); d.setDate(d.getDate() + days); return toISO(d); }
const daysUntil = iso => Math.round((fromISO(iso) - fromISO(todayISO())) / 86400000);
const fmtDate = iso => fromISO(iso).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' });

function fmtWeight(g) {
  if (!g) return '';
  if (g >= 1000) return (g / 1000).toLocaleString('nb-NO', { maximumFractionDigits: 2 }) + ' kg';
  return Math.round(g).toLocaleString('nb-NO') + ' g';
}
// `weight` er vekt per pakke; `qty` er antall pakker
const totalWeight = i => (i.weight || 0) * (i.qty || 1);
function fmtAmount(i) {
  const q = i.qty || 1;
  if (!i.weight) return q > 1 ? `${q} pakker` : '';
  return q > 1 ? `${q} × ${fmtWeight(i.weight)}` : fmtWeight(i.weight);
}
function fmtAge(iso) {
  const days = -daysUntil(iso);
  if (days < 1) return 'i dag';
  if (days < 31) return `${days} ${days === 1 ? 'dag' : 'dager'}`;
  const m = Math.floor(days / 30.44);
  return `${m} ${m === 1 ? 'måned' : 'måneder'}`;
}

function status(item) {
  if (item.usedAt) return { cls: 'used', text: 'Brukt opp', rank: 3 };
  const d = daysUntil(item.useBy);
  if (d < 0) return { cls: 'bad', text: `Gått ut for ${-d} ${-d === 1 ? 'dag' : 'dager'} siden`, rank: 0 };
  if (d === 0) return { cls: 'bad', text: 'Bør brukes i dag', rank: 0 };
  if (d <= settings.warnDays) return { cls: 'warn', text: `Bruk innen ${d} ${d === 1 ? 'dag' : 'dager'}`, rank: 1 };
  if (d < 60) return { cls: 'ok', text: `${d} dager igjen`, rank: 2 };
  const m = Math.round(d / 30.44);
  return { cls: 'ok', text: `ca. ${m} ${m === 1 ? 'måned' : 'måneder'} igjen`, rank: 2 };
}

const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
function toast(msg, actionLabel, action) {
  const el = $('#toast');
  el.innerHTML = `<span>${escapeHTML(msg)}</span>`;
  if (actionLabel) {
    const b = document.createElement('button');
    b.textContent = actionLabel;
    b.onclick = () => { el.classList.remove('show'); action(); };
    el.appendChild(b);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), actionLabel ? 5000 : 2500);
}

/* ---------------- Bilder ---------------- */
const photoURLs = new Map(); // id -> objectURL
function photoURL(item) {
  if (!item.photo) return null;
  const cached = photoURLs.get(item.id);
  if (cached && cached.blob === item.photo) return cached.url;
  if (cached) URL.revokeObjectURL(cached.url);
  const url = URL.createObjectURL(item.photo);
  photoURLs.set(item.id, { blob: item.photo, url });
  return url;
}

// Skalerer ned bildet så det tar lite plass (maks 1200 px, JPEG)
async function shrinkImage(file, max = 1200) {
  let source;
  try {
    source = await createImageBitmap(file);
  } catch {
    source = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }
  const w = source.width, h = source.height;
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise(resolve => canvas.toBlob(b => resolve(b || file), 'image/jpeg', 0.8));
}

/* ---------------- Tilstand ---------------- */
let items = [];
let filter = 'alle';
let query = '';

async function load() {
  items = (await dbAll()).filter(i => (i.storage || STORAGE) === STORAGE);
  render();
}

const active = () => items.filter(i => !i.usedAt);

/* ---------------- Visning: liste ---------------- */
function render() {
  const act = active();
  const soon = act.filter(i => status(i).rank <= 1);
  const expired = act.filter(i => status(i).rank === 0);

  // Oppsummering
  const totalG = act.reduce((s, i) => s + totalWeight(i), 0);
  const packs = act.reduce((s, i) => s + (i.qty || 1), 0);
  $('#summary').textContent = act.length
    ? `${act.length} ${act.length === 1 ? 'vare' : 'varer'} · ${packs} ${packs === 1 ? 'pakke' : 'pakker'}${totalG ? ' · ' + fmtWeight(totalG) : ''}`
    : 'Ingen varer ennå';

  // Knapp for middagsforslag (cook.js)
  $('#cook-cta').hidden = !act.length || filter === 'brukt';

  // Varselbanner
  const banner = $('#alert-banner');
  if (soon.length && filter !== 'snart') {
    banner.hidden = false;
    banner.className = 'alert-banner' + (expired.length ? ' bad' : '');
    const names = soon.slice().sort(byUseBy).slice(0, 3).map(i => i.name).join(', ');
    banner.innerHTML = `<span style="font-size:22px">${expired.length ? '⚠️' : '⏰'}</span><span>${soon.length} ${soon.length === 1 ? 'vare bør' : 'varer bør'} brukes snart<small>${escapeHTML(names)}${soon.length > 3 ? ' …' : ''}</small></span>`;
  } else {
    banner.hidden = true;
  }

  updateBadge(soon.length);
  renderFilters(act, soon);

  // Filtrering
  let list = filter === 'brukt' ? items.filter(i => i.usedAt) : act;
  if (filter === 'snart') list = soon;
  else if (CAT[filter]) list = list.filter(i => i.category === filter);
  if (query) {
    const q = query.toLowerCase();
    list = list.filter(i => [i.name, i.notes, i.location, CAT[i.category]?.name].some(v => v && v.toLowerCase().includes(q)));
  }
  list.sort(filter === 'brukt' ? (a, b) => b.usedAt.localeCompare(a.usedAt) : byUseBy);

  const ul = $('#list');
  ul.innerHTML = '';
  for (const item of list) ul.appendChild(cardFor(item));

  const empty = $('#empty');
  empty.hidden = list.length > 0;
  if (!list.length) {
    const isEmpty = !items.length;
    empty.querySelector('.empty-title').textContent = isEmpty ? 'Fryseren er tom' : 'Ingen treff';
    empty.querySelector('.empty-text').textContent = isEmpty
      ? 'Trykk på + for å legge inn det første du fryser ned.'
      : 'Prøv et annet søk eller filter.';
  }
  updateSuggestions();
}

const byUseBy = (a, b) => a.useBy.localeCompare(b.useBy) || a.name.localeCompare(b.name, 'nb');

function cardFor(item) {
  const li = document.createElement('li');
  const st = status(item);
  const cat = CAT[item.category] || CAT.annet;
  const url = photoURL(item);
  const meta = [
    fmtAmount(item),
    fmtAge(item.frozen) === 'i dag' ? 'fryst i dag' : `fryst for ${fmtAge(item.frozen)} siden`,
  ].filter(Boolean).join(' · ');
  li.innerHTML = `
    <button class="card">
      ${url ? `<img class="thumb" src="${url}" alt="">` : `<div class="thumb">${cat.emoji}</div>`}
      <div class="card-main">
        <div class="card-title">${escapeHTML(item.name)}</div>
        <div class="card-meta">${escapeHTML(meta)}${item.location ? ' · ' + escapeHTML(item.location) : ''}</div>
        <span class="pill ${st.cls}">${escapeHTML(st.text)}</span>
      </div>
    </button>`;
  li.querySelector('button').onclick = () => openDetail(item.id);
  return li;
}

function renderFilters(act, soon) {
  const counts = {};
  for (const i of act) counts[i.category] = (counts[i.category] || 0) + 1;
  const used = items.length - act.length;
  const chips = [
    { id: 'alle', label: 'Alle', count: act.length },
    ...(soon.length ? [{ id: 'snart', label: '⏰ Bruk snart', count: soon.length }] : []),
    ...CATEGORIES.filter(c => counts[c.id]).map(c => ({ id: c.id, label: `${c.emoji} ${c.name}`, count: counts[c.id] })),
    ...(used ? [{ id: 'brukt', label: 'Brukt opp', count: used }] : []),
  ];
  if (!chips.some(c => c.id === filter)) filter = 'alle';
  const wrap = $('#filters');
  wrap.innerHTML = '';
  for (const c of chips) {
    const b = document.createElement('button');
    b.className = 'chip';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(c.id === filter));
    b.innerHTML = `${escapeHTML(c.label)}<span class="count">${c.count}</span>`;
    b.onclick = () => { filter = c.id; render(); };
    wrap.appendChild(b);
  }
}

function updateSuggestions() {
  const names = [...new Set(items.map(i => i.name))].sort((a, b) => a.localeCompare(b, 'nb'));
  const locs = [...new Set(items.map(i => i.location).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'nb'));
  $('#name-suggestions').innerHTML = names.map(n => `<option value="${escapeHTML(n)}">`).join('');
  $('#location-suggestions').innerHTML = locs.map(n => `<option value="${escapeHTML(n)}">`).join('');
}

function updateBadge(n) {
  if (!('setAppBadge' in navigator)) return;
  if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

/* ---------------- Ark (dialoger) ---------------- */
function openSheet(el) {
  el.showModal();
  // Flytt fokus til selve arket, så iPhone ikke tegner en blå ramme rundt «Lukk»
  el.tabIndex = -1; el.focus({ preventScroll: true });
  el.querySelector('.sheet-body')?.scrollTo(0, 0);
}
document.querySelectorAll('dialog.sheet').forEach(d => {
  d.querySelectorAll('[data-close]').forEach(b => (b.onclick = () => d.close()));
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); // trykk utenfor
});
// Pluss/minus-knapper
document.addEventListener('click', e => {
  const b = e.target.closest('[data-step]');
  if (!b) return;
  const input = b.parentElement.querySelector('input');
  const min = input.min === '' ? -Infinity : Number(input.min);
  const max = input.max === '' ? Infinity : Number(input.max);
  input.value = Math.min(max, Math.max(min, (Number(input.value) || 0) + Number(b.dataset.step)));
  input.dispatchEvent(new Event('input', { bubbles: true }));
});

/* ---------------- Legg til / rediger ---------------- */
const form = {
  sheet: $('#edit-sheet'),
  name: $('#f-name'), weight: $('#f-weight'), unit: $('#f-unit'), qty: $('#f-qty'),
  frozen: $('#f-frozen'), useby: $('#f-useby'), location: $('#f-location'), notes: $('#f-notes'),
  photoInput: $('#photo-input'), preview: $('#photo-preview'), hint: $('#photo-hint'), pick: $('#photo-pick'),
  remove: $('#photo-remove'), cats: $('#f-category'), usebyHint: $('#useby-hint'),
};
let editing = null;       // vare som redigeres (eller null for ny)
let draftPhoto = null;    // Blob | null
let draftCategory = 'annet';
let usebyTouched = false; // har brukeren endret "bruk innen" selv?

form.cats.innerHTML = CATEGORIES.map(c =>
  `<button type="button" class="cat" data-cat="${c.id}" aria-pressed="false"><span class="e">${c.emoji}</span>${c.name}</button>`
).join('');
form.cats.addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  setCategory(b.dataset.cat);
  if (!usebyTouched) recalcUseBy();
});

function setCategory(id) {
  draftCategory = id;
  form.cats.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === id)));
}
function recalcUseBy() {
  if (!form.frozen.value) return;
  form.useby.value = addMonths(form.frozen.value, shelfMonths(draftCategory));
  updateUsebyHint();
}
function updateUsebyHint() {
  const m = shelfMonths(draftCategory);
  form.usebyHint.textContent = usebyTouched
    ? 'Du har valgt datoen selv.'
    : `${CAT[draftCategory].name} holder seg ca. ${m} måneder i fryseren.`;
}
form.frozen.addEventListener('change', () => { if (!usebyTouched) recalcUseBy(); });
form.useby.addEventListener('change', () => { usebyTouched = true; updateUsebyHint(); });

// Gjett kategori fra navnet når man skriver
const GUESS = [
  [/kjøttdeig|karbonade|kjottdeig|deig/i, 'kjottdeig'],
  [/biff|entrecote|indrefilet|ytrefilet|storfe|okse|kjøttbit|høyrygg|flatbiff|stek/i, 'storfe'],
  [/svin|ribbe|nakke|kotelett|svinefilet|pulled pork/i, 'svin'],
  [/\blam|fårikål/i, 'lam'],
  [/kylling|kalkun|\band\b|høne|fjærkre/i, 'kylling'],
  [/elg|hjort|rein|rådyr|vilt/i, 'vilt'],
  [/pølse|bacon|wiener|grillpølse|pålegg/i, 'polser'],
  [/torsk|sei|hyse|lyr|kveite|fiskekake|fiskeboller|fiskepudding|fisk/i, 'mager-fisk'],
  [/laks|ørret|makrell|sild|røye/i, 'fet-fisk'],
  [/reker|krabbe|scampi|blåskjell|kamskjell|hummer/i, 'skalldyr'],
  [/brokkoli|\berter?\b|bønne|mais|spinat|grønnsak|blomkål|wok/i, 'gronnsaker'],
  [/bær|blåbær|jordbær|bringebær|tyttebær|multe|frukt|mango|banan/i, 'baer'],
  [/brød|bolle|rundstykke|baguette|kake|lefse|pizza|vaffel/i, 'brod'],
  [/rest|gryte|suppe|lasagne|middag|saus|lapskaus|chili/i, 'rester'],
  [/\bis\b|iskrem|dessert/i, 'is'],
];
const guessCategory = text => GUESS.find(([re]) => re.test(text))?.[1] || null;
form.name.addEventListener('input', () => {
  if (editing && editing.category) return; // ikke overstyr ved redigering
  const hit = guessCategory(form.name.value);
  if (hit && hit !== draftCategory) {
    setCategory(hit);
    if (!usebyTouched) recalcUseBy();
  }
});

/* ---------------- Les etikett ---------------- */
const scan = {
  box: $('#scan-status'), bar: $('#scan-bar'), msg: $('#scan-msg'),
  details: $('#scan-details'), text: $('#scan-text'),
};
function resetScan() {
  scan.box.hidden = true;
  scan.box.className = 'scan-status';
  document.querySelectorAll('.autofilled').forEach(el => el.classList.remove('autofilled'));
}
function markAuto(el) {
  el.classList.add('autofilled');
  el.addEventListener('input', () => el.classList.remove('autofilled'), { once: true });
}
const fmtShortDate = iso => fromISO(iso).toLocaleDateString('nb-NO', { day: '2-digit', month: '2-digit', year: '2-digit' });

let scanToken = 0; // hindrer at en gammel lesing fyller inn i et nytt skjema

/** Leser teksten i et bilde (originalfil eller lagret bilde) og fyller inn feltene */
async function readLabel(source) {
  const token = ++scanToken;
  resetScan();
  scan.box.hidden = false;
  scan.details.hidden = true;
  scan.bar.style.width = '0';
  scan.msg.textContent = 'Leser teksten i bildet …';
  try {
    const big = await shrinkImage(source, 2000);
    const result = await LabelReader.recognizeLabel(big, (label, p) => {
      if (token !== scanToken) return;
      scan.msg.textContent = `${label} … ${Math.round((p || 0) * 100)} %`;
      scan.bar.style.width = `${Math.round((p || 0) * 100)}%`;
    });
    if (token === scanToken && form.sheet.open) applyLabel(LabelReader.parseLabel(result));
  } catch (err) {
    if (token === scanToken) {
      scan.box.className = 'scan-status done none';
      scan.msg.textContent = err.message || 'Noe gikk galt under lesingen.';
    }
  }
}


function applyLabel(info) {
  const found = [];
  if (info.name && !form.name.value.trim()) {
    form.name.value = info.name;
    form.name.dispatchEvent(new Event('input')); // gjetter type fra navnet
    markAuto(form.name);
    found.push('navn');
  }
  // Type: prøv hele teksten hvis navnet ikke ga treff
  if (!editing && draftCategory === 'annet') {
    const cat = guessCategory(info.text);
    if (cat) { setCategory(cat); if (!usebyTouched) recalcUseBy(); }
  }
  if (draftCategory !== 'annet' && !editing) { form.cats.classList.add('autofilled'); found.push('type'); }

  if (info.weight && !form.weight.value) {
    if (info.weight >= 1000) { form.weight.value = info.weight / 1000; form.unit.value = 'kg'; }
    else { form.weight.value = info.weight; form.unit.value = 'g'; }
    markAuto(form.weight);
    found.push('vekt');
  }
  // «4 stk» på etiketten er antall i én pakke, ikke antall pakker → notat
  const addNote = note => {
    if (!form.notes.value.includes(note)) form.notes.value = [form.notes.value.trim(), note].filter(Boolean).join('\n');
    markAuto(form.notes);
  };
  if (info.count) { addNote(`${info.count} stk i pakken`); found.push('antall stk'); }
  if (info.bestBefore) {
    // Lang holdbarhet = kjøpt frossen → bruk datoen fra pakken.
    // Kort holdbarhet = ferskvare som fryses ned → behold beregnet dato, men noter best før.
    if (daysUntil(info.bestBefore) > 45) {
      form.useby.value = info.bestBefore;
      usebyTouched = true;
      form.usebyHint.textContent = 'Hentet fra «best før» på etiketten.';
      markAuto(form.useby);
      found.push('best før-dato');
    } else {
      addNote(`Best før på pakken: ${fmtShortDate(info.bestBefore)}`);
      found.push('dato (lagt i notat)');
    }
  }

  scan.details.hidden = !info.text.trim();
  scan.text.textContent = info.text.trim();
  if (found.length) {
    scan.box.className = 'scan-status done found';
    scan.msg.textContent = `Fant ${found.join(', ').replace(/, ([^,]*)$/, ' og $1')}. Sjekk at det stemmer.`;
  } else {
    scan.box.className = 'scan-status done none';
    scan.msg.textContent = info.text.trim()
      ? 'Fant ingen felt å fylle ut. Prøv et bilde tettere på etiketten.'
      : 'Fant ingen tekst. Prøv igjen med godt lys og bildet rett på etiketten.';
  }
}

function showPhoto(blob) {
  draftPhoto = blob;
  if (form.preview.src.startsWith('blob:')) URL.revokeObjectURL(form.preview.src);
  form.preview.hidden = !blob;
  form.hint.hidden = !!blob;
  form.pick.classList.toggle('has-photo', !!blob);
  form.remove.hidden = !blob;
  $('#photo-change').hidden = !blob;
  if (blob) form.preview.src = URL.createObjectURL(blob);
  else form.preview.removeAttribute('src');
}
// Ett bilde gjør alt: det blir varebildet, og teksten i det leses automatisk.
// Lesingen fyller bare tomme felt, så det du har skrevet selv blir stående.
form.photoInput.addEventListener('change', async () => {
  const file = form.photoInput.files[0];
  form.photoInput.value = '';
  if (!file) return;
  try {
    showPhoto(await shrinkImage(file));
  } catch {
    toast('Klarte ikke å lese bildet');
    return;
  }
  readLabel(file);
});
form.remove.onclick = () => { showPhoto(null); resetScan(); scanToken++; };

function openEditor(item = null) {
  editing = item;
  $('#edit-title').textContent = item ? 'Rediger vare' : 'Ny vare';
  usebyTouched = !!item;
  form.name.value = item?.name || '';
  setCategory(item?.category || 'annet');
  if (item?.weight >= 1000 && item.weight % 100 === 0) {
    form.weight.value = item.weight / 1000; form.unit.value = 'kg';
  } else {
    form.weight.value = item?.weight || ''; form.unit.value = 'g';
  }
  form.qty.value = item?.qty || 1;
  form.frozen.value = item?.frozen || todayISO();
  form.location.value = item?.location || '';
  form.notes.value = item?.notes || '';
  showPhoto(item?.photo || null);
  resetScan();
  scanToken++; // glem eventuell lesing fra forrige skjema
  if (item) { form.useby.value = item.useBy; updateUsebyHint(); } else recalcUseBy();
  openSheet(form.sheet);
}

$('#edit-form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = form.name.value.trim();
  if (!name) { form.name.focus(); return; }
  const w = parseFloat(String(form.weight.value).replace(',', '.'));
  const item = {
    ...(editing || {}),
    id: editing?.id || uid(),
    storage: STORAGE,
    name,
    category: draftCategory,
    weight: isFinite(w) && w > 0 ? Math.round(form.unit.value === 'kg' ? w * 1000 : w) : null,
    qty: Math.max(1, parseInt(form.qty.value, 10) || 1),
    frozen: form.frozen.value || todayISO(),
    useBy: form.useby.value || addMonths(form.frozen.value || todayISO(), shelfMonths(draftCategory)),
    location: form.location.value.trim(),
    notes: form.notes.value.trim(),
    photo: draftPhoto,
    createdAt: editing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await dbPut(item);
  form.sheet.close();
  const wasNew = !editing;
  await load();
  if (wasNew) toast(`${name} er lagt i fryseren`);
  else if ($('#detail-sheet').open) openDetail(item.id);
});

$('#btn-add').onclick = () => openEditor();

/* ---------------- Detaljer ---------------- */
let detailId = null;
function openDetail(id) {
  const item = items.find(i => i.id === id);
  if (!item) return;
  detailId = id;
  const st = status(item);
  const cat = CAT[item.category] || CAT.annet;
  const url = photoURL(item);
  const qty = item.qty || 1;
  const age = fmtAge(item.frozen);
  // Kort dato i ruter: «10. des.», med år bare når det ikke er i år
  const shortDate = iso => fromISO(iso).toLocaleDateString('nb-NO',
    fromISO(iso).getFullYear() === new Date().getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  // Hvor langt varen har kommet i holdbarheten (0–100 %)
  const span = daysUntil(item.useBy) - daysUntil(item.frozen);
  const used = span > 0 ? Math.min(1, Math.max(0, -daysUntil(item.frozen) / span)) : 1;

  const stats = [
    ['Antall', String(qty), qty === 1 ? 'pakke' : 'pakker'],
    item.weight ? ['Vekt', fmtWeight(item.weight), qty > 1 ? `${fmtWeight(totalWeight(item))} totalt` : 'per pakke'] : null,
    ['Frosset', shortDate(item.frozen), age === 'i dag' ? 'i dag' : `${age} siden`],
  ].filter(Boolean);
  const info = [
    item.location ? ['Plassering', item.location] : null,
    item.notes ? ['Notat', item.notes] : null,
  ].filter(Boolean);

  const icon = {
    take: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
    used: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  };

  $('#detail-body').innerHTML = `
    <div class="d-hero">${url ? `<img src="${url}" alt="">` : `<span>${cat.emoji}</span>`}</div>

    <div class="d-head">
      <div class="d-kicker"><span class="d-kicker-emoji">${cat.emoji}</span>${escapeHTML(cat.name)}</div>
      <h1 class="d-title">${escapeHTML(item.name)}</h1>
    </div>

    ${item.usedAt ? `
      <div class="d-life used"><div class="d-life-top">
        <span class="d-life-status">Brukt opp</span><span class="d-life-date">${fmtDate(item.usedAt.slice(0, 10))}</span>
      </div></div>
    ` : `
      <div class="d-life ${st.cls}">
        <div class="d-life-top">
          <span class="d-life-status">${escapeHTML(st.text)}</span>
          <span class="d-life-date">Bruk innen ${fmtDate(item.useBy)}</span>
        </div>
        <div class="d-bar"><span style="width:${Math.round(used * 100)}%"></span></div>
      </div>
    `}

    <div class="d-stats">${stats.map(([label, value, sub]) => `
      <div class="d-stat"><span class="d-stat-label">${label}</span><span class="d-stat-value">${escapeHTML(value)}</span><span class="d-stat-sub">${escapeHTML(sub)}</span></div>`).join('')}
    </div>

    ${info.length ? `<div class="d-info">${info.map(([k, v]) => `<div><span>${k}</span><p>${escapeHTML(v)}</p></div>`).join('')}</div>` : ''}

    ${item.usedAt ? `
      <button class="btn primary" id="d-restore">Legg tilbake i fryseren</button>
    ` : `
      <button class="d-cook" id="d-cook">
        <span class="d-cook-icon">🍳</span>
        <span class="d-cook-text"><strong>Middagsforslag</strong><small>Hva kan jeg lage med ${escapeHTML(item.name.toLowerCase())}?</small></span>
        ${icon.chev}
      </button>
      <div class="d-actions">
        <button id="d-take">${icon.take}<span>Ta ut</span></button>
        <button id="d-used">${icon.used}<span>Brukt opp</span></button>
        <button id="d-calendar">${icon.bell}<span>Påminnelse</span></button>
      </div>
    `}
    <button class="d-delete" id="d-delete">Slett vare</button>
  `;
  const body = $('#detail-body');
  body.querySelector('#d-used')?.addEventListener('click', () => markUsed(item));
  body.querySelector('#d-cook')?.addEventListener('click', () => cookWith(item.id)); // cook.js
  body.querySelector('#d-take')?.addEventListener('click', () => openTake(item));
  body.querySelector('#d-calendar')?.addEventListener('click', () => downloadICS([item], `fryseren-${slug(item.name)}.ics`));
  body.querySelector('#d-restore')?.addEventListener('click', async () => {
    delete item.usedAt;
    await dbPut(item); await load(); openDetail(item.id);
  });
  body.querySelector('#d-delete').addEventListener('click', () => deleteItem(item));
  if (!$('#detail-sheet').open) openSheet($('#detail-sheet'));
}
$('#d-edit').onclick = () => {
  const item = items.find(i => i.id === detailId);
  if (item) openEditor(item);
};

async function markUsed(item) {
  const before = { ...item };
  item.usedAt = new Date().toISOString();
  await dbPut(item);
  $('#detail-sheet').close();
  await load();
  toast(`${item.name} er brukt opp`, 'Angre', async () => { await dbPut(before); load(); });
}

async function deleteItem(item) {
  await dbDelete(item.id);
  $('#detail-sheet').close();
  await load();
  toast(`${item.name} er slettet`, 'Angre', async () => { await dbPut(item); load(); });
}

/* ---------------- Ta ut noe ---------------- */
let takeItem = null;
function openTake(item) {
  takeItem = item;
  $('#t-qty').value = Math.max(0, (item.qty || 1) - 1);
  $('#t-weight').value = item.weight || '';
  openSheet($('#take-sheet'));
}
$('#take-form').addEventListener('submit', async e => {
  e.preventDefault();
  const item = takeItem;
  const qty = Math.max(0, parseInt($('#t-qty').value, 10) || 0);
  const w = parseFloat(String($('#t-weight').value).replace(',', '.'));
  $('#take-sheet').close();
  if (qty === 0) {
    await markUsed(item);
    return;
  }
  item.qty = qty;
  item.weight = isFinite(w) && w > 0 ? Math.round(w) : item.weight;
  item.updatedAt = new Date().toISOString();
  await dbPut(item);
  await load();
  openDetail(item.id);
  toast('Oppdatert');
});

/* ---------------- Kalender (.ics) ---------------- */
const slug = s => s.toLowerCase().replace(/[æ]/g, 'ae').replace(/[ø]/g, 'o').replace(/[å]/g, 'a').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'vare';
const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
const icsDate = iso => iso.replace(/-/g, '');

function buildICS(list) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fryseren//NO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const item of list) {
    // Påminnelsen legges på dagen da varen går over i "bruk snart" (eller i dag om den allerede er der)
    let day = addDays(item.useBy, -settings.warnDays);
    if (day < todayISO()) day = todayISO();
    const desc = [
      `${item.name}${fmtAmount(item) ? ' (' + fmtAmount(item) + ')' : ''} bør brukes innen ${fmtDate(item.useBy)}.`,
      `Frosset ned ${fmtDate(item.frozen)}.`,
      item.location ? `Plassering: ${item.location}.` : '',
    ].filter(Boolean).join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.id}@fryseren`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(day)}`,
      `DTEND;VALUE=DATE:${icsDate(addDays(day, 1))}`,
      `SUMMARY:${icsText('❄️ Bruk fra fryseren: ' + item.name)}`,
      `DESCRIPTION:${icsText(desc)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${icsText('Bruk fra fryseren: ' + item.name)}`,
      'TRIGGER:PT9H', // kl. 09:00 samme dag
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

async function saveFile(blob, filename) {
  const file = new File([blob], filename, { type: blob.type });
  // På iPhone gir delingsarket best resultat (Kalender / Filer)
  if (navigator.canShare?.({ files: [file] }) && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

function downloadICS(list, filename) {
  if (!list.length) { toast('Ingen varer å lage påminnelser for'); return; }
  // Kalenderfiler åpnes direkte i Kalender-appen når de lastes ned i Safari
  const blob = new Blob([buildICS(list)], { type: 'text/calendar;charset=utf-8' });
  if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
    // På iPhone åpner Safari kalenderfilen og tilbyr «Legg til alle»
    location.href = URL.createObjectURL(blob);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}

/* ---------------- Innstillinger ---------------- */
function openSettings() {
  $('#s-warn').value = settings.warnDays;
  $('#s-shelf').innerHTML = CATEGORIES.map(c => `
    <div class="shelf-row">
      <span>${c.emoji}</span><span class="name">${c.name}</span>
      <input type="number" inputmode="numeric" min="1" max="36" data-shelf="${c.id}" value="${shelfMonths(c.id)}" aria-label="Måneder for ${c.name}">
      <span class="unit">mnd</span>
    </div>`).join('');
  refreshBadgeButton();
  openSheet($('#settings-sheet'));
}
$('#btn-settings').onclick = openSettings;
$('#s-warn').addEventListener('input', e => {
  const v = parseInt(e.target.value, 10);
  if (v >= 1 && v <= 90) { settings.warnDays = v; saveSettings(); render(); }
});
$('#s-shelf').addEventListener('change', e => {
  const id = e.target.dataset.shelf;
  const v = parseInt(e.target.value, 10);
  if (!id) return;
  if (v >= 1 && v <= 36) {
    if (v === CAT[id].months) delete settings.shelf[id]; else settings.shelf[id] = v;
    saveSettings();
  } else e.target.value = shelfMonths(id);
});
$('#s-calendar-all').onclick = () => downloadICS(active(), 'fryseren-paminnelser.ics');

function refreshBadgeButton() {
  const btn = $('#s-badge');
  const supported = 'setAppBadge' in navigator && typeof Notification !== 'undefined';
  if (!supported) {
    btn.disabled = true;
    btn.textContent = 'Tall på app-ikonet';
    $('#s-badge-hint').textContent = 'Legg appen på hjemskjermen først (Del → Legg til på Hjem-skjerm), og åpne den derfra.';
  } else if (Notification.permission === 'granted') {
    btn.disabled = true;
    btn.textContent = '✓ Tall på app-ikonet er på';
  } else {
    btn.disabled = false;
  }
}
$('#s-badge').onclick = async () => {
  try {
    const p = await Notification.requestPermission();
    if (p === 'granted') { render(); toast('App-ikonet viser nå hvor mange varer som bør brukes snart'); }
    else toast('Ikke tillatt. Kan slås på i Innstillinger på iPhone.');
  } catch { toast('Ikke støttet her'); }
  refreshBadgeButton();
};

// Sikkerhetskopi
const blobToDataURL = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
const dataURLToBlob = async s => (await fetch(s)).blob();

$('#s-export').onclick = async () => {
  const all = await dbAll();
  const out = [];
  for (const i of all) out.push({ ...i, photo: i.photo ? await blobToDataURL(i.photo) : null });
  const json = JSON.stringify({ app: 'fryseren', version: 1, exportedAt: new Date().toISOString(), settings, items: out });
  await saveFile(new Blob([json], { type: 'application/json' }), `fryseren-backup-${todayISO()}.json`);
};
$('#s-import-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'fryseren' || !Array.isArray(data.items)) throw new Error('feil format');
    for (const i of data.items) await dbPut({ ...i, photo: i.photo ? await dataURLToBlob(i.photo) : null });
    if (data.settings) { Object.assign(settings, data.settings); saveSettings(); }
    await load();
    toast(`Importerte ${data.items.length} varer`);
  } catch {
    toast('Kunne ikke lese filen');
  }
});

/* ---------------- Søk og oppstart ---------------- */
$('#search').addEventListener('input', e => { query = e.target.value.trim(); render(); });
$('#alert-banner').onclick = () => { filter = 'snart'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };

// Oppdater status når appen åpnes igjen (f.eks. neste dag)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') render(); });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    // Se etter ny versjon hver gang appen åpnes igjen
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});

  // Når en ny versjon tas i bruk, last appen på nytt. Er et skjema åpent, venter vi til det lukkes.
  const hadController = !!navigator.serviceWorker.controller;
  let reloadPending = false;
  const reloadWhenIdle = () => {
    if (document.querySelector('dialog[open]')) reloadPending = true;
    else location.reload();
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) reloadWhenIdle(); });
  document.addEventListener('close', () => { if (reloadPending) reloadWhenIdle(); }, true);
}

load();
