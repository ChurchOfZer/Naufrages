// Permis, tarifs, démarches et obligations écrites dans la loi : seulement des comptes publiés, jamais estimés.
// Ils restent à part des impôts : une même somme (l'immatriculation d'une voiture, par exemple) peut figurer dans les deux listes.
// demarches.json : [créer une entreprise, construire un entrepôt, enregistrer un immeuble, paiements d'impôts par an, année], Banque mondiale, Doing Business (fichier DB_CSV.zip).
// Les obligations des États américains (QuantGov) viennent de tools/local/gen.mjs.
import fs from 'node:fs';
const STEPS = JSON.parse(fs.readFileSync(new URL('./demarches.json', import.meta.url), 'utf8'));
const A = (u, t) => `<a href="${u}">${t}</a>`, NB = '\u00A0';
const nf = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, NB), th = (n) => `${nf(Math.round(n / 1000))}${NB}000`;
const WB = A('https://databank.worldbank.org/source/doing-business', 'Banque mondiale, Doing Business');
const FCEI = A('https://www.cfib-fcei.ca/en/research-economic-analysis/counting-constraints', 'Fédération canadienne de l’entreprise indépendante');
const QG = A('https://www.quantgov.org/csv-download', 'QuantGov');
const WRITTEN = 'Nombre de fois où les textes en vigueur emploient « doit », « interdit », « exigé »…';
// Lois et règlements des provinces, FCEI, décembre 2025.
const CA = { Quebec: 145958, Ontario: 139907, 'Colombie-Britannique': 84719, 'Nouvelle-Ecosse': 71584, Saskatchewan: 68404, Alberta: 67094, Manitoba: 63032, 'Terre-Neuve-et-Labrador': 52407, 'Nouveau-Brunswick': 51988, 'Ile-du-Prince-Edouard': 36776 };
const LAW = 'Obligations écrites', T = 'Permis, tarifs et obligations';
const EXTRA = {
  Canada: { cards: [['Permis et tarifs fédéraux', nf(37718 - 30373), 'fixés par une loi, un règlement ou un avis, en 2024-2025'], [LAW, th(167960), 'dans les lois et règlements fédéraux, 2025']],
    note: `Tarifs : ${A('https://www.canada.ca/en/treasury-board-secretariat/corporate/reports/reporting-government-fees/president-treasury-board-fees-report-2024-2025-fiscal-year.html', 'Secrétariat du Conseil du Trésor')}, 37${NB}718 en tout, dont 30${NB}373 prix de l’Office national du film, laissés de côté. ${WRITTEN} Compté par la ${FCEI}.` },
  Quebec: { cards: [['Permis, droits et tarifs', 'environ 370', 'nommés par le gouvernement pour 2023-2024'], ['Formalités pour les entreprises', '743', 'permis, enregistrements et rapports, en 2024-2025'], [LAW, th(CA.Quebec), 'dans les lois et règlements, 2025']],
    note: `Tarifs : ${A('https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/finances/publications-adm/Tarification_services_publics/MINFR_rapportFSP2023-2024.pdf', 'ministère des Finances du Québec')} ; une ligne peut en réunir plusieurs, et ceux des villes n’y sont pas. Formalités : ${A('https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/economie/publications-adm/rapport/RA_allegement_reglementaire_2025.pdf', 'ministère de l’Économie')}. ${WRITTEN} Compté par la ${FCEI}. S’y ajoutent des paiements exigés par la loi mais versés à d’autres organismes : écofrais, assurance auto, cotisations des ordres professionnels.` },
  France: { cards: [['Autorisations administratives', nf(2500), 'selon le gouvernement, en 2024']], note: `Autorisations et ${nf(1800)} formulaires Cerfa : ${A('https://www.entreprises.gouv.fr/la-dge/actualites/plan-daction-simplification-50-mesures-pour-simplifier-la-vie-des-entreprises', 'ministère de l’Économie')}.` },
  'Etats-Unis': { cards: [[LAW, `1${NB}080${NB}000`, 'dans les règlements fédéraux, 2019']], note: `${WRITTEN} Compté par ${A('https://www.mercatus.org/research/data-visualizations/quantifying-regulation-us-states-state-regdata-20', 'le Mercatus Center')}. Les lois fédérales et les règles des États s’y ajoutent.` },
  'Royaume-Uni': { cards: [[LAW, th(399544), 'dans les lois, 2020']], note: `${WRITTEN} Compté par ${QG}, sans les règlements.` },
  Australie: { cards: [[LAW, th(122362 + 238324 + 33), 'dans les lois et règlements fédéraux, 2021']], note: `${WRITTEN} Compté par ${QG}. Les règles des États s’y ajoutent.` },
  Inde: { cards: [[LAW, th(116079), 'dans les lois nationales, 2020']], note: `${WRITTEN} Compté par ${QG}, sans les règlements ni les lois des États.` },
};
const dec = (n) => String(n).replace('.', ',');
const steps = (dir) => { const s = STEPS[dir]; if (!s) return null; const n = Math.round((s[0] + s[1] + s[2]) * 10) / 10;
  return { n: Math.round(n), y: s[4], text: `en ${s[4]} : ${dec(s[0])} pour créer une entreprise, ${dec(s[1])} pour construire un entrepôt et ${dec(s[2])} pour enregistrer un immeuble. S’y ajoutent ${dec(s[3])} ${s[3] < 2 ? 'paiement' : 'paiements'} d’impôts par an` }; };
/** Pays et Québec : { cards, note }. */
export function duties(dir) {
  const s = steps(dir), e = EXTRA[dir];
  return { cards: [...(e?.cards ?? []), ...(s ? [['Démarches obligatoires', String(s.n), s.text]] : [])],
    note: `<b>${T}.</b> ${e ? `${e.note} ` : ''}${s ? `Démarches : ${WB}, même entreprise type partout. La Banque mondiale a arrêté cette série en 2021, après des erreurs trouvées pour la Chine, l’Arabie saoudite, les Émirats arabes unis et l’Azerbaïdjan.${['France', 'Canada'].includes(dir) ? '' : ' Aucun compte complet des permis et des tarifs n’a été trouvé.'}` : e ? '' : 'Aucun compte public n’a été trouvé pour ce pays.'}`.trim() };
}
/** Tuile d'un pays : [nom, valeur] ou null. */
export const dutyTile = (dir) => { const s = steps(dir); return s ? ['Démarches obligatoires', String(s.n)] : null; };
/** Provinces canadiennes et États : { cards, note } ou null. */
export function regionDuties(dir, K) {
  if (K === 'CA') { const n = CA[dir], on = dir === 'Ontario';
    if (!n) return { cards: [], note: `<b>${T}.</b> Aucun compte public n’a été trouvé pour ce territoire.` };
    return { cards: [...(on ? [['Permis et tarifs', `plus de 1${NB}200`, 'perçus par la province, en 2018-2019']] : []), [LAW, th(n), 'dans les lois et règlements, 2025']],
      note: `<b>${T}.</b> ${on ? `Permis et tarifs : ${A('https://fao-on.org/en/report/service-fees-2020/', 'Bureau de la responsabilité financière de l’Ontario')}, liste complète, sans ceux des villes. ` : 'Aucune liste publique de ses permis et tarifs n’a été trouvée. '}${WRITTEN} Compté par la ${FCEI}.` }; }
  if (K === 'US') return { cards: [], note: `<b>${T}.</b> Aucun compte des permis et des tarifs n’a été trouvé pour cet État.` };
  return { cards: [], note: `<b>${T}.</b> Aucun compte public n’a été trouvé pour cet État.` };
}
