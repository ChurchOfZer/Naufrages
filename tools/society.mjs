// Immigration, crime and pay of all pages: reads the downloaded files and writes tools/society.json, used by panels.mjs and clocks.mjs.
//
//   node tools/society.mjs <folder with the files>
//
// Files to download into that folder first:
//   wb_pop.json, wb_netm.json   World Bank, SP.POP.TOTL and SM.POP.NETM (UN Population Division), format=json&per_page=20000
//   wpp_twn.json                UN World Population Prospects 2024, Taiwan: { solde: net migration, pop: population }, by year
//   wb_pcap.json                World Bank, NY.GDP.PCAP.CN, used to reject impossible salaries
//   owid_stock.csv              Our World in Data, share of the population born abroad (UN)
//   oecd_tot.csv                OECD DSD_MIG@DF_MIG, inflows B11, all nationalities: country,citizenship,birth,year,number
//   ec_imm.tsv                  Eurostat migr_imm8, age reached, total
//   owid_unodc.csv              Our World in Data, homicide rate (UNODC); wb_hom.json: World Bank VC.IHR.PSRC.P5
//   vio2.csv, pro2.csv          UNODC data portal, violent offences, property offences (counts)
//   ec_crim.tsv, ec_hist.tsv    Eurostat crim_off_cat and crim_hom_soff / total recorded crime 1950-2000
//   ilo_o.csv                   ILOSTAT, average monthly earnings, public administration (EAR_EMTA_SEX_ECO_NB, ISIC O or L)
//   ec_rem.tsv                  Eurostat prc_rem_nr, net pay of national civil servants in central administration
//   ipu_sal.json                IPU Parline, basic salary of members, by chamber
//   wpsal.txt                   Wikipedia, "List of salaries of heads of state and government", one line per country, tab separated
//   qc1.json, qc2.json, qc3.json Statistics Canada, tables 17-10-0008, 35-10-0177 and 35-10-0068, Québec
//   wbc.json                    World Bank, list of countries
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE } from './countries.mjs';
import { CODE } from './currency.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url)), IN = process.argv[2];
if (!IN) throw new Error('usage: node tools/society.mjs <folder>');
const read = (f) => fs.readFileSync(path.join(IN, f), 'utf8').replace(/^\uFEFF/, ''), json = (f) => JSON.parse(read(f));
const rows = (text) => text.split(/\r?\n/).filter(Boolean).map((l) => { const o = []; l.replace(/("(?:[^"]|"")*"|[^,]*)(,|$)/g, (_, v, e, i) => { if (i < l.length || e) o.push(v.replace(/^"|"$/g, '').replace(/""/g, '"')); return ''; }); return o; });
const FIRST = 1974, LAST = 2025;
const put = (o, iso, y, v) => { if (y >= FIRST && y <= LAST && v != null && v !== '' && Number.isFinite(+v)) (o[iso] ??= {})[y] = +v; };
const RATES = new Function(`return ${fs.readFileSync(path.join(DIR, '../devises.js'), 'utf8').match(/\/\*cours\*\/([\s\S]*?)\/\*fin\*\//)[1]}`)();

const wb = (f) => { const o = {}; for (const r of json(f)[1]) put(o, r.countryiso3code, +r.date, r.value); return o; };
const POP = wb('wb_pop.json'), NET = wb('wb_netm.json'), PCAP = wb('wb_pcap.json');
// The World Bank counts Palestine in dollars, and its wages are in shekels: about 3.6 for a dollar, enough to reject impossible salaries.
for (const y in PCAP.PSE) PCAP.PSE[y] *= 3.6;
// Taiwan is not in the figures of the World Bank: taken from the same UN tables (World Population Prospects 2024).
{ const t = json('wpp_twn.json'); NET.TWN = t.solde; POP.TWN = t.pop; }
// Surveys made before three zeros were removed: [first year already in the new currency].
const ZEROS = { SLE: 2022, STP: 2018 };
const ISO2 = {}, NAME = {};
for (const c of json('wbc.json')[1]) { ISO2[c.iso2Code] = c.id; NAME[c.name] = c.id; }
Object.assign(ISO2, { EL: 'GRC', UK: 'GBR' });

// ---- Immigration
const STOCK = {}, FLOW = {}, FROM = {};
for (const [, iso, y, v] of rows(read('owid_stock.csv')).slice(1)) put(STOCK, iso, +y, v);
for (const [iso, , , y, v] of rows(read('oecd_tot.csv'))) { put(FLOW, iso, +y, v); FROM[iso] = 'OCDE'; }
const tsv = (f) => { const [h, ...r] = read(f).split(/\r?\n/).filter(Boolean).map((l) => l.split('\t')); const y = h.slice(1).map((v) => +v); return r.map(([k, ...v]) => [k.split(','), y.map((t, i) => [t, v[i] && !v[i].startsWith(':') ? parseFloat(v[i]) : null])]); };
const EUROSTAT = {};
for (const [k, v] of tsv('ec_imm.tsv')) if (k[1] === 'COMPLET' && k[2] === 'TOTAL' && k[4] === 'T' && ISO2[k[5]]) for (const [y, n] of v) put(EUROSTAT, ISO2[k[5]], y, n);
// OECD counts foreigners only, Eurostat everybody, returning citizens included: never mixed. The longer series wins.
for (const iso in EUROSTAT) if (Object.keys(EUROSTAT[iso]).length > Object.keys(FLOW[iso] ?? {}).length + 4) { FLOW[iso] = EUROSTAT[iso]; FROM[iso] = 'Eurostat'; }

// ---- Crime, per 100,000 people
const ALIAS = { 'Bolivia (Plurinational State of)': 'BOL', 'Cabo Verde': 'CPV', 'Côte d’Ivoire': 'CIV', Egypt: 'EGY', 'Iraq (Central Iraq)': '', 'Kosovo under UNSCR 1244': 'XKX', 'Netherlands (Kingdom of the)': 'NLD', 'Republic of Korea': 'KOR',
  'Republic of Moldova': 'MDA', Slovakia: 'SVK', Türkiye: 'TUR', 'United Republic of Tanzania': 'TZA', 'United States of America': 'USA', 'Venezuela (Bolivarian Republic of)': 'VEN', Yemen: 'YEM', 'Sao Tome and Principe': 'STP', 'United Kingdom (England and Wales)': 'E&W', 'Brunei Darussalam': 'BRN', Kyrgyzstan: 'KGZ', 'State of Palestine': 'PSE', 'Syrian Arab Republic': 'SYR', Myanmar: 'MMR', 'Timor-Leste': 'TLS', Bahamas: 'BHS', 'Micronesia (Federated States of)': 'FSM', 'Saint Kitts and Nevis': 'KNA', 'Saint Lucia': 'LCA', 'Saint Vincent and the Grenadines': 'VCT' };
const EW = (y) => ({ 1974: 49.2 }[y] ?? 49.2 + (y > 1985 ? (y - 1985) * 0.21 : 0) + (y > 2005 ? (y - 2005) * 0.2 : 0)) * 1e6; // England and Wales, within 2 % of the ONS estimates
const HOM = {}, OFF = {}, unknown = new Set();
for (const [, iso, y, v] of rows(read('owid_unodc.csv')).slice(1)) if (iso) put(HOM, iso, +y, v);
const more = wb('wb_hom.json');
for (const iso in more) if (!HOM[iso]) HOM[iso] = more[iso];
const KIND = { 'Serious assault': 'coups', Robbery: 'volv', Theft: 'vols', Burglary: 'camb', 'Theft: of a motorized vehicle': 'auto' };
for (const [file, skip] of [['vio2.csv', 4], ['pro2.csv', 3]]) {
  const [h, ...r] = rows(read(file));
  for (const l of r) {
    const k = KIND[l[1]], iso = ALIAS[l[0]] ?? NAME[l[0]] ?? NAME[l[0].replace(' (Kingdom of the)', '')];
    if (!k || (skip === 4 && l[2] !== 'Total') || !l.includes('Counts')) continue;
    if (iso == null) { unknown.add(l[0]); continue; }
    h.forEach((y, i) => { const p = iso === 'E&W' ? EW(+y) : POP[iso]?.[y]; if (i >= skip && l[i] && p) put(OFF[k] ??= {}, iso === 'E&W' ? 'GBR' : iso, +y, +l[i] / p * 1e5); });
  }
}
// Eurostat, already per 100,000, where the UN has fewer years.
const ICCS = { ICCS020111: 'coups', ICCS0401: 'volv', ICCS0502: 'vols', ICCS0501: 'camb', ICCS05021: 'auto' };
for (const [k, v] of tsv('ec_crim.tsv')) {
  const kind = ICCS[k[1]], iso = ISO2[k[3]];
  if (!kind || k[2] !== 'P_HTHAB' || !iso || iso === 'GBR') continue;
  const o = {}; for (const [y, n] of v) put(o, iso, y, n);
  if (Object.keys(o[iso] ?? {}).length > Object.keys(OFF[kind]?.[iso] ?? {}).length) (OFF[kind] ??= {})[iso] = o[iso];
}
const ALL = {};
for (const [k, v] of tsv('ec_hist.tsv')) if (k[1] === 'NR' && ISO2[k[2]]) for (const [y, n] of v) if (POP[ISO2[k[2]]]?.[y] && n) put(ALL, ISO2[k[2]], y, n / POP[ISO2[k[2]]][y] * 1e5);

// ---- Pay, amounts per year in the currency of the page
const convert = (v, y, from, to, dir) => {
  if (from === to) return v;
  const rate = (c) => (c === 'EUR' && RATES.e[dir]?.[y - FIRST] && to === 'EUR' ? RATES.e[dir][y - FIRST] : RATES.m[c]?.[6][y - FIRST]);
  return rate(from) && rate(to) ? v / rate(from) * rate(to) : null;
};
// The page of Liberia is in US dollars, as its budget is; the survey gives Liberian dollars and is left out.
// ILO: the surveys of these countries are given in euros, not in the national currency.
const IN_EUROS = new Set(['CZE', 'DNK', 'HUN', 'ISL', 'NOR', 'POL', 'ROU', 'SWE', 'SRB', 'BGR', 'HRV', 'MKD']);
const ILO = {};
for (const r of rows(read('ilo_o.csv')).slice(1)) if (+r[5] >= FIRST) (ILO[r[0]] ??= []).push([+r[5], +r[6], r[1].slice(0, 2)]);
const NETPAY = {};
for (const [k, v] of tsv('ec_rem.tsv')) if (k[3] === 'NAC' && ISO2[k[4]]) for (const [y, n] of tsvHalf(v)) put(NETPAY, ISO2[k[4]], y, n * 12);
function tsvHalf(v) { return v; }
const NATIONAL = { LEI: 'RON', CFA: 'XOF', XAF: 'XOF', RYS: 'YER', VAT: null, YEM: 'YER', ZWD: null, VEF: null, SLL: null, STD: null, KFM: 'KMF', KMF: 'KMF', MWZ: 'MWK', MRO: null };
/** Drops isolated values, more than 2.2 times away from the middle of their neighbours: typing errors of the source. */
const clean = (o) => { const e = Object.entries(o); return Object.fromEntries(e.filter(([, v], i) => { const near = e.slice(Math.max(0, i - 2), i + 3).filter((_, j, a) => e.indexOf(a[j]) !== i).map((x) => x[1]).sort((a, b) => a - b); if (near.length < 3) return true; const m = near[near.length >> 1]; return v < m * 2.2 && v > m / 2.2; })); };
/** A sudden change of 3 times or more is a change of definition: keeps the last stretch, or the longest if that one is short. */
const same = (o) => {
  if (!o) return o;
  const parts = [[]], e = Object.entries(clean(o));
  e.forEach(([y, v], i) => { const p = e[i - 1]?.[1]; if (i && Math.max(v, p) > 8 && (v > p * 3 || v < p / 3)) parts.push([]); parts.at(-1).push([y, v]); });
  const last = parts.at(-1), best = last.length >= 5 ? last : parts.reduce((a, b) => (b.length > a.length ? b : a));
  return best.length > 1 ? Object.fromEntries(best) : undefined;
};
const HAND = {};
{
  let list, name;
  for (const [i, raw] of fs.readFileSync(path.join(DIR, 'pay.txt'), 'utf8').split(/\r?\n/).entries()) {
    const l = raw.trim(), head = l.match(/^\[(.+)\]$/);
    if (!l || l.startsWith('#')) continue;
    if (head) { list = HAND[head[1]] = []; if (!SOURCE[head[1]]) throw new Error(`pay.txt:${i + 1}: no such page`); continue; }
    const p = l.split('|').map((s) => s.trim()), o = {};
    if (p.length !== 3) throw new Error(`pay.txt:${i + 1}: three parts expected`);
    for (const s of p[2].split(';')) { const m = s.trim().match(/^(\d{4})(?:-(\d{4}))? (\d+)$/); if (!m) throw new Error(`pay.txt:${i + 1}: "${s}"`); for (let y = +m[1]; y <= +(m[2] ?? m[1]); y++) o[y] = +m[3]; }
    list.push([p[0], p[1], o]);
  }
}
const LEADERS = {};
{
  const W = { Germany: 'DEU', 'Kingdom of Denmark': 'DNK', 'Congo, Democratic Republic of the': 'COD', 'Republic of Congo': 'COG', 'Ivory Coast': 'CIV', 'Cape Verde': 'CPV', 'Czech Republic': 'CZE', Egypt: 'EGY', 'Gambia, The': 'GMB', Iran: 'IRN', Laos: 'LAO', Russia: 'RUS', Slovakia: 'SVK', 'South Korea': 'KOR',
    'São Tomé and Príncipe': 'STP', Taiwan: 'TWN', Turkey: 'TUR', Venezuela: 'VEN', Vietnam: 'VNM', Yemen: 'YEM', Kosovo: 'XKX', Brunei: 'BRN', Burma: 'MMR', Myanmar: 'MMR', Kyrgyzstan: 'KGZ', Palestine: 'PSE', Syria: 'SYR', 'East Timor': 'TLS', 'Timor-Leste': 'TLS', 'Bahamas, The': 'BHS', Bahamas: 'BHS', 'The Bahamas': 'BHS', 'Federated States of Micronesia': 'FSM', Micronesia: 'FSM', 'Saint Kitts and Nevis': 'KNA', 'Saint Lucia': 'LCA', 'Saint Vincent and the Grenadines': 'VCT' };
  for (const l of read('wpsal.txt').split('\n')) {
    const [n, a, b] = l.split('\t').map((s) => s.trim()), iso = W[n] ?? NAME[n];
    if (!iso || LEADERS[iso]) continue;
    const pick = (s) => { const m = s?.match(/^(?:~?US\$)?\s?([\d,]+)(?:\.\d+)? ?(USD)?(?: \((.*?)\))?/), kind = s?.match(/\((.*?)\)/)?.[1] ?? ''; return m && (m[2] || /US\$/.test(s)) && !/King|Emir|Sultan|Prince|Grand Duke|privy|royal|Governor|Vice|Deputy|Ministers|Agong|Emperor|Leader/i.test(s) ? [+m[1].replaceAll(',', ''), kind] : null; };
    const e = [pick(a), pick(b)];
    if (e[0]?.[0] || e[1]?.[0]) LEADERS[iso] = e.map((x) => (x?.[0] ? x[0] : null));
  }
}
const IPU = json('ipu_sal.json');

const out = {}, report = [];
const round = (o, d) => Object.fromEntries(Object.entries(o).map(([y, v]) => [y, +(+v).toFixed(d)]));
const add = (t, k, o, d) => { if (o && Object.keys(o).length) t[k] = round(o, d); };
for (const [dir, [iso]] of Object.entries(SOURCE)) {
  const t = out[dir] = {}, cur = CODE[dir];
  add(t, 'entrees', FLOW[iso], 0); if (t.entrees) t.src = FROM[iso];
  add(t, 'solde', NET[iso], 0); add(t, 'etrangers', STOCK[iso], 2); add(t, 'homicides', HOM[iso], 2);
  for (const k of ['coups', 'volv', 'vols', 'camb', 'auto']) add(t, k, same(OFF[k]?.[iso]), 1);
  add(t, 'delits', ALL[iso], 0); add(t, 'pop', POP[iso], 0);
  // pay
  const pay = [...(HAND[dir] ?? [])], has = (re) => pay.some((p) => re.test(p[0]));
  const two = Object.keys(ISO2).find((k) => ISO2[k] === iso && !['EL', 'UK'].includes(k));
  const cap = (y) => PCAP[iso]?.[Math.min(y, Math.max(...Object.keys(PCAP[iso] ?? { 0: 0 }).map(Number)))];
  const sane = (o, lo, hi, what) => Object.fromEntries(Object.entries(o).filter(([y, v]) => { const g = cap(+y); if (!g) return true; const ok = v / g >= lo && v / g <= hi; if (!ok) report.push(`${dir} ${what} ${y}: ${Math.round(v)} = ${(v / g).toFixed(2)} GDP per head`); return ok; }));
  const chamber = (kind) => {
    const o = {};
    for (const n of ['01', '02', '03', '04', '05']) for (const [from, , v, c] of IPU[`${two}-${kind}${n}`]?.basic_salary ?? []) {
      const y = +String(from).slice(0, 4), code = c == null || c in NATIONAL ? (c == null ? cur : NATIONAL[c]) : c;
      if (!(v > 0) || !(y >= FIRST && y <= LAST) || !code) continue;
      const x = convert(v, y, code, cur, dir);
      if (x) o[y] = Math.max(x, 0);
    }
    return sane(clean(o), 0.3, 100, kind); // Madagascar: over 100, probably given in old francs (a fifth of an ariary)
  };
  const single = !Object.keys(chamber('UC')).length;
  if (!has(/^(Députés|Représentants)/) && iso !== 'QUE') { const o = chamber('LC'); if (Object.keys(o).length) pay.push([single ? 'Députés' : 'Députés', 'Union interparlementaire, indemnité de base', o]); }
  if (!has(/^Sénateurs/) && iso !== 'QUE') { const o = chamber('UC'); if (Object.keys(o).length) pay.push(['Sénateurs', 'Union interparlementaire, indemnité de base', o]); }
  const w = {};
  if (iso !== 'CHE' && iso !== 'LBR') for (const [y, v, kind] of ILO[iso] ?? []) { const x = IN_EUROS.has(iso) && kind[0] === 'B' ? convert(v * 12, y, 'EUR', cur, dir) : v * 12 / (y < ZEROS[iso] ? 1000 : 1); if (x) w[y] = x; }
  let staff = sane(clean(w), 0.25, 7.5, 'fonctionnaires'), src = 'OIT, salaire moyen dans l’administration publique, brut ou net selon les pays';
  if (NETPAY[iso] && Object.keys(staff).length < 3) { staff = {}; for (const [y, v] of Object.entries(NETPAY[iso])) staff[y] = v; src = 'Eurostat, rémunération nette moyenne dans l’administration centrale'; }
  if (Object.keys(staff).length) pay.push(['Fonctionnaires (moyenne)', src, staff]);
  if (pay.length) t.paie = pay.map(([n, s, o]) => [n, s, round(o, 0)]);
  if (LEADERS[iso] && !HAND[dir]) t.chefs = LEADERS[iso];
}
// Québec: Statistics Canada
{
  const sc = (f, c) => { const p = json(f).map((r) => r.object).find((r) => r.coordinate.startsWith(`${c}.0`) || r.coordinate === c); if (!p) throw new Error(`${f}: ${c}`); return Object.fromEntries(p.vectorDataPoint.filter((d) => d.value != null).map((d) => [+d.refPer.slice(0, 4), d.value])); };
  const q = out.Quebec, keep = (o) => Object.fromEntries(Object.entries(o).filter(([y]) => y >= FIRST && y <= LAST));
  const inn = sc('qc1.json', '6.3'), em = sc('qc1.json', '6.13'), np = sc('qc1.json', '6.12'), a = sc('qc2.json', '9.72.2'), b = sc('qc2.json', '9.76.2'), c = sc('qc2.json', '9.22.2'), d = sc('qc2.json', '9.23.2');
  q.entrees = keep(inn); q.src = 'Statistique Canada';
  q.solde = keep(Object.fromEntries(Object.keys(inn).filter((y) => em[y] != null && np[y] != null).map((y) => [y, inn[y] - em[y] + np[y]])));
  q.homicides = keep(sc('qc3.json', '6.2'));
  q.coups = round(Object.fromEntries(Object.keys(c).map((y) => [y, c[y] + d[y]])), 1);
  q.volv = round(sc('qc2.json', '9.35.2'), 1); q.camb = round(sc('qc2.json', '9.65.2'), 1); q.auto = round(sc('qc2.json', '9.69.2'), 1);
  q.vols = round(Object.fromEntries(Object.keys(a).map((y) => [y, a[y] + b[y] + q.auto[y]])), 1);
}
fs.writeFileSync(path.join(DIR, 'society.json'), `{\n${Object.entries(out).map(([d, t]) => `${JSON.stringify(d)}: ${JSON.stringify(t)}`).join(',\n')}\n}\n`);
const n = (k) => Object.values(out).filter((t) => t[k]).length;
console.log(['entrees', 'solde', 'etrangers', 'homicides', 'coups', 'volv', 'vols', 'camb', 'auto', 'delits', 'paie', 'chefs', 'pop'].map((k) => `${k} ${n(k)}`).join(', '));
console.log(`Rejected salaries:\n${report.join('\n')}\nUnknown names: ${[...unknown].join('; ')}`);
