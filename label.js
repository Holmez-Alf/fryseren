'use strict';

/* ------------------------------------------------------------------
   Etikettleser: gjenkjenner tekst i et bilde av en matetikett
   (Tesseract.js, kjører på telefonen) og plukker ut navn, vekt,
   datoer og antall der det er mulig.
   Tesseract lastes først når den trengs (krever nett første gang).
------------------------------------------------------------------- */

const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let workerPromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (window.Tesseract) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Fikk ikke lastet tekstgjenkjenning. Sjekk nettforbindelsen.'));
    document.head.appendChild(s);
  });
}

let progressCb = () => {};
async function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      await loadScript(TESSERACT_URL);
      const worker = await Tesseract.createWorker(['nor', 'eng'], 1, {
        logger: m => {
          if (m.status === 'recognizing text') progressCb('Leser tekst', m.progress);
          else if (/loading|initializ/i.test(m.status)) progressCb('Gjør klar (første gang tar litt tid)', m.progress);
        },
      });
      // «Spredt tekst»: etiketter har tekst i mange størrelser og blokker.
      // Standardmodusen hopper ofte over den store produktnavn-teksten.
      await worker.setParameters({ tessedit_pageseg_mode: '11' });
      return worker;
    })().catch(err => { workerPromise = null; throw err; });
  }
  return workerPromise;
}

/** Leser teksten i bildet. Returnerer { text, lines:[{text, height, confidence}] } */
async function recognizeLabel(blob, onProgress = () => {}) {
  progressCb = onProgress;
  const worker = await getWorker();
  const { data } = await worker.recognize(blob);
  const lines = (data.lines || []).map(l => ({
    text: l.text.trim(),
    height: l.bbox ? l.bbox.y1 - l.bbox.y0 : 0,
    top: l.bbox ? l.bbox.y0 : 0,
    confidence: l.confidence,
  })).filter(l => l.text);
  return { text: data.text || '', lines };
}

/* ---------------- Tolking ---------------- */

const DATE_KEYWORDS = {
  bestBefore: /best\s*f[øo0]r|bf\b|holdbar\s*til|minst\s*holdbar|best\s*before|use\s*by|siste\s*forbruksdag|forbruksdag|sfd\b|bruk\s*innen/i,
  packed: /pakket|pakkedato|prod(?:usert|\.|uksjonsdato)?|nedfr[yo]s|fryst|frozen|innfrys|slakte/i,
};

// Ord som tyder på at en linje IKKE er produktnavnet
// Korte ord sjekkes som hele ord. \b forstår ikke æ, ø og å (i «KJØTTDEIG» ville «kj» slått til),
// derfor brukes Unicode-bokstavklasser som ordgrense.
const NOT_NAME = new RegExp(
  'ingrediens|næring|naering|energi|karbohydrat|protein|oppbevar|tilberedning|holdbar|best\\s*f|pakket|netto|vekt|pris'
  + '|produsent|produsert|importert|www\\.|\\.no|@|allergen|inneholder|varmebehandl|forbruks|temperatur|°c|-18'
  + '|art\\.?nr|sammensetning|opprinnelse'
  + '|(?<![\\p{L}\\p{N}])(?:fett|salt|kr|kj|kcal|ean|norge|norway|tlf|kunde|lot|batch|frys|fryses|fryst)(?![\\p{L}\\p{N}])',
  'iu'
);

function parseDateToken(s) {
  // 12.03.27 · 12.03.2027 · 12/3-27 · 12-03-2027 · 2027-03-12
  let m = s.match(/\b(20\d{2})[-.\/](\d{1,2})[-.\/](\d{1,2})\b/);
  if (m) return makeDate(+m[1], +m[2], +m[3]);
  m = s.match(/\b(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{2,4})\b/);
  if (m) {
    let y = +m[3];
    if (y < 100) y += 2000;
    return makeDate(y, +m[2], +m[1]);
  }
  // 12 MAR 2027 / 12. mars 27
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
  m = s.match(/\b(\d{1,2})\.?\s*(jan|feb|mar|apr|mai|may|jun|jul|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?\s*(\d{2,4})\b/i);
  if (m) {
    let y = +m[3];
    if (y < 100) y += 2000;
    return makeDate(y, MONTHS[m[2].toLowerCase()], +m[1]);
  }
  return null;
}
function makeDate(y, mo, d) {
  if (y < 2015 || y > 2045 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getMonth() !== mo - 1) return null;
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

// Retter vanlige OCR-feil i tall (O→0, l/I→1) inne i tallgrupper
const fixDigits = s => s.replace(/(?<=\d)[oO](?=\d|\b)|(?<=\b)[oO](?=\d)/g, '0').replace(/(?<=\d)[lI|](?=\d)/g, '1');

function findWeight(lines) {
  const candidates = [];
  lines.forEach((line, idx) => {
    const t = fixDigits(line.text);
    const re = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|gram)\b(?!\s*\/)/gi;
    let m;
    while ((m = re.exec(t))) {
      const before = t.slice(Math.max(0, m.index - 12), m.index);
      if (/kr|pr\.?|per|\/|à\s*$/i.test(before) && !/netto|vekt/i.test(before)) continue; // priser, «pr kg»
      if (/pr\.?\s*100|per\s*100|100\s*g\b/i.test(t) && m[1] === '100') continue;     // «per 100 g» i næringsinnhold
      const num = parseFloat(m[1].replace(',', '.'));
      if (!num) continue;
      const grams = /^kg$/i.test(m[2]) ? num * 1000 : num;
      if (grams < 20 || grams > 30000) continue;
      const keyword = /netto|vekt|net\s*w|nettovekt|℮|\be\b/i.test(t) || /netto|vekt/i.test(lines[idx - 1]?.text || '');
      candidates.push({ grams: Math.round(grams), score: (keyword ? 10 : 0) + line.height / 10 });
    }
  });
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.grams || null;
}

function findDates(lines) {
  const found = { bestBefore: null, packed: null, other: [] };
  lines.forEach((line, idx) => {
    const t = fixDigits(line.text);
    const date = parseDateToken(t);
    if (!date) return;
    // Nøkkelord på samme linje eller linjen før
    const ctx = t + ' ' + (lines[idx - 1]?.text || '');
    if (!found.bestBefore && DATE_KEYWORDS.bestBefore.test(ctx)) found.bestBefore = date;
    else if (!found.packed && DATE_KEYWORDS.packed.test(ctx)) found.packed = date;
    else found.other.push(date);
  });
  // Én dato uten nøkkelord er nesten alltid «best før»
  if (!found.bestBefore && found.other.length) {
    found.bestBefore = found.other.sort().at(-1);
  }
  return found;
}

function findCount(text) {
  const m = text.match(/\b(\d{1,2})\s*(?:stk|pk|pakker|porsjoner|biter|x\s*\d)/i);
  const n = m ? parseInt(m[1], 10) : null;
  return n && n > 1 && n <= 50 ? n : null;
}

function cleanName(s) {
  return s
    .replace(/[^\p{L}\p{N}\s&'\-.,%]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[-.,\s]+|[-.,\s]+$/g, '');
}

function findName(lines) {
  const scored = lines
    .map(l => ({ ...l, clean: cleanName(l.text) }))
    .filter(l => {
      const letters = (l.clean.match(/\p{L}/gu) || []).length;
      return l.clean.length >= 3 && l.clean.length <= 40 && letters / l.clean.length > 0.7
        && letters >= 3 && !NOT_NAME.test(l.clean) && l.confidence > 55;
    })
    .map(l => ({ ...l, score: l.height * (l.confidence / 100) }))
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return null;
  const best = scored[0].clean;
  // Pen formatering: «KYLLINGFILET» → «Kyllingfilet»
  const name = best === best.toUpperCase() ? best.charAt(0) + best.slice(1).toLowerCase() : best;
  return name;
}

/** Tolker resultatet fra recognizeLabel til felter som kan fylles inn */
function parseLabel({ text, lines }) {
  return {
    name: findName(lines),
    weight: findWeight(lines),
    count: findCount(text),
    ...findDates(lines),
    text,
  };
}

window.LabelReader = { recognizeLabel, parseLabel, parseDateToken, findWeight, findDates, findName };
