// Downloads the figures behind the charts on taxes, unemployment, army, police and aid, and writes them to tools/figures.json.
//
//   node tools/figures.mjs                 downloads everything (about a minute) and lists what is missing
//   node tools/figures.mjs --cache <dir>   keeps the downloaded files in <dir> and uses them again
//
// Then run panels.mjs (charts and notes of the pages) and master.mjs (tiles and sorting). Shares are in % of GDP, staff in thousands.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCE } from './countries.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'figures.json');
const FIRST = 1974, LAST = new Date().getFullYear() - 1, at = process.argv.indexOf('--cache'), CACHE = at > 0 ? process.argv[at + 1] : null;
if (CACHE) fs.mkdirSync(CACHE, { recursive: true });

// Typed by hand: [first year, values...], with the source.
const HAND = {
  // GDP of Cuba in billions of dollars at the rates really applied (CEPAL); the World Bank stops in 2020.
  cubaDollars: [2021, 19.772, 19.796, 19.082, 19.031, 21.458],
  // Home Office, Police workforce England and Wales, table H3 (full-time equivalents on 31 March). Scotland and Northern Ireland: UNODC.
  englandWales: [2003, 132509, 138468, 141059, 141523, 141893, 141157, 143769, 143734, 139110, 134100, 129584, 127909, 127192, 124066, 123142, 122405, 123189, 129110, 135301, 140228, 147434, 147745, 146442],
  // Ministry of Finance of Taiwan, Analysis of Tax Revenue Collection, 2024 and 2025 editions: taxes and social contributions.
  taiwan: [2023, 20.5, 20.3],
};
// The GDP of South Africa was raised in October 2026, from 2018 onwards. The World Bank follows; SIPRI and the IMF still divide by the former one.
const REBASED = ['ZAF'];
// Counts of police officers that do not measure the same thing as the others: [first year, last year] to leave out.
const NOT_POLICE = { RWA: [2003, 2100], HUN: [2003, 2013], DZA: [2016, 2100] };
// Two outliers of the series on armed forces: reservists of Switzerland, and zeros for Libya where the figure is missing.
const NOT_FORCES = { CHE: [2005], LBY: [2014, 2015, 2016, 2017, 2018, 2019, 2020] };

const get = async (name, url, options) => {
  const file = CACHE && path.join(CACHE, name);
  if (file && fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(150000), ...options, headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en', ...options?.headers } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const text = await r.text();
      if (file) fs.writeFileSync(file, text);
      return text;
    } catch (e) { if (attempt === 4) throw new Error(`${url}: ${e.message}`); await new Promise((go) => setTimeout(go, attempt * 3000)); }
  }
};
// Kosovo has no ISO code: each source has its own.
const ALIAS = { KOS: 'XKX', XKV: 'XKX', OWID_KOS: 'XKX', WBG: 'PSE' };
const put = (o, c, k, y, v) => { c = ALIAS[c] ?? c; if (Number.isFinite(v) && y >= FIRST && y <= LAST) ((o[c] ??= {})[k] ??= {})[y] = v; };
const worldBank = async (code) => {
  const out = {}, [head, rows] = JSON.parse(await get(`wb_${code}.json`, `https://api.worldbank.org/v2/country/all/indicator/${code}?format=json&per_page=20000&date=${FIRST}:${LAST}`));
  if (head.pages > 1) throw new Error(`${code}: more than one page`);
  for (const r of rows) if (r.value != null) (out[r.countryiso3code] ??= {})[r.date] = r.value;
  return out;
};
/** SDMX files of the IMF: calls f(attributes, [[year, value]...]) for each series. */
const series = (xml, f) => {
  for (const [, head, body] of xml.matchAll(/<Series ([^>]*[^/])>([\s\S]*?)<\/Series>/g)) {
    const points = [];
    for (const [, o] of body.matchAll(/<Obs ([^>]*)/g)) { const y = o.match(/TIME_PERIOD="(\d{4})"/), v = o.match(/OBS_VALUE="(-?[\d.eE+-]+)"/); if (y && v) points.push([+y[1], +v[1]]); }
    f(Object.fromEntries([...head.matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]])), points);
  }
};
const table = (csv) => {
  const rows = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/).map((l) => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map((m) => m[2] ?? m[1])), head = rows.shift();
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
};
const EU = { AUT: 'AT', BEL: 'BE', BGR: 'BG', HRV: 'HR', CZE: 'CZ', DNK: 'DK', EST: 'EE', FIN: 'FI', FRA: 'FR', DEU: 'DE', GRC: 'EL', HUN: 'HU', IRL: 'IE', ITA: 'IT', LTU: 'LT', LUX: 'LU', NLD: 'NL', POL: 'PL', PRT: 'PT', ROU: 'RO', SVN: 'SI', ESP: 'ES', SWE: 'SE',
  ISL: 'IS', LIE: 'LI', NOR: 'NO', CHE: 'CH', MNE: 'ME', ALB: 'AL', BIH: 'BA', TUR: 'TR', SVK: 'SK', LVA: 'LV', CYP: 'CY', MLT: 'MT', SRB: 'RS', MKD: 'MK', XKX: 'XK' };
const eurostat = (tsv) => {
  const rows = tsv.trim().split(/\r?\n/).map((l) => l.split('\t')), years = rows[0].slice(1).map(Number), out = {};
  for (const r of rows.slice(1)) out[r[0].split(',').at(-1)] = Object.fromEntries(years.map((y, i) => [y, parseFloat(r[i + 1])]).filter(([, v]) => !Number.isNaN(v)));
  return out;
};
const statcan = (list) => get(`statcan_${list.map((q) => q.join('-')).join('_')}.json`, 'https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(list.map(([productId, c]) => ({ productId, coordinate: `${c}${'.0'.repeat(10 - c.split('.').length)}`, latestN: 60 }))) })
  // The answers come back in any order.
  .then((t) => { const all = JSON.parse(t).map((r) => r.object); return list.map(([id, c]) => all.find((o) => o.productId === id && o.coordinate.startsWith(`${c}.0`))); })
  .then((all) => all.map((o) => Object.fromEntries((o.vectorDataPoint ?? []).filter((p) => p.value != null).map((p) => [p.refPer.slice(0, 4), p.value * 10 ** p.scalarFactorCode]))));

const IMF = 'https://api.imf.org/external/sdmx/2.1/data', OECD = 'https://sdmx.oecd.org/public/rest/data', EC = 'https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data', ALL = 'dimensionAtObservation=AllDimensions&format=csvfile';
const [ilo, national, forces, people, dollars, localArmy, localGdp, revenue, sipri, weo, cofog, world, dac1, dac2a, order, esPolice, esOfficers, unodc, bea, [quebecJobless, quebecOfficers, quebecPolice, canadaOfficers, quebecPeople]] = await Promise.all([
  worldBank('SL.UEM.TOTL.ZS'), worldBank('SL.UEM.TOTL.NE.ZS'), worldBank('MS.MIL.TOTL.P1'), worldBank('SP.POP.TOTL'), worldBank('NY.GDP.MKTP.CD'), worldBank('MS.MIL.XPND.CN'), worldBank('NY.GDP.MKTP.CN'),
  get('rsglobal.csv', `${OECD}/OECD.CTP.TPS,DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,/PAK+SOM.TAX_REV.S13._T._T.PT_B1GQ.A?startPeriod=${FIRST}&${ALL}`),
  get('sipri.csv', 'https://ourworldindata.org/grapher/military-spending-as-a-share-of-gdp-sipri.csv?csvType=full&useColumnShortNames=true'),
  get('weo.xml', `${IMF}/IMF.RES,WEO/.LUR+NGDPD+NGDP.A?startPeriod=${FIRST}`),
  get('cofog.xml', `${IMF}/IMF.STA,GFS_COFOG/.S13+S1311+S1311B+S13112+S1314.G2MF.GF0310_T+GF03_T.POGDP_PT.A?startPeriod=${FIRST}`),
  get('world.xml', `${IMF}/IMF.FAD,WORLD/.G11_POGDP_PT_R+G121_POGDP_PT_R+G1_POGDP_PT_R+NONTAXRES_POGDP_PT_R+G111_EXIND_POGDP_PT_R..A?startPeriod=${FIRST}`),
  get('dac1.csv', `${OECD}/OECD.DCD.FSD,DSD_DAC1@DF_DAC1,/..1010..1140.USD.V?startPeriod=${FIRST}&${ALL}`),
  get('dac2a.csv', `${OECD}/OECD.DCD.FSD,DSD_DAC2@DF_DAC2A,/ALLD..206.USD.V?startPeriod=${FIRST}&${ALL}`),
  get('table11.csv', `${OECD}/OECD.SDD.NAD,DSD_NASEC10@DF_TABLE11,/A.KOR+USA+CHL+COL+CRI+AUS+JPN.S13...OTE..GF0301+GF03.....?startPeriod=${FIRST}&${ALL}`),
  get('es_police.tsv', `${EC}/gov_10a_exp/A.MIO_NAC.S13.GF0301.TE.?format=TSV`), get('es_officers.tsv', `${EC}/crim_just_job/A.OC5412.T.NR.?format=TSV`),
  get('unodc.csv', `https://data.unodc.org/datareport/cjs-personnel?submitted=1&unitofmeasurement%5B0%5D=Counts&year_start=2003&year_end=${LAST}&limit=25&download=csv`),
  get('bea.txt', 'https://apps.bea.gov/national/Release/TXT/NipaDataA.txt'),
  statcan([[14100327, '6.8.1.1'], [35100076, '6.2'], [35100076, '6.8'], [35100076, '1.2'], [17100005, '6.1.1']]),
]);

const raw = {};
for (const r of table(sipri)) put(raw, r.code, 'army', +r.year, parseFloat(Object.entries(r).find(([k]) => !['entity', 'code', 'year', 'owid_region'].includes(k))[1]));
const actual = {};
for (const [g] of weo.matchAll(/<Group [^>]*>/g)) {
  const c = g.match(/COUNTRY="(\w+)"/)?.[1], y = g.match(/LATEST_ACTUAL_ANNUAL_DATA="[^"\d]*(\d{4})/)?.[1];
  if (y && /INDICATOR="LUR"/.test(g)) actual[c] = +y;
}
series(weo, (a, p) => { for (const [y, v] of p) put(raw, a.COUNTRY, a.INDICATOR, y, v); });
series(cofog, (a, p) => { for (const [y, v] of p) if (v > 0) put(raw, a.COUNTRY, `${a.INDICATOR === 'GF0310_T' ? 'police' : 'order'} ${a.SECTOR}`, y, v); }); // zero: not reported
series(world, (a, p) => { for (const [y, v] of p) put(raw, a.COUNTRY, a.INDICATOR.replace('_POGDP_PT_R', ''), y, v); });
for (const r of table(dac1)) put(raw, r.DONOR, 'given', +r.TIME_PERIOD, r.OBS_VALUE === '' ? NaN : +r.OBS_VALUE);
for (const r of table(dac2a)) put(raw, r.RECIPIENT, 'received', +r.TIME_PERIOD, r.OBS_VALUE === '' ? NaN : +r.OBS_VALUE);
// More complete than the IMF: member states of Somalia, provinces and oil levy of Pakistan, whose fiscal year ends in June of the next year.
for (const r of table(revenue)) if (r.OBS_VALUE !== '') put(raw, r.REF_AREA, 'oecd taxes', +r.TIME_PERIOD + (r.REF_AREA === 'PAK' ? 1 : 0), +r.OBS_VALUE);
for (const r of table(order)) if (+r.OBS_VALUE > 0) put(raw, r.REF_AREA, r.EXPENDITURE === 'GF0301' ? 'oecd police' : 'oecd order', +r.TIME_PERIOD, +r.OBS_VALUE * 10 ** r.UNIT_MULT);
const NAMES = { 'Bolivia (Plurinational State of)': 'BOL', 'Republic of Korea': 'KOR', 'Russian Federation': 'RUS', 'Türkiye': 'TUR', 'Netherlands (Kingdom of the)': 'NLD', 'Iraq (Central Iraq)': 'IRQ', 'United States of America': 'USA', Belarus: 'BLR',
  'Viet Nam': 'VNM', 'Venezuela (Bolivarian Republic of)': 'VEN', 'Iran (Islamic Republic of)': 'IRN', "Lao People's Democratic Republic": 'LAO', Egypt: 'EGY', Yemen: 'YEM', Somalia: 'SOM', 'Cayman Islands': 'CYM', China: 'CHN', Slovakia: 'SVK', 'Republic of Moldova': 'MDA', 'Kosovo under UNSCR 1244': 'XKX', 'United Republic of Tanzania': 'TZA', 'Côte d’Ivoire': 'CIV', 'Brunei Darussalam': 'BRN', Kyrgyzstan: 'KGZ', 'State of Palestine': 'PSE', 'Syrian Arab Republic': 'SYR', Myanmar: 'MMR', 'Timor-Leste': 'TLS', Bahamas: 'BHS', 'Micronesia (Federated States of)': 'FSM', 'Saint Kitts and Nevis': 'KNA', 'Saint Lucia': 'LCA', 'Saint Vincent and the Grenadines': 'VCT' };
const english = Object.fromEntries(JSON.parse(await get('wb_countries.json', 'https://api.worldbank.org/v2/country?format=json&per_page=400'))[1].map((c) => [c.name, c.id]));
const unknown = new Set(), pieces = {};
for (const r of table(unodc)) {
  if (r.Category !== 'Police personel' || r.Sex !== 'Total') continue;
  const uk = r.Country.match(/^United Kingdom \((Scotland|Northern Ireland)\)/)?.[1], iso = NAMES[r.Country] ?? english[r.Country];
  if (!uk && !iso) unknown.add(r.Country);
  for (const [y, v] of Object.entries(r)) if (/^\d{4}$/.test(y) && +v > 0) { if (uk) (pieces[uk] ??= {})[y] = +v; else if (iso) put(raw, iso, 'officers', +y, +v / 1000); }
}
const wanted = new Set(Object.values(SOURCE).map(([iso]) => iso));
const officers = eurostat(esOfficers);
for (const [iso, two] of Object.entries(EU)) for (const [y, v] of Object.entries(officers[two] ?? {})) if (raw[iso]?.officers?.[y] == null) put(raw, iso, 'officers', +y, v / 1000);
HAND.englandWales.slice(1).forEach((v, i) => { const y = HAND.englandWales[0] + i, s = pieces.Scotland[y], n = pieces['Northern Ireland'][y]; if (s && n) put(raw, 'GBR', 'officers', y, (v + s + n) / 1000); });
HAND.taiwan.slice(1).forEach((v, i) => put(raw, 'TWN', 'taxes', HAND.taiwan[0] + i, v));
for (const [y, v] of Object.entries(canadaOfficers)) put(raw, 'CAN', 'officers', +y, v / 1000);
for (const [y, v] of Object.entries(quebecOfficers)) put(raw, 'QUE', 'officers', +y, v / 1000);
for (const [y, v] of Object.entries(quebecPolice)) put(raw, 'QUE', 'police amount', +y, v / 1e9);
for (const [y, v] of Object.entries(quebecJobless)) put(raw, 'QUE', 'jobless', +y, v);
for (const [, y, v] of bea.matchAll(/^W580RC,(\d{4}),"([\d,]+)"/gm)) put(raw, 'USA', 'police amount', +y, +v.replace(/,/g, '') / 1e3);
for (const [iso, [from, to]] of Object.entries(NOT_POLICE)) for (const y of Object.keys(raw[iso].officers)) if (y >= from && y <= to) delete raw[iso].officers[y];

const size = (o) => Object.keys(o ?? {}).length, newest = (o) => +(Object.keys(o ?? {}).at(-1) ?? 0);
// Rounded, in order, and without the years that no page shows.
const clean = (o, digits = 4) => { const e = Object.entries(o ?? {}).filter(([y, v]) => y >= FIRST && y <= LAST && Number.isFinite(v)); return e.length ? Object.fromEntries(e.map(([y, v]) => [y, +v.toPrecision(digits)])) : undefined; };
const share = (amounts, gdp, factor = 100) => Object.fromEntries(Object.entries(amounts ?? {}).filter(([y]) => gdp?.[y]).map(([y, v]) => [y, v / gdp[y] * factor]));
const es = eurostat(esPolice), out = {};
for (const [dir, [iso]] of Object.entries(SOURCE)) {
  const r = raw[iso] ?? {}, f = out[dir] = {};
  // Unemployment: the ILO model, which is comparable; national figures where it says nothing, or where they differ.
  const model = ilo[iso], imf = Object.fromEntries(Object.entries(r.LUR ?? {}).filter(([y]) => y <= (actual[iso] ?? LAST)));
  const own = iso === 'QUE' ? r.jobless : size(imf) > size(national[iso]) ? imf : national[iso];
  if (model) {
    f.jobless = clean(model);
    const both = Object.keys(own ?? {}).filter((y) => model[y] != null), gap = both.reduce((t, y) => t + Math.abs(own[y] - model[y]), 0) / both.length;
    const kept = gap < 0.7 ? Object.fromEntries(Object.entries(own).filter(([y]) => y <= +Object.keys(model)[0])) : own;
    if (size(kept) > (gap < 0.7 ? 1 : 2)) { f.joblessOwn = clean(kept); f.joblessOwnFrom = own === imf ? 'imf' : 'wb'; if (gap < 0.7) f.joblessSame = true; }
  } else if (size(own) > 2) { f.joblessOwn = clean(own); f.joblessOwnFrom = iso === 'QUE' ? 'statcan' : own === imf ? 'imf' : 'wb'; }
  // Taxes and social contributions. The pages that show them already keep their own figures: see panels.mjs.
  if (r.taxes) { f.taxes = clean(r.taxes); f.taxesFrom = 'mof'; }
  else if (r.G11) { 
    // Without the years that come before or after the social contributions, unless these are tiny.
    const known = Object.fromEntries(Object.entries(r.G121 ?? {}).filter(([, v]) => v > 0)), paid = newest(known) < newest(r.G11) - 5 ? {} : known, first = +Object.keys(paid)[0], tiny = Math.max(...Object.values(paid)) < 1.5;
    f.taxes = clean(Object.fromEntries(Object.entries(r.G11).filter(([y]) => !size(paid) || paid[y] != null || (tiny && y < first)).map(([y, v]) => [y, v + (paid[y] ?? 0)])));
    f.taxesFrom = 'world';
    if (!size(paid)) f.taxesOnly = true;
  }
  if (r['oecd taxes']) { const from = +Object.keys(r['oecd taxes'])[0]; f.taxes = clean({ ...Object.fromEntries(Object.entries(f.taxes).filter(([y]) => y < from)), ...r['oecd taxes'] }); f.taxesFrom = 'oecd'; }
  const oil = r.NONTAXRES?.[newest(r.NONTAXRES)];
  if (oil) f.oil = +oil.toFixed(1);
  // Army: SIPRI. Cuba publishes amounts before shares of GDP.
  // The shares of Belarus are those of Georgia, four years off, at the World Bank and at Our World in Data: its amounts are right.
  if (iso !== 'BLR') f.army = clean(r.army);
  if (iso === 'CUB' || iso === 'BLR') f.armyAmount = clean(Object.fromEntries(Object.entries(localArmy[iso]).filter(([y]) => !f.army?.[y]).map(([y, v]) => [y, v / 1e9])));
  // Police: all levels of government if possible, otherwise the central one.
  const best = (kind) => { for (const s of ['S13', 'S1311', 'S1311B', 'S13112', 'S1314']) if (size(r[`${kind} ${s}`]) > 2 && newest(r[`${kind} ${s}`]) >= 2005 && (s === 'S13' || newest(r[`${kind} ${s}`]) >= newest(r[`${kind} S13`]))) return [r[`${kind} ${s}`], s]; return [null, null]; };
  const gdp = r.NGDP, [police, level] = best('police');
  if (r['police amount']) { f.policeAmount = clean(r['police amount'], 5); f.policeFrom = iso === 'USA' ? 'bea' : 'statcan'; }
  else if (r['oecd police'] && level !== 'S13') { f.police = clean(share(r['oecd police'], gdp)); f.policeFrom = 'oecd'; }
  else if (police) { f.police = clean(police); f.policeFrom = 'imf'; if (level !== 'S13') f.policeCentral = true; }
  if (EU[iso] && es[EU[iso]] && f.police) { const more = Object.fromEntries(Object.entries(es[EU[iso]]).filter(([y]) => y > newest(police))); if (size(more)) f.policeMore = clean(more, 6); }
  // Failing that, police, courts, prisons and firemen together.
  if (!f.policeAmount && (!f.police || newest(f.police) < 2015)) {
    const [all, where] = best('order'), oecd = share(r['oecd order'], gdp);
    if (size(oecd) > 2 && newest(oecd) > newest(f.police)) { f.order = clean(oecd); f.orderFrom = 'oecd'; }
    else if (all && newest(all) > newest(f.police)) { f.order = clean(all); f.orderFrom = 'imf'; if (where !== 'S13') f.orderCentral = true; }
  }
  if (REBASED.includes(iso)) for (const k of ['army', 'police']) f[k] = clean(Object.fromEntries(Object.entries(f[k]).map(([y, v]) => [y, r.NGDP[y] && localGdp[iso][y] ? v * r.NGDP[y] / localGdp[iso][y] : v])));
  f.forces = clean(Object.fromEntries(Object.entries(forces[iso] ?? {}).filter(([y]) => !NOT_FORCES[iso]?.includes(+y)).map(([y, v]) => [y, v / 1000])));
  f.officers = clean(r.officers);
  // Aid: net payments of the year in dollars, over the GDP in dollars.
  const usd = { ...r.NGDPD, ...dollars[iso] };
  if (iso === 'CUB') HAND.cubaDollars.slice(1).forEach((v, i) => { usd[HAND.cubaDollars[0] + i] = v * 1e9; });
  if (iso === 'IRQ') for (let y = 1991; y < 2000; y++) delete usd[y]; // embargo: no usable exchange rate
  for (const k of ['received', 'given']) if (size(r[k]) > 2) f[k] = clean(share(r[k], usd, 1e8));
  if (iso === 'QUE') people.QUE = quebecPeople;
  if (people[iso]) f.people = clean(Object.fromEntries(Object.entries(people[iso]).filter(([y]) => y >= 1985).map(([y, v]) => [y, v / 1000])), 6);
  // Not believable (Zimbabwe, 1993-1997: up to 22 % of GDP).
  if (Math.max(...Object.values(f.order ?? { 0: 0 })) > 8) { delete f.order; delete f.orderCentral; delete f.orderFrom; }
  for (const k of Object.keys(f)) if (f[k] === undefined) delete f[k];
}
// A series copied from one country to another by mistake, whatever the shift.
for (const k of ['jobless', 'army', 'forces', 'police']) {
  const seen = {}, twins = {};
  for (const [dir, f] of Object.entries(out)) for (const v of new Set(Object.values(f[k] ?? {}))) if (String(v).length > 4 && !/00$/.test(v)) (seen[v] ??= []).push(dir);
  for (const l of Object.values(seen)) if (l.length > 1) twins[l.join(' and ')] = (twins[l.join(' and ')] ?? 0) + 1;
  for (const [pair, n] of Object.entries(twins)) if (n > 8) console.log(`CHECK ${k}: ${pair} share ${n} identical values`);
}
fs.writeFileSync(FILE, `${JSON.stringify({ day: new Date().toISOString().slice(0, 10), c: out }).replace(/("[A-Z][\w-]+":\{)/g, '\n$1')}\n`);
const strange = [...unknown].filter((n) => !/United Kingdom|Côte|Hong Kong|Macao|Holy|Palestine|Kosovo|Saint|Bahamas|Moldova|Tanzania|Eswatini|Slovakia|Syrian|Grenadines|Caicos|Virgin|Congo|Macedonia|Cabo|Gambia/.test(n));
if (strange.length) console.log('Police: countries not recognised:', strange.join(', '));
const span = (o) => (size(o) ? `${Object.keys(o)[0].slice(2)}-${String(newest(o)).slice(2)}` : '-');
console.log(['page', 'jobless', 'own', 'taxes', 'army', 'police', 'order', 'forces', 'officers', 'received', 'given'].map((h, i) => h.padEnd(i ? 9 : 22)).join(''));
for (const [dir, f] of Object.entries(out)) console.log([dir, ...['jobless', 'joblessOwn', 'taxes', 'army'].map((k) => span(f[k])), span(f.police ?? f.policeAmount) + (f.policeCentral ? '*' : ''), span(f.order) + (f.orderCentral ? '*' : ''), ...['forces', 'officers', 'received', 'given'].map((k) => span(f[k]))].map((h, i) => h.padEnd(i ? 9 : 22)).join(''));
