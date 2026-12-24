// Refreshes the exchange rates in devises.js, the file behind the currency selector.
//
//   node tools/rates.mjs && node tools/clocks.mjs && node tools/master.mjs
//
// Every rate is a number of units for one US dollar.
// - Yearly averages 1974-2025: GDP in national currency divided by GDP in dollars, both from the IMF (World Economic
//   Outlook); World Bank where the IMF has no figure; Eurostat for the euro (the ecu before 1999).
//   Where the official rate was a fiction (see FICTION), the World Bank's corrected rate replaces it.
// - Latest rate, for the live clocks: https://github.com/fawazahmed0/exchange-api (public domain), refreshed daily.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../devises.js');
const YEARS = [...Array(52)].map((_, i) => 1974 + i);

// code: [country the yearly rates come from, name in the menu, plural, sign, feminine, main currency]
const CURRENCIES = {
  EUR: ['', 'Euro', 'euros', '€', 0, 1],
  USD: ['USA', 'Dollar américain', 'dollars américains', '$ US', 0, 1],
  GBP: ['GBR', 'Livre sterling', 'livres sterling', '£', 1, 1],
  CHF: ['CHE', 'Franc suisse', 'francs suisses', 'CHF', 0, 1],
  JPY: ['JPN', 'Yen', 'yens', '¥', 0, 1],
  CNY: ['CHN', 'Yuan', 'yuans', 'CN¥', 0, 1],
  CAD: ['CAN', 'Dollar canadien', 'dollars canadiens', '$ CA', 0, 1],
  MGA: ['MDG', 'Ariary', 'ariarys', 'Ar', 0],
  THB: ['THA', 'Baht', 'bahts', '฿', 0],
  PAB: ['PAN', 'Balboa', 'balboas', 'B/.', 0],
  ETB: ['ETH', 'Birr', 'birrs', 'Br', 0],
  BOB: ['BOL', 'Boliviano', 'bolivianos', 'Bs', 0],
  GHS: ['GHA', 'Cedi', 'cedis', 'GH₵', 0],
  CRC: ['CRI', 'Colon costaricien', 'colons costariciens', '₡', 0],
  DKK: ['DNK', 'Couronne danoise', 'couronnes danoises', 'DKK', 1],
  ISK: ['ISL', 'Couronne islandaise', 'couronnes islandaises', 'ISK', 1],
  NOK: ['NOR', 'Couronne norvégienne', 'couronnes norvégiennes', 'NOK', 1],
  SEK: ['SWE', 'Couronne suédoise', 'couronnes suédoises', 'SEK', 1],
  CZK: ['CZE', 'Couronne tchèque', 'couronnes tchèques', 'Kč', 1],
  DZD: ['DZA', 'Dinar algérien', 'dinars algériens', 'DA', 0],
  IQD: ['IRQ', 'Dinar irakien', 'dinars irakiens', 'DI', 0],
  KWD: ['KWT', 'Dinar koweïtien', 'dinars koweïtiens', 'KD', 0],
  LYD: ['LBY', 'Dinar libyen', 'dinars libyens', 'DL', 0],
  AED: ['ARE', 'Dirham des Émirats', 'dirhams des Émirats', 'AED', 0],
  MAD: ['MAR', 'Dirham marocain', 'dirhams marocains', 'DH', 0],
  AUD: ['AUS', 'Dollar australien', 'dollars australiens', 'A$', 0],
  KYD: ['CYM', 'Dollar des Caïmans', 'dollars des Caïmans', 'CI$', 0],
  NZD: ['NZL', 'Dollar néo-zélandais', 'dollars néo-zélandais', 'NZ$', 0],
  TWD: ['TWN', 'Dollar taïwanais', 'dollars taïwanais', 'NT$', 0],
  VND: ['VNM', 'Dong', 'dongs', '₫', 0],
  HUF: ['HUN', 'Forint', 'forints', 'Ft', 0],
  XOF: ['SEN', 'Franc CFA', 'francs CFA', 'FCFA', 0],
  RWF: ['RWA', 'Franc rwandais', 'francs rwandais', 'FRw', 0],
  PYG: ['PRY', 'Guarani', 'guaranis', '₲', 0],
  UAH: ['UKR', 'Hryvnia', 'hryvnias', '₴', 1],
  LAK: ['LAO', 'Kip', 'kips', '₭', 0],
  GEL: ['GEO', 'Lari', 'laris', 'GEL', 0],
  ALL: ['ALB', 'Lek', 'leks', 'ALL', 0],
  RON: ['ROU', 'Leu roumain', 'lei roumains', 'lei', 0],
  EGP: ['EGY', 'Livre égyptienne', 'livres égyptiennes', '£E', 1],
  TRY: ['TUR', 'Livre turque', 'livres turques', '₺', 1],
  BAM: ['BIH', 'Mark convertible', 'marks convertibles', 'KM', 0],
  NGN: ['NGA', 'Naira', 'nairas', '₦', 0],
  CLP: ['CHL', 'Peso chilien', 'pesos chiliens', '$ ch.', 0],
  COP: ['COL', 'Peso colombien', 'pesos colombiens', '$ col.', 0],
  MXN: ['MEX', 'Peso mexicain', 'pesos mexicains', '$ mex.', 0],
  PHP: ['PHL', 'Peso philippin', 'pesos philippins', '₱', 0],
  ZAR: ['ZAF', 'Rand', 'rands', 'R', 0],
  BRL: ['BRA', 'Real brésilien', 'réaux brésiliens', 'R$', 0],
  OMR: ['OMN', 'Rial omanais', 'rials omanais', 'OMR', 0],
  MYR: ['MYS', 'Ringgit', 'ringgits', 'RM', 0],
  QAR: ['QAT', 'Riyal qatarien', 'riyals qatariens', 'QAR', 0],
  SAR: ['SAU', 'Riyal saoudien', 'riyals saoudiens', 'SAR', 0],
  BYN: ['BLR', 'Rouble biélorusse', 'roubles biélorusses', 'BYN', 0],
  RUB: ['RUS', 'Rouble russe', 'roubles russes', '₽', 0],
  INR: ['IND', 'Roupie indienne', 'roupies indiennes', '₹', 1],
  IDR: ['IDN', 'Roupie indonésienne', 'roupies indonésiennes', 'Rp', 1],
  NPR: ['NPL', 'Roupie népalaise', 'roupies népalaises', 'NRs', 1],
  PKR: ['PAK', 'Roupie pakistanaise', 'roupies pakistanaises', 'Rs', 1],
  AMD: ['ARM', 'Dram arménien', 'drams arméniens', 'AMD', 0],
  AZN: ['AZE', 'Manat azerbaïdjanais', 'manats azerbaïdjanais', 'AZN', 0],
  RSD: ['SRB', 'Dinar serbe', 'dinars serbes', 'RSD', 0],
  MKD: ['MKD', 'Denar', 'denars', 'MKD', 0],
  MDL: ['MDA', 'Leu moldave', 'lei moldaves', 'MDL', 0],
  TND: ['TUN', 'Dinar tunisien', 'dinars tunisiens', 'DT', 0],
  UYU: ['URY', 'Peso uruguayen', 'pesos uruguayens', '$ ur.', 0],
  GYD: ['GUY', 'Dollar du Guyana', 'dollars du Guyana', 'G$', 0],
  SRD: ['SUR', 'Dollar du Suriname', 'dollars du Suriname', 'Sr$', 0, -1],
  AOA: ['AGO', 'Kwanza', 'kwanzas', 'Kz', 0, -1],
  BWP: ['BWA', 'Pula', 'pulas', 'P', 0],
  BIF: ['BDI', 'Franc burundais', 'francs burundais', 'FBu', 0],
  CVE: ['CPV', 'Escudo cap-verdien', 'escudos cap-verdiens', 'Esc', 0],
  KMF: ['COM', 'Franc comorien', 'francs comoriens', 'FC', 0],
  CDF: ['COD', 'Franc congolais', 'francs congolais', 'FC', 0, -1],
  DJF: ['DJI', 'Franc de Djibouti', 'francs de Djibouti', 'Fdj', 0],
  ERN: ['ERI', 'Nakfa', 'nakfas', 'Nfk', 0],
  SZL: ['SWZ', 'Lilangeni', 'emalangeni', 'E', 0],
  GMD: ['GMB', 'Dalasi', 'dalasis', 'D', 0],
  GNF: ['GIN', 'Franc guinéen', 'francs guinéens', 'FG', 0],
  KES: ['KEN', 'Shilling kényan', 'shillings kényans', 'KSh', 0],
  LSL: ['LSO', 'Loti', 'maloti', 'M', 0],
  MWK: ['MWI', 'Kwacha malawite', 'kwachas malawites', 'MK', 0],
  MRU: ['MRT', 'Ouguiya', 'ouguiyas', 'UM', 0],
  MUR: ['MUS', 'Roupie mauricienne', 'roupies mauriciennes', 'Rs', 1],
  MZN: ['MOZ', 'Metical', 'meticals', 'MT', 0],
  NAD: ['NAM', 'Dollar namibien', 'dollars namibiens', 'N$', 0],
  STN: ['STP', 'Dobra', 'dobras', 'Db', 0],
  SCR: ['SYC', 'Roupie seychelloise', 'roupies seychelloises', 'SR', 1],
  SLE: ['SLE', 'Leone', 'leones', 'Le', 0],
  SSP: ['SSD', 'Livre sud-soudanaise', 'livres sud-soudanaises', 'SSP', 1, -1],
  SDG: ['SDN', 'Livre soudanaise', 'livres soudanaises', 'SDG', 1, -1],
  TZS: ['TZA', 'Shilling tanzanien', 'shillings tanzaniens', 'TSh', 0],
  ZMW: ['ZMB', 'Kwacha zambien', 'kwachas zambiens', 'K', 0],
  AFN: ['AFG', 'Afghani', 'afghanis', 'Af', 0],
  BHD: ['BHR', 'Dinar bahreïnien', 'dinars bahreïniens', 'BHD', 0],
  BTN: ['BTN', 'Ngultrum', 'ngultrums', 'Nu', 0],
  MMK: ['MMR', 'Kyat', 'kyats', 'MMK', 0],
  BND: ['BRN', 'Dollar de Brunei', 'dollars de Brunei', 'B$', 0],
  KHR: ['KHM', 'Riel', 'riels', 'KHR', 0],
  ILS: ['ISR', 'Shekel', 'shekels', '₪', 0],
  JOD: ['JOR', 'Dinar jordanien', 'dinars jordaniens', 'JD', 0],
  KGS: ['KGZ', 'Som kirghiz', 'soms kirghiz', 'KGS', 0],
  MVR: ['MDV', 'Rufiyaa', 'rufiyaas', 'Rf', 1],
  UZS: ['UZB', 'Soum ouzbek', 'soums ouzbeks', 'UZS', 0],
  SGD: ['SGP', 'Dollar de Singapour', 'dollars de Singapour', 'S$', 0],
  LKR: ['LKA', 'Roupie srilankaise', 'roupies srilankaises', 'Rs', 1],
  SYP: ['SYR', 'Livre syrienne', 'livres syriennes', '£S', 1, -1],
  TJS: ['TJK', 'Somoni', 'somonis', 'TJS', 0],
  TMT: ['TKM', 'Manat turkmène', 'manats turkmènes', 'TMT', 0],
  XCD: ['ATG', 'Dollar des Caraïbes orientales', 'dollars des Caraïbes orientales', 'EC$', 0],
  BSD: ['BHS', 'Dollar des Bahamas', 'dollars des Bahamas', 'BSD', 0],
  BBD: ['BRB', 'Dollar de la Barbade', 'dollars de la Barbade', 'Bds$', 0],
  BZD: ['BLZ', 'Dollar de Belize', 'dollars de Belize', 'BZ$', 0],
  FJD: ['FJI', 'Dollar des Fidji', 'dollars des Fidji', 'FJ$', 0],
  GTQ: ['GTM', 'Quetzal', 'quetzals', 'Q', 0],
  HTG: ['HTI', 'Gourde', 'gourdes', 'HTG', 1],
  HNL: ['HND', 'Lempira', 'lempiras', 'HNL', 0],
  SBD: ['SLB', 'Dollar des Îles Salomon', 'dollars des Îles Salomon', 'SI$', 0],
  JMD: ['JAM', 'Dollar jamaïcain', 'dollars jamaïcains', 'J$', 0],
  NIO: ['NIC', 'Cordoba', 'cordobas', 'C$', 0],
  PGK: ['PNG', 'Kina', 'kinas', 'PGK', 0],
  DOP: ['DOM', 'Peso dominicain', 'pesos dominicains', 'RD$', 0],
  WST: ['WSM', 'Tala', 'talas', 'WS$', 0],
  TOP: ['TON', 'Paanga', 'paangas', 'T$', 0],
  TTD: ['TTO', 'Dollar de Trinité-et-Tobago', 'dollars de Trinité-et-Tobago', 'TT$', 0],
  VUV: ['VUT', 'Vatu', 'vatus', 'VUV', 0],
  UGX: ['UGA', 'Shilling ougandais', 'shillings ougandais', 'USh', 0],
  PEN: ['PER', 'Sol péruvien', 'sols péruviens', 'S/', 0],
  BDT: ['BGD', 'Taka', 'takas', 'Tk', 0],
  KZT: ['KAZ', 'Tenge', 'tenges', '₸', 0],
  MNT: ['MNG', 'Tugrik', 'tugriks', '₮', 0],
  KRW: ['KOR', 'Won', 'wons', '₩', 0],
  PLN: ['POL', 'Zloty', 'zlotys', 'zł', 0],
  // Too unstable to compare other countries with: only available on their own page.
  CUP: ['CUB', 'Peso cubain', 'pesos cubains', 'CUP', 0, -1],
  ARS: ['ARG', 'Peso argentin', 'pesos argentins', '$ arg.', 0, -1],
  IRR: ['IRN', 'Rial iranien', 'rials iraniens', 'rials', 0, -1],
  VES: ['VEN', 'Bolivar', 'bolivars', 'Bs', 0, -1],
  LBP: ['LBN', 'Livre libanaise', 'livres libanaises', '£L', 1, -1],
  YER: ['YEM', 'Riyal yéménite', 'riyals yéménites', 'YER', 0, -1],
  ZWG: ['ZWE', 'ZiG', 'ZiG', 'ZiG', 0, -1],
};
const PEGGED = { USD: 1, PAB: 1, KYD: 1 / 1.2, AED: 3.6725, SAR: 3.75, QAR: 3.64, OMR: 0.3845 };
// Yemen has two rates; the one published daily, set in Sanaa, is ten times lower than the one behind its GDP.
// Cuba has several, and none is published daily.
// Sudan: the published rate is the official one, five times below the one behind its GDP.
const NO_LATEST = ['YER', 'CUP', 'SDG'];
// Three zeros removed in 2022; the sources still count in old leones.
const OLD = { SLE: [1980, 1000] };
// Cuba is not in the IMF figures. 1 peso = 1 dollar for the State until 2020, then the rates behind the GDP in dollars of the CEPAL.
const BY_HAND = { CUP: (y) => ({ 2021: 27.6, 2022: 32, 2023: 43.5, 2024: 57, 2025: 58.4 }[y] ?? (y < 2021 ? 1 : null)) };
// Last year in which the official rate was far from the one really applied.
const FICTION = { CNY: 1993, CLP: 1982, PYG: 1988, LYD: 1997, ETB: 1992, UAH: 1995, GEL: 1995, IRR: 2001, IQD: 1990, BRL: 1985,
  PEN: 1989, BOB: 1985, EGP: 1990, NGN: 1988, RON: 1989, GHS: 1985, UGX: 1983, LAK: 1988, KZT: 1993, BYN: 1991, VND: 1988, MMK: 1997, KHR: 1992 };
const UNKNOWN = { IQD: [1991, 1999] }; // embargo: no usable rate
// Before the euro, amounts on these pages are national currency divided by the fixed euro rate:
// each country needs its own yearly rate until it joined. [country the rates come from, first year in euros, last year taken from the World Bank]
const EURO = {
  Allemagne: ['DEU', 1999],
  Andorre: ['AND', 1999],
  Autriche: ['AUT', 1999],
  Belgique: ['BEL', 1999],
  Bulgarie: ['BGR', 2026, 1995], // up to 1995 the GDP in dollars of the IMF does not match the official rate: World Bank
  Croatie: ['HRV', 2023, 1993], // same reason
  Espagne: ['ESP', 1999],
  Estonie: ['EST', 2011],
  Finlande: ['FIN', 1999],
  France: ['FRA', 1999],
  Grece: ['GRC', 2001],
  Irlande: ['IRL', 1999],
  Italie: ['ITA', 1999],
  Lituanie: ['LTU', 2015],
  Luxembourg: ['LUX', 1999],
  Monaco: ['MCO', 1999],
  Montenegro: ['MNE', 1999],
  'Pays-Bas': ['NLD', 1999],
  Portugal: ['PRT', 1999],
  Slovenie: ['SVN', 2007],
  Slovaquie: ['SVK', 2009],
  Lettonie: ['LVA', 2014],
  Chypre: ['CYP', 2008],
  Malte: ['MLT', 2008],
  Kosovo: ['XKX', 1999],
  'Saint-Marin': ['SMR', 1999],
};

const get = async (url, kind) => {
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r[kind]();
    } catch (e) { if (attempt === 3) throw new Error(`${url}: ${e.message}`); }
  }
};
const worldBank = async (indicator) => {
  const out = {};
  for (const r of (await get(`https://api.worldbank.org/v2/country/all/indicator/${indicator}?format=json&per_page=20000&date=1974:2025`, 'json'))[1]) if (r.value) (out[r.countryiso3code] ??= {})[r.date] = r.value;
  return out;
};

const [imf, official, atlas, ecu, latest] = await Promise.all([
  get('https://api.imf.org/external/sdmx/2.1/data/IMF.RES,WEO/.NGDP+NGDPD.A?startPeriod=1974', 'text'),
  worldBank('PA.NUS.FCRF'), worldBank('PA.NUS.ATLS'),
  get('https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/ert_bil_eur_a?format=JSON&currency=USD&statinfo=AVG&unit=NAC&sinceTimePeriod=1974', 'json'),
  get('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', 'json'),
]);
const gdp = {};
for (const [, head, body] of imf.matchAll(/<Series([^>]*)>([\s\S]*?)<\/Series>/g)) {
  const c = head.match(/COUNTRY="(\w+)"/)[1], k = head.match(/INDICATOR="(\w+)"/)[1];
  for (const [, y, v] of body.matchAll(/TIME_PERIOD="(\d+)" OBS_VALUE="(-?[\d.eE+-]+)"/g)) ((gdp[c] ??= {})[k] ??= {})[y] = +v;
}
const short = (v) => (v == null ? null : +v.toPrecision(5));
const yearly = (iso, bank) => YEARS.map((y) => {
  const g = gdp[iso];
  return short(g?.NGDP?.[y] && g.NGDPD?.[y] ? g.NGDP[y] / g.NGDPD[y] : bank[iso]?.[y] ?? null);
});
const ecuIndex = ecu.dimension.time.category.index;

const data = { jour: latest.date, m: {}, e: {} };
for (const [code, [iso, name, plural, sign, feminine, main = 0]] of Object.entries(CURRENCIES)) {
  const y = code === 'EUR' ? YEARS.map((t) => short(1 / ecu.value[ecuIndex[t]])) : BY_HAND[code] ? YEARS.map(BY_HAND[code]) : yearly(iso, official);
  YEARS.forEach((t, i) => {
    if (t <= FICTION[code]) y[i] = short(atlas[iso]?.[t]);
    if (t >= UNKNOWN[code]?.[0] && t <= UNKNOWN[code][1]) y[i] = null;
    if (OLD[code] && t >= OLD[code][0] && y[i]) y[i] = short(y[i] / OLD[code][1]);
  });
  // Syria: no source gives a yearly rate after 2022; its last one is the rate of the day, still in pounds from before the two zeros removed in 2026.
  if (code === 'SYP') y[51] ??= short(latest.usd.syp);
  if (!y[51]) throw new Error(`${code}: no rate for 2025`);
  const now = NO_LATEST.includes(code) ? null : PEGGED[code] ?? latest.usd[code.toLowerCase()];
  if (!now && main !== -1) throw new Error(`${code}: no latest rate`);
  data.m[code] = [name, plural, sign, feminine, main, short(now ?? null), y];
}
for (const [dir, [iso, since, bank]] of Object.entries(EURO)) data.e[dir] = yearly(iso, atlas).slice(0, since - 1974).map((v, i) => (1974 + i <= bank ? short(atlas[iso]?.[1974 + i]) : v));

const js = fs.readFileSync(FILE, 'utf8');
const next = js.replace(/\/\*cours\*\/[\s\S]*?\/\*fin\*\//, () => `/*cours*/${JSON.stringify(data).replaceAll('null', '').replaceAll('"m":', '\n"m":').replaceAll('],"', '],\n"').replaceAll(']],', ']],\n')}/*fin*/`);
if (next === js && !js.includes(latest.date)) throw new Error('devises.js: markers not found');
fs.writeFileSync(FILE, next);
console.log(`${Object.keys(data.m).length} currencies, rates of ${latest.date}`);
