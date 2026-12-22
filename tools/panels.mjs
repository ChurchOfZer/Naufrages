// Adds to every country page the charts on tax freedom day, unemployment, army, police and aid, with their notes and CSV columns.
//
//   node tools/figures.mjs && node tools/clocks.mjs && node tools/panels.mjs && node tools/master.mjs
//
// clocks.mjs comes first: it prepares a newly generated page.
//
// Safe to run again: what an earlier run added is replaced. Works on index.html and export/page-interactive.html.
// The figures come from figures.json; the taxes and the spending come from the page itself whenever it has them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCE } from './countries.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(TOOLS, '..');
const FIGURES = JSON.parse(fs.readFileSync(path.join(TOOLS, 'figures.json'), 'utf8')).c;
const FIRST = 1974, LAST = 2025, NB = '\u00A0'; // years of the pages
const TITLES = { jour: 'Jour de libération fiscale', chomage: 'Chômage', armee: 'Dépenses militaires et de police', effectifs: 'Militaires et policiers', aide: 'Aide internationale' };
export const NEW_PANELS = Object.keys(TITLES);

/** Without what an earlier run added. */
const strip = (html) => html.replace(/\/\*plus\*\/[\s\S]*?\/\*fin plus\*\/\n?/g, '').replace(/<!--plus-->[\s\S]*?<!--\/plus-->\n?/g, '');
/** Charts and GDP of a page, as its own script defines them. */
const parse = (html) => {
  const end = html.indexOf('const $=i=>'), start = html.lastIndexOf('<script>{', end) + 9;
  return new Function(`${html.slice(start, end)};return { P, D, HY: typeof HY === 'undefined' ? 0 : HY }`)();
};
const known = {};
export const read = (dir) => (known[dir] ??= ((html) => ({ ...parse(html), unit: +html.match(/window\.DV=\{[^}]*?unit:(\d+)/)[1] }))(strip(fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8'))));

const share = (values, gdp) => Object.fromEntries(values.map((v, i) => [FIRST + i, v == null || !gdp[i] ? null : v / gdp[i] * 100]).filter(([, v]) => v != null));
/** Amounts in units of `size`, as shares of the GDP of the page, in units of `unit`. */
const amount = (o, size, gdp, unit) => Object.fromEntries(Object.entries(o ?? {}).filter(([y]) => gdp[y - FIRST]).map(([y, v]) => [y, v * size / unit / gdp[y - FIRST] * 100]));
const RECEIPTS = ['Iles-Caimans', 'Monaco']; // no figure for the taxes alone: all public receipts

/** Every figure of a page by year: shares of GDP and rates in %, staff and people in thousands. */
export function indicators(dir) {
  const f = FIGURES[dir], { P, D, unit } = read(dir), of = (id) => P.find((p) => p.id === id).s;
  const total = of('impots')[0], own = /^Impôts(, taxes)? et cotisations/.test(total[0]);
  const spent = [/toutes les administrations/i, /^Dépenses (publiques, total|totales|de l’État)$/].map((re) => of('etat').find((s) => re.test(s[0]))).find(Boolean);
  if (!spent) throw new Error(`${dir}: which series is the total public spending?`);
  if (!own && !f.taxes && !RECEIPTS.includes(dir)) throw new Error(`${dir}: no taxes`);
  const police = { ...amount(f.policeAmount, 1e9, D.pib, unit), ...f.police, ...amount(f.policeMore, 1e6, D.pib, unit) };
  // A mistake of unit or of country would show here.
  for (const [what, o, most] of [['police', police, 8], ['army', f.army, 120], ['taxes', f.taxes, 70]]) for (const [y, x] of Object.entries(o ?? {})) if (x > most) throw new Error(`${dir}: ${what} ${x} % of GDP in ${y}`);
  const some = (o) => (Object.keys(o ?? {}).length ? o : undefined);
  return {
    taxes: own || RECEIPTS.includes(dir) ? share(total[1], D.pib) : f.taxes, taxesFrom: own ? 'page' : RECEIPTS.includes(dir) ? 'receipts' : f.taxesFrom, taxesOnly: !own && f.taxesOnly, oil: !own && f.oil,
    spending: share(spent[1], D.pib), jobless: f.jobless, joblessOwn: f.joblessOwn, joblessSame: f.joblessSame, joblessOwnFrom: f.joblessOwnFrom,
    army: some({ ...amount(f.armyAmount, 1e9, D.pib, unit), ...f.army }), police: some(police), policeFrom: f.policeFrom, policeCentral: f.policeCentral, policeMore: !!f.policeMore,
    order: f.order, orderFrom: f.orderFrom, orderCentral: f.orderCentral, forces: f.forces, officers: f.officers, received: f.received, given: f.given, people: f.people,
  };
}

// Countries without an army: what there is instead.
const NO_ARMY = { 'Costa-Rica': 'Le Costa Rica n’a plus d’armée depuis 1948.', Islande: 'L’Islande n’a pas d’armée.', Andorre: 'Andorre n’a pas d’armée : la France et l’Espagne assurent sa défense.', Liechtenstein: 'Le Liechtenstein n’a plus d’armée depuis 1868.', Monaco: 'La France assure la défense de Monaco.', 'Iles-Caimans': 'Le Royaume-Uni assure la défense des îles Caïmans.', Quebec: 'L’armée relève du gouvernement fédéral : voir la page Canada.' };
const EAST = ['Bulgarie', 'Estonie', 'Hongrie', 'Lituanie', 'Pologne', 'Roumanie', 'Russie', 'Tchequie'];
const DISCREET = { Bresil: 'Le Brésil', Chine: 'La Chine', Inde: 'L’Inde', Russie: 'La Russie' };
const years = (o) => { const k = Object.keys(o).map(Number).filter((y) => y >= FIRST && y <= LAST); return [k[0], k.at(-1)]; };
const span = (o) => { const [a, b] = years(o); return a === b ? `en ${a}` : b === LAST ? `depuis ${a}` : `de ${a} à ${b}`; };
const de = (o) => { const [a, b] = years(o); return a === b ? `${a}` : `${a} à ${b}`; };

function charts(dir) {
  const v = indicators(dir), out = {}, list = (o, digits = 4) => [...Array(LAST - FIRST + 1)].map((_, i) => (o?.[FIRST + i] == null ? null : +o[FIRST + i].toPrecision(digits)));
  const has = (o) => o && list(o).some((x) => x != null);
  // Shares of GDP become amounts in the page, which converts them: "@" marks them.
  const line = (name, o, colour, brk) => [name, list(o), colour, ...(brk ? [0, brk] : [])];
  out.jour = { t: TITLES.jour, u: 'jour', m: 'line', d: `Part des impôts et cotisations dans le PIB, reportée sur le calendrier : du 1er janvier à la veille de ce jour, le pays travaille pour l’État.${v.taxesFrom === 'receipts' ? ' Faute de détail, toutes les recettes publiques sont comptées ici.' : ''}${v.taxesOnly ? ' Impôts seuls : les cotisations sociales ne sont pas comptées.' : ''}${v.oil >= 5 ? ` Les recettes du pétrole et du gaz${v.oil > Object.values(v.taxes).at(-1) ? ', dont vit surtout l’État,' : ''} ne sont pas des impôts : elles n’y sont pas.` : ''}`, s: [line('Libération fiscale', v.taxes, 4)] };
  const jobless = 'Part des actifs qui n’ont pas d’emploi et en cherchent un, en moyenne sur l’année.';
  if (has(v.jobless)) {
    const own = has(v.joblessOwn);
    out.chomage = { t: TITLES.chomage, u: '%', m: 'line', d: `${jobless} Estimation de l’Organisation internationale du travail (OIT) ${span(v.jobless)}, comparable d’un pays à l’autre.${own ? (v.joblessSame ? ' Avant 1991 : chiffre national.' : ` Le chiffre national suit une autre définition ou d’autres enquêtes.`) : ''}`,
      s: [line('Estimation de l’OIT', v.jobless, 1), ...(own ? [line(v.joblessSame ? 'Chiffre national, avant 1991' : 'Chiffre national', v.joblessOwn, 2)] : [])] };
  } else if (has(v.joblessOwn)) out.chomage = { t: TITLES.chomage, u: '%', m: 'line', d: `${jobless} Chiffre national, ${span(v.joblessOwn)}.`, s: [line('Taux de chômage', v.joblessOwn, 1)] };
  // Spending
  const army = has(v.army) && Object.values(v.army).some((x) => x > 0), police = has(v.police), order = has(v.order), s = [], d = [];
  if (army) { s.push(line('Armée', v.army, 1)); d.push(`Armée : estimation de l’institut suédois SIPRI, pensions comprises, ${span(v.army)}.`); }
  if (NO_ARMY[dir]) d.push(NO_ARMY[dir]);
  if (dir === 'Panama') d.push('Le Panama a supprimé son armée après 1989.');
  if (police) { s.push(line('Police', v.police, 2)); d.push(dir === 'Quebec' ? `Police : corps municipaux et Sûreté du Québec, ${span(v.police)}. La suite n’est plus publiée par province.` : `Police : ${v.policeCentral ? 'budget de l’État central seulement' : 'toutes les administrations'}, ${span(v.police)}.`); }
  if (order) { s.push(line('Police, justice, prisons et pompiers', v.order, 3)); d.push(`Police, justice, prisons et pompiers${v.orderCentral ? ' de l’État central' : ''} : ${span(v.order)}. ${police ? 'La police seule n’est pas publiée après.' : 'La police seule n’est pas publiée.'}`); }
  if (!police && !order) d.push('Dépenses de police : non trouvées.');
  if (s.length) out.armee = { t: army && (police || order) ? TITLES.armee : army ? 'Dépenses militaires' : 'Dépenses de police', u: 'e', m: 'line', d: d.join(' '), s };
  // Staff
  const w = [], e = [];
  if (has(v.forces)) {
    w.push(line(NO_ARMY[dir] || dir === 'Panama' ? 'Forces paramilitaires' : 'Forces armées', v.forces, 1, 1995));
    e.push(NO_ARMY[dir] ? `${NO_ARMY[dir]} Garde-côtes et forces de police armées : ${de(v.forces)}.` : `Forces armées : militaires d’active, et paramilitaires à partir de 1995, ${span(v.forces)}.`);
    if (years(v.forces)[1] === 2020) e.push('La série mondiale s’arrête en 2020.');
  } else if (NO_ARMY[dir]) e.push(NO_ARMY[dir]);
  else e.push('Effectifs militaires : non trouvés.');
  if (has(v.officers)) { w.push(line('Policiers', v.officers, 2)); e.push(`Policiers : ${dir === 'Quebec' ? 'Statistique Canada' : 'effectifs déclarés'}, ${span(v.officers)}.${jumps(v.officers) ? ' Les sauts signalent sans doute un changement de définition.' : ''}`); } else e.push('Policiers : nombre non trouvé.');
  if (w.length) out.effectifs = { t: has(v.forces) && has(v.officers) ? TITLES.effectifs : has(v.forces) ? (NO_ARMY[dir] ? 'Forces paramilitaires' : 'Militaires') : 'Policiers', u: 'milliers', m: 'line', d: e.join(' '), s: w };
  // Aid
  const a = [], g = [];
  if (has(v.received)) a.push(line('Aide reçue', v.received, 6));
  if (has(v.given)) a.push(line('Aide versée', v.given, 1));
  if (a.length) {
    const minus = [v.received, v.given].some((o) => Object.values(o ?? {}).some((x) => x < -0.005));
    g.push(`Aide publique au développement, versements nets de l’année.${minus ? ' Une valeur négative : les remboursements d’anciens prêts dépassent l’aide nouvelle.' : ''}`);
    if (has(v.received)) g.push(`Aide reçue : ${de(v.received)}.`);
    if (has(v.given)) g.push(`Aide versée : ${de(v.given)}.`);
    if (EAST.includes(dir)) g.push('L’aide reçue dans les années 1990, classée à part, n’est pas comptée.');
    if (DISCREET[dir]) g.push(`${DISCREET[dir]} ne déclare pas à l’OCDE l’aide qu’elle verse.`.replace(/Brésil(.*)elle/, 'Brésil$1il'));
    out.aide = { t: TITLES.aide, u: 'e', m: 'line', d: g.join(' '), s: a };
  }
  return { out, v };
}
const jumps = (o) => { const e = Object.entries(o); return e.some(([, x], i) => i && Math.abs(Math.log(x / e[i - 1][1])) > 0.25); };

const LINK = (url, text) => `<a href="${url}">${text}</a>`;
const BANK = (code, iso, text) => LINK(`https://data.worldbank.org/indicator/${code}${iso ? `?locations=${iso}` : ''}`, text);
const TAX_SOURCE = {
  page: () => 'même source que le graphique des impôts', receipts: () => 'recettes publiques du graphique des impôts : le détail des seuls impôts n’a pas été trouvé',
  world: (o) => `${LINK('https://data.imf.org/en/datasets/IMF.FAD:WORLD', 'base mondiale des recettes publiques du FMI')}, ${span(o)}`,
  mof: (o) => `${LINK('https://service.mof.gov.tw/public/Data/statistic/bulletin/115/Analysis_of_Tax_Revenue_Collection_in_2025.pdf', 'ministère des Finances de Taïwan')}, ${span(o)}`,
};
const POLICE_SOURCE = {
  imf: LINK('https://data.imf.org/en/datasets/IMF.STA:GFS_COFOG', 'FMI, dépenses publiques par fonction'), oecd: LINK('https://data-explorer.oecd.org/', 'OCDE, dépenses publiques par fonction'),
  bea: LINK('https://apps.bea.gov/iTable/?reqid=19&step=2&isuri=1&categories=survey', 'Bureau of Economic Analysis, tableau 3.15.5'), statcan: LINK('https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=3510007601', 'Statistique Canada, tableau 35-10-0076'),
};
const OWN_SOURCE = { imf: LINK('https://data.imf.org/en/datasets/IMF.RES:WEO', 'FMI'), wb: BANK('SL.UEM.TOTL.NE.ZS', '', 'Banque mondiale'), statcan: LINK('https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=1410032701', 'Statistique Canada, tableau 14-10-0327') };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function notes(dir, { out, v }) {
  const li = [];
  li.push(`<b>Jour de libération fiscale.</b> Un pays qui prélève 25${NB}% de son PIB est « libéré » le 2${NB}avril, au bout de 25${NB}% de l’année. C’est une moyenne nationale : la date de chacun dépend de ses propres impôts. Source : ${TAX_SOURCE[v.taxesFrom](v.taxes)}.`);
  if (out.chomage) li.push(`<b>Chômage.</b> ${has(v.jobless) ? `Estimation de l’OIT, reprise par la ${BANK('SL.UEM.TOTL.ZS', '', 'Banque mondiale')}. ` : ''}${has(v.joblessOwn) ? `Chiffre national : ${OWN_SOURCE[v.joblessOwnFrom]}. ` : ''}Là où presque personne ne peut vivre sans travailler, un taux bas n’est pas un signe de prospérité.`);
  else li.push('<b>Chômage : pas de graphique.</b> Aucune série annuelle n’a été trouvée.');
  const how = [];
  if (out.armee?.s.some((s) => s[0] === 'Armée')) how.push(`Armée : ${LINK('https://www.sipri.org/databases/milex', 'SIPRI')}, repris par ${LINK('https://ourworldindata.org/grapher/military-spending-as-a-share-of-gdp-sipri', 'Our World in Data')}, en part du PIB.${dir === 'Bielorussie' ? ' Pour la Biélorussie, ces parts sont celles de la Géorgie, par erreur : elles sont recalculées ici d’après les montants en roubles.' : ''}${dir === 'Cuba' ? ' Avant 2009 : montants en pesos, rapportés au PIB.' : ''}`);
  if (has(v.police)) how.push(`Police : ${POLICE_SOURCE[v.policeFrom]}${v.policeMore ? ` et ${LINK('https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp', 'Eurostat')}` : ''}.`);
  if (has(v.order)) how.push(`Police, justice, prisons et pompiers : ${POLICE_SOURCE[v.orderFrom]}.`);
  if (out.armee) li.push(`<b>${out.armee.t}.</b> ${how.join(' ')}`); else li.push(`<b>Dépenses militaires et de police : pas de graphique.</b> ${NO_ARMY[dir]} Les dépenses de police n’ont pas été trouvées.`);
  if (out.effectifs) li.push(`<b>${out.effectifs.t}.</b> ${has(v.forces) ? `Militaires : International Institute for Strategic Studies, repris par la ${BANK('MS.MIL.TOTL.P1', '', 'Banque mondiale')}. ` : ''}${has(v.officers) ? `Policiers : ${dir === 'Quebec' || dir === 'Canada' ? POLICE_SOURCE.statcan : dir === 'Royaume-Uni' ? `${LINK('https://www.gov.uk/government/statistics/police-workforce-england-and-wales-31-march-2025', 'ministère britannique de l’Intérieur')} pour l’Angleterre et le pays de Galles, ${LINK('https://data.unodc.org/datareport/cjs-personnel', 'ONU')} pour l’Écosse et l’Irlande du Nord` : `${LINK('https://data.unodc.org/datareport/cjs-personnel', 'Office des Nations unies contre la drogue et le crime')}`}. Les pays ne comptent pas tous les mêmes corps, et une gendarmerie peut figurer dans les deux séries.` : ''}`.trim());
  else li.push(`<b>Militaires et policiers : pas de graphique.</b> ${NO_ARMY[dir] ?? ''} Le nombre de policiers n’a pas été trouvé.`.replace('  ', ' '));
  if (out.aide) li.push(`<b>Aide internationale.</b> ${LINK('https://www.oecd.org/en/topics/official-development-assistance-oda.html', 'OCDE, Comité d’aide au développement')}. Montants en dollars, rapportés au PIB en dollars de la même année. Les annulations de dettes y sont comptées comme une aide.${dir === 'Cuba' ? ' Jusqu’en 2020, le PIB est converti au cours officiel, qui le gonflait : l’aide pesait donc davantage que la courbe ne le montre.' : ''}`);
  else li.push(`<b>Aide internationale : pas de graphique.</b> ${{ Quebec: 'Elle relève du gouvernement fédéral : voir la page Canada.', 'Iles-Caimans': 'Le territoire ne figure ni parmi les pays aidés, ni parmi ceux qui versent une aide.', Russie: 'La Russie ne déclare pas à l’OCDE l’aide qu’elle verse. Celle qu’elle a reçue dans les années 1990 était classée à part.' }[dir] ?? 'Aucune série n’a été trouvée.'}`);
  return li.map((s) => `<li>${s}</li>`).join('\n');
}
const has = (o) => o && Object.keys(o).some((y) => y >= FIRST && y <= LAST);

// Small amounts of the new charts: more decimals on the axis and in the table, millions instead of 0.0 billion in the legend.
const SMALL = `let PID='';const digits=s=>{let d=0;while(d<6&&Math.abs(s*10**d-Math.round(s*10**d))>1e-6)d++;return d},small=v=>{if(un.value=='g')return nf(v,Math.abs(v)<.005?3:2)+' %';const q=unit('e'),a=Math.abs(v),[k,w]=q.startsWith(' 000 Md')?[1e3,q.slice(4)]:q.startsWith(' Md')?[1e3,' M'+q.slice(3)]:[1,q];return nf(v*k,k>1&&a*k>=10?0:a*k<.1?3:1)+w};`;
const HELPERS = `${SMALL}const PCT=a=>a.map((v,i)=>v==n||D.pib[i]==n?n:+(v*D.pib[i]/100).toPrecision(6)),MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],MO=['janv.','févr.','mars','avr.','mai','juin','juill.','août','sept.','oct.','nov.','déc.','fin déc.'],jour=v=>{const d=new Date(Date.UTC(2025,0,1+Math.floor(v*3.65+1e-9))),q=d.getUTCDate();return(q==1?'1er':q)+' '+MOIS[d.getUTCMonth()]};`;
// Scale of the freedom day: a line every month or every other month (all months equal: less than two days off).
const AXIS = "(PID=p.id,p.u=='jour')?(m=>{const q=m>33?50/3:25/3;return[q,Math.max(2,Math.ceil(m/q))*q]})(Math.max(...V.flat().filter(v=>v!=n))):";
const once = (text, from, to, what) => { if (text.split(from).length !== 2) throw new Error(`${what}: "${from.slice(0, 50)}" found ${text.split(from).length - 1} times`); return text.replace(from, () => to); };
const wrap = (s) => `/*plus*/${s}/*fin plus*/`;

export function render(dir, html, { out, v }) {
  html = strip(html);
  // The list ends with "];", on a line of its own or not.
  const start = html.indexOf('const P=[\n') + 10, end = html.indexOf('];\n', start), lines = html.slice(start, end).trimEnd().split('\n');
  if (start < 10 || end < start || lines.some((l) => !/^\{\s*"?id"?:/.test(l))) throw new Error(`${dir}: the list of charts has changed`);
  const js = ([id, p]) => `${JSON.stringify({ id, ...p, s: 0 }).slice(0, -2)}[${p.s.map((s) => { const [name, values, ...rest] = s, a = `[${values.map((x) => x ?? 'null').join(',')}]`; return `[${JSON.stringify(name)},${p.u === 'e' ? `PCT(${a})` : a},${rest.join(',')}]`; }).join(',')}]},`;
  const { jour, ...rest } = out, at = lines.findIndex((l) => /^\{\s*"?id"?:\s*["']impots["']/.test(l)), alone = html[end - 1] === '\n', more = Object.entries(rest).map(js).join('\n');
  if (at < 0) throw new Error(`${dir}: no chart on taxes`);
  // The chart of the freedom day follows the one on taxes; the others come last. Removing them gives the original file back.
  const body = lines.slice(0, at + 1).join('\n'), tail = lines.slice(at + 1).join('\n');
  html = `${html.slice(0, start - 10)}${wrap(HELPERS)}\n${html.slice(start - 10, start)}${body}\n${wrap(js(['jour', jour]))}\n${tail}${alone ? '\n' : ''}${wrap(`${tail.endsWith(',') ? '' : ',\n'}${more}`)}${alone ? '\n' : ''}${html.slice(end)}`;
  html = once(html, "v==n?'n. d.':", `v==n?'n. d.':${wrap("u=='jour'?jour(v)+' ('+nf(v,1)+' %)':u=='e'&&v&&/armee|aide/.test(PID)&&Math.abs(v)<(un.value=='g'?.095:.95)?small(v):")}`, dir);
  html = once(html, '[s,mx]=nice(', `[s,mx]=${wrap(AXIS)}nice(`, dir);
  html = once(html, 'text-anchor="end">${nf(v,v%1?', `text-anchor="end">\${${wrap("p.u=='jour'?MO[Math.round(v*.12)]:p.u=='e'&&s<.5&&/armee|aide/.test(p.id)?nf(v,v?digits(s):0):")}nf(v,v%1?`, dir);
  const cell = html.includes("nf(v,['e'") ? 'v' : 'c[1][i]';
  html = once(html, `nf(${cell},['e'`, `${wrap(`c[2]=='jour'?jour(${cell}):c[2]=='e'&&/^(Aide |Dépenses (militaires|de police)|Armée|Police)/.test(c[0])&&${cell}&&Math.abs(${cell})<1?nf(${cell},Math.abs(${cell})<.01?5:Math.abs(${cell})<.1?4:3):`)}nf(${cell},['e'`, dir);
  // "Rien n’est estimé" is about what we do with the figures, not about what international bodies publish.
  const guess = [has(v.jobless) && 'le chômage', out.armee?.s.some((s) => s[0] === 'Armée') && 'les dépenses militaires'].filter(Boolean);
  if (guess.length) html = html.replace(/rien n’est estimé( dans les courbes ni dans le tableau)?/, (m) => `${m}<!--plus-->, à part ${guess.join(' et ')}, qui ${guess.length + (guess[0] === 'les dépenses militaires') > 1 ? 'sont des estimations' : 'est une estimation'} d’organismes internationaux<!--/plus-->`);
  const foot = html.lastIndexOf('</ul></div></footer>');
  if (foot < 0) throw new Error(`${dir}: footer not found`);
  return `${html.slice(0, foot)}<!--plus-->${notes(dir, { out, v })}\n<!--/plus-->${html.slice(foot)}`;
}

/** The same figures in the CSV file, as shares of GDP. */
function csv(dir, { out }) {
  const folder = path.join(ROOT, dir, 'export'), file = path.join(folder, fs.readdirSync(folder).find((f) => f.endsWith('.csv')));
  const text = fs.readFileSync(file, 'utf8'), end = text.includes('\r\n') ? '\r\n' : '\n', rows = text.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/).map((l) => [...l.matchAll(/("(?:[^"]|"")*"|[^;]*)(;|$)/g)].map((m) => m[1]).slice(0, l.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/).length));
  const mine = /^"?(Jour de libération fiscale|Chômage|Dépenses militaires|Dépenses de police|Militaires|Policiers|Forces paramilitaires|Aide internationale)/;
  const keep = rows[0].map((h, i) => (mine.test(h) ? -1 : i)).filter((i) => i >= 0);
  const added = Object.values(out).flatMap((p) => p.s.map((s) => [p.u === 'jour' ? `${p.t} : impôts et cotisations (% du PIB)` : `${p.t}${p.s.length > 1 || p.u === 'e' ? ` : ${s[0]}` : ''} (${p.u === 'e' ? '% du PIB' : p.u})`, s[1]]));
  const next = rows.map((r, n) => [...keep.map((i) => r[i]), ...added.map(([h, values]) => (n ? (values[+r[0] - FIRST] == null ? '' : String(values[+r[0] - FIRST]).replace('.', ',')) : `"${h}"`))].join(';'));
  fs.writeFileSync(file, `\uFEFF${next.join(end)}${end}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv.slice(2);
  for (const dir of Object.keys(SOURCE)) {
    if (only.length && !only.includes(dir)) continue;
    const c = charts(dir);
    for (const f of ['index.html', 'export/page-interactive.html']) {
      const file = path.join(ROOT, dir, f), before = fs.readFileSync(file, 'utf8'), crlf = before.includes('\r\n');
      const after = render(dir, crlf ? before.replaceAll('\r\n', '\n') : before, c);
      if (strip(after) !== strip(crlf ? before.replaceAll('\r\n', '\n') : before)) throw new Error(`${dir}/${f}: more than the additions changed`);
      new Function(after.slice(after.lastIndexOf('<script>{', after.indexOf('const $=i=>')) + 8, after.indexOf('</script>', after.indexOf('const $=i=>')))); // still valid JavaScript
      fs.writeFileSync(file, crlf ? after.replaceAll('\n', '\r\n') : after);
    }
    csv(dir, c);
    console.log(`${dir}: ${Object.entries(c.out).map(([id, p]) => `${id} ${p.s.length}`).join(', ')}`);
  }
}
