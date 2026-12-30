// Textes, chiffre du haut et graphique « Nombre d'impôts et de taxes », pour les trois sortes de pages.
import fs from 'node:fs';
import { FULL as COUNTED } from './complets.mjs';
import { QC, ELSEWHERE, OTHERS, NOTE as QCNOTE, MONTREAL } from './quebec.mjs';
import { PROVINCES } from './provinces.mjs';
export const TAXES = JSON.parse(fs.readFileSync(new URL('../taxes.json', import.meta.url), 'utf8'));
// Canada : prélèvements du Québec et ceux qui n'existent qu'ailleurs ; puis tous, province par province (l'Ontario, la Colombie-Britannique et l'Alberta d'après provinces.mjs, les 9 autres d'après Statistique Canada).
const CAS = TAXES.countries.Canada.lv[4], CAN = QC.n + ELSEWHERE, CAT = QC.n + 2 + CAS + Object.entries(PROVINCES).reduce((s, [d, p]) => s + p.prov.length + p.local.length - ['n', 'l'].reduce((a, k) => a + Object.values(TAXES.regions[d][k]).at(-1), 0), 0);
export const FULL = { ...COUNTED, Canada: { n: CAN, y: QC.y, min: true, text: `en ${QC.y}, cotisations sociales comprises : les ${QC.n} perçus au Québec et ${ELSEWHERE} qui n’existent que dans d’autres provinces. En comptant à part ceux de chaque province et territoire : au moins ${CAT}`,
  note: `les prélèvements du Québec sont nommés un par un sur <a href="../Quebec/">sa page</a>. Ailleurs seulement : ${OTHERS.join(', ')}. Listes par province : <a href="../Amerique-du-Nord/Ontario/">Ontario</a>, <a href="../Amerique-du-Nord/Colombie-Britannique/">Colombie-Britannique</a>, <a href="../Amerique-du-Nord/Alberta/">Alberta</a>. Autres provinces : <a href="https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=3610045001">Statistique Canada, tableau 36-10-0450</a>, où une ligne peut réunir plusieurs petites taxes.` }, Quebec: QC };
export const TITLE = 'Nombre d’impôts et de taxes';
const NB = '\u00A0', LINK = (u, t) => `<a href="${u}">${t}</a>`, last = (o) => { const y = Object.keys(o).at(-1); return [o[y], y]; }, first = (o) => Object.keys(o)[0];
const REV = LINK('https://www.oecd.org/en/data/datasets/global-revenue-statistics-database.html', 'OCDE, statistiques des recettes publiques');
const RULE = 'Chaque impôt compte pour un, petit ou grand, dès qu’il rapporte de l’argent dans l’année.';
const JUMP = 'Une hausse peut aussi venir d’une liste devenue plus détaillée.';
const NOT = 'Ne sont pas comptés : les cotisations sociales, les amendes et les remboursements.';
const SOC = 'Les cotisations sociales sont comprises : un régime compte pour un. Ne sont pas comptés : les amendes et les remboursements.';
const big = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, NB);
const EACH = { 'Etats-Unis': ' En comptant à part ceux de chaque État', Mexique: ' En comptant à part ceux de chaque État', 'Congo-RDC': ' Avec les redevances administratives, la fédération des entreprises en recense' };
const EXTRA = { 'Congo-RDC': ` Le nombre de 695, qui comprend des redevances administratives, vient de la ${LINK('https://www.financialafrik.com/2026/12/02/rdc-felix-tshisekedi-lance-une-table-ronde-internationale-pour-refonder-le-systeme-fiscal/', 'Fédération des entreprises du Congo')}.`,
  'Etats-Unis': ` Impôts de chaque État et de la capitale : ${LINK('https://www.census.gov/programs-surveys/stc.html', 'Bureau du recensement')}, additionnés d’une page d’État à l’autre.`, Mexique: ` Impôts de chaque État : ${LINK('https://www.inegi.org.mx/programas/finanzas/', 'INEGI')}, additionnés d’une page d’État à l’autre.` };
const several = (o) => Object.keys(o).length > 2; // moins de trois années : pas de courbe
const evolve = (o) => { const [n, y] = last(o), a = first(o); return !several(o) ? `en ${y}` : o[a] === n ? `en ${y}, autant qu’en ${a}` : `en ${y}, contre ${o[a]} en ${a}`; };

/** La plus longue des listes officielles d'un pays : [année: nombre]. */
const longest = (t) => (t.eu && t.oecd ? (last(t.oecd)[0] > last(t.eu)[0] ? t.oecd : t.eu) : t.eu ?? t.oecd ?? t.gl ?? t.imf);
/** Tuile d'un pays : [nom, valeur]. */
export function tile(dir) {
  const c = country(dir).card, f = FULL[dir];
  return c ? [`${/^Types/.test(c[0]) ? 'Types d’impôts' : 'Nombre d’impôts'}${f && f.y < 2020 ? ` (${f.y})` : ''}`, c[1]] : ['Nombre d’impôts', 'non publié'];
}

/** Pays : { card: [titre, valeur, texte], chart: { d, s: [[nom, {année: valeur}, couleur]] } | null, note } */
export function country(dir) {
  const t = TAXES.countries[dir];
  if (!t) return { card: null, chart: null, note: `<b>${TITLE} : pas de chiffre.</b> Aucune liste publique des impôts de ce pays n’a été trouvée.` };
  if (dir === 'Quebec') return {
    card: ['Impôts et taxes différents', `au moins ${QC.n}`, `en ${QC.y} : ${QC.fed} fédéraux, ${QC.prov} du Québec et ${QC.local} des municipalités, cotisations sociales comprises`],
    chart: { d: `Types d’impôts et de taxes perçus par le Québec et par ses municipalités. ${RULE} Ces catégories montrent l’évolution, pas le total : elles réunissent plusieurs taxes en une ligne, sans les impôts fédéraux ni les cotisations sociales. Le décompte le plus complet est d’au moins ${QC.n}.`, s: [['Québec', t.qc, 1], ['Municipalités', t.qcl, 2]] },
    note: `<b>${TITLE}.</b> ${QCNOTE} Courbe : ${LINK('https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=3610045001', 'Statistique Canada, tableau 36-10-0450')}, depuis 2007.` };
  if (t.tw) return { card: ['Impôts et taxes différents', `${t.tw[2024]}`, 'en 2024, douanes comprises'], chart: null,
    note: `<b>${TITLE} : pas de graphique.</b> Liste du ${LINK('https://data.gov.tw/en/datasets/6741', 'ministère des Finances de Taïwan')}, taxe de santé sur le tabac comprise, taxes abolies exclues. Les chiffres année par année n’étaient pas accessibles.` };
  const main = longest(t), full = FULL[dir], types = !!t.imf, customs = t.customs ? ', douanes comprises' : '';
  const s = [full?.s && ['Décompte complet', full.s, 2], t.eu && ['Liste de la Commission européenne', t.eu, 1], t.oecd && [t.eu || full?.s ? 'Liste de l’OCDE' : 'Impôts et taxes', t.oecd, t.eu ? 0 : 1], t.gl && ['Impôts et taxes', t.gl, 1], t.imf && ['Types d’impôts et de taxes', t.imf, 1]].filter((x) => x && several(x[1]));
  return {
    card: full ? ['Impôts et taxes différents', `${full.about ? 'environ ' : full.min ? 'au moins ' : ''}${full.n}`, full.text] : [types ? 'Types d’impôts et de taxes' : 'Impôts et taxes différents', `au moins ${last(main)[0]}`, `${evolve(main)}${t.soc && main === t.oecd ? (customs ? ', douanes et cotisations sociales comprises' : ', cotisations sociales comprises') : customs}${EACH[dir] ? `.${EACH[dir]}${t.lv ? ` : ${big(t.lv[0])}` : ' 695'}` : ''}`],
    chart: s.length ? { d: `${types ? 'Nombre de types d’impôts : droits de douane, TVA, taxe sur l’alcool… Chaque type peut en réunir plusieurs ; le vrai nombre est donc plus élevé.' : `Impôts, taxes${t.customs ? ', droits de douane' : ''} et contributions obligatoires, de l’État aux communes. ${RULE}`} ${t.eu && t.oecd ? 'Les deux listes ne découpent pas les impôts de la même façon. ' : ''}${JUMP}${full?.s ? ' Le décompte complet suit chaque impôt en vigueur ; l’autre liste en réunit plusieurs en une ligne.' : ''}${full && !full.s ? ` Ces listes officielles montrent l’évolution, pas le total : elles réunissent plusieurs petites taxes en une ligne. Le décompte ${full.min ? 'le plus complet est d’au moins' : full.about ? 'complet est d’environ' : 'complet est de'} ${full.n}${full.y < 2020 ? `, en ${full.y}` : ''}.` : ''}`, s } : null,
    note: `<b>${TITLE}.</b> ${full ? `Décompte${full.min ? '' : ' complet'} : ${full.note} Listes officielles : ` : ''}${[t.eu && `${LINK('https://taxation-customs.ec.europa.eu/taxation/economic-analysis/data-taxation-trends_en', 'Commission européenne, liste nationale des impôts')}, édition 2026`, t.oecd && REV, t.gl && LINK('https://bank.stat.gl/', 'Statistiques du Groenland, comptes du Trésor'), t.imf && LINK('https://data.imf.org/en/datasets/IMF.STA:GFS_SOO', 'FMI, statistiques de finances publiques')].filter(Boolean).join(' ; ')}. ${types ? 'Le FMI ne publie que des types d’impôts, pas la liste complète. ' : 'Les petites taxes locales y sont souvent réunies en une ligne : le vrai nombre est plus élevé. '}${full ? `Ces listes ne comptent pas les amendes et les remboursements${t.eu || !t.soc ? `, ni les cotisations sociales${t.eu && t.soc ? ' pour la liste européenne' : ''}` : ''}.` : t.soc && main === t.oecd ? SOC : NOT}${EXTRA[dir] ?? ''}${t.customs ? '' : ' Les droits de douane ne sont pas détaillés dans cette liste.'} La courbe commence après le dernier grand changement de détail de la source.` };
}

/** États, provinces : même forme. */
export function region(dir, K, de) {
  const t = TAXES.regions[dir]; if (!t) return null; const [n, y] = last(t.n);
  if (K === 'US') return { card: ['Types d’impôts et de taxes', `au moins ${n}`, `${evolve(t.n)}, sans les impôts fédéraux${dir === 'District-de-Columbia' ? '' : ' et locaux'}`],
    chart: { d: `Types d’impôts que perçoit ${dir === 'District-de-Columbia' ? 'la ville' : 'l’État'}, sur les ${dir === 'District-de-Columbia' ? 25 : 26} que suit le recensement : revenu, ventes, essence, tabac, alcool, permis… ${RULE} Les droits de douane sont fédéraux : voir la page États-Unis.`, s: [['Types d’impôts et de taxes', t.n, 1]] },
    note: `<b>${TITLE}.</b> ${dir === 'District-de-Columbia' ? `${LINK('https://www.census.gov/programs-surveys/gov-finances.html', 'Bureau du recensement')}, depuis 2007 : avant, la liste était moins détaillée.` : `${LINK('https://www.census.gov/programs-surveys/stc.html', 'Bureau du recensement, impôts des États')}.`} Un type peut réunir plusieurs taxes : le vrai nombre est plus élevé.` };
  const p = PROVINCES[dir];
  if (p) return { card: ['Impôts et taxes différents', `au moins ${p.n}`, p.text],
    chart: { d: `Types d’impôts et de taxes perçus par la province et par ses municipalités. ${RULE} Ces catégories montrent l’évolution, pas le total : elles réunissent plusieurs taxes en une ligne, sans les impôts fédéraux ni les cotisations sociales. Le décompte le plus complet est d’au moins ${p.n}.`, s: [['Province', t.n, 1], ['Municipalités', t.l, 2]] },
    note: `<b>${TITLE}.</b> ${p.note}` };
  if (K === 'CA') return { card: ['Types d’impôts et de taxes', `au moins ${n + last(t.l)[0]}`, `${n} ${/Yukon|Nunavut|Territoires/.test(dir) ? 'du territoire' : 'de la province'} et ${last(t.l)[0]} des municipalités, en ${y}, sans les impôts fédéraux et les cotisations sociales`],
    chart: { d: `Types d’impôts et de taxes perçus sur place : revenu, ventes, essence, tabac, foncier, permis… ${RULE} Les impôts fédéraux et les droits de douane s’y ajoutent : voir la page Canada.`, s: [[/Yukon|Nunavut|Territoires/.test(dir) ? 'Territoire' : 'Province', t.n, 1], ['Municipalités', t.l, 2]] },
    note: `<b>${TITLE}.</b> ${LINK('https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=3610045001', 'Statistique Canada, tableau 36-10-0450')}, depuis 2007. Un type peut réunir plusieurs taxes : le vrai nombre est plus élevé. Les cotisations sociales ne sont pas comptées.` };
  return { card: ['Impôts différents', `au moins ${n}`, `${evolve(t.n)}, sans les impôts fédéraux${dir === 'Mexico-(ville)' ? '' : ' et locaux'}`],
    chart: { d: `Impôts que perçoit ${dir === 'Mexico-(ville)' ? 'la ville' : 'l’État'} : salaires, hôtels, loteries, véhicules… ${RULE} Les droits de douane, la TVA et l’impôt sur le revenu sont fédéraux : voir la page Mexique.`, s: [['Impôts', t.n, 1]] },
    note: `<b>${TITLE}.</b> ${LINK('https://www.inegi.org.mx/programas/finanzas/', 'INEGI')}, chapitre « impôts » des finances publiques, 1989 à 2023. Les droits, redevances et amendes ne sont pas comptés. Les petits impôts sont parfois réunis sous « autres ».` };
}

const CITY = {
  US: ['Types d’impôts et de taxes', 'Types d’impôts que perçoit la ville : foncier, ventes, hôtels, permis…', `${LINK('https://www.census.gov/programs-surveys/gov-finances.html', 'Bureau du recensement des États-Unis')}, depuis 2007 : avant, la liste était moins détaillée. Ceux du comté, de l’État et du pays s’y ajoutent.`],
  FR: ['Impôts et taxes différents', 'Impôts et taxes que perçoit la ville : foncier, séjour, publicité, électricité, spectacles, droits de place… Les taxes foncières et d’habitation comptent pour une seule ligne.', `${LINK('https://www.data.gouv.fr/datasets/balances-comptables-des-communes/', 'Balances comptables des communes')}, ministère des Finances, 2010 à 2017. Les années suivantes n’étaient pas accessibles. Ceux de la métropole, du département, de la région et de l’État s’y ajoutent.`],
  BR: ['Impôts et taxes différents', 'Impôts, taxes et contributions que perçoit la ville : foncier, services, ventes d’immeubles, éclairage public…', `${LINK('https://siconfi.tesouro.gov.br/', 'Siconfi')}, Trésor national du Brésil, depuis 2019 : avant, les comptes étaient présentés autrement. Ceux de l’État et du pays s’y ajoutent.`],
  NL: ['Impôts et taxes différents', 'Taxes prévues au budget de la ville : foncier, séjour, égouts, déchets, voie publique…', `${LINK('https://opendata.cbs.nl/statline/#/CBS/nl/dataset/83643NED/table', 'Statistics Netherlands (CBS)')}, budgets des communes, depuis 2005. Ceux de la province et de l’État s’y ajoutent.`],
  CA: ['Types d’impôts et de taxes', 'Types d’impôts et de taxes que perçoivent les municipalités de la province, pas seulement cette ville : foncier, permis, mutations immobilières…', `${LINK('https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=3610045001', 'Statistique Canada, tableau 36-10-0450')}, depuis 2007. La liste de chaque ville n’existe pas sous une forme comparable.`],
  OCDE: ['Impôts locaux dans le pays', 'Impôts et taxes que perçoivent les collectivités locales du pays, pas seulement cette ville. La ville n’en perçoit parfois qu’une partie.', `${REV}, niveau local, qui comprend parfois les régions. La liste propre à la ville n’a pas été trouvée. Les petites taxes y sont souvent réunies en une ligne.`],
};
/** Villes. */
export function city(dir) {
  const t = TAXES.cities[dir];
  if (!t) return { card: null, chart: null, note: `<b>${TITLE} : pas de chiffre.</b> Aucune liste publique des impôts de cette ville n’a été trouvée.` };
  const [title, d, source] = CITY[t.s];
  if (dir === 'Montreal') return { card: ['Impôts et taxes différents', `au moins ${MONTREAL.n}`, MONTREAL.text], chart: { d: `${d} ${RULE}`, s: [[title, t.n, 1]] }, note: `<b>${TITLE}.</b> Décompte : ${MONTREAL.note} Courbe : ${source}` };
  return { card: [title, `au moins ${last(t.n)[0]}`, evolve(t.n)], chart: several(t.n) ? { d: `${d} ${RULE}`, s: [[title, t.n, 1]] } : null, note: `<b>${TITLE}.</b> ${source}` };
}
