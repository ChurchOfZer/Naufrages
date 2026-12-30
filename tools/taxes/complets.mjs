// Décomptes complets, taxe par taxe, faits par des organismes extérieurs. Ailleurs, les listes officielles réunissent plusieurs petites taxes en une ligne.
// Les cotisations sociales y sont comprises. Vérifiés à la source en décembre 2026.
const A = (u, t) => `<a href="${u}">${t}</a>`, TPA = A('https://taxpolicy.org.uk/2026/05/30/france-germany-uk-number-of-taxes-charts/', 'Tax Policy Associates');
// Étude commune à 31 pays européens (oecd_current_tax/data/country_tax_counts.csv, 2024). Lettonie : la liste de l’OCDE, plus longue, est gardée.
const EUROPE = { Estonie: 34, Lituanie: 35, Irlande: 61, Islande: 61, Finlande: 62, Malte: 67, Bulgarie: 69, Slovaquie: 69, Grece: 72, 'Pays-Bas': 74, Suede: 74, Chypre: 81, Slovenie: 81, Croatie: 86, Tchequie: 88, Espagne: 88, Italie: 89, Luxembourg: 89, Norvege: 89, Hongrie: 93, Suisse: 98, Roumanie: 109, Portugal: 110, Belgique: 112, Pologne: 115, Autriche: 117, Danemark: 132 };
// Autres décomptes, faits avec d’autres règles : cités dans la note, pas dans le chiffre.
const OTHER = {
  Hongrie: ` Le cabinet hongrois ${A('https://www.portfolio.hu/gazdasag/20260409/a-valtozatlansag-gyonyorkodtet-nem-modosult-tavaly-ota-az-adofajtak-szama-828962', 'Jalsovszky')}, qui réunit les impôts proches, en compte 52 en 2026.`,
  Italie: ` Un ${A('https://www.primocittadino.it/tasse-in-italia/', 'inventaire italien')} plus détaillé a 288 lignes en 2026, dont 13 taxes abolies et 3 à venir.`,
  Grece: ` Une ${A('https://inbox.gr/posoys-foroys-echei-i-ellada/', 'liste tirée du budget grec de 2020')} a 104 lignes, mais certaines sont des acomptes du même impôt.`,
};
export const FULL = {
  France: { n: 438, y: 2026, text: 'recensés en 2026 par l’IFRAP : 303 impôts et taxes, 89 cotisations sociales et 46 contributions',
    note: `${A('https://www.ifrap.org/la-revue/la-liste-des-438-taxes-impots-cotisations-et-contributions-en-france', 'Fondation IFRAP, avril 2026')}, qui juge ce total sans doute trop bas : aucune liste officielle complète n’existe. Elle en comptait 483 en 2019. Près de la moitié des 117 suppressions depuis 2018 sont des taxes réunies en une seule. Une étude britannique, ${TPA}, en compte 348 en 2024.` },
  'Royaume-Uni': { n: 90, y: 2025, text: 'en 2025, contre 40 en 1974, cotisations sociales comprises',
    // Nombre d'impôts en vigueur le 31 décembre : uk_tax_lifespans_broad.tsv, version du 17 novembre 2026, lignes « ended » et « active »
    s: Object.fromEntries('40 43 43 45 45 45 45 47 47 46 46 45 44 42 42 42 44 43 42 42 42 43 44 46 46 46 45 46 48 50 50 51 51 52 53 53 56 57 56 58 59 65 67 69 72 72 73 77 83 85 87 90'.split(' ').map((v, i) => [1974 + i, +v])),
    note: `${A('https://github.com/DanNeidle/shape_of_tax_system_2026', 'Tax Policy Associates, liste de chaque impôt avec ses dates')} : impôts en vigueur le 31 décembre de chaque année.` },
  Allemagne: { n: 60, y: 2024, text: 'en 2024, cotisations sociales comprises', note: `${TPA}, à partir de la liste européenne et des comptes du ministère des Finances.` },
  Argentine: { n: 150, y: 2026, text: 'en 2026 : 40 nationaux, 28 provinciaux et 82 municipaux, cotisations sociales comprises',
    note: `Institut argentin d’analyse fiscale (IARAF), ${A('https://www.iprofesional.com/impuestos/457405-cuales-son-los-150-impuestos-tasas-y-contribuciones-que-soportan-los-argentinos', 'liste de 2026')}. Une ville ou une province n’en applique qu’une partie.` },
  Bresil: { n: 95, y: 2026, text: 'sur la liste du Portal Tributário en 2026, cotisations sociales comprises',
    note: `${A('https://www.portaltributario.com.br/tributos.htm', 'Portal Tributário')}, liste nominative. Elle comprend les trois impôts créés par la réforme en cours et les anciens qu’ils doivent remplacer.` },
  'Coree-du-Sud': { n: 107, y: 2025, text: 'en 2025 : 14 impôts nationaux, 11 impôts locaux et 82 autres prélèvements prévus par la loi, sans les cotisations sociales',
    note: `${A('https://www.newsspace.kr/news/article.html?no=6639', '25 impôts nationaux et locaux')}, et ${A('https://www.mt.co.kr/economy/2026/05/29/2026052910220080533', '82 prélèvements (« budamgeum ») dans le rapport annuel du gouvernement')} : tabac, électricité, environnement, billets d’avion…` },
  Japon: { n: 50, y: 2026, about: true, text: 'en 2026, sans les cotisations sociales',
    note: `${A('https://ayusawa-partners.jp/column/nihon-zeikin-ichiran', 'Cabinet Ayusawa')}. Les taxes propres à certaines villes, comme celle sur les nuits d’hôtel, s’y ajoutent.` },
  Maroc: { n: 69, y: 2021, min: true, text: 'dans un recensement de 2021 : 6 impôts nationaux, 2 droits de douane, 30 taxes locales et 31 taxes affectées à des organismes',
    note: `${A('https://oi-files-d8-prod.s3.eu-west-2.amazonaws.com/s3fs-public/2021-01/Fair%20Tax%20Monitor_Analyse%20du%20systeme%20fiscal%20marocain.pdf', 'Oxfam, analyse du système fiscal marocain')}, d’après le Conseil économique, social et environnemental ; l’étude précise que la liste est incomplète.` },
  Nigeria: { n: 62, y: 2023, about: true, text: 'en 2023, selon la commission chargée de la réforme fiscale',
    note: `${A('https://nairametrics.com/2023/10/11/fg-to-reduce-number-of-taxes-from-62-to-less-than-10/', 'Commission présidentielle sur la réforme fiscale')} : impôts officiels du pays, des États et des communes. La réforme en vigueur depuis 2026 veut les ramener à moins de dix ; aucun nouveau décompte n’a été trouvé.` },
  Australie: { n: 125, y: 2010, about: true, text: 'en 2010, dernier décompte du Trésor australien',
    note: `${A('https://treasury.gov.au/review/the-australias-future-tax-system-review/final-report', 'Trésor australien, rapport sur l’avenir du système fiscal, 2010')}. Aucun décompte plus récent n’a été trouvé.` },
};
for (const d in EUROPE) FULL[d] = { n: EUROPE[d], y: 2024, min: true, text: 'en 2024, cotisations sociales comprises', note: `${TPA}, à partir de la liste européenne ; les petites taxes peuvent y manquer.${OTHER[d] ?? ''}` };
