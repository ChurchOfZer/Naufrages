// Décomptes complets, taxe par taxe, faits par des organismes extérieurs. Ailleurs, les listes officielles réunissent plusieurs petites taxes en une ligne.
// Les cotisations sociales y sont comprises. Vérifiés à la source en décembre 2026.
const A = (u, t) => `<a href="${u}">${t}</a>`, TPA = A('https://taxpolicy.org.uk/2026/05/30/france-germany-uk-number-of-taxes-charts/', 'Tax Policy Associates');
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
  Australie: { n: 125, y: 2010, about: true, text: 'en 2010, dernier décompte du Trésor australien',
    note: `${A('https://treasury.gov.au/review/the-australias-future-tax-system-review/final-report', 'Trésor australien, rapport sur l’avenir du système fiscal, 2010')}. Aucun décompte plus récent n’a été trouvé.` },
};
