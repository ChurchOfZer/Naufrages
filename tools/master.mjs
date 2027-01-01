// Writes index.html, the page that links to every country page: maps, then one tile per page with its curve and debt clock.
//
//   node tools/clocks.mjs && node tools/panels.mjs && node tools/master.mjs
//
// The first menu above the tiles sorts them, in either direction; the menu converts the debt clocks (devises.js); pdf.js makes the PDF files.
// Everything is read from the country pages: headline, comparison chart (export/site-svg/comparaison.svg) and CSV.
// tools/map.json holds the outlines of the two maps, drawn from Natural Earth (public domain).
import { tile as taxTile } from './taxes/texte.mjs';
import { dutyTile } from './taxes/obligations.mjs';
import crypto from 'node:crypto';
import { SEARCH_CSS, SEARCH_SCRIPT, SEARCH_STATUS, searchField } from './recherche.mjs';
import fs from 'node:fs';
import { write } from './ecrire.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, clocks } from './clocks.mjs';
import { BUTTON_CSS, CODE, DAY, RATE, RATES_DAY, VERSION, flag, pdfButton, PACE_CSS, pace, topBar } from './currency.mjs';
import { HERITAGE_EDITION } from './rules.mjs';
import { indicators } from './panels.mjs';
import { COLOURS, STRIP_CSS, TONE_CSS, share as reign, strip, years as reigned } from './politics.mjs';
import { SOCIETY } from './social.mjs';
import { SWITCH_CSS, switcher } from './local/commutateur.mjs';
import { CROWNED, NOT_RATED, SOURCE, YEAR as REGIME_YEAR, crown, regime } from './regimes.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAP = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/map.json'), 'utf8'));
const NB = '\u00A0';

// First curve of each tile: the series named in the headline of the page.
const SERIES = {
  dette: { colour: '#257de0', name: 'Dette publique', label: /^Dette (publique|du Québec|totale)/ },
  impots: { colour: '#f2a600', name: 'Impôts et cotisations', label: /^Impôts/ },
  depenses: { colour: '#ee7fac', name: 'Dépenses publiques', label: /^Dépenses publiques/ },
};
const PIB = '#7a868d';
const NO_CLOCK = { Argentine: 'monnaie trop instable', Zimbabwe: 'monnaie trop instable', Venezuela: 'dette non publiée depuis 2015', Yemen: 'dette non publiée depuis 2015', Erythree: 'dette non publiée depuis 2019', Monaco: 'l’État n’a pas de dette', Syrie: 'dette non publiée depuis 2010', Groenland: 'dette non publiée', Cuba: 'dette totale non publiée' };

const num = (s) => parseFloat(s.replace(',', '.'));

const odd = [];
function country(dir) {
  const html = fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8');
  const name = html.match(/<title>(.+?) 1974/)[1];
  const headline = html.match(/<h1>(.+?)<\/h1>/)[1];
  const since = +headline.match(/(?:Depuis|De) (\d{4})/)[1];
  const key = /impôts/.test(headline) ? 'impots' : /dépenses publiques/.test(headline) ? 'depenses' : 'dette';
  const svg = fs.readFileSync(path.join(ROOT, dir, 'export/site-svg/comparaison.svg'), 'utf8').replace(/&#160;/g, ' ');

  // Vertical scale: the gridlines carry "× 1", "× 2"... as labels, each doubling is the same height.
  const grid = [...svg.matchAll(/<line x1="138" [^>]*y1="([\d.]+)"[^>]*><\/line><text[^>]*text-anchor="end">× ([\d,]+)<\/text>/g)].map((m) => [num(m[2]), +m[1]]);
  // × 1 itself has no line when each line stands for several doublings.
  const [low, high] = [grid[0], grid.at(-1)], perDoubling = (low[1] - high[1]) / Math.log2(high[0] / low[0]), y1 = low[1] + Math.log2(low[0]) * perDoubling;
  // Horizontal scale: from the year labels.
  const years = [...svg.matchAll(/<text x="([\d.]+)" [^>]*text-anchor="middle">(\d{4})<\/text>/g)].map((m) => [+m[2], +m[1]]);
  const [a, b] = [years[0], years.at(-1)];
  const perYear = (b[1] - a[1]) / (b[0] - a[0]);

  const curve = (colour) => svg.match(new RegExp(`<path fill="none" stroke="${colour}"[^>]* d="M([^"]+)"`))[1].split('L')
    .map((p) => p.trim().split(' ').map(Number))
    .map(([x, y]) => [a[0] + (x - a[1]) / perYear, 2 ** ((y1 - y) / perDoubling)]);
  const labels = [...svg.matchAll(/text-anchor="start">([^<]*?) × ([\d,]+)([^<]*)<\/text>/g)].map((m) => [m[1], m[2], m[3].trim()]);
  const label = (re) => labels.find((l) => re.test(l[0]) && !/multipli|divis/.test(l[0]));
  // The chart must be the one of this page: its last values are those of the headline ("multipliée par 4,1, l’économie par 3,7").
  const told = [...headline.matchAll(/par (?:près de )?([\d,]+)/g)].map((q) => Math.abs(Math.log(num(q[1]))));
  for (const [, v] of [label(SERIES[key].label), label(/^PIB/)]) if (!told.some((t) => Math.abs(t - Math.abs(Math.log(num(v)))) < 0.12)) throw new Error(`${dir}: "${headline}" but the chart says × ${v}`);
  return { dir, name, since, key, main: curve(SERIES[key].colour), pib: curve(PIB), mainLabel: label(SERIES[key].label), pibLabel: label(/^PIB/), pinkLabel: label(SERIES.depenses.label), ...clocks(dir), more: indicators(dir) };
}

// Québec keeps its full page, listed with the provinces (tools/local/portails.mjs), not with the countries.
const list = Object.keys(PAGES).filter((d) => d !== 'Quebec').map(country).sort((p, q) => p.name.localeCompare(q.name, 'fr'));
for (const c of list) if (!c.debt && !NO_CLOCK[c.dir]) throw new Error(`${c.dir}: no debt clock and no reason given`);

// Curve of public spending, without inflation: its share of GDP times the GDP curve, 1 in the first year. A tile whose first curve is already the spending has no second one.
// Checked against the curve of the page itself (export/site-svg/comparaison.svg) wherever it draws the same series.
for (const c of list) {
  if (c.key === 'depenses') continue;
  const o = c.more.spending, pts = c.pib.map(([t, v]) => [t, o[Math.floor(t + 0.01)] > 0 ? v * o[Math.floor(t + 0.01)] : null]).filter((p) => p[1]);
  if (pts.length < 4) continue;
  c.spent = pts.map(([t, v]) => [t, v / pts[0][1]]); c.spentFrom = Math.floor(pts[0][0] + 0.01);
  if (c.pinkLabel) { const mine = c.spent.at(-1)[1], page = num(c.pinkLabel[1]); if (Math.abs(Math.log(mine / page)) > 0.12) odd.push(`${c.name} ${mine.toFixed(2)} / ${page}`); }
}

// Tiles
const all = list.flatMap((c) => [...c.main, ...c.pib, ...(c.spent ?? [])].map((p) => p[1]));
// A few curves plunge far below the others: they leave the frame, and the note above the tiles says so.
const FLOOR = 0.22;
const below = list.filter((c) => [...c.main, ...c.pib, ...(c.spent ?? [])].some((p) => p[1] < FLOOR)).map((c) => c.name);
const lo = Math.log2(Math.max(FLOOR, Math.min(...all))), hi = Math.log2(Math.max(...all)) + 0.15;
const W = 510, H = 150;
// Room for 2026, the current year of the line of governments.
const x = (year) => ((year - 1974) / 52 * W).toFixed(1);
// Line of governments, below the curves.
const STRIP = { gap: 6, height: 9 }, TOTAL = H + STRIP.gap + STRIP.height;
const y = (v) => (H - (Math.log2(v) - lo) / (hi - lo) * H).toFixed(1);
const line = (pts) => 'M' + pts.map(([t, v]) => `${x(t)} ${y(v)}`).join('L');
const ticks = [];
for (let e = Math.ceil(lo); e <= hi; e++) if (e) ticks.push(`M0 ${y(2 ** e)}H${W}`);
const fr = (v) => v.toLocaleString('fr-FR').replace(/\s/g, NB);

const clock = (c) => {
  if (!c.debt) return `<p class="d">Pas de compteur de dette : ${NO_CLOCK[c.dir]}</p>`;
  const sign = PAGES[c.dir].cur[0], long = `${fr(c.debt.value)} ${sign}`.length > 26;
  return `<p class="d">Dette publique à cet instant <b class="${pace(c.debt.rate)}${long ? ' l' : ''}" data-c="${CODE[c.dir]}" data-v="${c.debt.value}" data-r="${c.debt.rate.toFixed(3)}" data-t="${c.debt.date}T00:00:00Z">${fr(c.debt.value)}<span>${NB}${sign}</span></b></p>`;
};
const YEARLY = 365.25 * 86400;
/** Change of the debt over the last year, in %. */
const change = (c) => c.debt && c.debt.rate * YEARLY / (c.debt.value - c.debt.rate * YEARLY) * 100;
const names = Object.fromEntries(list.map((c) => [c.dir, c.name]));
const listed = (dirs) => dirs.map((d) => names[d]).sort((p, q) => p.localeCompare(q, 'fr')).join(', ').replace(/, ([^,]+)$/, ' et $1');

// What the tiles can be sorted by. of(country): [value, year], or nothing; a figure from before `since` does not count.
// name: in the menu and in the tile; unit: '%', 't' (% with two decimals), 'n' (people, in thousands), 'i' (count), 'f' (mark), 'r' (per 1,000 inhabitants, or any figure with one decimal),
// 'k' (per million inhabitants) or 'j' (day of the year, from a share of GDP). A figure of year 0 has no year of its own.
const latest = (o) => { const y = Object.keys(o ?? {}).at(-1); return y && [o[y], +y]; };
const perHead = (o, people) => { const l = latest(o); return l && people?.[l[1]] && [l[0] / people[l[1]] * 1e3, l[1]]; };
const usd = (c) => c.debt && [Math.round((c.debt.value + c.debt.rate * (Date.parse(`${RATES_DAY}T12:00:00Z`) - Date.parse(`${c.debt.date}T00:00:00Z`)) / 1e3) / RATE(CODE[c.dir]) / 1e6), 0];
const jobs = (c) => { const a = latest(c.more.jobless), b = latest(c.more.joblessOwn); return a && !(b?.[1] > a[1]) ? a : b; };
const taxed = (c) => latest(c.more.taxes);
const deaths = (c) => c.more.killed;
const net = (c) => { const l = latest(SOCIETY[c.dir].solde); return l && SOCIETY[c.dir].pop?.[l[1]] && [l[0] / SOCIETY[c.dir].pop[l[1]] * 1e3, l[1]]; };
const CRIME = 'Criminalité', POLICED = 'Faits enregistrés par la police : un taux bas peut signifier que les victimes ne portent pas plainte.';
const RULES = 'Règles et liberté', POLICE = 'Victimes de la police';
const CRITERIA = [
  ['d', 'Finances publiques', 'Dette', '', usd, `Dettes converties au cours du ${DAY}.`],
  ['v', 'Finances publiques', 'Dette, variation sur un an', '%', (c) => c.debt && [change(c), c.debt.year], 'En monnaie nationale, sans corriger l’inflation.'],
  ['q', 'Finances publiques', 'Dette / PIB', '%', (c) => c.ratio?.at(-1).toReversed(), '', 2020],
  ['t', 'Finances publiques', 'Impôts et cotisations / PIB', '%', taxed, 'C’est le taux global d’imposition.'],
  ['j', 'Finances publiques', 'Libération fiscale', 'j', (c) => latest(c.more.freedom), 'Du 1er janvier à la veille de ce jour, le pays travaille pour payer toutes les dépenses publiques, déficit compris. C’est une moyenne nationale. Dans les pays pétroliers, le pétrole en paie une grande part.'],
  ['s', 'Finances publiques', 'Dépenses publiques / PIB', '%', (c) => latest(c.more.spending), ''],
  ['i', 'Économie', 'Inflation', '%', (c) => c.inflation.toReversed(), 'Hausse des prix sur l’année.'],
  ['c', 'Économie', 'Chômage', '%', jobs, 'Estimation de l’Organisation internationale du travail ou, à défaut, chiffre national. Là où presque personne ne peut vivre sans travailler, un taux bas n’est pas un signe de prospérité.'],
  ['a', 'Armée et police', 'Dépenses militaires / PIB', '%', (c) => latest(c.more.army), 'Estimations de l’institut suédois SIPRI.'],
  ['m', 'Armée et police', 'Militaires', 'n', (c) => latest(c.more.forces), 'Militaires d’active et paramilitaires.'],
  ['n', 'Armée et police', 'Militaires pour 1 000 habitants', 'r', (c) => perHead(c.more.forces, c.more.people), 'Militaires d’active et paramilitaires.'],
  ['p', 'Armée et police', 'Dépenses de police / PIB', '%', (c) => latest(c.more.police), 'Selon les pays, l’État central seul ou toutes les administrations.'],
  ['o', 'Armée et police', 'Policiers', 'n', (c) => latest(c.more.officers), 'Les pays ne comptent pas tous les mêmes corps.'],
  ['u', 'Armée et police', 'Policiers pour 1 000 habitants', 'r', (c) => perHead(c.more.officers, c.more.people), 'Les pays ne comptent pas tous les mêmes corps.'],
  ['k', POLICE, 'Tués par la police, par million d’habitants', 'k', (c) => deaths(c) && [deaths(c).rate, deaths(c).year], 'Chiffres nationaux ou, à défaut, décompte mondial de 2021. Les définitions varient, et un chiffre bas peut n’être qu’un chiffre caché.'],
  ['z', POLICE, 'Tués par la police, en un an', 'i', (c) => deaths(c) && [deaths(c).killed, deaths(c).year], 'Chiffres nationaux ou, à défaut, décompte mondial de 2021. Les définitions varient, et un chiffre bas peut n’être qu’un chiffre caché.'],
  ['x', RULES, 'Liberté économique, indice Fraser, sur 10', 'f', (c) => c.more.rules.free && [c.more.rules.free.all[c.more.rules.free.year], c.more.rules.free.year], 'Plus la note est haute, plus l’économie est libre.'],
  ['hf', RULES, 'Liberté économique, indice Heritage, sur 100', 'r', (c) => c.more.rules.heritage && [c.more.rules.heritage.value, 0], `Édition ${HERITAGE_EDITION.year} de la fondation Heritage : plus la note est haute, plus l’économie est libre. Elle ne note pas les pays en guerre ou sans chiffres fiables.`],
  ['w', RULES, 'Normes sur les produits, depuis 1995', 'i', (c) => c.more.rules.norms?.total && [c.more.rules.norms.total, 0], 'Règles notifiées à l’Organisation mondiale du commerce, celles de l’Union européenne comprises pour ses membres. Un pays peut en déclarer peu et en avoir beaucoup.'],
  ['l', RULES, 'Textes sur le travail', 'i', (c) => c.more.rules.labour && [c.more.rules.labour.value, c.more.rules.labour.year], 'Textes sur le travail et la sécurité sociale recensés par l’Organisation internationale du travail, dont le registre n’est pas exhaustif.'],
  ['e', RULES, 'Ordres professionnels', 'i', (c) => c.more.rules.orders && [c.more.rules.orders.value, 0], 'Décomptes nationaux de 2017 à 2026, plus anciens pour la Colombie et le Liban. Les pays ne donnent pas tous le même sens au mot.'],
  ['h', RULES, 'Professions réglementées', 'i', (c) => c.more.rules.professions && [c.more.rules.professions, 0], 'Base de la Commission européenne, qui ne couvre que l’Europe.'],
  ['b', RULES, 'Impôt foncier, taux moyen', 't', (c) => (c.more.rules.noLandTax ? [0, 0] : c.more.rules.land?.measured && latest(c.more.rules.land.rate)), 'Impôts annuels sur les biens immobiliers, rapportés à la valeur des logements, là où elle est publiée.'],
  ['y', RULES, 'Impôt foncier / PIB', '%', (c) => (c.more.rules.noLandTax ? [0, 0] : latest(c.more.rules.land?.gdp)), 'Impôts annuels sur les biens immobiliers.'],
  ['im', 'Immigration', 'Solde migratoire pour 1 000 habitants', 'r', net, 'Arrivées moins départs, estimations de l’ONU. Négatif quand plus de gens partent qu’il n’en arrive.'],
  ['et', 'Immigration', 'Habitants nés à l’étranger', '%', (c) => latest(SOCIETY[c.dir].etrangers), 'Estimations de l’ONU.'],
  ['ho', CRIME, 'Homicides pour 100 000 habitants', 'r', (c) => latest(SOCIETY[c.dir].homicides), 'Homicides volontaires, d’après l’ONU ou les chiffres nationaux.'],
  ['co', CRIME, 'Coups et blessures pour 100 000 habitants', 'r', (c) => latest(SOCIETY[c.dir].coups), POLICED],
  ['vo', CRIME, 'Vols pour 100 000 habitants', 'r', (c) => latest(SOCIETY[c.dir].vols), POLICED],
  ['mp', 'Politique', 'Salaire d’un député, en nombre de fois le PIB par habitant', 'r', (c) => latest(c.more.mp), 'Indemnité de base, sans les frais. PIB par habitant : richesse produite en un an, divisée par la population.'],
  ['ga', 'Politique', 'Années de gouvernement de gauche depuis 1974', 'i', (c) => [reigned(c.dir).G, 0], 'Parti du chef du gouvernement. Les coalitions de la gauche et de la droite ne sont pas comptées.'],
  ['dr', 'Politique', 'Années de gouvernement de droite depuis 1974', 'i', (c) => [reigned(c.dir).D, 0], 'Parti du chef du gouvernement. Les coalitions de la gauche et de la droite ne sont pas comptées.'],
  ['r', 'Aide internationale', 'Aide reçue / PIB', '%', (c) => latest(c.more.received), 'Aide publique au développement, remboursements déduits.'],
  ['g', 'Aide internationale', 'Aide versée / PIB', '%', (c) => latest(c.more.given), 'Aide publique au développement. Le Brésil, la Chine, l’Inde et la Russie ne déclarent pas la leur à l’OCDE.'],
].map(([key, group, name, unit, of, about, since = 2015]) => {
  const values = {}, years = {};
  for (const c of list) { const l = of(c); if (l && Number.isFinite(l[0]) && (!l[1] || l[1] >= since)) { values[c.dir] = +l[0].toPrecision(key === 'd' ? 12 : 5); years[c.dir] = l[1]; } }
  // The year of most countries goes without saying; the tile names the others.
  const n = {};
  for (const y of Object.values(years)) n[y] = (n[y] ?? 0) + 1;
  const usual = +Object.entries(n).sort((a, b) => b[1] - a[1])[0][0], none = list.filter((c) => values[c.dir] == null).map((c) => c.dir);
  const text = [usual ? `Chiffres de ${usual}${Object.keys(n).length > 1 ? ', sauf année indiquée' : ''}.` : '', about,
    none.length > 12 ? `${none.length} pages sans chiffre${usual ? ` depuis ${since}` : ''} sont à la fin.` : none.length ? `Sans chiffre${usual ? ` depuis ${since}` : ''}, donc à la fin : ${listed(none)}.` : ''].filter(Boolean).join(' ');
  return { key, group, name, unit, values, years, usual, text, none };
});
const by = Object.fromEntries(CRITERIA.map((k) => [k.key, k]));
by.j.text += ` Au ${listed(list.filter((c) => c.more.partial).map((c) => c.dir)).replace(' et ', ' et à ')}, dont les dépenses publiées sont incomplètes, seuls les impôts et cotisations sont comptés.`;
for (const k of 't') by[k].text += ` Faute de détail, toutes les recettes publiques sont comptées ici : ${listed(list.filter((c) => c.more.taxesFrom === 'receipts').map((c) => c.dir))}. Impôts seuls, sans les cotisations : ${listed(list.filter((c) => c.more.taxesOnly).map((c) => c.dir))}.`;
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
// The same function writes the tiles here and in the page.
const show = (v, unit) => {
  const f = (d) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\s/g, '\u00a0');
  if (unit === 'j') { if (v >= 100) return 'jamais'; const d = new Date(Date.UTC(2025, 0, 1 + Math.floor(v * 3.65 + 1e-9))), q = d.getUTCDate(); return `${q === 1 ? '1er' : q}\u00a0${MONTHS[d.getUTCMonth()]}`; }
  if (unit === 'n') { v = v < 10 ? Math.round(v * 1e3) : Math.round(v) * 1e3; return f(0); }
  if (unit === 'i') return f(0);
  if (unit === 'f') return f(2);
  if (unit === 'k') return f(v < 0.095 && v ? 2 : v < 9.95 ? 1 : 0);
  if (unit === 't') return `${f(2)}\u00a0%`;
  if (Math.abs(v) < 0.005) v = 0;
  return unit === 'r' ? f(1) : `${f(v && Math.abs(v) < 0.095 ? 2 : 1)}\u00a0%`;
};
const pct = (v) => show(v, '%');
const keys = (c) => CRITERIA.filter((k) => k.values[c.dir] != null).map((k) => ` data-${k.key}="${k.values[c.dir]}"${k.usual && k.years[c.dir] && k.years[c.dir] !== k.usual ? ` data-y${k.key}="${k.years[c.dir]}"` : ''}`).join('');
/** Figures shown whatever the order; the page adds the one the tiles are sorted by. */
const ALWAYS = ['q', 's', 'i', 'c', 'j'];
// Number of taxes: shown, but not sorted by, as countries do not count them in the same way.
const taxCount = (c) => { return [taxTile(c.dir), dutyTile(c.dir)].filter(Boolean).map(([name, v]) => `<li><i></i><span>${name}</span><b>${v}</b></li>`).join(''); };
const facts = (c) => ALWAYS.map((k) => by[k]).map((k, n) => {
  const old = k.values[c.dir] == null && (k.key === 'q' ? c.ratio?.at(-1) : k.key === 's' ? latest(c.more.spending)?.toReversed() : null), v = old ? old[1] : k.values[c.dir], year = old ? old[0] : k.years[c.dir];
  return `<li${n ? '' : ' class="q"'} data-f="${k.key}"><i></i><span>${k.name}${v != null && year !== k.usual ? ` (${year})` : ''}${k.key === 'i' && c.dir === 'Monaco' ? ' (France)' : ''}</span><b>${v != null ? show(v, k.unit) : c.dir === 'Monaco' && k.key === 'q' ? 'pas de dette' : k.key === 'q' ? 'non publiée' : k.key === 's' ? 'non publiées' : 'non publié'}</b></li>`;
}).join('');
// Long names may be cut here when a tile is narrow.
const HYPHENS = ['Papoua|sie', 'Domini|caine', 'Christo|phe', 'Grena|dines', 'Micro|nésie', 'Guaté|mala', 'Nica|ragua', 'Afgha|nistan', 'Kirghi|zistan', 'Ouzbé|kistan', 'Tadji|kistan', 'Turkmé|nistan', 'Azer|baïdjan', 'Bangla|desh', 'Biélo|russie', 'Herzé|govine', 'Indo|nésie', 'Kazakh|stan', 'Liechten|stein', 'Luxem|bourg', 'Macé|doine', 'Mauri|tanie', 'Mozam|bique', 'Mada|gascar', 'Monté|négro', 'Philip|pines', 'Thaï|lande', 'Zim|babwe'];
const times = (v) => v.toLocaleString('fr-FR', v < 0.95 ? { maximumFractionDigits: 2 } : { minimumFractionDigits: v >= 9.95 ? 0 : 1, maximumFractionDigits: v >= 9.95 ? 0 : 1 });
const spent = (c) => { if (!c.spent) return ''; const [t, v] = c.spent.at(-1), end = Math.floor(t + 0.01); return `<li><i class="depenses"></i><span>${SERIES.depenses.name}${c.spentFrom > c.since ? ` (depuis ${c.spentFrom})` : end < 2025 ? ` (${end})` : ''}</span><b>×${NB}${times(v)}</b></li>`; };
const cell = (c) => {
  const until = c.mainLabel[2]; // "(2024)" when the series stops early
  return `<li class="c"${keys(c)}><h2><a href="${c.dir}/">${flag(c.dir, 18, '')}<span>${HYPHENS.reduce((n, h) => n.replace(h.replace('|', ''), h.replace('|', '&shy;')), c.name)}</span>${regime(c.dir) ? crown(18, `Pas une démocratie : ${regime(c.dir)}`) : ''}</a></h2><span class="y">depuis ${c.since}</span>
<svg viewBox="0 0 ${W} ${TOTAL}" preserveAspectRatio="none" aria-hidden="true"><use href="#gr"/><path class="pib" d="${line(c.pib)}"/>${c.spent ? `<path class="depenses" d="${line(c.spent)}"/>` : ''}<path class="${c.key}" d="${line(c.main)}"/>${strip(c.dir, (t) => +x(t), H + STRIP.gap, STRIP.height)}</svg>
<ul class="k"><li><i class="${c.key}"></i><span>${SERIES[c.key].name}${until ? ` ${until}` : ''}</span><b>×${NB}${c.mainLabel[1]}</b></li>${spent(c)}<li><i class="pib"></i><span>Économie (PIB)</span><b>×${NB}${c.pibLabel[1]}</b></li><li class="po"><i></i><span>Au pouvoir : ${reign(c.dir)}</span></li>${facts(c)}${taxCount(c)}</ul>
${clock(c)}</li>`;
};

// Maps. Small countries get a dot, or a larger invisible area to aim at.
const DOTS = { world: { 'Iles-Caimans': 3.2, Liechtenstein: 1.9, Monaco: 1.9, Andorre: 1.9, 'Saint-Marin': 1.9, Malte: 1.9, Comores: 2.6, Maurice: 2.6, Seychelles: 2.6, 'Sao-Tome-et-Principe': 2.6, 'Cap-Vert': 2.6, Bahrein: 1.9, Maldives: 2.6, Singapour: 2.2, 'Antigua-et-Barbuda': 1.1, Dominique: 1.1, Grenade: 1.1, 'Saint-Christophe-et-Nieves': 1.1, 'Sainte-Lucie': 1.1, 'Saint-Vincent-et-les-Grenadines': 1.1, Barbade: 1.1, 'Trinite-et-Tobago': 1.4, Kiribati: 2.2, Micronesie: 2.2, 'Iles-Marshall': 2.2, Palaos: 2.2, Nauru: 2.2, Tuvalu: 2.2, Tonga: 2.2, Samoa: 2.2 }, europe: { Liechtenstein: 4.5, Monaco: 4, Andorre: 4, 'Saint-Marin': 4, Malte: 4 } };
const AIM = { world: { 'Iles-Caimans': 9, Koweit: 8, Taiwan: 9, 'Costa-Rica': 7, Georgie: 7, 'Emirats-arabes-unis': 7, Qatar: 6, Liban: 6, Rwanda: 6, Comores: 8, Maurice: 9, Seychelles: 9, 'Sao-Tome-et-Principe': 7, 'Cap-Vert': 9, Chypre: 5, Gambie: 5, Djibouti: 5, Eswatini: 6, Lesotho: 6, 'Guinee-Bissau': 5, 'Guinee-equatoriale': 6, Burundi: 6, Bahrein: 5, Maldives: 9, Singapour: 8, Brunei: 7, Palestine: 3.5, Israel: 4, Bhoutan: 6, 'Timor-oriental': 8, 'Antigua-et-Barbuda': 1.5, Dominique: 1.5, Grenade: 1.5, 'Saint-Christophe-et-Nieves': 1.5, 'Sainte-Lucie': 1.5, 'Saint-Vincent-et-les-Grenadines': 1.5, Barbade: 1.5, 'Trinite-et-Tobago': 4, Jamaique: 5, Bahamas: 6, Belize: 3.5, Salvador: 3.5, Haiti: 4, Fidji: 7, 'Iles-Salomon': 7, Vanuatu: 8, Kiribati: 8, Micronesie: 8, 'Iles-Marshall': 8, Palaos: 8, Nauru: 8, Tuvalu: 8, Tonga: 8, Samoa: 8 }, europe: { Luxembourg: 9, Liechtenstein: 8, Monaco: 8, Andorre: 8, 'Saint-Marin': 8, Malte: 8, Kosovo: 7 } };
function map(kind, title) {
  const m = MAP[kind], on = Object.keys(names).filter((d) => m.c[d] || DOTS[kind][d]);
  // The countries with a dot come last, on top of their neighbours.
  const rank = (d) => (DOTS[kind][d] || AIM[kind][d] ? 1 : 0);
  const circle = (d, r, cls) => (r ? `<circle${cls} cx="${m.cen[d][0]}" cy="${m.cen[d][1]}" r="${r}"/>` : '');
  const link = (d) => `<a href="${d}/" tabindex="-1" data-n="${names[d]}">${DOTS[kind][d] ? circle(d, DOTS[kind][d], '') : `<path d="${m.c[d]}"/>`}${circle(d, AIM[kind][d], ' class="h"')}</a>`;
  return `<svg class="${kind}" viewBox="0 0 ${m.w} ${m.h}" aria-label="${title}"><path class="r" d="${m.rest}"/>${on.sort((p, q) => rank(p) - rank(q)).map(link).join('\n')}</svg>`;
}
// Debts that go down, the fastest first: change over the last year, as a share of the debt.
const falling = list.filter((c) => c.debt?.rate < 0).map((c) => ({ ...c, change: change(c) })).sort((a, b) => a.change - b.change);
const fallen = falling.length ? `<div class="fall" id="fall"><p><b>${falling.length > 1 ? `${falling.length} compteurs baissent` : 'Un seul compteur baisse'}.</b> Variation de la dette sur un an, en monnaie nationale, d’après les derniers chiffres connus. En vert, les compteurs qui baissent ; en rouge, ceux qui montent.</p>
<ul>${falling.map((c) => `<li>${flag(c.dir, 18, '')}<a href="${c.dir}/">${c.name}</a><span>−${pct(Math.max(0.1, -c.change))}</span></li>`).join('\n')}</ul></div>` : '';
const missing = Object.keys(names).filter((d) => !MAP.world.c[d] && !DOTS.world[d]);
if (missing.length) throw new Error(`Not on the world map: ${missing}`);

const count = list.length;
const WORDS = { 197: 'Cent quatre-vingt-dix-sept', 168: 'Cent soixante-huit', 149: 'Cent quarante-neuf', 52: 'Cinquante-deux', 55: 'Cinquante-cinq', 96: 'Quatre-vingt-seize', 97: 'Quatre-vingt-dix-sept' };
const some = WORDS[count] || String(count);
const description = `Dette publique, impôts, dépenses de l’État, agents publics, normes, inflation, chômage, immigration, criminalité, salaire des dirigeants, couleur politique, armée, police, aide internationale et liberté économique de ${some.toLowerCase()} pays, année par année, de 1974 à 2025.`;
// Picture shown by social networks under a link to this page, made by preview.mjs. Its address changes with it, so that they fetch the new one.
const stamp = (file) => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, file))).digest('hex').slice(0, 8);
const PICTURE = path.join(ROOT, 'apercu.jpg');
const picture = !fs.existsSync(PICTURE) ? '' : `
<meta property="og:image" content="https://www.libertarien.net/Naufrages/apercu.jpg?v=${stamp('apercu.jpg')}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="En noir et blanc, le titre NAUFRAGES devant un paquebot qui coule, couvert d’affiches « Vite ! Vote ! ».">
<meta name="twitter:card" content="summary_large_image">`;

const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NAUFRAGES : ${some.toLowerCase()} pays, 1974–2025</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:title" content="NAUFRAGES : la magie de la démocratie">
<meta property="og:description" content="${description}">
<meta property="og:url" content="https://www.libertarien.net/Naufrages/">${picture}
<link rel="canonical" href="https://www.libertarien.net/Naufrages/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script src="/partager.js?v=1" defer></script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Source+Serif+4:wght@600&display=swap">
<style>
/* Same colours, fonts and red block as the country pages. */
:root{color-scheme:light dark;--bg:light-dark(#fff,#10191e);--ink:light-dark(#121212,#eef2f4);--mut:light-dark(#55626a,#a3b1b9);--grid:light-dark(#dfe6ea,#26343c);--red:light-dark(#e3120b,#ff5a4f);
--dette:light-dark(#257de0,#338ced);--impots:light-dark(#f2a600,#d28e05);--depenses:light-dark(#ee7fac,#e24d8b);--pib:light-dark(#7a868d,#8b9aa3);${COLOURS}}
${STRIP_CSS}${TONE_CSS}.po span{grid-column:2/-1;color:var(--mut)}.le{display:flex;flex-wrap:wrap;gap:4px 18px}.le b{color:var(--ink);font-weight:600}.le span{display:flex;align-items:center;gap:7px}.le i{width:22px;height:9px;flex:none}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:0 20px 56px}
header{position:relative}
header:before{content:"";display:block;width:56px;height:16px;background:var(--red);margin-bottom:22px}
a{color:inherit;text-underline-offset:3px}
.lt{position:absolute;right:0;top:0;height:38px;display:flex;align-items:center;font-size:14px;font-weight:600}
h1,h2{font-family:"Source Serif 4",Georgia,serif;font-weight:600;margin:0}
h1{font-size:clamp(46px,8vw,92px);line-height:1}
header .s{font:600 clamp(21px,2.7vw,30px)/1.2 "Source Serif 4",Georgia,serif;color:var(--red);margin-top:8px}
header p{max-width:62ch;margin:18px 0 0;font-size:18px;text-wrap:pretty}
.m{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(0,1fr);gap:28px;align-items:center;margin:26px 0 0;position:relative}
.m svg{display:block;width:100%;height:auto;stroke:var(--bg);stroke-linejoin:round}
.world{stroke-width:.7}.europe{stroke-width:.9}
.m .r{fill:var(--grid)}.m a{fill:var(--mut);cursor:pointer;-webkit-tap-highlight-color:transparent}.m .h{fill:transparent;stroke:none}
.m a:hover,.m a.on{fill:var(--red)}
.tip{position:absolute;left:0;top:0;pointer-events:none;background:var(--ink);color:var(--bg);font-size:14px;font-weight:600;line-height:1;padding:7px 9px;white-space:nowrap;visibility:hidden}
.n{font-size:14px;color:var(--mut);max-width:88ch;margin:26px 0 0;text-wrap:pretty}
.v{margin:22px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:14px;color:var(--mut)}.v label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;color:var(--ink);font-weight:600}
${BUTTON_CSS}
${SWITCH_CSS}
.t{margin:22px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;font-size:14px;font-weight:600}.t label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}#pdf{margin-left:auto}
.e{margin:8px 0 0;font-size:14px;color:var(--mut);max-width:88ch;text-wrap:pretty}.e:empty{display:none}
select{font:16px Inter,sans-serif;min-height:44px;padding:0 10px;max-width:100%;background:var(--bg);color:var(--ink);border:1px solid var(--mut);border-radius:4px}
.l{list-style:none;margin:26px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0 28px}
.c{position:relative;border-top:2px solid var(--ink);padding-top:10px;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:subgrid;grid-row:span 4;align-items:baseline;gap:0 10px;margin-bottom:34px}
h2{font-size:20px;line-height:1.2}
h2 a{text-decoration:none;display:flex;gap:7px}h2 .cr{flex:none;margin-top:4px}.n .cr{vertical-align:-2px;margin-right:2px}.l.s{counter-reset:r}.l.s .c:not(.x){counter-increment:r}.l.s .c:not(.x) h2 a>span:before{content:counter(r)".\\00a0"}h2 img{flex:none;margin-top:3px;box-shadow:0 0 0 1px var(--grid)}
h2 a:after{content:"";position:absolute;inset:0}
.fall{margin:18px 0 0;padding:12px 14px;border-left:3px solid light-dark(#0b7d3e,#4fc37f);background:light-dark(#f1f8f4,#16221b);font-size:14px;color:var(--mut)}.fall p{margin:0;max-width:88ch;text-wrap:pretty}.fall b{color:var(--ink);font-weight:600}
.fall ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:4px 20px}.fall li{display:flex;align-items:center;gap:7px;white-space:nowrap;line-height:28px}.fall li a{color:var(--ink);font-weight:600}.fall li span{color:light-dark(#0b7d3e,#4fc37f);font-variant-numeric:tabular-nums}
.y{font-size:13px;color:var(--mut)}
.c>svg{grid-column:1/-1;display:block;width:100%;height:165px;margin:10px 0 8px}
.c>svg{overflow:hidden}.c>svg path,#gr path{fill:none;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.g{stroke:var(--grid)}.o{stroke:var(--mut)}
path.pib{stroke:var(--pib);stroke-width:2.2}path.dette{stroke:var(--dette);stroke-width:3}path.impots{stroke:var(--impots);stroke-width:3}path.depenses{stroke:var(--depenses);stroke-width:3}
.k{grid-column:1/-1;list-style:none;margin:0;padding:0;font-size:14px}
.k li{display:grid;grid-template-columns:16px minmax(0,1fr) auto;gap:8px;align-items:center;padding:2px 0}
.k i{height:3px;border-radius:2px}i.dette{background:var(--dette)}i.impots{background:var(--impots)}i.depenses{background:var(--depenses)}i.pib{background:var(--pib)}
.k .q{margin-top:5px;padding-top:7px;border-top:1px solid var(--grid)}.k .on{color:var(--ink);font-weight:600}
.k b,.d b{font-variant-numeric:tabular-nums}
.d{container-type:inline-size;grid-column:1/-1;margin:8px 0 0;padding-top:7px;border-top:1px solid var(--grid);font-size:13px;color:var(--mut)}
.d b{display:block;font:600 clamp(15px,7.1cqi,21px)/1.3 "Source Serif 4",Georgia,serif;font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}.d .l{font-size:clamp(13px,5.9cqi,18px);line-height:1.5}
${PACE_CSS.replace(/\.(up|dn)/g, '.d .$1')}
.c:hover{border-top-color:var(--red)}.c:hover h2 a{text-decoration:underline;text-decoration-color:var(--red);text-decoration-thickness:2px}
a:focus-visible{outline:none}.lt:focus-visible,select:focus-visible,h2 a:focus-visible:after{outline:3px solid var(--red);outline-offset:4px}
@media(max-width:1140px){.l{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:860px){.m{grid-template-columns:minmax(0,1fr);gap:22px}.europe{max-width:560px}}
@media(max-width:860px){.l{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}}
@media(max-width:600px){#pdf{margin-left:0}.l{grid-template-columns:minmax(0,1fr)}.y{grid-column:1/-1}.c{grid-template-rows:auto}.c>svg{height:143px}header p{font-size:17px}.world{stroke-width:.9}}
/* The shipwreck behind the introduction, as on /Guerre/: full width, always dark. Only where .hero is: portails.mjs copies this style. */
body:has(.hero){overflow-x:clip}header:has(.hero){color-scheme:dark;color:var(--ink);isolation:isolate;z-index:1;padding-bottom:44px}
.hero{position:absolute;inset:0 calc(50% - 50vw);z-index:-1;overflow:hidden;background:#080808}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:45% 60%}
.hero:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,8,8,.86) 0,rgba(8,8,8,.8) 40%,rgba(8,8,8,.5) 56%,rgba(8,8,8,.06) 70%,transparent)}
header:has(.hero) :is(p,.lt){text-shadow:0 1px 6px #080808}header:has(.hero) :is(.lg,.sw){background:rgba(8,8,8,.72)}
@media(max-width:860px){header:has(.hero){padding-bottom:230px}.hero img{top:auto;bottom:0;height:300px;object-position:66% 100%;-webkit-mask:linear-gradient(transparent,#000 110px);mask:linear-gradient(transparent,#000 110px)}.hero:after{background:linear-gradient(transparent calc(100% - 300px),rgba(8,8,8,.7) calc(100% - 290px),transparent calc(100% - 190px))}}
${SEARCH_CSS}
</style></head><body>${topBar('')}<main>
<header><div class="hero"><img src="naufrage.webp?v=${stamp('naufrage.webp')}" width="1904" height="640" alt="" fetchpriority="high"></div><a class="lt" href="https://www.libertarien.net/">Libertarien.net</a><h1>NAUFRAGES</h1>
<p class="s">La magie de la démocratie</p>
${switcher('', '')}
<p>${some} pays, de 1974 à 2025 : dette publique, impôts, dépenses de l’État, agents publics, normes, inflation, chômage, immigration, criminalité, salaire des dirigeants, armée, police et aide internationale. La politique asservit, ruine, et tue. Choisissez un pays sur la carte ou dans la liste pour voir dans quelle mesure. Les sceptiques peuvent s’amuser à chercher où l’État et son administration améliorent la vie des gens, et à chercher où voter a la moindre influence « positive ».</p><mdl-partage style="margin-top:14px"></mdl-partage></header>
<div class="m">${map('world', 'Carte du monde. Les mêmes liens sont dans la liste qui suit.')}
${map('europe', 'Carte de l’Europe. Les mêmes liens sont dans la liste qui suit.')}<span class="tip" aria-hidden="true"></span></div>
<p class="n">Chaque courbe part de 1 l’année indiquée, hors inflation. L’échelle est la même pour tous : chaque ligne horizontale marque un doublement. ${below.length ? `Quelques courbes sortent du cadre par le bas : ${below.join(', ')}. ` : ''}La définition de la dette varie d’un pays à l’autre. Le nombre d’impôts aussi : le total n’est connu que là où quelqu’un les a comptés un par un ; ailleurs, « au moins » signale une liste officielle qui réunit plusieurs taxes en une ligne. Les compteurs sont des estimations : le dernier montant connu, prolongé au rythme de la dernière année.</p>
<p class="n le"><b>Ligne sous chaque graphique : couleur politique du gouvernement</b>${[['pg', 'gauche'], ['pc', 'centre'], ['pd', 'droite'], ['pn', 'sans parti : armée, monarchie, techniciens, parti unique']].map(([k, n]) => `<span><i style="background:var(--${k})"></i>${n}</span>`).join('')}<span>Rouge et bleu superposés : gauche et droite ensemble.</span></p>
<p class="n">C’est le parti du chef du gouvernement. Le classement simplifie : un même mot ne recouvre pas les mêmes politiques d’un pays ou d’une décennie à l’autre. Le détail, avec les chambres et les sources, est en haut de la page de chaque pays.</p>
<p class="n">${crown(18)} La couronne signale les ${CROWNED.length} pays qui ne sont pas des démocraties en ${REGIME_YEAR} selon l’institut suédois V-Dem (<a href="${SOURCE}">Our World in Data</a>) : soit le pouvoir n’y est pas soumis à des élections pluralistes, soit le vote y a lieu sans concurrence libre et équitable. ${listed(NOT_RATED)} ne sont pas classés.</p>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><g id="gr"><path class="g" d="${ticks.join('')}"/><path class="o" d="M0 ${y(1)}H${W}"/></g></defs></svg>
${fallen}
<div class="t">${searchField('Nom du pays')}<label for="ks">Trier par <select id="ks"><option value="">Nom</option>${[...new Set(CRITERIA.map((k) => k.group))].map((g) => `<optgroup label="${g}">${CRITERIA.filter((k) => k.group === g).map((k) => `<option value="${k.key}">${k.name}</option>`).join('')}</optgroup>`).join('')}</select></label><button class="b" id="di" type="button" title="Inverser l’ordre">↓ De A à Z</button><button class="b" id="pdf" type="button">Tout télécharger en PDF (ZIP)</button></div>
${SEARCH_STATUS}
<p class="e" id="so" role="status"></p>
<p class="v"><label for="dv">Compteurs de dette en <select id="dv"><option value="">monnaie nationale</option></select></label><span id="dx"></span></p>
<ul class="l">
${list.map(cell).join('\n')}
</ul>
</main><script>
// Debt clocks: same number for every visitor, it only depends on the time.
{const q=[...document.querySelectorAll('.d b')].map(b=>[b.firstChild,+b.dataset.v,+b.dataset.r,Date.parse(b.dataset.t),b]),f=new Intl.NumberFormat('fr-FR');
const tick=()=>{const t=Date.now();for(const[n,v,r,d,b]of q){const s=f.format(Math.floor((v+r*(t-d)/1e3)*(b.dataset.k||1))).replace(/\\s/g,'\\u00a0');if(n.data!==s)n.data=s}};
tick();window.tick=tick;setInterval(tick,matchMedia('(prefers-reduced-motion:reduce)').matches?1e3:100)}
// Sorting: tiles without the figure come last, whatever the direction. pdf.js uses window.TRI too.
{const K=${JSON.stringify(Object.fromEntries(CRITERIA.map((k) => [k.key, { name: k.name, unit: k.unit, usual: k.usual, text: k.text }]))).replaceAll('</', '<\\/')},ALWAYS=${JSON.stringify(ALWAYS)},MONTHS=${JSON.stringify(MONTHS)};
const show=${String(show)};
const u=document.querySelector('.l'),li=[...u.children],s=document.getElementById('ks'),b=document.getElementById('di');let up=false;
const val=(e,k)=>{const v=e.dataset[k];return v==null?null:+v},year=(e,k)=>e.dataset['y'+k];
const apply=()=>{const k=s.value,c=K[k];
u.className=k?'l s':'l';b.textContent=(up?'↑ ':'↓ ')+(k=='j'?(up?'Du plus tôt au plus tard':'Du plus tard au plus tôt'):k?(up?'Du plus petit au plus grand':'Du plus grand au plus petit'):up?'De Z à A':'De A à Z');
for(const e of li){const v=k?val(e,k):0,l=e.querySelector('.k');e.classList.toggle('x',v==null);l.querySelector('.z')?.remove();for(const o of l.children)o.classList.toggle('on',o.dataset.f==k);
if(k&&k!='d'&&!ALWAYS.includes(k)){const r=document.createElement('li');r.className='z on';r.append(document.createElement('i'),document.createElement('span'),document.createElement('b'));r.children[1].textContent=c.name+(year(e,k)?' ('+year(e,k)+')':'');r.children[2].textContent=v==null?'–':show(v,c.unit);l.append(r)}}
const known=li.filter(e=>!e.classList.contains('x'));if(k)known.sort((p,q)=>(val(q,k)-val(p,k))*(up?-1:1));else if(up)known.reverse();
u.append(...known,...li.filter(e=>e.classList.contains('x')));document.getElementById('so').textContent=k?c.text:''};
s.onchange=apply;b.onclick=()=>{up=!up;apply()};window.TRI={K,show,val,year};if(s.value)apply()}
${SEARCH_SCRIPT}
// Name of the country under the pointer.
{const m=document.querySelector('.m'),tip=m.querySelector('.tip');let on;
const off=()=>{on?.classList.remove('on');on=null;tip.style.visibility='hidden'};
m.addEventListener('pointermove',e=>{const a=e.target.closest('a');if(a!==on){off();if(a){on=a;a.classList.add('on');tip.textContent=a.dataset.n}}if(!a)return;
const r=m.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,w=tip.offsetWidth;tip.style.transform=\`translate(\${Math.max(0,Math.min(r.width-w,x-w/2))}px,\${y<44?y+22:y-40}px)\`;tip.style.visibility='visible'});
m.addEventListener('pointerleave',off)}
</script><script src="devises.js?v=${VERSION}" defer></script><script>${pdfButton('')}</script></body></html>
`;
write(path.join(ROOT, 'index.html'), html);
if (odd.length) console.log(`Spending curve unlike the page: ${odd.join(', ')}`);
console.log(`Spending curve: ${list.filter((c) => c.spent).length} added, ${list.filter((c) => c.key === 'depenses').length} already there; none: ${list.filter((c) => !c.spent && c.key !== 'depenses').map((c) => c.name).join(', ')}; later start: ${list.filter((c) => c.spentFrom > c.since).map((c) => `${c.name} ${c.spentFrom}/${c.since}`).join(', ')}`);
console.log(`index.html: ${list.length} pages, ${html.length} characters, curves from ${Math.min(...all).toFixed(2)} to ${Math.max(...all).toFixed(1)}`);
if (process.argv.includes('--list')) for (const c of list) console.log(c.name, c.key, c.since, c.mainLabel.join(' '), '| PIB', c.pibLabel[1], '| fin', c.main.at(-1)[0].toFixed(1), c.main.at(-1)[1].toFixed(2), c.pib.at(-1)[1].toFixed(2));
