// Finds newer debt, debt/GDP and inflation figures for the clocks, and lists what has to be looked up by hand.
//
//   node tools/update.mjs 2026           shows the figures found, writes nothing
//   node tools/update.mjs 2026 --write   also saves them in tools/latest.json
//
// Then run figures.mjs, clocks.mjs, panels.mjs and master.mjs. The charts, the tables and the CSV files are left alone: latest.json only feeds
// the clocks, the debt/GDP ratio and the inflation of the tiles, until a page is regenerated with the new year.
// Both years of a debt always come from the same release, so that the pace of a clock never mixes two of them.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { LATEST_FILE, PAGES, clocks } from './clocks.mjs';
import { SOURCE as COUNTRIES } from './countries.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const YEAR = +process.argv[2], WRITE = process.argv.includes('--write');
// --forecast lets a year in that is not over yet: for tests only, never for the site.
if (!(YEAR > 2000 && YEAR < new Date().getFullYear() + process.argv.includes('--forecast'))) throw new Error('usage: node tools/update.mjs <year that is over> [--write]');

// Monaco shows the prices of France, and Québec those of Canada.
const PRICES_OF = { Monaco: 'FRA', Quebec: 'CAN' };
const SOURCE = Object.fromEntries(Object.entries(COUNTRIES).filter(([dir]) => PAGES[dir]).map(([dir, [iso, from]]) => [dir, [PRICES_OF[dir] ?? iso, from]]));
const forgotten = Object.keys(PAGES).filter((d) => !SOURCE[d]);
if (forgotten.length) throw new Error(`No source for ${forgotten}`);
// Pages whose inflation follows the IMF; the others use the World Bank first.
const IMF_PRICES = ['Andorre', 'Liechtenstein', 'Nepal', 'Somalie', 'Taiwan', 'Yemen', 'Zimbabwe'];

const get = async (url, kind) => {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90000), headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r[kind]();
    } catch (e) { if (attempt === 3) throw new Error(`${url}: ${e.message}`); }
  }
};
// First file of a ZIP archive.
const unzip = (buffer) => {
  const b = Buffer.from(buffer), end = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')), dir = b.readUInt32LE(end + 16);
  const method = b.readUInt16LE(dir + 10), size = b.readUInt32LE(dir + 20), at = b.readUInt32LE(dir + 42);
  const start = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), data = b.subarray(start, start + size);
  return (method ? zlib.inflateRawSync(data) : data).toString('latin1');
};
const worldBank = async (indicator) => {
  const [head, rows] = await get(`https://api.worldbank.org/v2/country/all/indicator/${indicator}?format=json&per_page=20000&date=${YEAR - 2}:${YEAR}`, 'json'), out = {};
  for (const r of rows ?? []) if (r.value != null) (out[r.countryiso3code] ??= {})[r.date] = r.value;
  return [out, head.lastupdated];
};
const AMECO_URL = 'https://ec.europa.eu/economy_finance/db_indicators/ameco/documents/ameco';
const [weoXml, [prices, wbDate], [gdpNow], [gdpFixed], ...books] = await Promise.all([
  get(`https://api.imf.org/external/sdmx/2.1/data/IMF.RES,WEO/.GGXWDG_NGDP+NGDP+PCPIPCH.A?startPeriod=${YEAR - 2}&endPeriod=${YEAR}`, 'text'),
  worldBank('FP.CPI.TOTL.ZG'), worldBank('NY.GDP.MKTP.CN'), worldBank('NY.GDP.MKTP.KN'),
  ...[18, 6].map((n) => get(`${AMECO_URL}${n}.zip`, 'arrayBuffer').then(unzip)),
]);

const weo = {}, actual = {}, updated = [];
for (const [, head, body] of weoXml.matchAll(/<Series([^>]*)>([\s\S]*?)<\/Series>/g)) {
  const c = head.match(/COUNTRY="(\w+)"/)[1], k = head.match(/INDICATOR="(\w+)"/)[1];
  updated.push(Date.parse(head.match(/COUNTRY_UPDATE_DATE="([^"]+)"/)?.[1]) || 0);
  for (const [, y, v] of body.matchAll(/TIME_PERIOD="(\d+)" OBS_VALUE="(-?[\d.eE+-]+)"/g)) ((weo[c] ??= {})[k] ??= {})[y] = +v;
}
// Last year that is a result and not an estimate; "2025/26" counts as 2025. Not given for every country.
for (const [g] of weoXml.matchAll(/<Group [^>]*>/g)) {
  const c = g.match(/COUNTRY="(\w+)"/)?.[1], k = g.match(/INDICATOR="(\w+)"/)?.[1], y = g.match(/LATEST_ACTUAL_ANNUAL_DATA="[^"\d]*(\d{4})/)?.[1];
  if (y) (actual[c] ??= {})[k] = +y;
}
const ameco = {};
for (const book of books) {
  const lines = book.split(/\r?\n/), years = lines[0].split(';');
  for (const l of lines) {
    const a = l.split(';'), [c, ...k] = a[0].split('.');
    if (!/^1\.0\.0\.0\.(UDGG|UVGD)$/.test(k.join('.'))) continue;
    const o = (ameco[c] ??= {})[k.at(-1)] = {};
    years.forEach((y, i) => { if (/^\d{4}$/.test(y) && a[i] && a[i] !== 'NA') o[y] = +a[i] * 1e9; });
  }
}
if (!weo.PER?.GGXWDG_NGDP || !ameco.FRA?.UDGG || !ameco.FRA?.UVGD) throw new Error('The files of the IMF or of AMECO have changed.');

const saved = fs.existsSync(LATEST_FILE) ? JSON.parse(fs.readFileSync(LATEST_FILE, 'utf8')) : {};
const P = YEAR - 1, round = (v, n) => +v.toFixed(n), show = (v, n = 1) => (v == null ? '-' : v.toLocaleString('en', { maximumFractionDigits: n, minimumFractionDigits: n }));
const both = (s) => s?.[P] != null && s?.[YEAR] != null, change = (a, b) => (a && b ? `${show((a / b - 1) * 100)} %` : '-');
const table = [], none = [], flags = [];
for (const [dir, [iso, from]] of Object.entries(SOURCE)) {
  const now = clocks(dir), p = PAGES[dir], w = weo[iso] ?? {}, entry = {};
  if (from === 'imf' && both(w.GGXWDG_NGDP)) {
    const last = actual[iso]?.GGXWDG_NGDP;
    if (last && last < P) none.push(`${dir}: the last real debt figure of the IMF is ${last}, later ones are guesses`);
    else {
      entry.ratio = Object.fromEntries([P, YEAR].map((y) => [y, round(w.GGXWDG_NGDP[y], 3)]));
      if (now.debt && both(w.NGDP)) entry.debt = Object.fromEntries([P, YEAR].map((y) => [y, Math.round(w.GGXWDG_NGDP[y] / 100 * w.NGDP[y])]));
      if (last !== YEAR) entry.estimate = true;
    }
  }
  if (from === 'ameco' && both(ameco[iso]?.UDGG) && both(ameco[iso]?.UVGD)) {
    entry.debt = Object.fromEntries([P, YEAR].map((y) => [y, ameco[iso].UDGG[y]]));
    entry.ratio = Object.fromEntries([P, YEAR].map((y) => [y, round(ameco[iso].UDGG[y] / ameco[iso].UVGD[y] * 100, 3)]));
  }
  if (now.debt && !entry.debt) none.push(`${dir}: debt ${from === 'hand' ? 'to look up' : `of ${YEAR} not found`}`);
  // Prices. Argentina: price of GDP.
  const price = (y) => gdpNow[iso]?.[y] / gdpFixed[iso]?.[y], bank = dir === 'Argentine' ? (price(YEAR) / price(P) - 1) * 100 : prices[iso]?.[YEAR];
  const fund = dir !== 'Argentine' && (actual[iso]?.PCPIPCH ?? P) >= P ? w.PCPIPCH?.[YEAR] : null;
  const order = IMF_PRICES.includes(dir) ? [[fund, 'IMF'], [bank, 'World Bank']] : [[bank, 'World Bank'], [fund, 'IMF']];
  const [inflation, office] = dir === 'Iles-Caimans' ? [] : order.find(([v]) => v != null && !Number.isNaN(v)) ?? [];
  if (inflation != null) entry.inflation = { [YEAR]: round(inflation, 3) };
  else none.push(`${dir}: inflation ${dir === 'Iles-Caimans' ? 'to look up' : 'not found'}`);
  const revised = entry.debt && now.debt?.year === P ? entry.debt[P] / now.debt.value - 1 : 0;
  if (Math.abs(revised) > 0.01) flags.push(`${dir}: the debt of ${P} is ${change(entry.debt[P], now.debt.value)} away from the page (revision, or another GDP)`);
  if (entry.ratio && now.ratio && Math.abs(entry.ratio[YEAR] - now.ratio.at(-1)[1]) > 10) flags.push(`${dir}: debt/GDP moves from ${show(now.ratio.at(-1)[1])} to ${show(entry.ratio[YEAR])} %`);
  if ((entry.debt || entry.ratio) && /20\d\d/.test(p.note ?? '')) flags.push(`${dir}: read its note in clocks.mjs again: "${p.note}"`);
  table.push([dir, from, show(now.ratio?.at(-1)[1]), entry.ratio ? show(entry.ratio[YEAR]) : '-', now.debt ? show(now.debt.rate, 0) : '-', entry.debt ? show((entry.debt[YEAR] - entry.debt[P]) / 31557600, 0) : '-',
    show(now.inflation[1]), inflation == null ? '-' : `${show(inflation)} ${office}`, entry.estimate ? 'estimate' : '']);
  // What was typed by hand stays, unless a newer figure was found.
  if (Object.keys(entry).length) saved[dir] = { ...saved[dir], ...entry };
}

const head = ['Page', 'debt', 'debt/GDP now', `${YEAR}`, 'pace/s now', `${YEAR}`, 'inflation now', `${YEAR}`, ''], wide = head.map((h, i) => Math.max(h.length, ...table.map((r) => r[i].length)));
for (const r of [head, ...table]) console.log(r.map((c, i) => (i > 1 && i < 7 ? c.padStart(wide[i]) : c.padEnd(wide[i]))).join('  ').trimEnd());
console.log(`\nIMF: countries updated up to ${new Date(Math.max(...updated)).toISOString().slice(0, 10)}. World Bank: ${wbDate}. "estimate": the IMF does not call it final yet.`);
console.log(`\nTo check\n${flags.map((f) => `- ${f}`).join('\n') || '- nothing'}`);
console.log(`\nMissing\n${none.map((f) => `- ${f}`).join('\n') || '- nothing'}`);

// Laws, and the debts to look up: the notes of the page name the source.
const plain = (s) => s.replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '$2 <$1>').replace(/<(?!http)[^>]*>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
console.log('\nBy hand: figures and sources of the pages');
for (const [dir, [, from]] of Object.entries(SOURCE)) {
  const p = PAGES[dir], laws = clocks(dir).columns ?? [];
  if (!laws.length && (from !== 'hand' || dir === 'Monaco' || dir === 'Groenland')) continue;
  const notes = [...fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8').replace(/<!--clocks-->[\s\S]*?<!--\/clocks-->/g, '').matchAll(/<li><b>([\s\S]*?)<\/li>/g)].map((m) => plain(m[1]));
  console.log(`\n${dir}`);
  for (const [name, values] of laws) console.log(`  "${name}": ${values.map(([y, v]) => `${y} = ${v}`).join(', ')}`);
  const wanted = notes.filter((n) => (p.laws && /^(Lois|Règlements|D[ée]crets|Arrêtés|Ordonnances|Textes|Pages)/.test(n) && !/pas de graphique/.test(n)) || (from === 'hand' && dir !== 'Monaco' && /^Dette/.test(n)));
  for (const n of wanted) console.log(`  ${n}`);
}
if (WRITE) {
  fs.writeFileSync(LATEST_FILE, `${JSON.stringify(Object.fromEntries(Object.entries(saved).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1)}\n`);
  console.log(`\n${path.relative(ROOT, LATEST_FILE)} written`);
}
