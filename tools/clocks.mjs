// Writes the preview for social networks, the flag, the crown, the PDF button, the debt clock, the debt/GDP ratio, the law clock, the currency selector
// and the link to the master page into every country page.
//
//   node tools/clocks.mjs
//
// Run it again once latest.json has new figures (see update.mjs), or after a page was regenerated:
// it replaces what it wrote before. The clocks are estimates:
// - debt: last known amount, plus last year's increase spread evenly over each second;
// - laws: average of the last three known years, spread evenly over the current year;
// - rules on products and texts on labour: last known total, plus the average of the last years (rules.mjs).
// Below them, a line of figures that have no yearly pace: economic freedom, property tax, professional orders, people killed by the police.
import { country as levies } from './taxes/texte.mjs';
import { duties } from './taxes/obligations.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CSS as CURRENCY_CSS, PACE_CSS, currency, menu, topBar, note as currencyNote, pace as colour } from './currency.mjs';
import { killedRate } from './police.mjs';
import { MEANING, SOURCE, YEAR as REGIME_YEAR, regime } from './regimes.mjs';
import { CSS as POLITICS_CSS, NOTE as POLITICS_NOTE, SCRIPT as POLITICS_SCRIPT, timeline } from './politics.mjs';
import { pace } from './social.mjs';
import { QUEBEC_FREEDOM, rules } from './rules.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const YEAR = 365.25 * 86400; // seconds
// Figures newer than the CSV files: { <Country>: { debt, ratio, inflation, laws: { "<column>": … }, estimate, note } }, each figure as
// { "2026": value }. Amounts in full units of the national currency. Ignored once the CSV files reach the same year.
export const LATEST_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'latest.json');
const LATEST = fs.existsSync(LATEST_FILE) ? JSON.parse(fs.readFileSync(LATEST_FILE, 'utf8')) : {};
const byYear = (o) => Object.entries(o ?? {}).map(([y, v]) => [+y, v]).sort((a, b) => a[0] - b[0]);
/** The last two years of `late` when they are newer than `values`. */
const newest = (values, late) => { const l = byYear(late); return l.length && l.at(-1)[0] > (values.at(-1)?.[0] ?? 0) ? l : values; };
const TOTAL = /^Dette publique : Dette publique totale/;
const EUR = ['€', 'd’euros'];
const LAW = { one: 'loi', next: 'Prochaine loi' };
const NO_LAWS = 'Pas de compteur pour les lois, faute de décompte annuel.';
const CFA = ['FCFA', 'de francs CFA'];
const JUNE = (y) => [`${y}-07-01`, `fin juin ${y}`];
const SHARE = (unit) => `La dette, connue en % du PIB, est convertie en ${unit} avec le PIB de la même année.`;

// share: GDP of 2024 and 2025 (IMF) where the CSV only has the debt as a share of GDP.
// debt: column of the CSV, currency sign and words. laws: columns that are added up.
export const PAGES = {
  Allemagne: { debt: TOTAL, cur: EUR, laws: [/^Lois fédérales/, /^Règlements fédéraux/], what: 'Lois et règlements fédéraux' },
  Argentine: {
    laws: [/^Lois nationales/, /^Décrets du pouvoir/], what: 'Lois et décrets nationaux',
    note: 'Pas de compteur pour la dette : elle n’est connue ici qu’en % du PIB et change trop brutalement avec le peso, de 155 % en 2023 à 85 % en 2024.',
  },
  Australie: { debt: TOTAL, cur: ['$', 'de dollars australiens'], laws: [/^Lois fédérales/], what: 'Lois fédérales', one: 'loi', next: 'Prochaine loi', note: 'Les règlements ne sont pas comptés, faute de chiffre annuel depuis 2016.' },
  Belgique: { debt: TOTAL, cur: EUR, laws: [/^Pages du Moniteur/], what: 'Pages du Moniteur belge', one: 'page', next: 'Prochaine page', note: 'Le compteur du Moniteur mesure un volume de pages, pas un nombre de lois.' },
  Bresil: {
    // Known only as a share of GDP: 84.001 % of 10,943.3 in 2023 and 87.284 % of 11,779.3 billion reais in 2024.
    values: [[2023, 0.84001 * 10943.3e9], [2024, 0.87284 * 11779.3e9]], cur: ['R$', 'de réaux'],
    laws: [/^Lois fédérales/, /^Textes du gouvernement/, /^Décrets fédéraux/], what: 'Lois et décrets fédéraux',
    note: 'La dette, connue en % du PIB, est convertie en réaux avec le PIB de la même année.',
  },
  Canada: { debt: TOTAL, cur: ['$', 'de dollars'], laws: [/^Lois sanctionnées/, /^Règlements enregistrés/, /^Décrets/], what: 'Lois, règlements et décrets fédéraux' },
  'Coree-du-Sud': { debt: TOTAL, cur: ['₩', 'de wons'], laws: [/^Lois : /, /^Décrets présidentiels/, /^Arrêtés/], what: 'Lois, décrets et arrêtés', note: 'Les derniers chiffres connus sont plus anciens que pour les autres pays : l’estimation est donc plus fragile.' },
  Espagne: { debt: TOTAL, cur: EUR, laws: [/^Lois de l’État/, /^Décrets royaux/], what: 'Lois et décrets royaux' },
  France: { debt: TOTAL, cur: EUR, laws: [/^Lois adoptées : Lois, hors/, /^Lois adoptées : Lois ratifiant/, /^Ordonnances/, /^Décrets publiés/, /^Arrêtés publiés/], what: 'Lois, ordonnances, décrets et arrêtés' },
  Italie: { debt: TOTAL, cur: EUR, laws: [/^Lois du Parlement/, /^Décrets à valeur de loi : Décrets-lois/, /^Décrets à valeur de loi : Décrets législatifs/, /^Décrets du président/], what: 'Lois et décrets' },
  Japon: { debt: TOTAL, cur: ['¥', 'de yens'], laws: [/^Lois de la Diète/, /^Décrets du gouvernement/], what: 'Lois et décrets' },
  'Pays-Bas': { debt: TOTAL, cur: EUR, laws: [/^Textes du Staatsblad/], what: 'Textes du Staatsblad' },
  Portugal: { debt: TOTAL, cur: EUR, note: 'Pas de compteur pour les lois, faute de décompte annuel.' },
  // The year is the start of the fiscal year: "2025" is the debt on 31 March 2026.
  Quebec: { debt: /^Dette brute/, cur: ['$', 'de dollars'], title: 'Dette du Québec', at: (y) => [`${y + 1}-04-01`, `au 31 mars ${y + 1}`], pace: 'au rythme du dernier exercice', laws: [/^Lois du Québec : Lois sanctionnées/, /^Décrets/], what: 'Lois et décrets' },
  'Royaume-Uni': { debt: TOTAL, cur: ['£', 'de livres'], laws: [/^Lois du Parlement/, /^Règlements/], what: 'Lois et règlements' },
  Suisse: { debt: TOTAL, cur: ['CHF', 'de francs'], laws: [/^Lois fédérales/, /^Ordonnances du Conseil/, /^Ordonnances des départements/], what: 'Lois et ordonnances fédérales' },

  // Added in December 2026.
  'Afrique-du-Sud': { debt: TOTAL, cur: ['R', 'de rands'], laws: [/^Lois nationales/], what: 'Lois nationales', ...LAW, note: 'Les règlements ne sont pas comptés, faute de décompte annuel.' },
  Algerie: { debt: TOTAL, cur: ['DA', 'de dinars'], laws: [/^Lois et ordonnances/, /^Décrets/], what: 'Lois, ordonnances et décrets' },
  Autriche: { debt: TOTAL, cur: EUR, laws: [/^Lois fédérales/, /^Règlements fédéraux/], what: 'Lois et règlements fédéraux' },
  Chili: { debt: TOTAL, cur: ['$', 'de pesos'], laws: [/^Lois/], what: 'Lois', ...LAW, note: 'Les règlements ne sont pas comptés, faute de décompte annuel.' },
  Chine: { debt: TOTAL, cur: ['¥', 'de yuans'], laws: [/: Lois nouvelles/, /: Lois modifiées/], what: 'Lois adoptées ou modifiées', ...LAW, note: 'Les règlements, bien plus nombreux, ne sont pas comptés.' },
  Colombie: { debt: TOTAL, cur: ['$', 'de pesos'], note: NO_LAWS },
  'Costa-Rica': { debt: TOTAL, cur: ['₡', 'de colons'], note: NO_LAWS },
  Danemark: { debt: TOTAL, cur: ['kr', 'de couronnes'], laws: [/^Lois et règlements/], what: 'Lois et règlements' },
  'Emirats-arabes-unis': { debt: TOTAL, cur: ['AED', 'de dirhams'], note: NO_LAWS },
  'Etats-Unis': { debt: TOTAL, cur: ['$', 'de dollars'], laws: [/^Lois fédérales/, /^Règlements fédéraux/], what: 'Lois et règlements fédéraux', note: 'La dette comprend celle des États et des villes : elle diffère donc un peu des compteurs qui ne suivent que l’État fédéral.' },
  Ethiopie: { debt: TOTAL, cur: ['Br', 'de birrs'], note: `Le bond de 2025 vient surtout de la chute du birr, qui renchérit la dette en devises. ${NO_LAWS}` },
  Finlande: { debt: TOTAL, cur: EUR, laws: [/^Lois et règlements/], what: 'Lois et règlements' },
  Georgie: { debt: TOTAL, cur: ['GEL', 'de laris'], note: NO_LAWS },
  Grece: { debt: TOTAL, cur: EUR, laws: [/^Lois/, /^Décrets présidentiels/], what: 'Lois et décrets' },
  'Iles-Caimans': { debt: TOTAL, cur: ['CI$', 'de dollars'], note: NO_LAWS },
  Irak: { debt: TOTAL, cur: ['DI', 'de dinars'], note: NO_LAWS },
  Iran: { debt: TOTAL, cur: ['rials', 'de rials'], note: NO_LAWS },
  Islande: { debt: TOTAL, cur: ['kr', 'de couronnes'], note: NO_LAWS },
  Koweit: { debt: TOTAL, cur: ['KD', 'de dinars'], note: `La dette a été multipliée par cinq en 2025, quand le pays a de nouveau emprunté après des années d’interruption : ce rythme peut retomber vite. ${NO_LAWS}` },
  Libye: { debt: TOTAL, cur: ['DL', 'de dinars'], note: NO_LAWS },
  Liechtenstein: { debt: TOTAL, cur: ['CHF', 'de francs'], laws: [/^Textes du Landesgesetzblatt/], what: 'Textes du Landesgesetzblatt' },
  Luxembourg: { debt: TOTAL, cur: EUR, laws: [/^Lois/, /^Règlements grand-ducaux/], what: 'Lois et règlements' },
  Maroc: { debt: TOTAL, cur: ['DH', 'de dirhams'], note: NO_LAWS },
  Mexique: { debt: TOTAL, cur: ['$', 'de pesos'], laws: [/^Lois et réformes/], what: 'Lois et réformes de lois fédérales', note: 'Les règlements ne sont pas comptés, faute de décompte annuel.' },
  Norvege: { debt: TOTAL, cur: ['kr', 'de couronnes'], laws: [/^Lois et règlements/], what: 'Lois et règlements' },
  'Nouvelle-Zelande': { debt: TOTAL, cur: ['$', 'de dollars'], laws: [/^Lois/], what: 'Lois', ...LAW, note: 'Les règlements ne sont pas comptés, et les derniers chiffres connus pour les lois datent de 2023.' },
  Panama: { debt: TOTAL, cur: ['B/.', 'de balboas'], note: NO_LAWS },
  Paraguay: { debt: TOTAL, cur: ['₲', 'de guaranis'], note: NO_LAWS },
  Pologne: { debt: TOTAL, cur: ['zł', 'de zlotys'], laws: [/^Lois/, /^Règlements/], what: 'Lois et règlements' },
  // Known only as a share of GDP: 14.758 % of 202,320 billion roubles in 2024 and 16.587 % of 214,261 billion in 2025.
  Russie: { values: [[2024, 0.14758 * 202320e9], [2025, 0.16587 * 214261e9]], cur: ['₽', 'de roubles'], laws: [/^Lois fédérales/, /^Arrêtés du gouvernement/], what: 'Lois fédérales et arrêtés du gouvernement', note: 'La dette, connue en % du PIB, est convertie en roubles avec le PIB de la même année.' },
  Suede: { debt: TOTAL, cur: ['kr', 'de couronnes'], laws: [/^Lois et règlements/], what: 'Lois et règlements' },
  Taiwan: { debt: TOTAL, cur: ['NT$', 'de dollars'], laws: [/^Lois créées/], what: 'Lois créées ou modifiées', ...LAW },
  Thailande: { debt: TOTAL, cur: ['฿', 'de bahts'], note: NO_LAWS },
  // Known only as a share of GDP: 23.560 % of 44,676 billion liras in 2024 and 23.665 % of 63,240.5 billion in 2025.
  Turquie: { values: [[2024, 0.235597 * 44676e9], [2025, 0.236649 * 63240.5e9]], cur: ['₺', 'de livres'], laws: [/^Lois/], what: 'Lois', ...LAW, note: 'La dette, connue en % du PIB, est convertie en livres avec le PIB de la même année. Les décrets ne sont pas comptés.' },
  Ukraine: { debt: TOTAL, cur: ['₴', 'de hryvnias'], note: NO_LAWS },
  // The year is the start of the fiscal year: "2025" ends in March 2026.
  Inde: { debt: TOTAL, cur: ['₹', 'de roupies'], at: (y) => [`${y + 1}-04-01`, `fin mars ${y + 1}`], pace: 'au rythme du dernier exercice', laws: [/^Lois fédérales/], what: 'Lois fédérales', ...LAW, note: 'Les lois des États fédérés et les règlements ne sont pas comptés.' },
  // The year is the end of the fiscal year: "2025" ends in June 2025.
  Pakistan: { debt: TOTAL, cur: ['Rs', 'de roupies'], at: (y) => [`${y}-07-01`, `fin juin ${y}`], pace: 'au rythme du dernier exercice', laws: [/^Lois du Parlement/], what: 'Lois du Parlement', ...LAW, note: 'Les ordonnances du président et les lois des provinces ne sont pas comptées.' },
  Somalie: { debt: TOTAL, cur: ['$', 'de dollars'], note: `La dette baisse depuis 2020 grâce aux effacements accordés par les créanciers. ${NO_LAWS}` },
  Venezuela: { note: `Pas de compteur pour la dette : le dernier chiffre du FMI remonte à 2015. ${NO_LAWS}` },
  Zimbabwe: { note: `Pas de compteur pour la dette : elle n’est connue ici qu’en % du PIB et change trop brutalement avec la monnaie, de 70 % en 2024 à 38 % en 2025. ${NO_LAWS}` },

  // Added at the end of December 2026.
  Albanie: { debt: TOTAL, cur: ['ALL', 'de leks'], note: NO_LAWS },
  Andorre: { debt: TOTAL, cur: EUR, note: NO_LAWS },
  'Arabie-saoudite': { debt: TOTAL, cur: ['SAR', 'de riyals'], note: NO_LAWS },
  // The IMF counts by fiscal year: "2025" ended on 30 June 2025, in mid-July in Nepal.
  Bangladesh: { debt: TOTAL, cur: ['Tk', 'de takas'], at: JUNE, pace: 'au rythme du dernier exercice', laws: [/^Lois du Parlement/, /^Ordonnances/], what: 'Lois et ordonnances', note: 'Les règlements ne sont pas comptés, faute de décompte annuel.' },
  Bielorussie: { share: [255124.2e6, 286652.4e6], cur: ['BYN', 'de roubles'], note: `${SHARE('roubles')} ${NO_LAWS}` },
  Bolivie: { share: [379229.973e6, 447553.427e6], cur: ['Bs', 'de bolivianos'], note: `${SHARE('bolivianos')} ${NO_LAWS}` },
  'Bosnie-Herzegovine': { debt: TOTAL, cur: ['KM', 'de marks convertibles'], note: NO_LAWS },
  Bulgarie: { debt: TOTAL, cur: EUR, note: NO_LAWS },
  Croatie: { debt: TOTAL, cur: EUR, laws: [/^Textes publiés au Journal officiel/], what: 'Textes publiés au Journal officiel' },
  Cuba: { laws: [/^Textes publiés au Journal officiel/], what: 'Textes publiés à la Gazette officielle', note: 'Pas de compteur pour la dette : l’État ne publie pas sa dette totale, et plus rien sur sa dette extérieure depuis 2020.' },
  Egypte: { debt: TOTAL, cur: ['£E', 'de livres'], at: JUNE, pace: 'au rythme du dernier exercice', note: NO_LAWS },
  Estonie: { debt: TOTAL, cur: EUR, note: NO_LAWS },
  Ghana: { debt: TOTAL, cur: ['GH₵', 'de cedis'], note: `La dette a reculé en 2025, surtout parce que le cedi s’est redressé : ce recul, que le compteur prolonge, peut s’inverser vite. ${NO_LAWS}` },
  Hongrie: { debt: TOTAL, cur: ['Ft', 'de forints'], note: NO_LAWS },
  Indonesie: { debt: TOTAL, cur: ['Rp', 'de roupies'], note: NO_LAWS },
  Irlande: { debt: TOTAL, cur: EUR, laws: [/^Lois du Parlement/, /^Règlements/], what: 'Lois et règlements' },
  Kazakhstan: { debt: TOTAL, cur: ['₸', 'de tenges'], note: NO_LAWS },
  Laos: { debt: TOTAL, cur: ['₭', 'de kips'], note: NO_LAWS },
  Liban: { share: [2728402e9, 3087241.43104e9], cur: ['£L', 'de livres'], note: `${SHARE('livres')} ${NO_LAWS}` },
  Lituanie: { debt: TOTAL, cur: EUR, note: NO_LAWS },
  Madagascar: { debt: TOTAL, cur: ['Ar', 'd’ariarys'], note: NO_LAWS },
  Malaisie: { debt: TOTAL, cur: ['RM', 'de ringgits'], note: NO_LAWS },
  Mali: { debt: TOTAL, cur: CFA, note: NO_LAWS },
  Monaco: { laws: [/^Lois : Lois/], what: 'Lois', ...LAW, note: 'Pas de compteur pour la dette : la Principauté n’en a pas. Les ordonnances souveraines et les arrêtés ne sont pas comptés.' },
  Mongolie: { debt: TOTAL, cur: ['₮', 'de tugriks'], note: NO_LAWS },
  Montenegro: { debt: TOTAL, cur: EUR, note: NO_LAWS },
  Nepal: { debt: TOTAL, cur: ['Rs', 'de roupies'], at: (y) => [`${y}-07-16`, `mi-juillet ${y}`], pace: 'au rythme du dernier exercice', note: NO_LAWS },
  Niger: { debt: TOTAL, cur: CFA, note: NO_LAWS },
  Nigeria: { debt: TOTAL, cur: ['₦', 'de nairas'], note: NO_LAWS },
  Oman: { debt: TOTAL, cur: ['OMR', 'de rials'], note: NO_LAWS },
  Ouganda: { debt: TOTAL, cur: ['USh', 'de shillings'], note: NO_LAWS },
  Perou: { share: [1109217e6, 1213902e6], cur: ['S/', 'de sols'], note: `${SHARE('sols')} ${NO_LAWS}` },
  Philippines: { debt: TOTAL, cur: ['₱', 'de pesos'], laws: [/^Lois de la République/], what: 'Lois', ...LAW, note: 'Les décrets du président ne sont pas comptés.' },
  Qatar: { debt: TOTAL, cur: ['QAR', 'de riyals'], note: NO_LAWS },
  Roumanie: { debt: TOTAL, cur: ['lei', 'de lei'], note: NO_LAWS },
  Rwanda: { debt: TOTAL, cur: ['FRw', 'de francs'], note: NO_LAWS },
  Senegal: { debt: TOTAL, cur: CFA, note: NO_LAWS },
  Slovenie: { debt: TOTAL, cur: EUR, note: NO_LAWS },
  Tchequie: { debt: TOTAL, cur: ['Kč', 'de couronnes'], laws: [/^Textes du recueil des lois/], what: 'Textes du recueil des lois' },
  Togo: { debt: TOTAL, cur: CFA, note: NO_LAWS },
  'Viet-Nam': { debt: TOTAL, cur: ['₫', 'de dongs'], note: NO_LAWS },
  Erythree: { note: `Pas de compteur pour la dette : la série du FMI s’arrête en 2019. ` },
  Moldavie: { share: [323.932493e9, 353.520877e9], cur: ['MDL', 'de lei'], note: `${SHARE('lei')} ${NO_LAWS}` },
  Armenie: { share: [10249.7699e9, 11342.6927e9], cur: ['AMD', 'de drams'], note: `${SHARE('drams')} ${NO_LAWS}` },
  Azerbaidjan: { share: [126.5242e9, 129.094e9], cur: ['AZN', 'de manats'], note: `${SHARE('manats')} ${NO_LAWS}` },
  Angola: { share: [104011.08781e9, 128302.022e9], cur: ['Kz', 'de kwanzas'], note: `${SHARE('kwanzas')} ${NO_LAWS}` },
  'Congo-RDC': { share: [216564.852795e9, 248368.979122e9], cur: ['FC', 'de francs'], note: `${SHARE('francs')} ${NO_LAWS}` },
  'Soudan-du-Sud': { share: [10397.902504e9, 24450.339667e9], cur: ['SSP', 'de livres'], note: `${SHARE('livres')} ${NO_LAWS}` },
  Soudan: { share: [53487.232884e9, 108846.902215e9], cur: ['SDG', 'de livres'], note: `${SHARE('livres')} ${NO_LAWS}` },
  Yemen: { note: `Pas de compteur pour la dette : la série du FMI s’arrête en 2015. ${NO_LAWS}` },
  Syrie: { note: `Pas de compteur pour la dette : la série du FMI s’arrête en 2010. ${NO_LAWS}` },
  Groenland: { note: `Pas de compteur pour la dette : aucune série annuelle n’est publiée. ${NO_LAWS}` },
  Kirghizistan: { share: [1582.792e9, 1976.3894e9], cur: ['KGS', 'de soms'], note: `${SHARE('soms')} ${NO_LAWS}` },
  Ouzbekistan: { share: [1535431.745e9, 1849650.007e9], cur: ['UZS', 'de soums'], note: `${SHARE('soums')} ${NO_LAWS}` },
  Tadjikistan: { share: [155.783168e9, 175.623712e9], cur: ['TJS', 'de somonis'], note: `${SHARE('somonis')} ${NO_LAWS}` },
  Turkmenistan: { share: [240.362569e9, 270.89323e9], cur: ['TMT', 'de manats'], note: `${SHARE('manats')} ${NO_LAWS}` },
};

const NEW = {};
// Budgets from April to March, from July to June, from August to July or from October to September.
const OFFSET = ['Botswana', 'Eswatini', 'Lesotho', 'Namibie', 'Kenya', 'Maurice', 'Tanzanie', 'Bhoutan', 'Birmanie', 'Brunei', 'Singapour',
  'Bahamas', 'Barbade', 'Belize', 'Dominique', 'Fidji', 'Haiti', 'Iles-Marshall', 'Jamaique', 'Micronesie', 'Nauru', 'Palaos', 'Sainte-Lucie', 'Samoa', 'Tonga', 'Trinite-et-Tobago'];
for (const [note, list] of [[NO_LAWS, 'Antigua-et-Barbuda:EC$:de dollars, Bahamas:BSD:de dollars, Barbade:Bds$:de dollars, Belize:BZ$:de dollars, Dominique:EC$:de dollars, Fidji:FJ$:de dollars, Grenade:EC$:de dollars, Guatemala:Q:de quetzals, Haiti:HTG:de gourdes, Honduras:HNL:de lempiras, Iles-Marshall:$ US:de dollars, Iles-Salomon:SI$:de dollars, Jamaique:J$:de dollars, Kiribati:A$:de dollars, Micronesie:$ US:de dollars, Nauru:A$:de dollars, Nicaragua:C$:de cordobas, Palaos:$ US:de dollars, Papouasie-Nouvelle-Guinee:PGK:de kinas, Republique-dominicaine:RD$:de pesos, Saint-Christophe-et-Nieves:EC$:de dollars, Sainte-Lucie:EC$:de dollars, Saint-Vincent-et-les-Grenadines:EC$:de dollars, Salvador:$ US:de dollars, Samoa:WS$:de talas, Tonga:T$:de paangas, Trinite-et-Tobago:TT$:de dollars, Tuvalu:A$:de dollars, Vanuatu:VUV:de vatus, Afghanistan:AFN:d’afghanis, Bahrein:BD:de dinars, Bhoutan:Nu:de ngultrums, Birmanie:K:de kyats, Brunei:B$:de dollars, Cambodge:KHR:de riels, Israel:₪:de shekels, Jordanie:JD:de dinars, Maldives:MVR:de rufiyaas, Palestine:₪:de shekels, Singapour:S$:de dollars, Sri-Lanka:Rs:de roupies, Timor-oriental:$ US:de dollars, Angola:Kz:de kwanzas, Armenie:AMD:de drams, Azerbaidjan:AZN:de manats, Benin:CFA, Botswana:P:de pulas, Burkina-Faso:CFA, Burundi:FBu:de francs, Cameroun:CFA, Cap-Vert:Esc:d’escudos, Centrafrique:CFA, Chypre:EUR, Comores:FC:de francs, Congo:CFA, Congo-RDC:FC:de francs, Cote-d-Ivoire:CFA, Djibouti:Fdj:de francs, Equateur:$ US:de dollars, Eswatini:E:d’emalangeni, Gabon:CFA, Gambie:D:de dalasis, Guinee:FG:de francs, Guinee-Bissau:CFA, Guinee-equatoriale:CFA, Guyana:G$:de dollars, Kenya:KSh:de shillings, Kosovo:EUR, Lesotho:M:de maloti, Lettonie:EUR, Liberia:$ US:de dollars, Macedoine-du-Nord:MKD:de denars, Malawi:MK:de kwachas, Malte:EUR, Maurice:Rs:de roupies, Mauritanie:UM:d’ouguiyas, Moldavie:MDL:de lei, Mozambique:MT:de meticals, Namibie:N$:de dollars, Saint-Marin:EUR, Sao-Tome-et-Principe:Db:de dobras, Serbie:RSD:de dinars, Seychelles:SR:de roupies, Sierra-Leone:Le:de leones, Slovaquie:EUR, Soudan:SDG:de livres, Soudan-du-Sud:SSP:de livres, Suriname:Sr$:de dollars, Tanzanie:TSh:de shillings, Tchad:CFA, Tunisie:DT:de dinars, Uruguay:$ ur.:de pesos, Zambie:K:de kwachas']])
  for (const s of list.split(', ')) { const [dir, sign, words] = s.split(':'); NEW[dir] = { debt: TOTAL, cur: sign === 'CFA' ? CFA : sign === 'EUR' ? EUR : [sign, words], note: OFFSET.includes(dir) ? `L’exercice budgétaire ne suit pas l’année civile : la date du dernier chiffre est approximative. ` : note }; }
// Written once their page exists.
for (const dir in NEW) if (!PAGES[dir] && fs.existsSync(path.join(ROOT, dir, 'index.html'))) PAGES[dir] = NEW[dir];

const NB = '\u00A0';
const fr = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

function readCsv(dir) {
  const folder = path.join(ROOT, dir, 'export');
  const text = fs.readFileSync(path.join(folder, fs.readdirSync(folder).find((f) => f.endsWith('.csv'))), 'utf8').replace(/^\uFEFF/, '');
  const rows = text.trim().split(/\r?\n/).map((l) => [...l.matchAll(/(?:^|;)(?:"((?:[^"]|"")*)"|([^;]*))/g)].map((m) => m[1] ?? m[2]));
  return (re, optional) => {
    const found = rows[0].flatMap((h, i) => (re.test(h) ? [i] : []));
    if (optional && !found.length) return null;
    if (found.length !== 1) throw new Error(`${dir}: ${found.length} columns match ${re}`);
    const i = found[0];
    return { head: rows[0][i], values: rows.slice(1).filter((r) => r[i]).map((r) => [+r[0], +r[i].replace(',', '.')]) };
  };
}

/** "2023 à 2025", or "2021, 2024 et 2025" when years are missing. */
const span = (years) => (years.at(-1) - years[0] === years.length - 1 ? `${years[0]} à ${years.at(-1)}` : `${years.slice(0, -1).join(', ')} et ${years.at(-1)}`);

export function clocks(dir) {
  const p = PAGES[dir], column = readCsv(dir), out = {}, late = LATEST[dir] ?? {};
  if (p.debt || p.values || p.share) {
    let values = p.values || p.share?.map((gdp, i) => [2024 + i, column(TOTAL).values.find((v) => v[0] === 2024 + i)[1] / 100 * gdp]);
    if (!values) {
      const c = column(p.debt);
      const unit = /milliers de milliards/.test(c.head) ? 1e12 : /milliards|Md€|G\$/.test(c.head) ? 1e9 : /millions/.test(c.head) ? 1e6 : 0;
      if (!unit) throw new Error(`${dir}: unknown unit in "${c.head}"`);
      values = c.values.map(([y, v]) => [y, v * unit]);
    }
    const csv = values.at(-1)[0];
    values = newest(values, late.debt);
    const [[y0, v0], [y1, v1]] = values.slice(-2);
    if (late.estimate && y1 > csv) out.estimate = true;
    if (y1 - y0 !== 1) throw new Error(`${dir}: debt years ${y0} and ${y1} do not follow each other`);
    const [date, when] = p.at ? p.at(y1) : [`${y1 + 1}-01-01`, `fin ${y1}`];
    out.debt = { value: Math.round(v1), rate: (v1 - v0) / YEAR, date, when, year: y1 };
  }
  // Debt as a share of GDP: the last two known years.
  const amount = column(p.debt || TOTAL, true), gdp = column(/^PIB \(/, true);
  if (amount) out.ratio = (/% du PIB/.test(amount.head) ? amount.values : amount.values.map(([y, v]) => [y, v / gdp.values.find((g) => g[0] === y)[1] * 100])).slice(-2);
  if (out.ratio) out.ratio = newest(out.ratio, late.ratio).slice(-2);
  if (out.debt && out.ratio.at(-1)[0] !== out.debt.year) throw new Error(`${dir}: debt of ${out.debt.year}, but debt/GDP of ${out.ratio.at(-1)[0]}`);
  // Last known inflation. Argentina: price of GDP; Monaco: prices in France.
  out.inflation = newest(column(/Inflation/).values, late.inflation).at(-1);
  if (late.laws && !p.laws) throw new Error(`${dir}: latest.json has laws, but the page has no law clock`);
  if (p.laws) {
    const columns = p.laws.map((re) => [column(re).head, column(re).values]);
    const unknown = Object.keys(late.laws ?? {}).filter((k) => !columns.some(([head]) => head === k));
    if (unknown.length) throw new Error(`${dir}: latest.json names no law column with "${unknown}"`);
    out.columns = columns.map(([head, values]) => [head, byYear({ ...late.laws?.[head], ...Object.fromEntries(values) }).slice(-3)]);
    const series = out.columns.map(([, values]) => values);
    const spans = series.map((s) => span(s.map((v) => v[0])));
    out.laws = { perYear: series.reduce((t, s) => t + s.reduce((a, v) => a + v[1], 0) / s.length, 0), spans, span: [...new Set(spans)] };
  }
  return out;
}

const CSS = `.ck{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 32px;margin:26px 0 28px}.ck>div{border-top:2px solid var(--ink);padding-top:10px;container-type:inline-size}
.ck p{margin:0;max-width:none;font-size:14px;color:var(--mut)}.ck .h{color:var(--ink);font-weight:600}.ck .h span{font-weight:400;color:var(--mut)}
.ck .n{font:600 clamp(22px,7.2cqi,42px)/1.25 "Source Serif 4",Georgia,serif;font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap;margin:2px 0 4px}.ck .l{font-size:clamp(17px,6cqi,36px)}.ck b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}.ck .q{font-size:16px;margin:0 0 4px}.ck .q b{font-size:18px}${PACE_CSS.replace(/\.(up|dn)/g, '.ck .$1')}
.fx{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:16px 28px;margin:0 0 28px;padding:14px 0 0;border-top:1px solid var(--grid)}.fx p{margin:0;max-width:none;font-size:14px;color:var(--mut);text-wrap:pretty}.fx .h{color:var(--ink);font-weight:600}.fx .v{font:600 24px/1.3 "Source Serif 4",Georgia,serif;font-variant-numeric:tabular-nums;color:var(--ink)}
@media(max-width:640px){.ck{grid-template-columns:minmax(0,1fr)}.fx{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

// Same number for every visitor: it only depends on the time. Drawn right after the markup, so nothing jumps.
// Plain no-break spaces between the digits: the narrow ones of fr-FR are hard to see at this size.
const SCRIPT = `{const e=i=>document.getElementById(i),d=e('ck-d'),l=e('ck-l'),c=e('ck-c'),f=v=>Math.floor(v).toLocaleString('fr-FR').replace(/\\s/g,'\\u00a0'),z=v=>String(v).padStart(2,'0'),A=[...document.querySelectorAll('.ck .nm')].map(p=>[p,p.parentNode.querySelector('.nx'),p.dataset]),
w=s=>{const j=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60;return(j?j+'\\u00a0j ':'')+(j||h?z(h)+'\\u00a0h ':'')+z(m)+'\\u00a0min '+z(s%60)+'\\u00a0s'};
const tick=()=>{const t=Date.now();if(d)d.firstChild.data=f((+d.dataset.v+d.dataset.r*(t-Date.parse(d.dataset.t))/1e3)*(d.dataset.k||1));
if(l){const y=new Date(t).getUTCFullYear(),a=Date.UTC(y,0),b=Date.UTC(y+1,0),x=l.dataset.y*(t-a)/(b-a),s=Math.ceil((1-x%1)*(b-a)/l.dataset.y/1e3);
l.textContent=f(x)+'\\u00a0'+l.dataset.u+(x<2?'':'s');c.textContent=w(s)}
for(const[p,q,o]of A){const x=+o.v+o.y*(t-(o.t=='an'?Date.UTC(new Date(t).getUTCFullYear(),0):Date.parse(o.t)))/${YEAR * 1e3};p.textContent=f(x)+'\\u00a0'+o.u+(x<2?'':'s');q.textContent=w(Math.ceil((1-x%1)/o.y*${YEAR}))}};
tick();window.tick=tick;setInterval(tick,matchMedia('(prefers-reduced-motion:reduce)').matches?1e3:100)}`;

function block(dir) {
  const p = PAGES[dir], { debt, laws, ratio } = clocks(dir), parts = [];
  const before = ratio && `contre ${fr(ratio[0][1], 1)}${NB}% un an plus tôt`;
  if (debt) {
    const [sign, words] = p.cur, big = debt.value >= 1e15 || p.cur[0] === '₩';
    const pace = `<span id="ck-r">${fr(Math.abs(debt.rate), Math.abs(debt.rate) < 10 ? 2 : 0)}${NB}${sign}</span> par seconde`;
    const last = debt.value < 1e9 ? `${fr(debt.value / 1e6, 1)}${NB}millions ${words}` : big ? `${fr(debt.value / 1e12)}${NB}milliers de milliards ${words}` : `${fr(debt.value / 1e9, debt.value < 1e11 ? 1 : 0)}${NB}milliards ${words}`;
    parts.push(`<div><p class="h">${p.title || 'Dette publique'} à cet instant <span>(estimation)</span> ${menu(dir, 'id="dc" aria-label="Devise"')}</p>
<p class="n ${colour(debt.rate)}${`${fr(debt.value)} ${sign}`.length > 26 ? ' l' : ''}" id="ck-d" role="timer" data-v="${debt.value}" data-r="${debt.rate.toFixed(3)}" data-t="${debt.date}T00:00:00Z">${fr(debt.value)}<span>${NB}${sign}</span></p>
<p class="q"><b>${fr(ratio[1][1], 1)}${NB}% du PIB</b> ${debt.when}, ${before}</p>
<p>${debt.rate < 0 ? '−' : '+'}${NB}${pace}, ${p.pace || `au rythme de ${debt.year}`}. Dernier chiffre connu : <span id="ck-v">${last}</span>, ${debt.when}.<span id="ck-x"></span></p></div>`);
  }
  if (!debt && ratio) parts.push(`<div><p class="h">Dette publique en % du PIB</p>
<p class="n">${fr(ratio[1][1], 1)}${NB}% <span class="h">en ${ratio[1][0]}</span></p>
<p>Dernier chiffre connu, ${before}.</p></div>`);
  if (laws) {
    const one = p.one || 'texte';
    parts.push(`<div><p class="h">${p.what} depuis le 1<sup>er</sup> janvier <span>(estimation)</span></p>
<p class="n up" id="ck-l" role="timer" data-y="${laws.perYear.toFixed(3)}" data-u="${one}">${fr(laws.perYear)}${NB}${one}s par an</p>
<p>${p.next || 'Prochain texte'} dans <b id="ck-c">…</b>, au rythme moyen de ${laws.span[0]}.</p></div>`);
  }
  const come = immigration(dir);
  if (come) parts.push(come);
  parts.push(...ruleClocks(dir));
  const strip = facts(dir);
  if (!parts.length) return strip && `<!--clocks-->${strip}<!--/clocks-->`;
  return `<!--clocks--><div class="ck">\n${parts.join('\n')}\n</div>${strip}<script>${SCRIPT}</script><!--/clocks-->`;
}

/** People arrived since 1 January, at the pace of the last known year. */
function immigration(dir) {
  const m = pace(dir);
  if (!m) return '';
  const n = Math.abs(m.value), word = m.entries ? 'arrivée' : 'personne', title = m.entries ? 'Immigration' : m.value < 0 ? 'Départs nets' : 'Solde migratoire';
  const what = m.entries ? { OCDE: 'Étrangers venus s’installer, d’après l’OCDE.', Eurostat: 'Personnes venues s’installer, citoyens de retour compris, d’après Eurostat.' }[m.from] ?? 'Immigrants admis, d’après Statistique Canada.' : `${m.value < 0 ? 'Départs moins arrivées' : 'Arrivées moins départs'}, estimation de l’ONU.`;
  return `<div><p class="h">${title} depuis le 1<sup>er</sup> janvier <span>(estimation)</span></p>
<p class="n nm" role="timer" data-v="0" data-y="${n}" data-t="an" data-u="${word}">${fr(n)}${NB}${word}s par an</p>
<p>${what} Prochaine dans <b class="nx">…</b>, au rythme de ${m.year} : ${fr(n)} par an.</p></div>`;
}

/** Rules on products and texts on labour: a counter where they increase steadily, the last known number elsewhere. */
function ruleClocks(dir) {
  const { norms, labour, day } = rules(dir), out = [], last = +day.slice(0, 4) - 1;
  const one = (title, value, pace, date, word, before, next, still) => out.push(`<div><p class="h">${title}${pace ? ' <span>(estimation)</span>' : ''}</p>
<p class="n${pace ? ` up nm" role="timer" data-v="${value}" data-y="${+pace.toPrecision(5)}" data-t="${date}T00:00:00Z" data-u="${word}` : ''}">${fr(value)}${NB}${word}s</p>
<p>${before}${pace ? ` ${next}` : ` ${still}`}</p></div>`);
  if (norms?.total) one('Normes sur les produits notifiées à l’OMC depuis 1995', norms.total, norms.pace >= 1 && norms.pace, day, 'norme',
    norms.fromEu === norms.total ? 'Toutes viennent de l’Union européenne.' : norms.fromEu ? `Dont ${fr(norms.fromEu)} de l’Union européenne${dir === 'Royaume-Uni' ? ', jusqu’en 2020' : ', valables ici aussi'}.` : 'Règles techniques et sanitaires.',
    `Prochaine norme dans <b class="nx">…</b>, au rythme moyen de ${last - 2} à ${last}.`, 'Le pays n’en déclare presque plus : pas de compteur.');
  if (labour) one('Textes sur le travail et la sécurité sociale', labour.value, labour.pace >= 1 && labour.pace, `${labour.year}-07-01`, 'texte',
    `${labour.pace >= 1 ? `${fr(labour.value)} recensés en ${labour.year}` : `Recensés en ${labour.year}`} par l’Organisation internationale du travail.`,
    `Prochain texte dans <b class="nx">…</b>, au rythme de ${labour.from} à ${labour.year}.`, 'Pas de compteur : leur nombre n’augmente pas régulièrement.');
  return out;
}

const last = (o) => Object.entries(o ?? {}).at(-1);
/** Figures without a yearly pace. */
function facts(dir) {
  const { free, heritage, land, noLandTax, orders, professions } = rules(dir), nth = (n) => `${n}<sup>${n === 1 ? 'er' : 'e'}</sup>`, k = killedRate(dir), out = [];
  const add = (title, value, text) => out.push(`<div><p class="h">${title}</p><p class="v">${value}</p><p>${text}</p></div>`);
  const lv = levies(dir).card;
  if (lv) add(...lv);
  for (const c of duties(dir).cards) add(...c);
  if (free) add('Liberté économique, indice Fraser', `${fr(free.all[free.year], 2)}${NB}/${NB}10`, `${nth(free.rank)} sur ${free.of}, chiffres de ${free.year}`);
  if (heritage) add('Liberté économique, indice Heritage', `${fr(heritage.value, 1)}${NB}/${NB}100`, `${nth(heritage.rank)} sur ${heritage.of}, édition ${heritage.year}`);
  if (dir === 'Quebec') add('Liberté économique, indice Fraser', `${fr(QUEBEC_FREEDOM.value, 2)}${NB}/${NB}10`, 'dernier des 60 États américains et provinces canadiennes');
  if (noLandTax) add('Impôt foncier', `0${NB}%`, 'pas d’impôt annuel sur les biens immobiliers');
  else if (land?.measured) add('Impôt foncier', `${fr(last(land.rate)[1], 2)}${NB}%`, `${dir === 'Quebec' ? 'de la valeur imposable des immeubles' : 'de la valeur des logements'}, chaque année (${last(land.rate)[0]})`);
  else if (land) add('Impôt foncier', `${fr(last(land.gdp)[1], 2)}${NB}%`, `du PIB (${last(land.gdp)[0]}) ; taux moyen non connu`);
  if (orders) add('Ordres professionnels', fr(orders.value), `${orders.what === 'ordres professionnels' ? 'adhésion obligatoire pour exercer' : orders.what}${orders.year ? ` (${orders.year})` : ''}`);
  if (professions) add('Professions réglementées', fr(professions), 'accès soumis à un diplôme ou à une autorisation');
  if (k) add('Tués par la police', fr(k.rate, k.rate < 9.95 ? (k.rate && k.rate < 0.095 ? 2 : 1) : 0), `par million d’habitants (${fr(k.killed)} en ${k.year})`);
  return out.length ? `<div class="fx">\n${out.join('\n')}\n</div>` : '';
}

function note(dir) {
  const p = PAGES[dir], { debt, laws, ratio, estimate } = clocks(dir), s = ['Les compteurs en haut de page sont des estimations, pas des relevés : personne ne publie ces chiffres en temps réel.'];
  const own = LATEST[dir]?.note ?? p.note;
  if (debt) s.push(`Dette : dernier montant connu, ${debt.when}, ${debt.rate < 0 ? 'diminué' : 'augmenté'} chaque seconde ${p.pace || `au rythme de ${debt.year}`}. En % du PIB : même montant, rapporté au PIB de ${ratio[1][0]}.${estimate ? ` Les chiffres de ${debt.year} peuvent être des estimations du FMI.` : ''}`);
  if (laws) {
    const other = laws.span.length > 1 ? ` (arrêtés : ${laws.spans.at(-1)})` : '';
    s.push(`${p.one === 'page' ? 'Pages' : 'Textes'} : moyenne annuelle de ${laws.span[0]}${other}, répartie également sur l’année en cours, selon les mêmes comptages que les graphiques.`);
  }
  const { norms, labour } = rules(dir), more = [], come = pace(dir);
  if (come) more.push(`Immigration : chiffre de ${come.year}, réparti également sur l’année en cours.`);
  if (norms?.total && norms.pace >= 1) more.push(`Normes sur les produits : total des notifications depuis 1995, prolongé au rythme moyen des trois dernières années.`);
  if (labour?.pace >= 1) more.push(`Textes sur le travail : dernier relevé, de ${labour.year}, prolongé au rythme de ${labour.from} à ${labour.year}.`);
  if (!debt && !laws) return `<!--clocks--><li><b>Compteurs.</b> ${[...(more.length ? s : []), own, ...more].join(' ')}</li><!--/clocks-->`;
  s.push(...more);
  if (own) s.push(own);
  return `<!--clocks--><li><b>Compteurs.</b> ${s.join(' ')}</li><!--/clocks-->`;
}

const crownNote = (dir) => (regime(dir) ? `\n<!--clocks--><li><b>Couronne.</b> Elle signale les pays que l’institut suédois V-Dem ne classe pas parmi les démocraties. Celui-ci est une ${regime(dir)} en ${REGIME_YEAR} : ${MEANING[regime(dir)]}. Classement publié par <a href="${SOURCE}">Our World in Data</a>.</li><!--/clocks-->` : '');

// What social networks show under a link to the page: its headline and the picture of its first chart.
// The address of the picture changes with it, so that they fetch the new one.
function preview(dir, html) {
  const file = 'export/apercu-lien-1200x630/comparaison-lien.png', url = `https://www.libertarien.net/Naufrages/${dir}/`;
  const headline = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, '').replaceAll('"', '&quot;').trim();
  const name = html.match(/<title>(.+?) 1974–2025/)[1];
  const hash = crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, dir, file))).digest('hex').slice(0, 8);
  const text = `${headline}. Graphiques année par année, tableau complet et sources.`;
  return `<!--clocks--><meta name="description" content="${text}">
<meta property="og:type" content="website">
<meta property="og:title" content="NAUFRAGES : ${name}, 1974–2025">
<meta property="og:description" content="${text}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${url}${file}?v=${hash}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Graphique. ${headline}.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><!--/clocks-->`;
}

function once(text, from, to, where) {
  if (text.split(from).length !== 2) throw new Error(`${where}: expected exactly one "${from}"`);
  return text.replace(from, () => to);
}

export function render(dir, html) {
  const p = PAGES[dir];
  // Remove what an earlier run wrote.
  let t = html.replace(/\n?<!--clocks-->[\s\S]*?<!--\/clocks-->/g, '').replace(/\/\*clocks\*\/[\s\S]*?\/\*\/clocks\*\/\n/, '');
  // Link to the master page, when a regenerated page lacks it.
  if (!t.includes('/Naufrages/">Naufrages</a>') && !t.includes('class="up"')) {
    t = once(t, '<a class="lt" href="https://libertarien.net/" target="_blank" rel="noopener">Libertarien.net</a>',
      '<nav class="lt"><a href="https://www.libertarien.net/Naufrages/">Naufrages</a><a href="https://libertarien.net/" target="_blank" rel="noopener">Libertarien.net</a></nav>', dir);
    t = once(t, 'align-items:center;font-size:14px;font-weight:600}', 'align-items:center;gap:18px;font-size:14px;font-weight:600}.lt a{line-height:38px}', dir);
  }
  t = once(t, '</head><body>', `</head><body><!--clocks-->${topBar('../')}<!--/clocks-->`, dir);
  // Only the first one is the title of the page: the lines of governments under the charts have tooltips written with the same tag.
  if (!/<title>[^<]*<\/title>/.test(t)) throw new Error(`${dir}: no title`);
  const head = preview(dir, t);
  t = t.replace('</title>', () => `</title>\n${head}`);
  t = once(t, '</style>', `/*clocks*/${CSS}\n${CURRENCY_CSS}\n${POLITICS_CSS}/*/clocks*/\n</style>`, dir);
  t = once(t, '</h1>', `</h1>\n<!--clocks-->${timeline(dir)}<script>${POLITICS_SCRIPT}</script><!--/clocks-->${block(dir) && '\n'}${block(dir)}`, dir);
  t = currency(dir, t);
  // The page says that nothing is estimated: that stays true for the charts and the table only.
  t = t.replace(/rien n’est estimé(?! dans)/, 'rien n’est estimé dans les courbes ni dans le tableau');
  const first = t.match(/<li><b>Aucune série officielle homogène[^\n]*<\/li>/);
  if (!first) throw new Error(`${dir}: first note not found`);
  const notes = note(dir).replace('<!--/clocks-->', () => `\n${currencyNote(dir, !!(p.debt || p.values || p.share), t)}<!--/clocks-->`);
  return once(t, first[0], `${first[0]}\n<!--clocks--><li>${POLITICS_NOTE}</li><!--/clocks-->\n${notes}${crownNote(dir)}`, dir);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const strangers = Object.keys(LATEST).filter((dir) => !PAGES[dir]);
  if (strangers.length) throw new Error(`latest.json: no page called ${strangers}`);
  const pages = Object.keys(PAGES).map((dir) => {
    const file = path.join(ROOT, dir, 'index.html');
    return [file, render(dir, fs.readFileSync(file, 'utf8'))];
  });
  for (const [file, html] of pages) fs.writeFileSync(file, html);
  console.log(`${pages.length} pages written`);
}
