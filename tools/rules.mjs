// Rules, economic freedom, property tax and professional orders: gathers the figures and writes them to tools/rules.json.
//
//   node tools/rules.mjs --cache <dir>     uses the files already in <dir>, downloads the others
//
// Two files of <dir> are fetched by hand, from a page that asks for a click:
//   efw.xlsx         Economic Freedom of the World, https://www.fraserinstitute.org/economic-freedom/dataset
//   wid_house.json   { ISO: { mnwhou999i: { year: [value, quality] }, mgdpro999i: … } }, from the bulk file of https://wid.world/bulk_download/
// LABOUR, ORDERS and PROFESSIONS below are typed by hand, with their sources.
// Then run clocks.mjs, panels.mjs and master.mjs.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SOURCE } from './countries.mjs';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'rules.json');

// Texts on labour and social security in the NATLEX register of the ILO, by year of consultation (web.archive.org keeps the pages).
// A few countries were reorganised: the count then jumps up or down.
export const LABOUR = {
  ZAF: { 2019: 910, 2021: 916, 2022: 920, 2023: 921 }, ALB: { 2021: 670, 2022: 670 }, DZA: { 2016: 1096, 2020: 1113, 2021: 1145, 2022: 1180 },
  AND: { 2019: 12, 2021: 14, 2022: 14 }, SAU: { 2019: 138, 2021: 141, 2022: 141 }, ARG: { 2015: 1338, 2019: 1338, 2021: 1367, 2022: 1377, 2023: 1403 },
  BGD: { 2017: 154, 2021: 159, 2022: 161 }, BLR: { 2016: 459, 2021: 445, 2022: 448 }, BOL: { 2020: 256, 2021: 296, 2022: 303, 2023: 322 },
  BIH: { 2021: 403, 2022: 443, 2023: 502 }, BRA: { 2016: 1237, 2021: 1134, 2022: 1146, 2023: 1158 },
  CHL: { 2016: 737, 2019: 751, 2021: 794, 2022: 822, 2023: 847 }, CHN: { 2017: 1055, 2020: 1092, 2021: 1104, 2022: 1105, 2023: 1140 },
  COL: { 2020: 590, 2021: 594, 2022: 597 }, CRI: { 2021: 502, 2022: 505, 2023: 490 }, EGY: { 2016: 549, 2021: 503, 2022: 509 },
  ARE: { 2016: 162, 2021: 203, 2022: 203 }, ETH: { 2017: 143, 2019: 164, 2021: 168, 2022: 171 }, GEO: { 2020: 108, 2021: 118, 2022: 122 },
  GHA: { 2019: 116, 2022: 129 }, IND: { 2015: 510, 2021: 480, 2022: 482, 2023: 484 }, IDN: { 2016: 611, 2021: 584, 2022: 603, 2023: 603 },
  IRQ: { 2020: 219, 2021: 219, 2022: 219 }, IRN: { 2019: 200, 2021: 200, 2022: 202 }, ISL: { 2020: 377, 2021: 377, 2022: 380 },
  KAZ: { 2021: 354, 2022: 365 }, KWT: { 2016: 311, 2021: 304, 2022: 304 }, LAO: { 2016: 49, 2021: 60, 2022: 61 },
  LBN: { 2020: 115, 2021: 117, 2022: 118 }, LBY: { 2016: 150, 2021: 148, 2022: 148 }, LIE: { 2016: 167, 2021: 125, 2022: 125 },
  LUX: { 2019: 1365, 2021: 1419, 2022: 1425, 2023: 1425 }, MDG: { 2016: 486, 2019: 536, 2020: 537, 2021: 541, 2022: 554, 2023: 608 },
  MYS: { 2020: 206, 2021: 206, 2022: 207 }, MLI: { 2021: 378, 2022: 397, 2023: 458 }, MAR: { 2016: 654, 2021: 684, 2022: 708, 2023: 710 },
  MEX: { 2021: 692, 2022: 693, 2023: 694 }, MNG: { 2017: 131, 2020: 135, 2021: 132, 2022: 134 }, NPL: { 2019: 128, 2021: 128, 2022: 137, 2023: 137 },
  NER: { 2019: 223, 2021: 236, 2022: 250 }, NGA: { 2020: 241, 2021: 242, 2022: 246 }, NZL: { 2019: 502, 2021: 510, 2022: 685 },
  OMN: { 2016: 108, 2021: 138, 2022: 138 }, UGA: { 2020: 134, 2021: 146, 2022: 147, 2023: 149 }, PAK: { 2015: 447, 2021: 489, 2022: 495, 2023: 497 },
  PAN: { 2021: 338, 2022: 348 }, PRY: { 2021: 258, 2022: 262, 2023: 273 }, PER: { 2021: 1343, 2022: 1349, 2023: 1378 },
  PHL: { 2015: 544, 2021: 450, 2022: 453, 2023: 458 }, QAT: { 2016: 91, 2021: 141, 2022: 141 }, ROU: { 2021: 852, 2022: 855, 2023: 856 },
  RUS: { 2016: 863, 2019: 758, 2021: 765, 2022: 773 }, RWA: { 2016: 309, 2019: 362, 2020: 363, 2021: 380, 2022: 411, 2023: 434 },
  SEN: { 2020: 580, 2021: 592, 2022: 601 }, THA: { 2020: 433, 2021: 435, 2022: 437 }, TGO: { 2019: 255, 2020: 256, 2021: 256, 2022: 274, 2023: 303 },
  TUR: { 2016: 781, 2021: 813, 2022: 813 }, UKR: { 2016: 599, 2020: 555, 2021: 557, 2022: 574, 2023: 600 }, VEN: { 2019: 256, 2021: 257, 2022: 259 },
  VNM: { 2016: 548, 2020: 546, 2021: 547, 2022: 548 }, YEM: { 2020: 90, 2021: 90, 2022: 90 },
  ZWE: { 2016: 432, 2019: 395, 2021: 400, 2022: 400, 2023: 404 }, AUT: { 2016: 1186, 2019: 1077, 2021: 1090, 2022: 1090 },
  BEL: { 2019: 3153, 2021: 3223, 2022: 3236, 2023: 3237 }, BGR: { 2021: 1381, 2022: 1382 }, HRV: { 2020: 663, 2021: 674, 2022: 677, 2023: 777 },
  ESP: { 2022: 1719 }, EST: { 2016: 246, 2020: 267, 2021: 267, 2022: 294 }, USA: { 2016: 2498, 2021: 1638, 2022: 1639, 2023: 1643 },
  FIN: { 2020: 2258, 2021: 2260, 2022: 2283 }, FRA: { 2016: 6689, 2021: 6876, 2022: 6897, 2023: 6925 }, GRC: { 2021: 582, 2022: 583 },
  HUN: { 2020: 903, 2021: 905, 2022: 905 }, IRL: { 2021: 753, 2022: 758 }, ITA: { 2021: 882, 2022: 885, 2023: 887 }, JPN: { 2021: 645, 2022: 647 },
  LTU: { 2019: 420, 2021: 434, 2022: 434 }, NLD: { 2016: 2273, 2021: 1804, 2022: 1806 }, POL: { 2021: 1367, 2022: 1370 },
  PRT: { 2021: 1276, 2022: 1279 }, GBR: { 2021: 3006, 2022: 3017, 2023: 3017 }, SVN: { 2016: 561, 2019: 532, 2021: 536, 2022: 539 },
  SWE: { 2021: 2520, 2022: 2524 }, CZE: { 2021: 244, 2022: 246 }, DEU: { 2019: 1168, 2020: 1183, 2021: 1187, 2022: 1189, 2023: 1185 },
  AUS: { 2016: 2985, 2019: 2254, 2020: 2257, 2021: 2258, 2022: 2258 }, CAN: { 2019: 1708, 2021: 1720, 2022: 2679 },
  KOR: { 2020: 142, 2021: 142, 2022: 146 }, CUB: { 2021: 234, 2022: 261, 2023: 261 }, DNK: { 2021: 2073, 2022: 2081, 2023: 2081 },
  MCO: { 2020: 372, 2021: 419, 2022: 422, 2023: 416 }, NOR: { 2016: 1541, 2019: 1320, 2020: 1321, 2021: 1347, 2022: 1351 }, SOM: { 2021: 41, 2022: 45 },
  CHE: { 2020: 734, 2021: 740, 2022: 758 },};

// Professional orders (bodies set up by law, to which a member of the profession has to belong): [number, what is counted, year, source, name of the source].
export const ORDERS = {
  'Afrique-du-Sud': [17, 'conseils professionnels créés par la loi', 2023, 'https://www.saqa.org.za/wp-content/uploads/2023/02/The-roles-and-responsibilities-of-prof-bodies-in-SA-min.pdf', 'SAQA'],
  Autriche: [13, 'groupes de professions libérales dotés d’une chambre', 2025, 'https://www.neos.eu/_Resources/Persistent/418eeca38ba5efce152b98c5f34c7517a658ba1a/O%CC%88sterreichs%20Kammern%20in%20Zahlen.pdf', 'NEOS'],
  Bresil: [31, 'conseils fédéraux de professions', 2025, 'https://cfc.org.br/noticias/forum-dos-conselhos-federais-de-profissoes-regulamentadas-tem-novo-portal/', 'Conselho Federal de Contabilidade'],
  Colombie: [12, 'conseils professionnels (décompte ancien)', 0, 'https://colaboracion.dnp.gov.co/CDT/ModernizacionEstado/EReI/Diagnostico_CONALPE.pdf', 'Departamento Nacional de Planeación'],
  'Costa-Rica': [33, 'ordres professionnels', 2024, 'https://delfino.cr/2024/09/fecoprou-celebra-58-anos-de-defender-los-derechos-de-mas-de-320-000-profesionales-universitarios', 'Delfino'],
  Egypte: [25, 'syndicats professionnels, qui tiennent lieu d’ordres', 2023, 'https://www.ajnet.me/opinions/2023/3/29/%D8%A7%D9%84%D9%86%D9%82%D8%A7%D8%A8%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%87%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D9%85%D8%B5%D8%B1%D9%8A%D8%A9-%D9%87%D9%84-%D8%AA%D8%B9%D9%8A%D8%AF', 'Al Jazeera, d’après l’office statistique'],
  Espagne: [36, 'conseils généraux et ordres nationaux', 2026, 'https://unionprofesional.com/DirectorioUP26.pdf', 'Unión Profesional'],
  France: [16, 'ordres professionnels', 2025, 'https://www.nouvelle-aquitaine.ars.sante.fr/ordres-des-professions-de-sante-et-leurs-chambres-specialisees-0', 'Agence régionale de santé, pour les ordres de santé'],
  Italie: [28, 'ordres et collèges', 2025, 'https://www.regione.toscana.it/it/professioni-intellettuali/ordinistiche', 'Région Toscane'],
  Liban: [12, 'ordres professionnels (décompte ancien)', 0, 'https://www.undp.org/sites/g/files/zskgke326/files/migration/lb/2-ENGLISH---lebanese-palestinian_relations_series.pdf', 'PNUD'],
  Perou: [35, 'ordres professionnels', 2025, 'https://www.expreso.com.pe/opinion/los-colegios-profesionales/', 'Expreso'],
  Pologne: [17, 'professions « de confiance publique », dotées d’un ordre', 2017, 'https://www.rp.pl/opinie-prawne/art13212611-pietryga-i-jak-tu-zaufac-korporacjom', 'Rzeczpospolita'],
  Portugal: [20, 'ordres professionnels', 2023, 'https://portal.oa.pt/comunicacao/imprensa/2023/3/1/o-que-muda-no-regime-das-ordens-profissionais/', 'Ordem dos Advogados'],
  Quebec: [46, 'ordres professionnels', 2025, 'https://www.quebec.ca/emploi/informer-metier-profession/ordres-professionnels', 'gouvernement du Québec'],
  Tchequie: [13, 'chambres professionnelles', 2025, 'https://www.ekcr.cz/uploads/2025/12/09/a4b2ac6286/Prohl%C3%A1%C5%A1en%C3%AD%20profesn%C3%ADch%20komor.pdf', 'chambres professionnelles tchèques'],
  Turquie: [18, 'organisations professionnelles à caractère d’institution publique', 2021, 'https://dergipark.org.tr/en/download/article-file/1530672', 'article universitaire, DergiPark'],
};

// Regulated professions in the database of the European Commission (December 2026).
export const PROFESSIONS = { AUT: 203, BEL: 201, BGR: 109, CZE: 364, DEU: 175, DNK: 179, EST: 107, GRC: 154, ESP: 198, FIN: 269, FRA: 254, HRV: 226, HUN: 403, IRL: 230, ITA: 189, LTU: 90, LUX: 213, NLD: 188, POL: 352, PRT: 254, ROU: 213, SWE: 160, SVN: 261, GBR: 248, CHE: 209, ISL: 158, LIE: 174, NOR: 191 };

// Year of entry into the European Union, whose rules on products apply in every member. The United Kingdom left at the end of 2020.
export const MEMBER = { AUT: 1995, BEL: 1958, BGR: 2007, HRV: 2013, CZE: 2004, DEU: 1958, DNK: 1973, ESP: 1986, EST: 2004, FIN: 1995, FRA: 1958, GRC: 1981, HUN: 2004, IRL: 1973, ITA: 1958, LTU: 2004, LUX: 1958, NLD: 1958, POL: 2004, PRT: 1986, ROU: 2007, SVN: 2004, SWE: 1995, GBR: 1973, SVK: 2004, LVA: 2004, CYP: 2004, MLT: 2004 };
const LEFT = { GBR: 2020 };

// No yearly tax on property (https://www.imidaily.com/analysis/countries-with-no-property-tax/).
export const NO_LAND_TAX = ['Emirats-arabes-unis', 'Iles-Caimans', 'Koweit', 'Monaco', 'Oman', 'Qatar'];
// Countries whose statistical office publishes the value of dwellings (OECD, table 9B). Elsewhere the World Inequality Database guesses it: no rate is shown.
const MEASURED = 'AUS AUT BEL BGR CAN CHL CZE DEU DNK ESP EST FIN FRA GBR GRC HRV HUN IRL ITA JPN KOR LTU LUX MEX NLD POL PRT ROU SVN SWE USA'.split(' ');
// Québec: taxes of the 1,008 local municipalities in 2025 (item CRAIX00015 of their accounts) and value of the taxable property (item CIALX02147), in dollars.
export const QUEBEC_LAND = { year: 2025, tax: 17.932e9, value: 1850.1e9 };
// Economic Freedom of North America 2026, all levels of government: not on the same scale as the world index.
// The other index, of the Heritage Foundation: score out of 100 and rank, copied from the table on the first page of the report. A new edition comes out every winter.
// Not ranked: Afghanistan, Iraq, Libya, Somalia, Syria, Ukraine, Yemen; not covered: Andorra, Antigua and Barbuda, Cayman Islands, Greenland, Grenada, Liechtenstein, Marshall Islands, Monaco, Nauru, Palau, Palestine, Québec, Saint Kitts and Nevis, Tuvalu.
export const HERITAGE_EDITION = { year: 2026, of: 176, url: 'https://static.heritage.org/index/pdf/2026/2026_indexofeconomicfreedom.pdf' };
export const HERITAGE = {
  ZAF: [58.6, 100], ALB: [68, 46], DZA: [45.8, 163], SAU: [65.4, 59], ARG: [57.4, 106], BGD: [54.8, 120], BLR: [49.1, 150], BOL: [42.4, 168], BIH: [63.1, 76],
  BRA: [52.4, 134], CHL: [74.3, 17], CHN: [48.3, 154], COL: [59.8, 91], CRI: [69.1, 37], EGY: [50.3, 146], ARE: [71.9, 23], ETH: [48.1, 155], GEO: [69.6, 35],
  GHA: [57.3, 107], IND: [52.5, 132], IDN: [65.1, 60], IRN: [41.8, 169], ISL: [75, 16], KAZ: [64.2, 68], KWT: [59.9, 90], LAO: [50.9, 141], LBN: [43.1, 166],
  LUX: [79.7, 6], MDG: [57, 108], MYS: [68, 45], MLI: [52.1, 135], MAR: [61.8, 83], MEX: [59.8, 92], MNG: [63.9, 69], MNE: [63.8, 70], NPL: [52.9, 129],
  NER: [51, 140], NGA: [54.8, 119], NZL: [77.8, 12], OMN: [68.5, 39], UGA: [52.4, 133], PAK: [48.9, 152], PAN: [64.9, 63], PRY: [66.4, 55], PER: [66.3, 56],
  PHL: [62.9, 77], QAT: [70.2, 31], ROU: [65.4, 58], RUS: [50.3, 145], RWA: [56.5, 110], SEN: [53.2, 126], TWN: [79.8, 5], THA: [62.2, 82], TGO: [51.6, 138],
  TUR: [55, 117], VEN: [27.3, 174], VNM: [64.4, 66], ZWE: [35.2, 172], AUT: [69.8, 33], BEL: [69.2, 36], BGR: [68.9, 38], HRV: [67.5, 49], ESP: [66.8, 53],
  EST: [78.7, 9], USA: [72.8, 22], FIN: [76.6, 13], FRA: [64.6, 65], GRC: [63.2, 75], HUN: [62.5, 79], IRL: [83.3, 3], ITA: [63.3, 73], JPN: [70.3, 30],
  LTU: [75.3, 15], NLD: [78.5, 10], POL: [68.5, 40], PRT: [71.2, 27], GBR: [70.4, 29], SVN: [69.7, 34], SWE: [77.8, 11], CZE: [73.2, 20], DEU: [71.7, 24],
  AUS: [80.1, 4], CAN: [75.6, 14], KOR: [73.7, 19], CUB: [25.2, 175], DNK: [79, 7], NOR: [78.8, 8], CHE: [83.7, 2],
  SVK: [67.7, 47], SRB: [65, 62], LVA: [71.6, 25], CYP: [74.1, 18], MLT: [68.2, 43], MDA: [58.1, 101], MKD: [63.3, 74], XKX: [62.4, 81], ARM: [67.1, 52], AZE: [64.3, 67], ECU: [55.6, 115], URY: [69.8, 32], GUY: [58.7, 99], SUR: [53, 128],
  AGO: [54.4, 121], BEN: [60, 88], BWA: [67.7, 48], BFA: [49.1, 151], BDI: [40.2, 170], CPV: [71.4, 26], CMR: [52, 136], CAF: [43.1, 167], TCD: [51.2, 139], COM: [52.7, 130], COG: [48.6, 153], COD: [47, 161], CIV: [58.1, 102], DJI: [56.3, 111], GNQ: [47.4, 159],
  ERI: [39.6, 171], SWZ: [57.5, 104], GAB: [56.6, 109], GMB: [56.3, 112], GIN: [53.1, 127], GNB: [43.2, 165], KEN: [55.5, 116], LSO: [54.9, 118], LBR: [49.8, 147], MWI: [50.7, 143], MRT: [53.9, 123], MUS: [73, 21], MOZ: [49.6, 149], NAM: [60.2, 87],
  STP: [60.6, 85], SYC: [66.5, 54], SLE: [49.6, 148], SDN: [32.5, 173], TZA: [59, 96], TUN: [48.1, 156], ZMB: [51.9, 137],
  BHR: [65.7, 57], BTN: [57.5, 105], MMR: [44.5, 164], BRN: [67.5, 51], KHM: [58.7, 98], ISR: [68.4, 41], JOR: [59.3, 94], KGZ: [56, 114], MDV: [47.6, 158], UZB: [60.3, 86], SGP: [84.4, 1], LKA: [50.3, 144], TJK: [52.5, 131], TLS: [47.9, 157], TKM: [47, 160],
  BRB: [70.4, 28], JAM: [68.2, 42], WSM: [68, 44], LCA: [67.5, 50], BHS: [65.1, 61], BLZ: [64.7, 64], DOM: [63.8, 71], GTM: [63.5, 72], FSM: [62.9, 78], TTO: [62.4, 80], VUT: [61.1, 84],
  VCT: [60, 89], FJI: [59.5, 93], HND: [59.1, 95], TON: [58.9, 97], SLV: [57.7, 103], DMA: [56.1, 113], PNG: [54.3, 122], SLB: [53.7, 124], NIC: [53.6, 125], KIR: [50.8, 142], HTI: [46.1, 162],
};
export const QUEBEC_FREEDOM = { value: 6.99, rank: 60, of: 60 };

// Numbers of the countries at the WTO (ISO 3166); U918 is the European Union.
const WTO = { ATG: 28, BLZ: 84, BRB: 52, DMA: 212, DOM: 214, FJI: 242, GRD: 308, GTM: 320, HND: 340, HTI: 332, JAM: 388, KNA: 659, LCA: 662, NIC: 558, PNG: 598, SLB: 90, SLV: 222, TON: 776, TTO: 780, VCT: 670, VUT: 548, WSM: 882, AFG: 4, BHR: 48, MMR: 104, BRN: 96, KHM: 116, ISR: 376, JOR: 400, KGZ: 417, MDV: 462, UZB: 860, SGP: 702, LKA: 144, TJK: 762, TLS: 626, SYC: 690, LVA: 428, MOZ: 508, TCD: 148, CIV: 384, CPV: 132, LBR: 430, LSO: 426, BEN: 204, SWZ: 748, ERI: 232, SRB: 688, MUS: 480, SUR: 740, ECU: 218, COD: 180, COG: 178, COM: 174, TZA: 834, MDA: 498, GMB: 270, CMR: 120, AZE: 31, MLT: 470, MWI: 454, URY: 858, MKD: 807, ARM: 51, TUN: 788, BDI: 108, SSD: 728, GIN: 324, CYP: 196, BFA: 854, SVK: 703, GUY: 328, BWA: 72, GNQ: 226, SDN: 729, GNB: 624, DJI: 262, GAB: 266, NAM: 516, KEN: 404, MRT: 478, SLE: 694, STP: 678, AGO: 24, CAF: 140, ZMB: 894, ZAF: 710, ALB: 8, DZA: 12, AND: 20, SAU: 682, ARG: 32, BGD: 50, BLR: 112, BOL: 68, BIH: 70, BRA: 76, CHL: 152, CHN: 156, COL: 170, CRI: 188, EGY: 818, ARE: 784, ETH: 231, GEO: 268, GHA: 288, IND: 356, IDN: 360, IRQ: 368, IRN: 364, ISL: 352, KAZ: 398, KWT: 414, LAO: 418, LBN: 422, LBY: 434, LIE: 438, LUX: 442, MDG: 450, MYS: 458, MLI: 466, MAR: 504, MEX: 484, MNG: 496, MNE: 499, NPL: 524, NER: 562, NGA: 566, NZL: 554, OMN: 512, UGA: 800, PAK: 586, PAN: 591, PRY: 600, PER: 604, PHL: 608, QAT: 634, ROU: 642, RUS: 643, RWA: 646, SEN: 686, TWN: 158, THA: 764, TGO: 768, TUR: 792, UKR: 804, VEN: 862, VNM: 704, YEM: 887, ZWE: 716, AUT: 40, BEL: 56, BGR: 100, HRV: 191, ESP: 724, EST: 233, USA: 840, FIN: 246, FRA: 250, GRC: 300, HUN: 348, IRL: 372, ITA: 380, JPN: 392, LTU: 440, NLD: 528, POL: 616, PRT: 620, GBR: 826, SVN: 705, SWE: 752, CZE: 203, DEU: 276, AUS: 36, CAN: 124, KOR: 410, CUB: 192, DNK: 208, NOR: 578, SOM: 706, CHE: 756 };

/** Rows of a sheet of an .xlsx file, as { column letter: text }. */
export function sheet(file, n) {
  const b = fs.readFileSync(file), parts = {};
  for (let i = b.lastIndexOf('PK\x05\x06', undefined, 'latin1'), at = b.readUInt32LE(i + 16), k = b.readUInt16LE(i + 10); k--;) {
    const [size, name, extra, note, from] = [b.readUInt32LE(at + 20), b.readUInt16LE(at + 28), b.readUInt16LE(at + 30), b.readUInt16LE(at + 32), b.readUInt32LE(at + 42)];
    const key = b.toString('utf8', at + 46, at + 46 + name), start = from + 30 + b.readUInt16LE(from + 26) + b.readUInt16LE(from + 28);
    parts[key] = () => (b.readUInt16LE(from + 8) ? zlib.inflateRawSync(b.subarray(start, start + size)) : b.subarray(start, start + size)).toString('utf8');
    at += 46 + name + extra + note;
  }
  const text = (s) => [...s.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join('');
  const shared = parts['xl/sharedStrings.xml'] ? [...parts['xl/sharedStrings.xml']().matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => text(m[1])) : [];
  return [...parts[`xl/worksheets/sheet${n}.xml`]().matchAll(/<row [^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)].map((m) => {
    const o = {};
    for (const c of (m[1] ?? '').matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = c[3]?.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? (c[3] && text(c[3]));
      if (v != null && v !== '') o[c[1]] = /t="s"/.test(c[2]) ? shared[+v] : v;
    }
    return o;
  });
}

async function gather(cache) {
  const LAST = new Date().getFullYear() - 1, c = {}, dirs = Object.entries(SOURCE), day = new Date().toISOString().slice(0, 10);
  for (const [dir] of dirs) c[dir] = {};
  const get = async (name, url) => {
    const file = path.join(cache, name);
    if (fs.existsSync(file) && fs.statSync(file).size > 50) return fs.readFileSync(file, 'utf8');
    for (let attempt = 1; ; attempt++) {
      try {
        const r = await fetch(url, { signal: AbortSignal.timeout(90000), headers: { 'user-agent': 'Mozilla/5.0' } });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const text = await r.text();
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, text);
        return text;
      } catch (e) { if (attempt === 3) throw new Error(`${url}: ${e.message}`); await new Promise((go) => setTimeout(go, attempt * 3000)); }
    }
  };
  const round = (v, d) => +v.toPrecision(d);

  // Economic freedom, from 0 to 10. The "panel" series is the one meant for comparisons over time; the last year keeps the published score (0.01 apart at most).
  const efw = path.join(cache, 'efw.xlsx'), scores = sheet(efw, 1), panel = sheet(efw, 2), iso = Object.fromEntries(dirs.map(([dir, [i]]) => [i, dir]));
  const newest = Math.max(...scores.map((r) => +r.A || 0)), ranked = scores.filter((r) => +r.A === newest && r.E).length;
  for (const r of panel) if (iso[r.B] && r.D && +r.A >= 1974) ((c[iso[r.B]].free ??= { all: {}, labour: {}, business: {} }).all)[r.A] = round(+r.D, 4);
  for (const r of scores) if (iso[r.B] && +r.A >= 1974 && c[iso[r.B]].free) {
    const f = c[iso[r.B]].free;
    if (r.BV) f.labour[r.A] = round(+r.BV, 4);
    if (r.CA) f.business[r.A] = round(+r.CA, 4);
    if (+r.A === newest && r.D) { f.all[r.A] = round(+r.D, 4); f.rank = +r.E; f.of = ranked; f.year = newest; }
  }

  // Rules on products notified to the WTO: technical barriers to trade and sanitary measures.
  const count = async (id, code) => {
    const xml = await get(`eping/${id}.xml`, `https://eping.wto.org/api/v1/memberProfiles/getColumnChart?countryId=${code}&language=1`), o = {};
    for (const [, y, n] of xml.matchAll(/<Name>(\d{4})<\/Name><Y>(\d+)<\/Y>/g)) o[y] = (o[y] ?? 0) + +n;
    return o;
  };
  const eu = await count('EU2', 'U918'), total = (o, last = 9999) => Object.entries(o).reduce((t, [y, n]) => t + (+y <= last ? n : 0), 0);
  const jobs = dirs.filter(([, [i]]) => WTO[i]);
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let j; (j = jobs.shift());) {
      const [dir, [i]] = j, own = await count(i, `C${String(WTO[i]).padStart(3, '0')}`), join = MEMBER[i], left = LEFT[i] ?? 9999;
      if (!total(own) && !join) continue;
      const pace = [2, 1, 0].reduce((t, k) => t + (own[LAST - k] ?? 0) + (join && LAST - k <= left ? eu[LAST - k] : 0), 0) / 3;
      // A new member takes over all the earlier rules of the Union.
      c[dir].norms = { own: Object.fromEntries(Object.entries(own).filter(([y]) => +y <= LAST)), eu: join && Object.fromEntries(Object.entries(eu).filter(([y]) => +y <= Math.min(LAST, left) && +y >= join)), total: total(own) + (join ? total(eu, left) : 0), fromEu: join ? total(eu, left) : 0, pace: round(pace, 5) };
    }
  }));

  // Property tax: recurrent taxes on immovable property (OECD, item 4100), in % of GDP, then divided by the value of housing (World Inequality Database).
  const [head, ...rows] = (await get('ptax.csv', 'https://sdmx.oecd.org/public/rest/data/OECD.CTP.TPS,DSD_REV_COMP_GLOBAL@DF_RSGLOBAL,/.TAX_REV.S13.T_4100+T_4000._T.PT_B1GQ.A?startPeriod=1974&dimensionAtObservation=AllDimensions&format=csvfile')).trim().split(/\r?\n/).map((l) => l.split(','));
  const col = (k) => head.indexOf(k), house = JSON.parse(fs.readFileSync(path.join(cache, 'wid_house.json'), 'utf8'));
  for (const r of rows) {
    const dir = iso[r[col('REF_AREA')]], y = +r[col('TIME_PERIOD')], v = +r[col('OBS_VALUE')];
    // Zero mostly means that the tax is not reported.
    if (dir && r[col('REVENUE_CODE')] === '4100' && r[col('CTRY_SPECIFIC_REVENUE')] === '_T' && v > 0.001 && y <= LAST) ((c[dir].land ??= { gdp: {}, rate: {} }).gdp)[y] = round(v, 4);
  }
  for (const [dir, [i]] of dirs) {
    const l = c[dir].land, w = house[i];
    if (!l || !w?.mnwhou999i) continue;
    for (const [y, v] of Object.entries(l.gdp)) { const h = w.mnwhou999i[y]?.[0], g = w.mgdpro999i?.[y]?.[0]; if (h > 0 && g > 0) l.rate[y] = round(v / (h / g), 3); }
    l.measured = MEASURED.includes(i);
  }

  // Killings by the police in 2021, for the countries where police.mjs has nothing better. Zero mostly means "not published".
  const gvd = path.join(cache, 'gvd.xlsx');
  if (!fs.existsSync(gvd)) { const r = await fetch('https://www.smallarmssurvey.org/sites/default/files/2023_gvdDatabase_1_0_extract.xlsx'); fs.writeFileSync(gvd, Buffer.from(await r.arrayBuffer())); }
  for (const r of sheet(gvd, 1)) if (iso[r.C] && r.AK != null && Number.isFinite(+r.AK)) c[iso[r.C]].killed2021 = +r.AK;
  return { day, c };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const at = process.argv.indexOf('--cache');
  if (at < 0) throw new Error('node tools/rules.mjs --cache <dir>');
  const out = await gather(process.argv[at + 1]);
  fs.writeFileSync(FILE, `${JSON.stringify(out)}\n`);
  const without = (k) => Object.entries(out.c).filter(([, o]) => !o[k]).map(([d]) => d).join(' ');
  for (const k of ['free', 'norms', 'land']) console.log(`no ${k}: ${without(k)}`);
}

const DATA = () => (DATA.value ??= JSON.parse(fs.readFileSync(FILE, 'utf8')));
/** Everything known about a page: free, norms, land, labour, orders, professions. */
export function rules(dir) {
  const { day, c } = DATA(), [iso] = SOURCE[dir], o = { ...c[dir], day };
  const l = Object.entries(LABOUR[iso] ?? {}).map(([y, v]) => [+y, v]);
  if (l.length) {
    const [year, value] = l.at(-1), recent = l.filter(([y]) => y >= 2021), [y0, v0] = recent[0] ?? l.at(-1);
    const steady = recent.length > 1 && recent.every(([, v], i) => !i || v >= recent[i - 1][1]) && value / v0 < 1.1;
    o.labour = { year, value, from: y0, pace: steady ? (value - v0) / (year - y0) : 0 };
  }
  if (ORDERS[dir]) { const [value, what, year, url, name] = ORDERS[dir]; o.orders = { value, what, year, url, name }; }
  if (HERITAGE[iso]) o.heritage = { value: HERITAGE[iso][0], rank: HERITAGE[iso][1], ...HERITAGE_EDITION };
  if (PROFESSIONS[iso]) o.professions = PROFESSIONS[iso];
  if (dir === 'Quebec') { o.land = { gdp: {}, rate: { [QUEBEC_LAND.year]: +(QUEBEC_LAND.tax / QUEBEC_LAND.value * 100).toPrecision(3) }, measured: true }; }
  if (NO_LAND_TAX.includes(dir)) o.noLandTax = true;
  return o;
}
