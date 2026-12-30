// Nombre d'impôts et de taxes par an : réunit les comptages de ce dossier dans ../taxes.json, lu par panels.mjs, clocks.mjs et local/gen.mjs.
//
//   node tools/taxes/assembler.mjs <dossier des données brutes>
//
// Un impôt compte pour un, quel que soit son montant, l'année où il rapporte quelque chose.
import fs from 'node:fs';import path from 'node:path';
import { CAN, MEX, US } from '../local/names.mjs';import { SOURCE } from '../countries.mjs';
const H = process.argv[2], J = (f) => JSON.parse(fs.readFileSync(path.join(H, f), 'utf8'));
globalThis.RAW = H; const { oecd, trim } = await import('./pays.mjs');
const n = (o) => Object.fromEntries(Object.entries(o).map(([y, l]) => [y, Array.isArray(l) ? l.length : l]));
const tail = (o) => Object.values(o).at(-1);
const CUSTOMS = /custom|import dut|import levy|douan|indførsel/i;
const countries = {}, regions = {}, cities = {};

// Pays
const pays = J('pays.json');
for (const dir of Object.keys(SOURCE)) {
  const c = pays[dir], o = c?.oecd && trim(c.oecd[1]), i = c?.imf?.[1];
  if (dir === 'Quebec') continue;
  if (dir === 'Groenland') { countries[dir] = { gl: n(J('gl.json')), customs: 1 }; continue; }
  // Liste publiée par le ministère des Finances de Taïwan (data.gov.tw, jeu 6741) : 21 impôts en vigueur, sans série annuelle accessible.
  if (dir === 'Taiwan') { countries[dir] = { tw: { 2024: 21 }, customs: 1 }; continue; }
  if (!c) continue;
  const r = countries[dir] = {};
  if (c.eu) r.eu = n(c.eu[1]);
  if (o && Object.keys(o).length && (c.eu || !i || tail(o).length >= tail(i).length || tail(o).length >= 10)) r.oecd = n(o);
  if (!r.eu && !r.oecd) r.imf = n(i);
  if (r.oecd && Object.values(o).some((l) => l.some((x) => /^§§|^§cotisations/.test(x)))) r.soc = 1;
  const names = tail(c.eu ? c.eu[1] : r.oecd ? o : i);
  if (r.imf ? names.some((x) => /^115/.test(x)) : names.some((x) => CUSTOMS.test(x))) r.customs = 1;
}

// États-Unis : 25 à 26 catégories du recensement
const stc = J('stc.json'), skip = 9; // le fichier numérote les États sans le District de Columbia
US.forEach((u, i) => { regions[u.dir] = u.c === '09' ? { n: J('dc.json') } : { n: n(Object.fromEntries(Object.entries(stc[+u.c] ?? stc[u.c]).map(([y, v]) => [y, v[0]]))) }; });
// Canada : feuilles du tableau 36-10-0450
const LEAF = { P: [4, 5, 6, 12, 13, 14, 15, 16, 17, 21, 26, 27, 31, 40, 41, 42, 43, 44, 45, 46, 51, 52, 148], L: [14, 15, 19, 20, 21, 26, 27, 41, 42, 44, 45, 46] }, ca = J('ca.json'), EN = { 'Prince Edward Island': 'Prince Edward Island' };
const can = (en, level) => { const o = {}; for (const [k, v] of Object.entries(ca[en][level])) { const id = +k.split(' ')[0]; if (LEAF[level].includes(id)) for (const y in v) if (v[y] > 0) o[y] = (o[y] || 0) + 1; } return o; };
for (const u of CAN) regions[u.dir] = { n: can(u.en, 'P'), l: can(u.en, 'L') };
// Canada, États-Unis, Mexique : impôts de l'État fédéral, types d'impôts des provinces et des communes (chaque type compte une fois), et total en comptant à part ceux de chaque province ou État.
const types = (level) => new Set(CAN.flatMap((u) => Object.entries(ca[u.en][level]).filter(([k, v]) => LEAF[level].includes(+k.split(' ')[0]) && Object.values(v).at(-1) > 0).map(([k]) => +k.split(' ')[0]))).size;
// 9 : assurance-emploi ; s'y ajoutent les deux régimes publics de retraite (Canada et Québec), que ce tableau ne compte pas
const FED = [4, 6, 7, 9, 21, 23, 25, 29, 31, 35, 36, 46, 147], fed = Object.entries(ca.Canada.F).filter(([k, v]) => FED.includes(+k.split(' ')[0]) && Object.values(v).at(-1) > 0).length;
const lastYear = +Object.keys(Object.values(ca.Canada.F)[0]).at(-1), sum = (L) => L.reduce((t, u) => t + tail(regions[u.dir].n), 0);
countries.Canada.lv = [lastYear, fed + 2, types('P'), types('L'), sum(CAN)];
countries['Etats-Unis'].lv = [sum(US)];
countries.Quebec = { qc: can('Quebec', 'P'), qcl: can('Quebec', 'L') };
// Mexique
const mx = J('mx.json'); for (const u of MEX) regions[u.dir] = { n: n(mx[u.c] ?? mx[+u.c]) };

countries.Mexique.lv = [sum(MEX)];

// Villes
const us = J('usv.json'); for (const d in us) cities[d] = { n: Object.fromEntries(Object.entries(us[d]).filter(([y]) => y >= 2007)), s: 'US' };
const fr = J('fr.json'); for (const d in fr) cities[d] = { n: n(fr[d]), s: 'FR' };
const br = J('br.json'), leaves = (o) => { const k = Object.keys(o).filter((c) => /^1\.(1\.[123]|2\.[23456])/.test(c) && !/^1\.2\.1/.test(c)).map((c) => c.replace(/(\.0+)+$/, '')); return k.filter((a) => !k.some((b) => b !== a && b.startsWith(a + '.'))); };
// Le plan comptable a changé en 2018 et 2019 : la courbe commence après.
for (const d in br) cities[d] = { n: Object.fromEntries(Object.entries(br[d]).filter(([y]) => y >= 2019).map(([y, o]) => [y, new Set(leaves(o).map((c) => c.startsWith('1.1.1.3.03') || c.startsWith('1.1.1.2.04') ? 'IR' : c)).size])), s: 'BR' };
const code = (f) => { const o = {}; for (const r of J(f).value) if (r.GemeentelijkeHeffingenIn1000Euro_1 > 0) (o[r.Perioden.slice(0, 4)] ??= []).push(r); return n(o); };
cities.Amsterdam = { n: code('loc/nl_a.json'), s: 'NL' }; cities.Rotterdam = { n: code('loc/nl_b.json'), s: 'NL' };
const PROV = { Toronto: 'Ontario', Ottawa: 'Ontario', Montreal: 'Quebec', 'Ville-de-Quebec': 'Quebec', Vancouver: 'British Columbia', Victoria: 'British Columbia', Edmonton: 'Alberta', Winnipeg: 'Manitoba', Regina: 'Saskatchewan', Halifax: 'Nova Scotia' };
for (const d in PROV) cities[d] = { n: can(PROV[d], 'L'), s: 'CA' };
// Ailleurs : les impôts que perçoivent les collectivités locales du pays, d'après l'OCDE
const loc = J('loc.json'), A = {}; for (const i in loc) A[i] = { l: Object.fromEntries(Object.entries(loc[i]).map(([k, e]) => { const [t, l] = k.split('|'); return [k, { t, l, tn: e.n.replace('§', ''), n: e.n, y: e.y }]; })) };
const LIST = { GBR: 'Londres Birmingham Leeds Manchester Sheffield', ESP: 'Madrid Barcelone Valence', SWE: 'Stockholm Goteborg', NOR: 'Oslo Bergen', CZE: 'Prague', CHE: 'Zurich Geneve Berne Lausanne', DEU: 'Berlin Stuttgart Hambourg Munich Karlsruhe Cologne Francfort', ITA: 'Rome Milan Naples', AUS: 'Sydney Melbourne Brisbane Adelaide', COL: 'Bogota', JPN: 'Tokyo Yokohama Osaka', BEL: 'Bruxelles Liege Charleroi', FIN: 'Helsinki Espoo', PRT: 'Lisbonne Porto', AUT: 'Vienne', LVA: 'Riga', EST: 'Tallinn', POL: 'Varsovie Cracovie Wroclaw', SVK: 'Bratislava', SVN: 'Ljubljana', ISL: 'Reykjavik', ZAF: 'Le-Cap Pretoria Bloemfontein', URY: 'Montevideo', CHL: 'Santiago' };
for (const i in LIST) { const o = n(trim(oecd(i, A))); for (const d of LIST[i].split(' ')) cities[d] = { n: o, s: 'OCDE' }; }

// Un saut d'au moins 5 et de 30 % vient d'une source devenue plus ou moins détaillée, pas de nouveaux impôts : la courbe commence après.
const clean = (o) => { const y = Object.keys(o).filter((k) => k >= 1974 && k <= 2025); let from = 0; for (let i = 1; i <= y.length - 3; i++) { const a = o[y[i - 1]], b = o[y[i]]; if (Math.abs(a - b) >= 5 && Math.max(a, b) / Math.min(a, b) >= 1.3) from = i; } return Object.fromEntries(y.slice(from).map((k) => [k, o[k]])); };
for (const g of [countries, regions, cities]) for (const d in g) for (const k in g[d]) if (typeof g[d][k] === 'object' && !Array.isArray(g[d][k])) g[d][k] = clean(g[d][k]);
fs.writeFileSync(new URL('../taxes.json', import.meta.url), JSON.stringify({ countries, regions, cities }, null, 0).replace(/\},"(?=[A-Z])/g, '},\n"'));
const show = (o) => { const k = Object.keys(o); return `${k[0]}-${k.at(-1)} ${o[k[0]]}→${o[k.at(-1)]}`; };
for (const [name, g] of Object.entries({ countries, regions, cities })) console.log(`${name} ${Object.keys(g).length}\n${Object.entries(g).map(([d, v]) => `${d}[${Object.entries(v).filter(([, x]) => typeof x === 'object' && !Array.isArray(x)).map(([k, x]) => `${k} ${show(x)}`)}${v.customs ? '*' : ''}]`).join(' ')}`);
