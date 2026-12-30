// Adds to every country page the charts on tax freedom day, unemployment, army, police, aid, economic freedom, rules on products,
// property tax, victims of the police, immigration, crime and pay, with their notes and CSV columns.
//
//   node tools/figures.mjs && node tools/clocks.mjs && node tools/panels.mjs && node tools/master.mjs
//
// clocks.mjs comes first: it prepares a newly generated page.
//
// Safe to run again: what an earlier run added is replaced. Works on index.html and export/page-interactive.html.
// The figures come from figures.json, rules.json (rules.mjs) and police.mjs; the taxes and the spending, which make the tax freedom day, come from the page itself whenever it has them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCE } from './countries.mjs';
import { chartStrip } from './politics.mjs';
import { COMPARED, POLICE, WORLD, killedRate } from './police.mjs';
import { MEMBER, rules } from './rules.mjs';
import { TITLE as TAXES, country as taxList } from './taxes/texte.mjs';
import { duties } from './taxes/obligations.mjs';
import { HELPERS as PAY, SOCIETY, TITLES as SOCIAL, charts as social, notes as socialNotes } from './social.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(TOOLS, '..');
const FIGURES = JSON.parse(fs.readFileSync(path.join(TOOLS, 'figures.json'), 'utf8')).c;
const FIRST = 1974, LAST = 2025, NB = '\u00A0'; // years of the pages
const TITLES = { jour: 'Jour de libération fiscale', taxes: TAXES, chomage: 'Chômage', armee: 'Dépenses militaires et de police', effectifs: 'Militaires et policiers', aide: 'Aide internationale',
  liberte: 'Liberté économique', omc: 'Normes imposées aux produits', foncier: 'Impôt foncier', tues: 'Personnes tuées par la police', blesses: 'Personnes blessées par la police', animaux: 'Animaux visés par la police', compare: 'Tués par la police\u00a0: comparaison', ...SOCIAL };
export const NEW_PANELS = Object.keys(TITLES);

/** Without what an earlier run added. */
const strip = (html) => html.replace(/\/\*plus\*\/[\s\S]*?\/\*fin plus\*\/\n?/g, '').replace(/<!--plus-->[\s\S]*?<!--\/plus-->\n?/g, '');
/** Charts and GDP of a page, as its own script defines them. */
const parse = (html) => {
  const end = html.indexOf('const $=i=>'), start = html.lastIndexOf('<script>{', end) + 9;
  return new Function(`${html.slice(start, end)};return { P, D, HY: typeof HY === 'undefined' ? 0 : HY }`)();
};
const known = {};
export const read = (dir) => (known[dir] ??= ((html) => ({ ...parse(html), unit: +html.match(/window\.DV=\{[^}]*?unit:(\d+)/)[1], sym: html.match(/window\.DV=\{[^}]*?sym:("[^"]*")/)[1] }))(strip(fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8'))));

const share = (values, gdp) => Object.fromEntries(values.map((v, i) => [FIRST + i, v == null || !gdp[i] ? null : v / gdp[i] * 100]).filter(([, v]) => v != null));
/** Amounts in units of `size`, as shares of the GDP of the page, in units of `unit`. */
const amount = (o, size, gdp, unit) => Object.fromEntries(Object.entries(o ?? {}).filter(([y]) => gdp[y - FIRST]).map(([y, v]) => [y, v * size / unit / gdp[y - FIRST] * 100]));
// The OECD has no figure for the social contributions of these.
const NO_CONTRIBUTIONS = ['Laos', 'Ouganda', 'Togo'];
// The spending they publish is below their taxes and contributions: their tax freedom day counts the latter.
const PARTIAL = ['Costa-Rica', 'Taiwan'];
const RECEIPTS = ['Iles-Caimans', 'Monaco']; // no figure for the taxes alone: all public receipts

/** Every figure of a page by year: shares of GDP and rates in %, staff and people in thousands. */
/** Yearly pay of a member of parliament, as a multiple of GDP per head. */
function deputies(dir, pib, unit) {
  const { paie, pop } = SOCIETY[dir], own = paie?.find(([n]) => /^Députés/.test(n))?.[2], out = {};
  for (const [y, v] of Object.entries(own ?? {})) if (pib[y - 1974] && pop?.[y]) out[y] = v / (pib[y - 1974] * unit / pop[y]);
  return out;
}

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
  const spending = share(spent[1], D.pib), taxes = own || RECEIPTS.includes(dir) ? share(total[1], D.pib) : f.taxes, partial = PARTIAL.includes(dir);
  const gaps = Object.keys(taxes).filter((y) => y >= LAST - 6 && spending[y] != null && taxes[y] != null).map((y) => taxes[y] - spending[y]), gap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  if (partial ? gap < 2 : gap > 4) throw new Error(`${dir}: taxes exceed the spending by ${gap.toFixed(1)} % of GDP: review PARTIAL`);
  return {
    taxes, partial, freedom: partial ? taxes : spending, taxesFrom: own ? 'page' : RECEIPTS.includes(dir) ? 'receipts' : f.taxesFrom, taxesOnly: own ? NO_CONTRIBUTIONS.includes(dir) : f.taxesOnly, oil: !own && f.oil,
    spending, jobless: f.jobless, joblessOwn: f.joblessOwn, joblessSame: f.joblessSame, joblessOwnFrom: f.joblessOwnFrom,
    army: some({ ...amount(f.armyAmount, 1e9, D.pib, unit), ...f.army }), police: some(police), policeFrom: f.policeFrom, policeCentral: f.policeCentral, policeMore: !!f.policeMore,
    order: f.order, orderFrom: f.orderFrom, orderCentral: f.orderCentral, forces: f.forces, officers: f.officers, received: f.received, given: f.given, people: f.people,
    mp: deputies(dir, D.pib, unit),
    iso: SOURCE[dir][0], rules: rules(dir), killed: killedRate(dir),
  };
}

// Countries without an army: what there is instead.
const NO_ARMY = { 'Costa-Rica': 'Le Costa Rica n’a plus d’armée depuis 1948.', Islande: 'L’Islande n’a pas d’armée.', Andorre: 'Andorre n’a pas d’armée : la France et l’Espagne assurent sa défense.', Liechtenstein: 'Le Liechtenstein n’a plus d’armée depuis 1868.', Monaco: 'La France assure la défense de Monaco.', Groenland: 'Le Danemark assure la défense du Groenland.', Dominique: 'La Dominique n’a pas d’armée.', Grenade: 'La Grenade n’a pas d’armée.', 'Sainte-Lucie': 'Sainte-Lucie n’a pas d’armée.', 'Saint-Vincent-et-les-Grenadines': 'Saint-Vincent-et-les-Grenadines n’a pas d’armée.', Kiribati: 'Kiribati n’a pas d’armée.', 'Iles-Salomon': 'Les Îles Salomon n’ont pas d’armée.', Nauru: 'Nauru n’a pas d’armée.', Samoa: 'Les Samoa n’ont pas d’armée.', Tuvalu: 'Les Tuvalu n’ont pas d’armée.', Vanuatu: 'Le Vanuatu n’a pas d’armée, seulement une force paramilitaire.', 'Iles-Marshall': 'Les États-Unis assurent la défense des Îles Marshall.', Micronesie: 'Les États-Unis assurent la défense de la Micronésie.', Palaos: 'Les États-Unis assurent la défense des Palaos.', 'Iles-Caimans': 'Le Royaume-Uni assure la défense des îles Caïmans.', Quebec: 'L’armée relève du gouvernement fédéral : voir la page Canada.' };
const EAST = ['Bulgarie', 'Estonie', 'Hongrie', 'Lituanie', 'Pologne', 'Roumanie', 'Russie', 'Tchequie'];
const DISCREET = { Bresil: 'Le Brésil', Chine: 'La Chine', Inde: 'L’Inde', Russie: 'La Russie' };
const years = (o) => { const k = Object.keys(o).map(Number).filter((y) => y >= FIRST && y <= LAST); return [k[0], k.at(-1)]; };
const span = (o) => { const [a, b] = years(o); return a === b ? `en ${a}` : b === LAST ? `depuis ${a}` : `de ${a} à ${b}`; };
const de = (o) => { const [a, b] = years(o); return a === b ? `${a}` : `${a} à ${b}`; };

const NAMES = Object.fromEntries(Object.keys(SOURCE).map((dir) => [dir, () => (NAMES[`_${dir}`] ??= fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8').match(/<title>(.+?) 1974/)[1])]));
function charts(dir) {
  const v = indicators(dir), out = {}, list = (o, digits = 4) => [...Array(LAST - FIRST + 1)].map((_, i) => (o?.[FIRST + i] == null ? null : +o[FIRST + i].toPrecision(digits)));
  const has = (o) => o && list(o).some((x) => x != null);
  // Shares of GDP become amounts in the page, which converts them: "@" marks them.
  const year = (o) => Object.fromEntries(Object.entries(o).map(([y, x]) => [y, x == null ? x : Math.min(100, x)])); // a year has no 13th month
  const line = (name, o, colour, brk) => [name, list(o), colour, ...(brk ? [0, brk] : [])];
  const levies = `les impôts${v.taxesOnly ? '' : ' et cotisations sociales'}`, oil = v.oil >= 5 ? ` Ici, le pétrole et le gaz en paient ${v.oil > Object.values(v.taxes).at(-1) ? 'plus que les impôts' : 'une partie'}.` : '';
  out.jour = { t: TITLES.jour, u: 'jour', m: 'line', d: v.partial ? `Tous ${levies} en part du PIB, reportés sur le calendrier : du 1er janvier à la veille de ce jour, le pays travaille pour l’État. Les dépenses publiées sont incomplètes : le déficit n’est donc pas compté.`
    : `Toutes les dépenses publiques, déficit compris, en part du PIB, reportées sur le calendrier : du 1er janvier à la veille de ce jour, le pays travaille pour l’État.${oil} L’autre courbe ne compte que ${v.taxesFrom === 'receipts' ? 'les recettes publiques' : levies}.`,
    s: [line('Libération fiscale', year(v.freedom), 4), ...(v.partial ? [] : [line(v.taxesFrom === 'receipts' ? 'Libération, recettes seules' : 'Libération, impôts seuls', v.taxes, 0)])] };
  const lv = taxList(dir).chart;
  if (lv) out.taxes = { t: TITLES.taxes, u: '', m: 'line', d: lv.d, s: lv.s.map(([name, o, colour]) => line(name, o, colour)) };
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
  // Economic freedom, rules on products, property tax
  const { free, norms, land, noLandTax } = v.rules;
  if (free) out.liberte = { t: TITLES.liberte, u: 'note', m: 'line', max: 10, d: `Note de 0 à 10 de l’institut Fraser : plus elle est haute, plus les habitants sont libres de travailler, d’acheter, de vendre et d’investir. Elle réunit la taille de l’État, le droit de propriété, la monnaie, les échanges et la réglementation. Avant 2000, un point tous les cinq ans.`,
    s: [line('Indice global', free.all, 1), line('Liberté du travail', free.labour, 2), line('Liberté des entreprises', free.business, 3)].map((s) => [...s.slice(0, 3), 0, 0, 1]) };
  if (norms && Object.values({ ...norms.own, ...norms.eu }).some(Boolean)) {
    const own = Object.fromEntries(Object.keys(norms.own).map((y) => [y, norms.own[y]])), any = Object.values(own).some(Boolean);
    out.omc = { t: TITLES.omc, u: '', m: 'bars', ...(norms.eu && any ? { tot: 'Total' } : {}), d: `Nouvelles règles techniques et sanitaires sur les produits, notifiées dans l’année à l’Organisation mondiale du commerce.${norms.eu ? ` Celles de l’Union européenne s’appliquent ici${MEMBER[v.iso] > 1995 ? ` depuis l’adhésion, en ${MEMBER[v.iso]}` : ''}${dir === 'Royaume-Uni' ? ' jusqu’en 2020' : ''}.` : ''} Un pays peut en déclarer peu et en avoir beaucoup.`,
      s: [...(any ? [['Règles du pays', list(own, 9), 1]] : []), ...(norms.eu ? [line('Règles de l’Union européenne', Object.fromEntries(Object.keys(own).map((y) => [y, norms.eu[y] ?? 0])), 3)] : [])] };
  }
  if (land && dir !== 'Quebec') out.foncier = land.measured
    ? { t: TITLES.foncier, u: 'taux', m: 'line', d: `Taux moyen : impôts annuels sur les biens immobiliers, rapportés à la valeur de tous les logements, terrain compris. Les bureaux et les usines paient aussi : le taux est donc un peu surestimé. En ${years(land.gdp)[1]}, ces impôts pèsent ${fr(Object.values(land.gdp).at(-1))}${NB}% du PIB.`, s: [line('Taux moyen de l’impôt foncier', land.rate, 5)] }
    : { t: TITLES.foncier, u: 'e', m: 'line', d: 'Impôts annuels sur les biens immobiliers. Le taux moyen n’est pas calculé, faute de relevé national de la valeur des logements.', s: [line('Impôt foncier', land.gdp, 5)] };
  // Victims of the police
  const p = POLICE[dir] ?? {};
  for (const [id, k, colours] of [['tues', 'killed', [4, 0]], ['blesses', 'hurt', [2]], ['animaux', 'animals', [6]]]) if (p[k]) out[id] = { t: TITLES[id], u: '', m: 'bars', ...(p[k].tot ? { tot: p[k].tot } : {}), d: p[k].d, s: p[k].s.map(([name, o], i) => [name, list(o, 9), colours[i]]) };
  if (p.bars) out.compare = { t: 'Victimes de la police\u00a0: bilan', u: 'barres', d: p.barsText, h: p.bars.length * 30 + 4, b: p.bars.map(([name, n]) => [name, n, 1]), s: [] };
  else {
    const mine = v.killed, rows = COMPARED.filter((c) => c !== dir).map((c) => [NAMES[c](), killedRate(c)]).concat([[NAMES[dir](), mine, 1]]).sort((a, b) => (b[1]?.rate ?? -1) - (a[1]?.rate ?? -1));
    out.compare = { t: TITLES.compare, u: 'barres', d: `Personnes tuées par la police pour un million d’habitants, dernière année connue.${mine ? ` ${NAMES[dir]()} : ${fr(mine.killed, 0)}${mine.killed > 1 ? ' morts' : ' mort'} en ${mine.year}${mine.world ? ', d’après un décompte mondial' : ''}.` : ' Aucun chiffre fiable n’a été trouvé pour ce pays : ce silence ne veut pas dire qu’il n’y a pas de morts.'}`, h: rows.length * 30 + 4,
      b: rows.map(([name, k, own]) => [name, k ? +k.rate.toPrecision(3) : null, own ? 1 : 0]), s: [] };
  }
  Object.assign(out, social(dir));
  return { out, v };
}
const fr = (x, d = x < 0.095 ? 2 : 1) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const jumps = (o) => { const e = Object.entries(o); return e.some(([, x], i) => i && Math.abs(Math.log(x / e[i - 1][1])) > 0.25); };

const LINK = (url, text) => `<a href="${url}">${text}</a>`;
const BANK = (code, iso, text) => LINK(`https://data.worldbank.org/indicator/${code}${iso ? `?locations=${iso}` : ''}`, text);
const TAX_SOURCE = {
  page: () => 'même source que le graphique des impôts', receipts: () => 'recettes publiques du graphique des impôts : le détail des seuls impôts n’a pas été trouvé',
  world: (o) => `${LINK('https://data.imf.org/en/datasets/IMF.FAD:WORLD', 'base mondiale des recettes publiques du FMI')}, ${span(o)} : toutes les administrations quand elles sont connues, sinon l’État central`,
  oecd: (o) => `${LINK('https://www.oecd.org/en/data/datasets/global-revenue-statistics-database.html', 'OCDE, base mondiale des recettes publiques')}${years(o)[0] < 2012 ? `, et ${LINK('https://data.imf.org/en/datasets/IMF.FAD:WORLD', 'FMI')} avant 2012` : ''}, ${span(o)}`,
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
  const taxes = `revenu, sociétés, TVA et autres taxes sur la consommation, carburants, tabac, douanes, foncier, successions${v.taxesOnly ? '. Les cotisations sociales, non publiées, n’y sont pas' : ', et cotisations sociales des salariés et des employeurs'}`, from = TAX_SOURCE[v.taxesFrom](v.taxes);
  const example = `Le total est rapporté au PIB : 25${NB}% du PIB mènent au 2${NB}avril`, mean = `C’est une moyenne nationale, où comptent aussi les revenus peu taxés. En rapportant les seuls prélèvements au coût complet d’un salarié moyen, l’${LINK('https://www.institutmolinari.org/wp-content/uploads/2026/07/etude-fardeau-fiscal-eu-2026.pdf', 'Institut Molinari')} trouve le 22${NB}juillet 2026 pour la France.`;
  li.push(v.partial ? `<b>Jour de libération fiscale.</b> Tous les impôts sont comptés : ${taxes}. ${example}. Sur les autres pages, ce sont toutes les dépenses publiques, déficit compris. Ici, les dépenses publiées sont inférieures aux prélèvements, sans doute faute de compter la sécurité sociale : elles donneraient une date trop précoce. ${mean} Source : ${from}.`
    : `<b>Jour de libération fiscale.</b> Toutes les dépenses publiques sont comptées, qu’elles soient payées par les impôts d’aujourd’hui ou, à travers le déficit, par ceux de demain. ${example}. Une part peut aussi être payée par ${v.oil >= 5 ? 'le pétrole et le gaz, ' : ''}des redevances, des dividendes ou l’aide étrangère. Source : celle du graphique des dépenses.${Object.values(v.freedom).some((x) => x >= 100) ? ` Quand les dépenses dépassent le PIB de l’année, la courbe s’arrête au 31${NB}décembre.` : ''} L’autre courbe ne compte que ${v.taxesFrom === 'receipts' ? 'les recettes publiques' : `les prélèvements : ${taxes}`}. Source : ${from}. ${mean}`);
  li.push(taxList(dir).note);
  li.push(duties(dir).note);
  if (out.chomage) li.push(`<b>Chômage.</b> ${has(v.jobless) ? `Estimation de l’OIT, reprise par la ${BANK('SL.UEM.TOTL.ZS', '', 'Banque mondiale')}. ` : ''}${has(v.joblessOwn) ? `Chiffre national : ${OWN_SOURCE[v.joblessOwnFrom]}. ` : ''}Là où presque personne ne peut vivre sans travailler, un taux bas n’est pas un signe de prospérité.`);
  else li.push('<b>Chômage : pas de graphique.</b> Aucune série annuelle n’a été trouvée.');
  const how = [];
  if (out.armee?.s.some((s) => s[0] === 'Armée')) how.push(`Armée : ${LINK('https://www.sipri.org/databases/milex', 'SIPRI')}, repris par ${LINK('https://ourworldindata.org/grapher/military-spending-as-a-share-of-gdp-sipri', 'Our World in Data')}, en part du PIB.${dir === 'Bielorussie' ? ' Pour la Biélorussie, ces parts sont celles de la Géorgie, par erreur : elles sont recalculées ici d’après les montants en roubles.' : ''}${dir === 'Cuba' ? ' Avant 2009 : montants en pesos, rapportés au PIB.' : ''}`);
  if (has(v.police)) how.push(`Police : ${POLICE_SOURCE[v.policeFrom]}${v.policeMore ? ` et ${LINK('https://ec.europa.eu/eurostat/databrowser/view/gov_10a_exp', 'Eurostat')}` : ''}.`);
  if (has(v.order)) how.push(`Police, justice, prisons et pompiers : ${POLICE_SOURCE[v.orderFrom]}.`);
  if (out.armee) li.push(`<b>${out.armee.t}.</b> ${how.join(' ')}`); else li.push(`<b>Dépenses militaires et de police : pas de graphique.</b> ${NO_ARMY[dir] ?? 'Aucune série n’a été trouvée pour l’armée.'} Les dépenses de police n’ont pas été trouvées.`);
  if (out.effectifs) li.push(`<b>${out.effectifs.t}.</b> ${has(v.forces) ? `Militaires : International Institute for Strategic Studies, repris par la ${BANK('MS.MIL.TOTL.P1', '', 'Banque mondiale')}. ` : ''}${has(v.officers) ? `Policiers : ${dir === 'Quebec' || dir === 'Canada' ? POLICE_SOURCE.statcan : dir === 'Royaume-Uni' ? `${LINK('https://www.gov.uk/government/statistics/police-workforce-england-and-wales-31-march-2025', 'ministère britannique de l’Intérieur')} pour l’Angleterre et le pays de Galles, ${LINK('https://data.unodc.org/datareport/cjs-personnel', 'ONU')} pour l’Écosse et l’Irlande du Nord` : `${LINK('https://data.unodc.org/datareport/cjs-personnel', 'Office des Nations unies contre la drogue et le crime')}`}. Les pays ne comptent pas tous les mêmes corps, et une gendarmerie peut figurer dans les deux séries.` : ''}`.trim());
  else li.push(`<b>Militaires et policiers : pas de graphique.</b> ${NO_ARMY[dir] ?? ''} Le nombre de policiers n’a pas été trouvé.`.replace('  ', ' '));
  if (out.aide) li.push(`<b>Aide internationale.</b> ${LINK('https://www.oecd.org/en/topics/official-development-assistance-oda.html', 'OCDE, Comité d’aide au développement')}. Montants en dollars, rapportés au PIB en dollars de la même année. Les annulations de dettes y sont comptées comme une aide.${dir === 'Cuba' ? ' Jusqu’en 2020, le PIB est converti au cours officiel, qui le gonflait : l’aide pesait donc davantage que la courbe ne le montre.' : ''}`);
  else li.push(`<b>Aide internationale : pas de graphique.</b> ${{ Quebec: 'Elle relève du gouvernement fédéral : voir la page Canada.', 'Iles-Caimans': 'Le territoire ne figure ni parmi les pays aidés, ni parmi ceux qui versent une aide.', Russie: 'La Russie ne déclare pas à l’OCDE l’aide qu’elle verse. Celle qu’elle a reçue dans les années 1990 était classée à part.' }[dir] ?? 'Aucune série n’a été trouvée.'}`);
  li.push(...moreNotes(dir, { out, v }), ...socialNotes(dir));
  return li.map((s) => `<li>${s}</li>`).join('\n');
}
function moreNotes(dir, { out, v }) {
  const li = [], { free, heritage, norms, land, noLandTax, labour, orders, professions } = v.rules, p = POLICE[dir] ?? {};
  const other = heritage && `${LINK(heritage.url, `Index of Economic Freedom, édition ${heritage.year}`)}. Il va de 0 à 100 et juge le droit, la taille de l’État, la réglementation et l’ouverture des marchés`;
  if (free) li.push(`<b>Liberté économique.</b> Deux indices portent presque le même nom, mais n’ont ni la même échelle ni la même méthode : leurs notes ne se comparent pas. Celui du graphique, de 0 à 10, vient de l’${LINK('https://www.fraserinstitute.org/economic-freedom/dataset', 'institut Fraser')} : J. Gwartney, R. Lawson, R. Murphy et M. Mitchell, <i>Economic Freedom Dataset</i>, 2026. L’indice global suit la série corrigée pour les comparaisons dans le temps. « Liberté du travail » : salaire minimum, embauche, licenciement, horaires, conscription. « Liberté des entreprises » : poids des règlements, bureaucratie, impartialité de l’administration, temps passé à payer l’impôt.${heritage ? ` Celui de la fondation Heritage : ${other}.` : ' L’autre, celui de la fondation Heritage, ne classe pas ce pays.'}`);
  else if (heritage) li.push(`<b>Liberté économique : pas de graphique.</b> L’institut Fraser ne classe pas ce pays. La note en haut de page est celle de la fondation Heritage : ${other}.`);
  else if (dir === 'Quebec') li.push(`<b>Liberté économique : pas de graphique.</b> L’indice mondial ne classe pas les provinces. La note en haut de page vient de l’indice nord-américain de l’${LINK('https://efotw.org/north-america/dataset/', 'Institut Fraser')}, tous niveaux de gouvernement réunis ; elle ne se compare pas à celle des pays.`);
  else li.push(`<b>Liberté économique : pas de graphique.</b> L’${LINK('https://www.fraserinstitute.org/economic-freedom/dataset', 'Institut Fraser')} ne classe pas ce pays.`);
  if (norms) li.push(`<b>Normes sur les produits.</b> ${LINK('https://eping.wto.org/', 'Organisation mondiale du commerce, base ePing')} : obstacles techniques au commerce et mesures sanitaires, comptés par notification. Un même texte peut être notifié deux fois, et tous ne sont pas adoptés ensuite.${norms.eu ? ' Les règles déjà en vigueur dans l’Union avant l’adhésion sont comprises dans le total en haut de page.' : ''}`);
  else li.push(`<b>Normes sur les produits : pas de chiffre.</b> ${dir === 'Quebec' ? 'Elles sont notifiées par le gouvernement fédéral : voir la page Canada.' : 'Aucune n’est notifiée à l’Organisation mondiale du commerce, dont la plupart de ces pays ne sont pas membres.'}`);
  if (labour) li.push(`<b>Textes sur le travail.</b> ${LINK('https://natlex.ilo.org/', 'Organisation internationale du travail, registre NATLEX')}, relevé en ${labour.year} : lois, décrets et arrêtés sur le travail et la sécurité sociale. Le registre n’est pas exhaustif et garde des textes abrogés : il se compare mal d’un pays à l’autre.`);
  else li.push('<b>Textes sur le travail : pas de chiffre.</b> Le registre de l’Organisation internationale du travail ne suit pas ce pays.'.replace('ce pays', dir === 'Quebec' ? 'les provinces' : 'ce pays'));
  if (dir === 'Quebec') li.push(`<b>Impôt foncier.</b> Taxes des 1 008 municipalités locales en 2025, 17,9 milliards de dollars (${LINK('https://www.donneesquebec.ca/recherche/dataset/20673c5c-f672-4387-ae9d-378ac6fa8be0', 'rapports financiers')}), rapportées à la valeur imposable uniformisée des immeubles, 1 850 milliards (${LINK('https://www.donneesquebec.ca/recherche/dataset/richesse-fonciere-uniformisee', 'richesse foncière')}). La taxe scolaire n’est pas comprise.`);
  else if (land) li.push(`<b>Impôt foncier.</b> ${LINK('https://www.oecd.org/en/data/datasets/global-revenue-statistics-database.html', 'OCDE, base mondiale des recettes publiques')}, impôts périodiques sur la propriété immobilière. Les sauts viennent de réformes ou d’un changement de classement.${land.measured ? ` Valeur des logements : ${LINK('https://wid.world/', 'World Inequality Database')}. C’est une moyenne nationale : le taux d’une commune peut être bien différent.` : ''}`);
  else li.push(`<b>Impôt foncier${noLandTax ? '.</b> Le pays n’a pas d’impôt annuel sur les biens immobiliers' : ' : pas de graphique.</b> Aucune recette n’est publiée à part'}${noLandTax ? ` (${LINK('https://www.imidaily.com/analysis/countries-with-no-property-tax/', 'IMI Daily')})` : ''}.`);
  if (orders || professions) li.push(`<b>Professions.</b> ${orders ? `Ordres professionnels : ${LINK(orders.url, orders.name)}${orders.year ? '' : ' ; la date du décompte n’est pas connue'}. ` : 'Nombre d’ordres professionnels : non trouvé. '}${professions ? `Professions réglementées : ${LINK('https://ec.europa.eu/growth/tools-databases/regprof/', 'base de la Commission européenne')}, décembre 2026. Certains pays y détaillent chaque spécialité, d’autres non.` : ''}`.trim());
  else li.push('<b>Ordres professionnels.</b> Nombre non trouvé.');
  const none = [p.killed || p.bars ? '' : 'de personnes tuées', p.hurt || p.bars ? '' : 'de blessés', p.animals ? '' : 'd’animaux abattus'].filter(Boolean), from = p.from ?? (v.killed ? [WORLD] : []);
  li.push(`<b>Victimes de la police.</b> ${from.length ? `Sources : ${from.map(([url, name]) => LINK(url, name)).join(' ; ')}. ` : ''}${p.more ? `${p.more} ` : ''}${none.length ? `Aucune série annuelle ${none.join(', ').replace(/, ([^,]+)$/, ' ni $1')} n’a été trouvée. ` : ''}${dir === 'Quebec' ? '' : `Les définitions varient : tirs seulement, ou toute mort liée à une intervention. Pour les pays sans décompte national, la comparaison reprend celui de 2021 du ${LINK(...WORLD)} ; un zéro y signifie le plus souvent que rien n’est publié, et n’est donc pas repris. Un chiffre bas peut n’être qu’un chiffre caché.`}`.trim());
  return li;
}
const has = (o) => o && Object.keys(o).some((y) => y >= FIRST && y <= LAST);

// Small amounts of the new charts: more decimals on the axis and in the table, millions instead of 0.0 billion in the legend.
const SMALL = `let PID='';const digits=s=>{let d=0;while(d<6&&Math.abs(s*10**d-Math.round(s*10**d))>1e-6)d++;return d},small=v=>{if(un.value=='g')return nf(v,Math.abs(v)<.005?3:2)+' %';const q=unit('e'),a=Math.abs(v),[k,w]=q.startsWith(' 000 Md')?[1e3,q.slice(4)]:q.startsWith(' Md')?[1e3,' M'+q.slice(3)]:[1,q];return nf(v*k,k>1&&a*k>=10?0:a*k<.1?3:1)+w};`;
// Horizontal bars, for comparisons that have no years.
const BARS = "const bars=p=>{const e=$('s-'+p.id),w=W(e),z=w<520,l=z?0:Math.min(240,w*.42),H=z?48:30,k=(w-l-56)/(Math.max(...p.b.map(r=>r[1]||0))||1),B=o=>o?' style=\"fill:var(--ink);font-weight:600\"':'';e.setAttribute('height',p.b.length*H+4);e.innerHTML=p.b.map(([t,v,o],i)=>{const y=i*H+(z?20:4),q=v?Math.max(1.5,v*k):0;return`<text x=\"${z?0:l-10}\" y=\"${z?y-5:y+15}\"${z?'':' text-anchor=\"end\"'}${B(o)}>${t}</text>${q?`<rect x=\"${l}\" y=\"${y}\" width=\"${q}\" height=\"21\" fill=\"${col(o?1:0)}\"/>`:''}<text x=\"${l+q+(q?8:0)}\" y=\"${y+15}\"${B(o)}>${v==n?'pas de chiffre fiable':nf(v,v%1?v<.095?2:v<9.95?1:0:0)}</text>`}).join('')};";
const HELPERS = `${PAY}${SMALL}${BARS}const PCT=a=>a.map((v,i)=>v==n||D.pib[i]==n?n:+(v*D.pib[i]/100).toPrecision(6)),MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'],MO=['janv.','févr.','mars','avr.','mai','juin','juill.','août','sept.','oct.','nov.','déc.','fin déc.'],jour=v=>{if(v>=100)return'jamais';const d=new Date(Date.UTC(2025,0,1+Math.floor(v*3.65+1e-9))),q=d.getUTCDate();return(q==1?'1er':q)+' '+MOIS[d.getUTCMonth()]};`;
// Scale of the freedom day: a line every month or every other month (all months equal: less than two days off).
// More departures than arrivals: the steps follow the whole height, not the highest value.
const AXIS = "(PID=p.id,p.u=='jour')?(m=>{const q=m>33?50/3:25/3;return[q,Math.max(2,Math.ceil(m/q))*q]})(Math.max(...V.flat().filter(v=>v!=n))):p.id=='immigration'?(a=>{const l=Math.min(0,...a),h=Math.max(0,...a),q=nice(h-l)[0];return[q,Math.ceil(h/q-1e-9)*q]})(V.flat().filter(v=>v!=n)):";
const once = (text, from, to, what) => { if (text.split(from).length !== 2) throw new Error(`${what}: "${from.slice(0, 50)}" found ${text.split(from).length - 1} times`); return text.replace(from, () => to); };
const wrap = (s) => `/*plus*/${s}/*fin plus*/`;

export function render(dir, html, { out, v }) {
  html = strip(html);
  // The list ends with "];", on a line of its own or not.
  const start = html.indexOf('const P=[\n') + 10, end = html.indexOf('];\n', start), lines = html.slice(start, end).trimEnd().split('\n');
  if (start < 10 || end < start || lines.some((l) => !/^\{\s*"?id"?:/.test(l))) throw new Error(`${dir}: the list of charts has changed`);
  const js = ([id, p]) => `${JSON.stringify({ id, ...p, s: 0 }).slice(0, -2)}[${p.s.map((s) => { const [name, values, ...rest] = s, a = `[${values.map((x) => x ?? 'null').join(',')}]`; return `[${JSON.stringify(name)},${p.u === 'e' ? `PCT(${a})` : a},${rest.join(',')}]`; }).join(',')}]},`;
  const { jour, taxes, ...rest } = out, at = lines.findIndex((l) => /^\{\s*"?id"?:\s*["']impots["']/.test(l)), alone = html[end - 1] === '\n', more = Object.entries(rest).map(js).join('\n');
  if (at < 0) throw new Error(`${dir}: no chart on taxes`);
  // The freedom day and the number of taxes follow the chart on taxes; the others come last. Removing them gives the original file back.
  const body = lines.slice(0, at + 1).join('\n'), tail = lines.slice(at + 1).join('\n');
  html = `${html.slice(0, start - 10)}${wrap((html.includes('window.DV={') ? '' : `const DV={on:0,unit:${read(dir).unit},sym:${read(dir).sym},k:v=>v,n:v=>v};`) + HELPERS + chartStrip(dir))}\n${html.slice(start - 10, start)}${body}\n${wrap(js(['jour', jour]) + (taxes ? `\n${js(['taxes', taxes])}` : ''))}\n${tail}${alone ? '\n' : ''}${wrap(`${tail.endsWith(',') ? '' : ',\n'}${more}`)}${alone ? '\n' : ''}${html.slice(end)}`;
  html = once(html, "v==n?'n. d.':", `v==n?'n. d.':${wrap("u=='sal'?salf(v):u=='pm'?nf(v,v<10?2:v<100?1:0):u=='jour'?jour(v)+' ('+(v<100?nf(v,1)+' %':'plus de 100 %')+')':u=='note'?nf(v,2):u=='taux'?nf(v,2)+' %':u=='e'&&v&&/armee|aide|foncier/.test(PID)&&Math.abs(v)<(un.value=='g'?.095:.95)?small(v):")}`, dir);
  html = once(html, '[s,mx]=nice(', `[s,mx]=${wrap(AXIS)}nice(`, dir);
  html = once(html, 'text-anchor="end">${nf(v,v%1?', `text-anchor="end">\${${wrap("p.u=='sal'?(v>=1e6?nf(v/1e6,s<1e5?2:s<1e6?1:0)+' M':v>=1e4?nf(v/1e3)+' k':nf(v,v%1?1:0)):p.u=='jour'?MO[Math.round(v*.12)]:p.u=='taux'||p.u=='e'&&s<.5&&/armee|aide|foncier/.test(p.id)?nf(v,v?digits(s):0):")}nf(v,v%1?`, dir);
  html = once(html, 'const draw=p=>{', `const draw=p=>{${wrap('if(p.b)return bars(p);')}`, dir);
  html = once(html, "(p.u=='%'||p.u=='e'&&un.value=='g')", `(${wrap("p.u=='taux'||")}p.u=='%'||p.u=='e'&&un.value=='g')`, dir);
  // The line of governments, between the curves and the years. A value stands in the middle of its year.
  html = once(html, 'e.innerHTML=g+xax(e,h)', `e.innerHTML=g+${wrap('gov(t=>X(e,t-.5),H+3)+')}xax(e,h)`, dir);
  const base = html.match(/,x=t=>ML-\w+\+\(t-(BASE|\d{4})\)/)[1];
  html = once(html, 'e.innerHTML=g}', `e.innerHTML=g${wrap(`+gov(t=>x(t-.5),H+3,${base}+.5,2025.5)`)}}`, dir);
  // The oldest page cannot draw a line across missing years.
  if (html.includes('else seg(a).forEach(')) html = once(html, 'else seg(a).forEach(', `else ${wrap('(q[5]?{forEach:f=>f(seg(a).flat())}:')}seg(a)${wrap(')')}.forEach(`, dir);
  html = once(html, "conv=(v,i,u)=>v==n?n:", `conv=(v,i,u)=>v==n?n:${wrap("u=='sal'?sal(v,i):")}`, dir);
  const cell = html.includes("nf(v,['e'") ? 'v' : 'c[1][i]';
  html = once(html, `nf(${cell},['e'`, `${wrap(`c[2]=='sal'?(c[1][i]==n?'–':nf(DV.n(c[1][i],i)*(DV.on?DV.unit/U0:1))):c[2]=='pm'?(${cell}==n?'–':nf(${cell},${cell}<10?2:1)):c[2]=='jour'?jour(${cell}):c[2]=='note'||c[2]=='taux'?${cell}==n?'–':nf(${cell},2):c[2]=='e'&&/^(Aide |Dépenses (militaires|de police)|Armée|Police|Impôt foncier)/.test(c[0])&&${cell}&&Math.abs(${cell})<1?nf(${cell},Math.abs(${cell})<.01?5:Math.abs(${cell})<.1?4:3):`)}nf(${cell},['e'`, dir);
  // "Rien n’est estimé" is about what we do with the figures, not about what international bodies publish.
  const guess = [has(v.jobless) && 'le chômage', out.armee?.s.some((s) => s[0] === 'Armée') && 'les dépenses militaires', out.immigration && 'le solde migratoire', out.foncier?.u === 'taux' && 'la valeur des logements'].filter(Boolean);
  if (guess.length) html = html.replace(/rien n’est estimé( dans les courbes ni dans le tableau)?/, (m) => `${m}<!--plus-->, à part ${guess.join(', ').replace(/, ([^,]+)$/, ' et $1')}, qui ${guess.length + (guess[0] === 'les dépenses militaires') > 1 ? 'sont des estimations' : 'est une estimation'} d’organismes internationaux<!--/plus-->`);
  const foot = html.lastIndexOf('</ul></div></footer>');
  if (foot < 0) throw new Error(`${dir}: footer not found`);
  return `${html.slice(0, foot)}<!--plus-->${notes(dir, { out, v })}\n<!--/plus-->${html.slice(foot)}`;
}

/** The same figures in the CSV file, as shares of GDP. */
function csv(dir, { out, v }) {
  const folder = path.join(ROOT, dir, 'export'), file = path.join(folder, fs.readdirSync(folder).find((f) => f.endsWith('.csv')));
  const text = fs.readFileSync(file, 'utf8'), end = text.includes('\r\n') ? '\r\n' : '\n', rows = text.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/).map((l) => [...l.matchAll(/("(?:[^"]|"")*"|[^;]*)(;|$)/g)].map((m) => m[1]).slice(0, l.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/).length));
  const mine = /^"?(Jour de libération fiscale|Nombre d’impôts et de taxes|Chômage|Dépenses militaires|Dépenses de police|Militaires|Policiers|Forces paramilitaires|Aide internationale|Liberté économique|Normes imposées aux produits|Impôt foncier|Personnes (tuées|blessées) par la police|Animaux visés par la police|Immigration|Habitants nés à l’étranger|Homicides|Violences|Vols et cambriolages|Crimes et délits enregistrés|Salaire des dirigeants)/;
  const keep = rows[0].map((h, i) => (mine.test(h) ? -1 : i)).filter((i) => i >= 0);
  const added = Object.values(out).flatMap((p) => p.s.map((s, i) => p.u === 'jour' ? [`${p.t} : ${i || v.partial ? (v.taxesFrom === 'receipts' ? 'recettes publiques' : v.taxesOnly ? 'impôts' : 'impôts et cotisations') : 'dépenses publiques'} (% du PIB)`, i ? s[1] : s[1].map((x, n) => (x === 100 ? +v.freedom[FIRST + n].toPrecision(4) : x))] : [ `${p.t}${p.s.length > 1 || p.u === 'e' ? ` : ${s[0]}` : ''} (${{ e: '% du PIB', note: 'note sur 10', taux: '% de la valeur des logements', '': 'nombre', pm: 'pour 100 000 habitants', sal: 'par an, monnaie de la page' }[p.u] ?? p.u})`, s[1]]));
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
