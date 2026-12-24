// Crown next to the countries that are not democracies.
// Source: "Regimes of the World", V-Dem Institute, 2026 edition, year 2025, as republished by Our World in Data:
// https://ourworldindata.org/grapher/political-regime (CSV download on that page). To update, change YEAR and the two lists.
export const YEAR = 2025;
export const SOURCE = 'https://ourworldindata.org/grapher/political-regime';

const ELECTORAL = ['Albanie', 'Algerie', 'Angola', 'Azerbaidjan', 'Benin', 'Bosnie-Herzegovine', 'Burundi', 'Cameroun', 'Centrafrique', 'Comores', 'Congo', 'Congo-RDC',
  'Cote-d-Ivoire', 'Djibouti', 'Egypte', 'Ethiopie', 'Gabon', 'Georgie', 'Guinee-equatoriale', 'Hongrie', 'Inde', 'Indonesie', 'Irak', 'Iran',
  'Kazakhstan', 'Liban', 'Mauritanie', 'Mexique', 'Mozambique', 'Ouganda', 'Pakistan', 'Philippines', 'Russie', 'Rwanda', 'Serbie', 'Sierra-Leone',
  'Tanzanie', 'Tchad', 'Thailande', 'Togo', 'Tunisie', 'Turquie', 'Ukraine', 'Venezuela', 'Zambie', 'Zimbabwe'];
const CLOSED = ['Arabie-saoudite', 'Bangladesh', 'Bielorussie', 'Burkina-Faso', 'Chine', 'Cuba', 'Emirats-arabes-unis', 'Erythree', 'Eswatini', 'Guinee',
  'Guinee-Bissau', 'Koweit', 'Laos', 'Libye', 'Madagascar', 'Mali', 'Maroc', 'Niger', 'Oman', 'Qatar', 'Somalie', 'Soudan', 'Soudan-du-Sud', 'Viet-Nam',
  'Yemen'];
export const NOT_RATED = ['Andorre', 'Iles-Caimans', 'Liechtenstein', 'Monaco', 'Saint-Marin'];

/** "autocratie électorale", "autocratie fermée", or undefined for a democracy or a country V-Dem does not rate. */
export const regime = (dir) => (ELECTORAL.includes(dir) ? 'autocratie électorale' : CLOSED.includes(dir) ? 'autocratie fermée' : undefined);
export const CROWNED = [...ELECTORAL, ...CLOSED];

export const crown = (width, label) => `<svg class="cr" viewBox="0 0 20 17" width="${width}" height="${Math.round(width * 0.85)}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><path d="M1.5 4l4.6 4.2L10 1l3.900 7.200L18.500 4l-1.700 9H3.200zM3.200 14.500h13.600V17H3.200z"/></svg>`;

export const MEANING = {
  'autocratie électorale': 'des élections ont lieu, mais sans concurrence libre et équitable',
  'autocratie fermée': 'le pouvoir n’est pas soumis à des élections pluralistes',
};
