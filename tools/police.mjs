// People and animals killed or injured by the police: figures typed by hand, with their sources, and the worldwide count of 2021 where there is nothing better.
// Add the new year at the end of a series once its source has published it, then run panels.mjs and master.mjs.
//
// killed, hurt, animals: { s: [[name, first year, values…] or { year: value }], d: what is counted }. rate: [people killed, year] where the last value of the first series is not
// what the comparison needs, or null for no rate. more: anything else worth saying. from: [[address, name]…].
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rules } from './rules.mjs';

const WIKI = ['https://en.wikipedia.org/wiki/List_of_countries_with_annual_rates_and_counts_for_killings_by_law_enforcement_officers', 'Wikipédia, d’après les chiffres nationaux'];
const MFL = (country, name) => [`https://monitorfuerzaletal.com/docs/MFL2024_${country}.pdf`, `Monitor del Uso de la Fuerza Letal, ${name}`];
const GVD = ['https://www.smallarmssurvey.org/database/global-violent-deaths-gvd', 'Small Arms Survey, base mondiale des morts violentes'];
const CIVIO = ['https://civio.es/justicia/2024/10/30/most-european-countries-do-not-meet-un-criteria-for-investigating-deaths-in-police-custody/', 'Civio'];
const y = (first, ...values) => Object.fromEntries(values.map((v, i) => [first + i, v]).filter(([, v]) => v != null));
const SHOT = 'Personnes tuées par balle';

export const POLICE = {
  Allemagne: {
    killed: { s: [[SHOT, y(1976, 6, 17, 9, 10, 14, 13, 10, 21, 6, 8, 11, 3, 9, 10, 13, 9, 11, 15, 10, 19, 11, 13, 8, 19, 5, 7, 7, 3, 10, 5, 6, 12, 10, 6, 8, 6, 8, 8, 7, 11, 13, 16, 11, 13, 15, 8, 11, 10, 22, 17)]], d: 'Personnes tuées par une arme de la police. Allemagne de l’Ouest seule avant la réunification.' },
    hurt: { s: [['Personnes blessées par balle', y(1984, 23, 32, 32, 33, 41, 41, 49, 89, 67, 66, 58, 52, 43, 37, 42, 33, 30, 26, 28, 23, 23, 30, 15, 23, 15, 21, 23, 15, 20, 20, 31, 22, 28, 39, 34, 30, 41, 31, 41, 33, 37, 51)]], d: 'Personnes blessées par une arme de la police.' },
    animals: { s: [['Tirs sur des animaux', y(1984, 2190, 1981, 1962, 1778, 1830, 1702, 1785, 1849, 1630, 1832, 1899, 1939, 2274, 2361, 2539, 3227, 3382, 3950, 4486, 5440, 5769, 5911, 5930, 7074, 7893, 8429, 9336, 8812, 10242, 10879, 10157, 11884, 12656, 13400, 13711, 15433, 15652, 17331, 15584, 16791, 16778, 17203)]], d: 'Tirs de la police sur des animaux, presque toujours dangereux, malades ou blessés, par exemple après un accident.' },
    from: [['https://polizeischuesse.cilip.de/statistik', 'Bürgerrechte & Polizei/CILIP, d’après les ministres de l’Intérieur']], more: 'La police allemande publie ses tirs, pas les morts dues à d’autres moyens de contrainte.',
  },
  'Etats-Unis': {
    killed: { s: [['Personnes tuées', y(2013, 1075, 1039, 1099, 1065, 1091, 1138, 1099, 1161, 1148, 1204, 1248, 1270, 1201)]], d: 'Personnes tuées par la police, par balle ou autrement. Il n’y a pas de décompte officiel complet : une association recense les cas dans la presse et les dossiers publics.' },
    hurt: { s: [['Blessés soignés à l’hôpital', y(2001, 62991, 59217, 59371, 73282, 68603, 84383, 79730, 78718, 83565, 90914, 96552, 98425, 100645, 82283, 75564, 76440, 82701, 85075, 86637, 82769, 74269, 74150, 93758)]], d: 'Personnes soignées aux urgences après une blessure causée par la police. Estimation tirée d’un échantillon d’hôpitaux.' },
    from: [['https://mappingpoliceviolence.us/', 'Mapping Police Violence'], ['https://policeepi.uic.edu/us-trends-in-non-fatal-civilian-injuries/', 'Université de l’Illinois, d’après les centres de contrôle des maladies (CDC)']],
    more: 'Animaux : aucun décompte. Une estimation attribuée au ministère de la Justice parle d’environ 10 000 chiens abattus par an (<a href="https://scholars.unh.edu/cgi/viewcontent.cgi?article=1328&amp;context=unh_lr">University of New Hampshire Law Review</a>).',
  },
  France: {
    killed: { s: [['Personnes tuées', y(2018, 15, 19, 32, 37, 38, 36, 47)]], d: 'Personnes mortes à l’occasion d’une mission de la police nationale, recensées par l’Inspection générale (IGPN). La gendarmerie n’est pas comprise.' },
    hurt: { s: [['Blessés graves', y(2018, 106, 117, 78, 84, 73, 104, 68)]], d: 'Blessés à l’occasion d’une mission de la police nationale, avec au moins neuf jours d’incapacité de travail. Les blessés légers et la gendarmerie n’y sont pas.' },
    from: [['https://www.vie-publique.fr/files/rapport/pdf/300479.pdf', 'IGPN, rapport annuel'], ['https://fr.wikipedia.org/wiki/Inspection_g%C3%A9n%C3%A9rale_de_la_Police_nationale', 'Wikipédia, pour les autres années']],
    more: 'Le média Basta, qui compte aussi la gendarmerie et les policiers hors service, recense <a href="https://basta.media/webdocs/police/">861 morts de 1977 à 2022</a>.',
  },
  'Royaume-Uni': {
    killed: { s: [[SHOT, y(1990, 2, 3, 3, 3, 1, 2, 2, 0, 2, 3, 2, 4, 2, 2, 2, 6, 1, 5, 3, 2, 1, 2, 1, 0, 1, 3, 4, 6, 1, 3, 3, 2, 3, 1, 3, 4)], ['Autres morts en garde à vue ou après un contact avec la police', y(1990, 60, 62, 50, 38, 53, 51, 72, 83, 81, 60, 63, 69, 86, 102, 95, 87, 65, 49, 61, 28, 26, 31, 24, 32, 31, 33, 44, 49, 43, 42, 37, 35, 34, 33, 28, 31)]], tot: 'Total', d: 'Angleterre et pays de Galles. Les autres morts comprennent les poursuites en voiture et les morts en cellule.' },
    animals: { s: [['Chiens abattus à Londres', y(2018, 2, 0, 3, 0, 1)]], d: 'Chiens abattus par la police de Londres. Aucun chiffre pour le reste du pays.' },
    from: [['https://www.inquest.org.uk/fatal-police-shootings', 'INQUEST, tirs mortels'], ['https://www.inquest.org.uk/campaigning-for-change/statistics/deaths-of-people-in-and-following-police-contact/', 'INQUEST, morts après un contact avec la police']],
  },
  Canada: { killed: { s: [['Personnes tuées', y(2000, 19, 15, 14, 15, 27, 31, 22, 28, 25, 25, 29, 29, 23, 24, 24, 36, 40, 34, 32, 34, 52, 55, 62, 50)]], d: 'Personnes mortes après l’usage de la force par la police.' }, from: [['https://doi.org/10.1017/cls.2025.1', 'Tracking (In)Justice']] },
  Autriche: {
    killed: { s: [[SHOT, y(2010, 1, 1, 0, 1, 1, 0, 2, 1, 1, 1, 2, 2, 0, 1, 4, 1)]], d: 'Personnes tuées par une arme de la police.' },
    hurt: { s: [['Personnes blessées par balle', y(2010, 3, 1, 2, 2, 2, 2, 3, 2, 1, 4, 3, 2, 4, 2, 2, 3)]], d: 'Personnes blessées par une arme de la police.' },
    from: [['https://www.parlament.gv.at/dokument/XXVIII/AB/4980/imfname_1761154.pdf', 'ministère autrichien de l’Intérieur, réponse au Parlement']], more: 'Animaux abattus : 4 en 2019, trois bovins et un chevreuil ; pas de série.',
  },
  Suede: { killed: { s: [[SHOT, y(1993, 0, 0, 1, 0, 0, 1, 3, 2, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 4, 3, 2, 3, 1, 6, 1, 5, 2, 2)]], d: 'Personnes tuées par une arme de la police.' }, from: [['https://handlingar.se/request/statistik_pa_anvandning_av_elcho', 'police suédoise, rapport de 2022']] },
  'Afrique-du-Sud': {
    killed: { s: [['Dossiers de mort', y(2015, 366, 394, 436, 393, 392, 353, 410, 393, 460, 515, 464)]], d: 'Dossiers de mort causée par une action de la police, d’avril de l’année indiquée à mars de la suivante. Un dossier peut concerner plusieurs morts : 616 personnes dans les 464 dossiers de 2025.' },
    rate: [616, 2025], from: [['https://static.pmg.org.za/IPID_Annual_Report_2025-26_FY.pdf', 'Independent Police Investigative Directorate'], ['https://www.dailymaverick.co.za/article/2018-10-02-ipid-paints-a-grim-picture-in-2017-18-558-deaths-from-police-action-and-201-deaths-in-custody/', 'Daily Maverick, pour les premières années']],
  },
  Bresil: { killed: { s: [['Personnes tuées', y(2013, 2212, 3146, 3330, 4240, 5179, 6175, 6351, 6413, 6493, 6455, 6413, 6243, 6602)]], d: 'Personnes tuées par les polices civile et militaire, en service ou non.' }, from: [['https://forumseguranca.org.br/wp-content/uploads/2024/07/anuario-2024.pdf', 'Fórum Brasileiro de Segurança Pública']] },
  Argentine: {
    killed: { s: [['Morts recensées', y(1984, 4, 10, 15, 28, 23, 51, 59, 57, 33, 51, 58, 47, 74, 98, 87, 141, 234, 256, 196, 173, 213, 226, 223, 236, 233, 296, 294, 262, 352, 419, 403, 444, 459, 456, 500, 488, 539, 510, 464, 418, 511, 507)]], d: 'Décompte militant et large : tirs de policiers, en service ou non, mais aussi morts en cellule et en prison. L’année 2025 est incomplète.' },
    rate: [93, 2021], from: [['https://www.correpi.org/2026/archivo-2025-el-gobierno-mas-represor-de-la-democracia/', 'CORREPI'], GVD], more: 'La comparaison utilise un décompte plus étroit : 93 personnes tuées pendant une intervention en 2021.',
  },
  Venezuela: { killed: { s: [['Personnes tuées', { 2016: 5995, 2017: 4998, 2018: 5287, 2019: 5286, 2021: 2332, 2022: 1240, 2023: 953 }]], d: 'Personnes tuées par les forces de l’ordre : chiffres officiels jusqu’en 2019, puis décomptes de chercheurs. Rien pour 2020.' }, from: [MFL('Venezuela', 'Venezuela'), GVD] },
  Mexique: { killed: { s: [['Personnes tuées', y(2020, 592, 357, 386)]], d: 'Civils tués par balle par des agents en service, armée comprise. Certaines polices n’ont pas répondu à l’enquête.' }, from: [MFL('Mexico', 'Mexique')] },
  Perou: { killed: { s: [['Personnes tuées', y(2020, 19, 6, 51)]], d: 'Civils tués par des policiers ou des militaires en service.' }, hurt: { s: [['Personnes blessées', y(2020, 61, 10, 153)]], d: 'Civils blessés par des policiers ou des militaires en service.' }, from: [MFL('Peru', 'Pérou')] },
  Chili: { killed: { s: [['Personnes tuées', y(2020, 13, 9, 19)]], d: 'Civils tués par les forces de l’ordre.' }, from: [MFL('Chile', 'Chili')] },
  Colombie: { killed: { s: [['Personnes tuées', y(2020, 200, 280, 270)]], d: 'Civils tués par la police ou l’armée, d’après l’institut médico-légal. Nombres arrondis, calculés à partir des taux publiés.' }, from: [MFL('Colombia', 'Colombie')] },
  Indonesie: {
    killed: { s: [['Personnes tuées', y(2023, 38, 40, 35)]], d: 'Personnes tuées par la police, de juillet de l’année indiquée à juin de la suivante.' }, hurt: { s: [['Personnes blessées', { 2023: 759, 2025: 1047 }]], d: 'Personnes blessées par la police, de juillet de l’année indiquée à juin de la suivante.' },
    from: [['https://www.kompas.com/tren/read/2026/07/06/113000865/kontras--ada-561-kekerasan-polisi-selama-setahun-terbanyak-penembakan', 'KontraS, cité par Kompas']],
  },
  Bangladesh: { killed: { s: [['Exécutions extrajudiciaires', { 2009: 154, 2010: 127, 2011: 84, 2012: 70, 2013: 329, 2018: 466, 2019: 391, 2020: 225, 2021: 107, 2022: 31, 2024: 21, 2025: 38 }]], d: 'Personnes tuées par les forces de l’ordre hors de toute procédure, selon deux associations. Les années sans barre n’ont pas été trouvées.' }, from: [['https://odhikar.org/statistics/statistics-on-extra-judicial-killings/', 'Odhikar, jusqu’en 2022'], ['https://www.tbsnews.net/bangladesh/197-killed-mob-violence-2025-ask-1323301', 'Ain o Salish Kendra, cité par The Business Standard']] },
  Inde: { killed: { s: [['Morts en garde à vue', { 2018: 136, 2019: 112, 2020: 100, 2021: 175, 2022: 164, 2025: 170 }]], d: 'Morts dans les locaux de la police, d’avril de l’année indiquée à mars de la suivante. Les personnes tuées pendant une intervention n’y sont pas.' }, rate: [1783, 2021], from: [['https://m.thewire.in/article/government/custodial-deaths-at-170-this-year-accountability-nearly-absent-govt-data', 'gouvernement indien, cité par The Wire'], GVD], more: 'La comparaison utilise le décompte mondial de 2021, plus large : 1 783 morts, d’après des associations.' },
  Philippines: { killed: { s: [['Morts de la guerre contre la drogue', y(2024, 367, 269)]], d: 'Morts liées à la lutte contre la drogue, tuées par la police ou par des inconnus. De 2016 à 2022, l’État a reconnu plus de 6 200 morts pendant ces opérations.' }, rate: [183, 2021], from: [['https://verafiles.org/articles/269-dead-in-2025-in-marcos-bloodless-drug-war', 'Dahas, cité par Vera Files'], GVD] },
  Irlande: { killed: { s: [['Morts après un contact avec la police', y(2024, 21, 20)]], d: 'Morts pendant ou après un contact avec la police, accidents de la route compris.' }, hurt: { s: [['Blessés graves', y(2024, 21, 24)]], d: 'Blessés graves pendant ou après un contact avec la police.' }, rate: null, from: [['https://www.fiosru.ie/news-and-publications/latest-news/fiosru-publishes-report-on-incidents-of-death-and-serious-harm-involving-garda-contact-in-2025/', 'Fiosrú, médiateur de la police']] },
  Suisse: { killed: { s: [[SHOT, { 2018: 0, 2024: 1, 2025: 1 }]], d: 'Personnes tuées par une arme de la police. Les années intermédiaires n’ont pas été trouvées.' }, from: [['https://www.kkpks.ch/de', 'Conférence des commandants des polices cantonales']] },
  'Pays-Bas': {
    killed: { s: [['Personnes tuées', y(2010, 2, 2, 5, 5, 12, 6, 10, 10, 9, 13, 18, 13, 23, 9, 17)]], d: 'Morts pendant ou après une intervention de la police, par balle ou autrement.' },
    animals: { s: [['Animaux visés par un tir', y(2023, 129, 202, 198)]], d: 'Animaux sur lesquels la police a tiré.' }, from: [['https://controlealtdelete.nl/dossier-politiedoden?lang=en', 'Controle Alt Delete'], WIKI, ['https://www.politie.nl/nieuws/2026/mei/13/00-politie-gebruikt-vaker-geweld.html', 'police néerlandaise, pour les animaux']],
  },
  'Nouvelle-Zelande': { killed: { s: [[SHOT, { 2010: 0, 2011: 2, 2012: 0, 2013: 2, 2014: 0, 2015: 3, 2016: 3, 2017: 3, 2018: 1, 2021: 3 }]], d: 'Personnes tuées par une arme de la police. Rien de trouvé pour 2019 et 2020.' }, animals: { s: [['Animaux abattus', { 2022: 62 }]], d: 'Animaux abattus par la police, seule année trouvée.' }, from: [WIKI, GVD, ['https://www.nzherald.co.nz/the-country/news/new-police-data-show-the-number-of-animals-shot-dead-by-police/ATJ55DUVZRHPLALVW3DZ6TCMFI', 'New Zealand Herald, pour les animaux']] },
  Australie: { killed: { s: [[SHOT, y(2010, 3, 6, 4, 1, 3, 10, 5, 4, 8, 9, 16, 16)]], d: 'Personnes tuées par une arme de la police.' }, from: [WIKI, GVD] },
  Belgique: { killed: { s: [['Personnes tuées', { ...y(2000, 2, 14, 13, 23, 20, 22, 22, 0, 2, 2, 3, 1, 2, 2, 7, 2, 2, 2, 3, 2), 2021: 5, 2022: 3 }]], d: 'Personnes tuées par la police. La chute de 2007 tient sans doute à un changement de décompte.' }, from: [WIKI] },
  Tchequie: { killed: { s: [[SHOT, { ...y(2010, 2, 2, 2, 1, 1, 0, 3, 0, 0, 0), 2021: 1 }]], d: 'Personnes tuées par une arme de la police. Rien de trouvé pour 2020.' }, from: [WIKI, GVD] },
  Danemark: { killed: { s: [[SHOT, y(2010, 1, 0, 0, 1, 2, 1, 2, 0, 0, 0, 2, 0, 0)]], d: 'Personnes tuées par une arme de la police.' }, from: [WIKI] },
  Finlande: { killed: { s: [[SHOT, y(2000, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 3, 0, 1, 1, 0, 1, 0, 0, 1, 2)]], d: 'Personnes tuées par une arme de la police.' }, from: [['https://yle.fi/a/74-20172344', 'Yle'], WIKI] },
  Islande: { killed: { s: [[SHOT, y(2010, 0, 0, 0, 1, 0, 0, 0)]], d: 'Personnes tuées par une arme de la police. Le mort de 2013 est le premier de l’histoire du pays.' }, from: [WIKI] },
  Norvege: { killed: { s: [[SHOT, y(2010, 0, 0, 0, 0, 0, 1, 1)]], d: 'Personnes tuées par une arme de la police.' }, from: [WIKI] },
  Pologne: { killed: { s: [[SHOT, y(2010, 2, 1, 0, 0, 2, 1, 3, 3, 2, 2, 3, 1)]], d: 'Personnes tuées par une arme de la police.' }, from: [WIKI] },
  Portugal: { killed: { s: [['Personnes tuées', y(2010, 5, 1, 3, 2, 0, 0, 4, 2, 1)]], d: 'Personnes tuées par la police.' }, from: [WIKI] },
  Quebec: {
    bars: [['Tués par balle', 57], ['Morts dans une autre intervention', 159], ['Morts en détention', 18], ['Blessés graves par balle', 44], ['Autres blessés graves', 111]], barsText: 'Bilan cumulé publié par le Bureau des enquêtes indépendantes, qui examine chaque cas. Il ne donne pas de chiffres par année.',
    from: [['https://www.bei.gouv.qc.ca/enquetes/statistiques', 'Bureau des enquêtes indépendantes']], rate: null,
  },
  Turquie: { from: [GVD, ['https://www.rudaw.net/turkish/middleeast/turkey/2007202414', 'fondation Baran Tursun, citée par Rudaw']], more: 'Une fondation compte 451 personnes tuées par la police de juillet 2007 à juillet 2024.' },
  Espagne: { from: [GVD, CIVIO], more: 'Le média Civio recense 66 morts en garde à vue ou pendant une intervention de 2020 à 2022.' },
  Hongrie: { from: [CIVIO], more: 'Le média Civio recense 6 morts en garde à vue ou pendant une intervention de 2020 à 2022.' },
};

export const WORLD = GVD;
/** Countries every page is compared with. */
export const COMPARED = ['Bresil', 'Afrique-du-Sud', 'Etats-Unis', 'Canada', 'France', 'Allemagne', 'Royaume-Uni'];

/** Number of people killed by the police: [number, year, whether it comes from the worldwide count], or nothing. */
export function killed(dir) {
  const p = POLICE[dir], n = rules(dir).killed2021;
  if (p?.rate === null) return undefined;
  if (p?.rate) return [...p.rate, p.rate[1] === 2021];
  if (p?.killed) { const [year, v] = Object.entries(p.killed.s[0][1]).at(-1); return [v, +year, false]; }
  return n ? [n, 2021, true] : undefined; // zero mostly means "not published"
}
const PEOPLE = () => (PEOPLE.value ??= JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'figures.json'), 'utf8')).c);
/** People killed by the police per million inhabitants: { rate, killed, year, world }, or nothing. */
export function killedRate(dir) {
  const k = killed(dir);
  if (!k) return undefined;
  const people = PEOPLE()[dir].people?.[k[1]]; // in thousands
  if (!people) throw new Error(`${dir}: no population in ${k[1]}`);
  return { rate: k[0] / people * 1e3, killed: k[0], year: k[1], world: k[2] };
}
