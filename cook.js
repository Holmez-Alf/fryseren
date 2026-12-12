'use strict';

/* ------------------------------------------------------------------
   Middagsforslag: velg råvarer fra fryseren → tre forslag → oppskrift.
   Uten API-nøkkel brukes den innebygde samlingen (recipes.js).
   Med API-nøkkel (Innstillinger) lager Claude nye forslag hver gang.
   Bilder av rettene hentes fra Wikipedia.
   Bruker felles funksjoner fra app.js (items, active, CAT, $, toast …).
------------------------------------------------------------------- */

const API_KEY_STORAGE = 'fryseren.apikey';
const getApiKey = () => localStorage.getItem(API_KEY_STORAGE) || '';

const cook = {
  sheet: $('#cook-sheet'), body: $('#cook-body'), footer: $('#cook-footer'),
  title: $('#cook-title'), back: $('#cook-back'),
  view: 'pick',          // pick | results | recipe
  selected: new Set(),   // id-er på valgte varer
  dishes: [],            // de tre som vises nå
  seen: [],              // navn på retter som er vist (for «Nytt utvalg»)
  source: 'local',       // local | ai
  current: null,         // åpen oppskrift
  token: 0,              // hindrer at et gammelt AI-svar vises etter at du har gått videre
};

const selectedItems = () => active().filter(i => cook.selected.has(i.id));
const selectedCats = () => new Set(selectedItems().map(i => i.category));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const listNames = names => names.length < 2 ? (names[0] || '') : names.slice(0, -1).join(', ') + ' og ' + names.at(-1);

/* ---------------- Navigasjon ---------------- */
function openCook() {
  cook.selected = new Set([...cook.selected].filter(id => active().some(i => i.id === id)));
  showPick();
  openSheet(cook.sheet);
}
$('#cook-cta').onclick = openCook;

// Fra detaljvisningen: hopp rett til forslag med denne ene varen valgt.
// Forslagene legger seg over varen, så «Lukk» tar deg tilbake dit.
function cookWith(id) {
  cook.selected = new Set([id]);
  cook.seen = [];
  openSheet(cook.sheet);
  findDishes();
}

cook.back.onclick = () => {
  if (cook.view === 'recipe') showResults();
  else if (cook.view === 'results') { cook.token++; showPick(); }
  else cook.sheet.close();
};
function setView(view, title, backLabel) {
  cook.view = view;
  cook.title.textContent = title;
  cook.back.textContent = backLabel;
  cook.body.scrollTo(0, 0);
}

/* ---------------- 1. Velg råvarer ---------------- */
function showPick() {
  setView('pick', 'Hva skal vi lage?', 'Lukk');
  const list = active().slice().sort(byUseBy);
  if (!list.length) {
    cook.body.innerHTML = `<div class="empty"><div class="empty-icon">🍳</div><p class="empty-title">Ingen varer i fryseren</p><p class="empty-text">Legg inn noe først, så kan du få forslag.</p></div>`;
    cook.footer.innerHTML = '';
    return;
  }
  cook.body.innerHTML = `
    <p class="cook-lead">Velg én eller flere råvarer. Det som bør brukes snart, står først.</p>
    <div class="cook-grid">${list.map(item => {
      const cat = CAT[item.category] || CAT.annet;
      const url = photoURL(item);
      const st = status(item);
      return `<button type="button" class="cook-item" data-id="${item.id}" aria-pressed="${cook.selected.has(item.id)}">
        ${url ? `<img src="${url}" alt="">` : `<span class="cook-item-emoji">${cat.emoji}</span>`}
        <span class="cook-item-name">${escapeHTML(item.name)}</span>
        ${st.rank <= 1 ? `<span class="cook-item-flag ${st.cls}">Bruk snart</span>` : ''}
        <span class="cook-check" aria-hidden="true">✓</span>
      </button>`;
    }).join('')}</div>`;
  cook.body.querySelectorAll('.cook-item').forEach(b => b.onclick = () => {
    const id = b.dataset.id;
    cook.selected.has(id) ? cook.selected.delete(id) : cook.selected.add(id);
    b.setAttribute('aria-pressed', String(cook.selected.has(id)));
    renderPickFooter();
  });
  renderPickFooter();
}
function renderPickFooter() {
  const n = cook.selected.size;
  cook.footer.innerHTML = `<button type="button" class="btn primary" id="cook-find" ${n ? '' : 'disabled'}>
    ${n ? `Finn retter med ${n === 1 ? '1 råvare' : n + ' råvarer'}` : 'Velg minst én råvare'}</button>`;
  $('#cook-find').onclick = () => { cook.seen = []; findDishes(); };
}

/* ---------------- 2. Tre forslag ---------------- */
async function findDishes() {
  const token = ++cook.token;
  const useAI = !!getApiKey();
  showLoading(useAI);
  let dishes = null;
  if (useAI) {
    try {
      dishes = await aiDishes(cook.seen);
      cook.source = 'ai';
    } catch (err) {
      if (token !== cook.token) return;
      toast(`${err.message} Viser appens egne oppskrifter i stedet.`);
    }
  }
  if (token !== cook.token) return;
  if (!dishes) { dishes = localDishes(); cook.source = 'local'; }
  cook.dishes = dishes;
  cook.seen.push(...dishes.map(d => d.name));
  showResults();
}

function showLoading(ai) {
  setView('results', 'Forslag', 'Råvarer');
  cook.body.innerHTML = `
    <p class="cook-lead">${ai ? 'Claude setter sammen tre forslag til deg …' : 'Finner forslag …'}</p>
    ${'<div class="dish-card skeleton"><div class="dish-img"></div><div class="dish-text"><span></span><span></span></div></div>'.repeat(3)}`;
  cook.footer.innerHTML = '';
}

function showResults() {
  const names = selectedItems().map(i => i.name.toLowerCase());
  setView('results', 'Forslag', 'Råvarer');
  if (!cook.dishes.length) {
    cook.body.innerHTML = `<div class="empty"><div class="empty-icon">🤔</div><p class="empty-title">Fant ingen retter</p>
      <p class="empty-text">Appens oppskrifter passer ikke til ${escapeHTML(listNames(names))}. Prøv andre råvarer${getApiKey() ? '' : ', eller legg inn en API-nøkkel i Innstillinger for AI-forslag'}.</p></div>`;
    cook.footer.innerHTML = `<button type="button" class="btn" id="cook-change">Endre råvarer</button>`;
    $('#cook-change').onclick = showPick;
    return;
  }
  cook.body.innerHTML = `
    <p class="cook-lead">Med ${escapeHTML(listNames(names))}</p>
    ${cook.dishes.map((d, i) => `
      <button type="button" class="dish-card" data-i="${i}">
        <div class="dish-img" data-img="${d.img === false ? '' : escapeHTML(d.img || d.name)}"><span>${d.emoji || '🍽️'}</span></div>
        <div class="dish-text">
          <span class="dish-name">${escapeHTML(d.name)}</span>
          <span class="dish-desc">${escapeHTML(d.desc)}</span>
          <span class="dish-meta">⏱ ${escapeHTML(d.time)}${d.usesNames?.length ? ` · Bruker ${escapeHTML(listNames(d.usesNames))}` : ''}</span>
        </div>
      </button>`).join('')}
    <p class="cook-source">${cook.source === 'ai' ? '✨ Forslag laget av Claude' : '📖 Fra appens oppskrifter'} · Bilder fra Wikipedia</p>`;
  cook.body.querySelectorAll('.dish-card').forEach(b => b.onclick = () => showRecipe(cook.dishes[+b.dataset.i]));
  loadImages(cook.body);
  cook.footer.innerHTML = `<button type="button" class="btn primary" id="cook-more">🔄 Nytt utvalg</button>`;
  $('#cook-more').onclick = findDishes;
}

/* ---------------- 3. Oppskrift ---------------- */
function showRecipe(dish) {
  cook.current = dish;
  setView('recipe', 'Oppskrift', 'Forslag');
  const cats = selectedCats();
  const fromFreezer = ing => {
    const c = guessCategory(ing);
    return (c && cats.has(c)) || selectedItems().some(i => ing.toLowerCase().includes(i.name.toLowerCase()));
  };
  cook.body.innerHTML = `
    <div class="dish-img hero" data-img="${dish.img === false ? '' : escapeHTML(dish.img || dish.name)}"><span>${dish.emoji || '🍽️'}</span></div>
    <h2 class="recipe-title">${escapeHTML(dish.name)}</h2>
    <p class="recipe-desc">${escapeHTML(dish.desc)}</p>
    <p class="recipe-meta">⏱ ${escapeHTML(dish.time)} · 4 porsjoner</p>
    <h3 class="recipe-h">Ingredienser</h3>
    <ul class="recipe-ing">${dish.ingredients.map(ing => `<li class="${fromFreezer(ing) ? 'have' : ''}">${escapeHTML(ing)}${fromFreezer(ing) ? '<span class="have-tag">❄️ I fryseren</span>' : ''}</li>`).join('')}</ul>
    <h3 class="recipe-h">Slik gjør du</h3>
    <ol class="recipe-steps">${dish.steps.map(s => `<li>${escapeHTML(s)}</li>`).join('')}</ol>`;
  loadImages(cook.body);
  cook.footer.innerHTML = '';
}

/* ---------------- Innebygd samling ---------------- */
function localDishes() {
  const cats = selectedCats();
  const scored = shuffle(RECIPES.slice())
    .map(r => ({ r, score: r.uses.filter(u => cats.has(u)).length }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return [];
  let fresh = scored.filter(x => !cook.seen.includes(x.r.name));
  if (fresh.length === 0) {
    toast('Du har sett alle forslagene. Starter på nytt.');
    cook.seen = [];
    fresh = scored;
  }
  const items = selectedItems();
  return fresh.slice(0, 3).map(({ r }) => ({
    ...r,
    usesNames: items.filter(i => r.uses.includes(i.category)).map(i => i.name),
  }));
}

/* ---------------- AI (Claude) ---------------- */
const DISH_SCHEMA = {
  type: 'object',
  properties: {
    retter: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          navn: { type: 'string' },
          beskrivelse: { type: 'string' },
          tid: { type: 'string' },
          emoji: { type: 'string' },
          bildesok: { type: 'string' },
          bruker: { type: 'array', items: { type: 'string' } },
          ingredienser: { type: 'array', items: { type: 'string' } },
          fremgangsmate: { type: 'array', items: { type: 'string' } },
        },
        required: ['navn', 'beskrivelse', 'tid', 'emoji', 'bildesok', 'bruker', 'ingredienser', 'fremgangsmate'],
        additionalProperties: false,
      },
    },
  },
  required: ['retter'],
  additionalProperties: false,
};

async function aiDishes(avoid) {
  const items = selectedItems();
  const list = items.map(i => `- ${i.name} (${CAT[i.category]?.name || 'Annet'}${fmtAmount(i) ? ', ' + fmtAmount(i) : ''})`).join('\n');
  const prompt = [
    'Jeg har disse råvarene i fryseren og vil lage middag:',
    list,
    '',
    'Foreslå tre ulike retter der minst én av disse råvarene er en hovedingrediens. Rettene skal være realistiske for en vanlig hverdag hjemme, for 4 porsjoner, og gjerne variere i stil og tilberedning. Vanlige basisvarer (løk, hvitløk, krydder, olje, smør, melk, fløte, egg, mel, pasta, ris, poteter) kan regnes som tilgjengelige.',
    avoid.length ? `Ikke foreslå disse, dem har jeg allerede sett: ${avoid.join(', ')}.` : '',
    '',
    'For hver rett:',
    '- navn: rettens navn på norsk',
    '- beskrivelse: én kort setning, høyst 15 ord',
    '- tid: total tid, f.eks. «30 min»',
    '- emoji: én emoji som passer til retten',
    '- bildesok: rettens vanlige navn på engelsk, slik det heter på engelsk Wikipedia (brukes til å finne et bilde)',
    '- bruker: hvilke av mine råvarer retten bruker, skrevet nøyaktig slik jeg skrev dem',
    '- ingredienser: liste med mengder',
    '- fremgangsmate: 4–7 korte steg',
  ].filter(Boolean).join('\n');

  let res;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': getApiKey(),
        'anthropic-version': '2026-10-21',
        // Nøkkelen ligger bare på denne telefonen, så appen kaller API-et direkte fra nettleseren.
        'anthropic-dangerous-direct-browser-access': 'true',
        // Hvis modellen avslår en forespørsel, prøver API-et automatisk en reservemodell.
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        fallbacks: 'default',
        system: 'Du er en erfaren hjemmekokk som foreslår hverdagsmiddager til en norsk husholdning. Svar alltid på norsk bokmål.',
        output_config: {
          effort: 'low', // enkle forslag – rask respons er viktigere enn dyp resonnering
          format: { type: 'json_schema', schema: DISH_SCHEMA },
        },
        messages: [{ role: 'user', content: prompt }],
      }),
    });
  } catch {
    throw new Error('Fikk ikke kontakt med Claude (sjekk nettet).');
  }

  if (!res.ok) {
    if (res.status === 401) throw new Error('API-nøkkelen ble ikke godtatt.');
    if (res.status === 402 || res.status === 403) throw new Error('API-kontoen mangler kreditt eller tilgang.');
    if (res.status === 429) throw new Error('For mange forespørsler akkurat nå.');
    if (res.status >= 500) throw new Error('Claude er opptatt akkurat nå.');
    throw new Error(`Claude svarte med en feil (${res.status}).`);
  }
  const data = await res.json();
  if (data.stop_reason === 'refusal') throw new Error('Claude ville ikke lage forslag til dette.');
  if (data.stop_reason === 'max_tokens') throw new Error('Svaret fra Claude ble for langt.');
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw new Error('Forstod ikke svaret fra Claude.'); }
  const retter = Array.isArray(parsed.retter) ? parsed.retter.slice(0, 3) : [];
  if (!retter.length) throw new Error('Claude fant ingen retter.');
  return retter.map(r => ({
    name: String(r.navn), desc: String(r.beskrivelse), time: String(r.tid), emoji: String(r.emoji || '🍽️'),
    img: String(r.bildesok || r.navn),
    usesNames: (r.bruker || []).map(String),
    ingredients: (r.ingredienser || []).map(String),
    steps: (r.fremgangsmate || []).map(String),
  }));
}

/* ---------------- Bilder fra Wikipedia ---------------- */
const IMG_CACHE_KEY = 'fryseren.dishimages';
const imgCache = JSON.parse(localStorage.getItem(IMG_CACHE_KEY) || '{}');

async function dishImage(term) {
  if (term in imgCache) return imgCache[term];
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*'
    + '&generator=search&gsrnamespace=0&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=800'
    + '&gsrsearch=' + encodeURIComponent(term);
  try {
    const data = await fetch(url).then(r => r.json());
    const page = data.query ? Object.values(data.query.pages)[0] : null;
    const src = page?.thumbnail?.source || null;
    imgCache[term] = src; // lagre også «ingen bilde», men bare når oppslaget faktisk lyktes
    localStorage.setItem(IMG_CACHE_KEY, JSON.stringify(imgCache));
    return src;
  } catch {
    return null; // uten nett: behold emoji
  }
}

function loadImages(root) {
  root.querySelectorAll('.dish-img[data-img]').forEach(async el => {
    if (!el.dataset.img) return;
    const src = await dishImage(el.dataset.img);
    if (!src) return;
    const img = new Image();
    img.onload = () => { el.style.backgroundImage = `url("${src}")`; el.classList.add('loaded'); };
    img.src = src;
  });
}

/* ---------------- Innstillinger: API-nøkkel ---------------- */
const keyInput = $('#s-apikey');
function refreshKeyStatus() {
  const has = !!getApiKey();
  keyInput.value = getApiKey();
  $('#s-apikey-status').textContent = has ? '✓ AI-forslag er på' : 'Av: appens egne oppskrifter brukes';
  $('#s-apikey-status').className = 'key-status' + (has ? ' on' : '');
  $('#s-apikey-clear').hidden = !has;
}
keyInput.addEventListener('change', () => {
  const v = keyInput.value.trim();
  if (v) localStorage.setItem(API_KEY_STORAGE, v); else localStorage.removeItem(API_KEY_STORAGE);
  refreshKeyStatus();
});
$('#s-apikey-clear').onclick = () => { localStorage.removeItem(API_KEY_STORAGE); refreshKeyStatus(); };
$('#btn-settings').addEventListener('click', refreshKeyStatus);
