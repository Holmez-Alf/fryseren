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
const matpratSearchURL = q => 'https://www.matprat.no/sok?category=recipes&sort=relevant&searchFor=' + encodeURIComponent(q);
const matpratLink = (q, label) =>
  `<a class="mp-link" href="${matpratSearchURL(q)}" target="_blank" rel="noopener">${escapeHTML(label)}<span aria-hidden="true">↗</span></a>`;

async function findDishes() {
  const token = ++cook.token;
  const useAI = !!getApiKey();
  showLoading(useAI);
  let dishes = null;
  cook.error = '';
  if (useAI) {
    try {
      dishes = await aiDishes(cook.seen);
      cook.source = 'ai';
    } catch (err) {
      if (token !== cook.token) return;
      cook.error = err.message;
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
    <p class="cook-lead">${ai ? `Claude leter på ${sourceNames()} etter tre retter til deg … Det kan ta et halvt minutt.` : 'Finner forslag …'}</p>
    ${'<div class="dish-card skeleton"><div class="dish-img"></div><div class="dish-text"><span></span><span></span></div></div>'.repeat(3)}`;
  cook.footer.innerHTML = '';
}

function showResults() {
  const names = selectedItems().map(i => i.name.toLowerCase());
  setView('results', 'Forslag', 'Råvarer');
  if (!cook.dishes.length) {
    cook.body.innerHTML = `<div class="empty"><div class="empty-icon">🤔</div><p class="empty-title">Fant ingen retter</p>
      <p class="empty-text">Appens oppskrifter passer ikke til ${escapeHTML(listNames(names))}. Prøv andre råvarer${getApiKey() ? '' : ', eller legg inn en API-nøkkel i Innstillinger for AI-forslag'}.</p>
      ${matpratLink(names.join(' '), `Søk etter ${listNames(names)} på MatPrat`)}</div>`;
    cook.footer.innerHTML = `<button type="button" class="btn" id="cook-change">Endre råvarer</button>`;
    $('#cook-change').onclick = showPick;
    return;
  }
  cook.body.innerHTML = `
    <p class="cook-lead">Med ${escapeHTML(listNames(names))}</p>
    ${cook.dishes.map((d, i) => `
      <button type="button" class="dish-card" data-i="${i}">
        <div class="dish-img" data-img="${d.img === false ? '' : escapeHTML(d.img || d.name)}"${d.photo ? ` data-photo="${escapeHTML(d.photo)}"` : ''}><span>${d.emoji || '🍽️'}</span></div>
        <div class="dish-text">
          <span class="dish-name">${escapeHTML(d.name)}</span>
          <span class="dish-desc">${escapeHTML(d.desc)}</span>
          <span class="dish-meta">⏱ ${escapeHTML(d.time)}${d.usesNames?.length ? ` · Bruker ${escapeHTML(listNames(d.usesNames))}` : ''}${d.source ? ` · <span class="mp-tag">${escapeHTML(d.source)}</span>` : ''}</span>
        </div>
      </button>`).join('')}
    ${matpratLink(names.join(' '), `Flere oppskrifter med ${listNames(names)} på MatPrat`)}
    ${cook.error ? `<p class="cook-error">⚠️ Fikk ikke forslag fra Claude: ${escapeHTML(cook.error)}<br>Viser appens egne oppskrifter i stedet.</p>` : ''}
    <p class="cook-source">${cook.source === 'ai' ? (usedSources(cook.dishes) ? `✨ Valgt av Claude fra ${usedSources(cook.dishes)}` : '✨ Forslag laget av Claude') : '📖 Fra appens oppskrifter'} · ${imageCredit(cook.dishes)}</p>`;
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
    <div class="dish-img hero" data-img="${dish.img === false ? '' : escapeHTML(dish.img || dish.name)}"${dish.photo ? ` data-photo="${escapeHTML(dish.photo)}"` : ''}><span>${dish.emoji || '🍽️'}</span></div>
    <h2 class="recipe-title">${escapeHTML(dish.name)}</h2>
    <p class="recipe-desc">${escapeHTML(dish.desc)}</p>
    <p class="recipe-meta">⏱ ${escapeHTML(dish.time)}${dish.url ? '' : ' · 4 porsjoner'}</p>
    ${dish.url
      ? `<a class="mp-link main" href="${escapeHTML(dish.url)}" target="_blank" rel="noopener">Les hele oppskriften på ${escapeHTML(dish.source || 'nettstedet')}<span aria-hidden="true">↗</span></a>`
      : ''}
    <h3 class="recipe-h">Ingredienser</h3>
    <ul class="recipe-ing">${dish.ingredients.map(ing => `<li class="${fromFreezer(ing) ? 'have' : ''}">${escapeHTML(ing)}${fromFreezer(ing) ? '<span class="have-tag">❄️ I fryseren</span>' : ''}</li>`).join('')}</ul>
    <h3 class="recipe-h">Slik gjør du</h3>
    <ol class="recipe-steps">${dish.steps.map(s => `<li>${escapeHTML(s)}</li>`).join('')}</ol>
    ${dish.url ? '' : matpratLink(dish.name, `Lignende oppskrifter på MatPrat`)}`;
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

/* ---------------- AI (Claude) med oppskrifter fra nettet ---------------- */
// Claude søker på MatPrat, Allrecipes og Smitten Kitchen, velger tre ekte oppskrifter og leverer dem gjennom verktøyet «vis_forslag».
// Et eget verktøy (i stedet for JSON-svar) fordi nettsøk legger kildehenvisninger i vanlig tekst.
const DISH_TOOL = {
  name: 'vis_forslag',
  description: 'Viser de tre middagsforslagene i appen. Kall dette én gang til slutt, med nøyaktig tre retter.',
  strict: true,
  input_schema: {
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
            kilde_url: { type: 'string' },
            bilde_url: { type: 'string' },
            bruker: { type: 'array', items: { type: 'string' } },
            ingredienser: { type: 'array', items: { type: 'string' } },
            fremgangsmate: { type: 'array', items: { type: 'string' } },
          },
          required: ['navn', 'beskrivelse', 'tid', 'emoji', 'bildesok', 'kilde_url', 'bilde_url', 'bruker', 'ingredienser', 'fremgangsmate'],
          additionalProperties: false,
        },
      },
    },
    required: ['retter'],
    additionalProperties: false,
  },
};

async function callClaude(body) {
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
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Fikk ikke kontakt med Claude (sjekk nettet).');
  }
  if (!res.ok) {
    if (res.status === 401) throw new Error('API-nøkkelen ble ikke godtatt.');
    if (res.status === 402 || res.status === 403) throw new Error('API-kontoen mangler kreditt eller tilgang.');
    if (res.status === 429) throw new Error('For mange forespørsler akkurat nå.');
    if (res.status >= 500) throw new Error('Claude er opptatt akkurat nå.');
    const detail = await res.json().then(d => d?.error?.message || '').catch(() => '');
    const err = new Error(`Claude svarte med en feil (${res.status}${detail ? ': ' + detail.slice(0, 120) : ''}).`);
    err.status = res.status;
    err.detail = detail;
    throw err;
  }
  return res.json();
}

// Nettstedene Claude henter oppskrifter fra
const SOURCES = [
  { host: 'matprat.no', name: 'MatPrat' },
  { host: 'allrecipes.com', name: 'Allrecipes' },
  { host: 'smittenkitchen.com', name: 'Smitten Kitchen' },
];
const SOURCE_DOMAINS = SOURCES.map(s => s.host);
const hostOf = u => { try { return new URL(u).hostname.toLowerCase(); } catch { return ''; } };
const sourceOf = u => {
  const h = hostOf(u);
  return SOURCES.find(s => h === s.host || h.endsWith('.' + s.host)) || null;
};
// Bare https-adresser på et av nettstedene blir til lenker
const cleanSourceURL = u => {
  const s = String(u || '').trim();
  return s.startsWith('https://') && sourceOf(s) && !/[\s"'<>]/.test(s) ? s : '';
};
// Bilder godtas bare fra nettstedenes egne bildeservere
const cleanSourceImage = u => {
  const s = String(u || '').trim().replace(/&#0?38;|&amp;/g, '&');
  const mp = s.match(/^https:\/\/images\.matprat\.no\/([a-z0-9]+)/i);
  if (mp) return `https://images.matprat.no/${mp[1]}-normal/710`; // fast størrelse, 710 px bred
  if (/[\s"'<>]/.test(s)) return '';
  if (/^https:\/\/www\.allrecipes\.com\/thmb\//i.test(s)) return s;
  if (/^https:\/\/i[0-3]\.wp\.com\/smittenkitchen\.com\/wp-content\//i.test(s)) return s;
  if (/^https:\/\/smittenkitchen\.com\/wp-content\//i.test(s)) return s;
  return '';
};
const sourceNames = () => {
  const n = SOURCES.map(s => s.name);
  return n.slice(0, -1).join(', ') + ' og ' + n.at(-1);
};

// Nettsteder API-et har avvist (f.eks. fordi de stenger ute Anthropics innhenting) huskes og hoppes over.
const BLOCKED_KEY = 'fryseren.blockeddomains';
const blockedDomains = () => { try { return JSON.parse(localStorage.getItem(BLOCKED_KEY)) || []; } catch { return []; } };
const activeDomains = () => SOURCE_DOMAINS.filter(d => !blockedDomains().includes(d));

// Sender forespørselen med nettstedene som er i bruk. Avviser API-et et nettsted,
// fjernes det og forespørselen sendes på nytt – til slutt med bare MatPrat.
async function callWithDomains(makeBody) {
  let domains = activeDomains();
  if (!domains.length) domains = ['matprat.no'];
  for (let attempt = 0; attempt < SOURCE_DOMAINS.length + 1; attempt++) {
    try {
      return await callClaude(makeBody(domains));
    } catch (err) {
      if (err.status !== 400 || domains.length <= 1) throw err;
      const bad = domains.find(d => err.detail?.toLowerCase().includes(d));
      if (bad) {
        localStorage.setItem(BLOCKED_KEY, JSON.stringify([...new Set([...blockedDomains(), bad])]));
        domains = domains.filter(d => d !== bad);
      } else {
        domains = ['matprat.no']; // ukjent 400-feil: prøv med det som virket før
      }
    }
  }
  return callClaude(makeBody(domains));
}

async function aiDishes(avoid) {
  const items = selectedItems();
  const list = items.map(i => `- ${i.name} (${CAT[i.category]?.name || 'Annet'}${fmtAmount(i) ? ', ' + fmtAmount(i) : ''})`).join('\n');
  const prompt = [
    'Jeg har disse råvarene i fryseren og vil lage middag:',
    list,
    '',
    `Finn tre ulike oppskrifter der minst én av disse råvarene er en hovedingrediens. Søk på disse nettstedene: ${SOURCES.map(s => `${s.name} (${s.host})`).join(', ')}. Bland gjerne kildene, men velg det som passer best. Åpne oppskriftssidene for å få med riktige ingredienser og mengder. Velg realistiske retter for en vanlig hverdag hjemme, som gjerne varierer i stil og tilberedning. Vanlige basisvarer (løk, hvitløk, krydder, olje, smør, melk, fløte, egg, mel, pasta, ris, poteter) kan regnes som tilgjengelige.`,
    'Oppskrifter fra engelske nettsteder skal oversettes til norsk bokmål. Gjør om mål til det vi bruker i Norge: cups og spiseskjeer til dl, ss og ts, ounces og pounds til gram, Fahrenheit til Celsius. Bruk norske navn på ingredienser og varer man får kjøpt i Norge.',
    'Finner du ikke tre gode treff, fyll opp med egne forslag og la kilde_url og bilde_url være tomme for dem.',
    avoid.length ? `Ikke foreslå disse, dem har jeg allerede sett: ${avoid.join(', ')}.` : '',
    '',
    'Kall til slutt verktøyet vis_forslag med de tre rettene. For hver rett:',
    '- navn: rettens navn på norsk (oversatt hvis oppskriften er engelsk)',
    '- beskrivelse: én kort setning med egne ord, høyst 15 ord',
    '- tid: total tid, f.eks. «30 min»',
    '- emoji: én emoji som passer til retten',
    '- bildesok: rettens vanlige navn på engelsk, slik det heter på engelsk Wikipedia (reserve hvis bildet fra oppskriften mangler)',
    '- kilde_url: full adresse til oppskriften på nettstedet, eller tom tekst',
    '- bilde_url: adressen til hovedbildet av retten på oppskriftssiden, eller tom tekst hvis du ikke finner den',
    '- bruker: hvilke av mine råvarer retten bruker, skrevet nøyaktig slik jeg skrev dem',
    '- ingredienser: ingrediensliste med mengder i norske mål',
    '- fremgangsmate: 4–7 korte steg skrevet med egne ord på norsk (ikke kopier teksten fra nettstedet)',
  ].filter(Boolean).join('\n');

  const messages = [{ role: 'user', content: prompt }];
  let container;
  let nudged = false;
  for (let round = 0; round < 5; round++) {
    const data = await callWithDomains(domains => ({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      fallbacks: 'default',
      system: `Du er en erfaren hjemmekokk som finner middagsoppskrifter på ${sourceNames()} til en norsk husholdning. Svar alltid på norsk bokmål.`,
      output_config: { effort: 'low' }, // enkle forslag – rask respons er viktigere enn dyp resonnering
      tools: [
        { type: 'web_search_20260318', name: 'web_search', max_uses: 4, allowed_domains: domains, user_location: { type: 'approximate', country: 'NO' } },
        { type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 4, allowed_domains: domains },
        DISH_TOOL,
      ],
      tool_choice: { type: 'auto' },
      ...(container ? { container } : {}),
      messages,
    }));
    if (data.container?.id) container = data.container.id;
    if (data.stop_reason === 'refusal') throw new Error('Claude ville ikke lage forslag til dette.');

    const call = (data.content || []).find(b => b.type === 'tool_use' && b.name === DISH_TOOL.name);
    if (call) {
      const retter = Array.isArray(call.input?.retter) ? call.input.retter.slice(0, 3) : [];
      if (!retter.length) throw new Error('Claude fant ingen retter.');
      return retter.map(r => ({
        name: String(r.navn), desc: String(r.beskrivelse), time: String(r.tid), emoji: String(r.emoji || '🍽️'),
        img: String(r.bildesok || r.navn),
        url: cleanSourceURL(r.kilde_url),
        source: sourceOf(cleanSourceURL(r.kilde_url))?.name || '',
        photo: cleanSourceImage(r.bilde_url),
        usesNames: (r.bruker || []).map(String),
        ingredients: (r.ingredienser || []).map(String),
        steps: (r.fremgangsmate || []).map(String),
      }));
    }
    if (data.stop_reason === 'max_tokens') throw new Error('Svaret fra Claude ble for langt.');

    // Søket tok en pause (pause_turn): send svaret tilbake uendret, så fortsetter Claude der den slapp.
    messages.push({ role: 'assistant', content: data.content });
    if (data.stop_reason !== 'pause_turn') {
      if (nudged) break;
      nudged = true;
      messages.push({ role: 'user', content: 'Kall vis_forslag med de tre rettene nå.' });
    }
  }
  throw new Error('Claude ble ikke ferdig med forslagene.');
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

// Last et bilde; svarer true hvis det lyktes
const tryImage = (el, src) => new Promise(resolve => {
  const img = new Image();
  img.onload = () => { el.style.backgroundImage = `url("${src}")`; el.classList.add('loaded'); resolve(true); };
  img.onerror = () => resolve(false);
  img.src = src;
});

// Bildet fra oppskriften brukes først. Mangler det, eller lastes det ikke, hentes et fra Wikipedia.
function loadImages(root) {
  root.querySelectorAll('.dish-img[data-img]').forEach(async el => {
    if (el.dataset.photo && await tryImage(el, el.dataset.photo)) return;
    if (!el.dataset.img) return;
    const src = await dishImage(el.dataset.img);
    if (src) tryImage(el, src);
  });
}

// «MatPrat og Allrecipes» – nettstedene som faktisk er brukt i forslagene
const joinNames = names => {
  const n = [...new Set(names.filter(Boolean))];
  return n.length < 2 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' og ' + n.at(-1);
};
const usedSources = dishes => joinNames(dishes.map(d => d.source));

function imageCredit(dishes) {
  const withPhoto = dishes.filter(d => d.photo);
  const names = withPhoto.map(d => d.source || 'nettstedet');
  if (withPhoto.length < dishes.length) names.push('Wikipedia');
  return 'Bilder fra ' + joinNames(names);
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
