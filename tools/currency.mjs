// Adds the flag, the crown, the PDF button and the currency selector to a country page. Used by tools/clocks.mjs.
// The selector itself lives in devises.js, shared by all pages; the rates in it come from tools/rates.mjs.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { YEAR, crown, regime } from './regimes.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const JS = fs.readFileSync(path.join(ROOT, 'devises.js'), 'utf8'), DATA = new Function(`return ${JS.match(/\/\*cours\*\/([\s\S]*?)\/\*fin\*\//)[1]}`)();
export const RATES_DAY = DATA.jour;
const md5 = (text) => crypto.createHash('md5').update(text).digest('hex').slice(0, 8);
// In the address of devises.js, so that browsers fetch a new version of it.
export const VERSION = md5(JS);
/** The top bar of libertarien.net (barre.js). It goes right after <body>. */
export const topBar = (up) => `<script src="${up}barre.js?v=${md5(fs.readFileSync(path.join(ROOT, 'barre.js')))}" data-polices="${up}polices/"></script>`;
export const DAY = new Date(`${DATA.jour}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Currency of each page. Somalia's budget, debt and GDP are kept in US dollars.
export const CODE = {
  'Afrique-du-Sud': 'ZAR', Albanie: 'ALL', Algerie: 'DZD', Allemagne: 'EUR', Andorre: 'EUR', 'Arabie-saoudite': 'SAR', Argentine: 'ARS',
  Australie: 'AUD', Autriche: 'EUR', Bangladesh: 'BDT', Belgique: 'EUR', Bielorussie: 'BYN', Bolivie: 'BOB', 'Bosnie-Herzegovine': 'BAM',
  Bresil: 'BRL', Bulgarie: 'EUR', Canada: 'CAD', Chili: 'CLP', Chine: 'CNY', Colombie: 'COP', 'Coree-du-Sud': 'KRW', 'Costa-Rica': 'CRC',
  Croatie: 'EUR', Cuba: 'CUP', Danemark: 'DKK', Egypte: 'EGP', 'Emirats-arabes-unis': 'AED', Espagne: 'EUR', Estonie: 'EUR', 'Etats-Unis': 'USD', Ethiopie: 'ETB',
  Finlande: 'EUR', France: 'EUR', Georgie: 'GEL', Ghana: 'GHS', Grece: 'EUR', Hongrie: 'HUF', 'Iles-Caimans': 'KYD', Inde: 'INR', Indonesie: 'IDR',
  Irak: 'IQD', Iran: 'IRR', Irlande: 'EUR', Islande: 'ISK', Italie: 'EUR', Japon: 'JPY', Kazakhstan: 'KZT', Koweit: 'KWD', Laos: 'LAK', Liban: 'LBP',
  Libye: 'LYD', Liechtenstein: 'CHF', Lituanie: 'EUR', Luxembourg: 'EUR', Madagascar: 'MGA', Malaisie: 'MYR', Mali: 'XOF', Maroc: 'MAD',
  Mexique: 'MXN', Monaco: 'EUR', Mongolie: 'MNT', Montenegro: 'EUR', Nepal: 'NPR', Niger: 'XOF', Nigeria: 'NGN', Norvege: 'NOK',
  'Nouvelle-Zelande': 'NZD', Oman: 'OMR', Ouganda: 'UGX', Pakistan: 'PKR', Panama: 'PAB', Paraguay: 'PYG', 'Pays-Bas': 'EUR', Perou: 'PEN',
  Philippines: 'PHP', Pologne: 'PLN', Portugal: 'EUR', Qatar: 'QAR', Quebec: 'CAD', Roumanie: 'RON', 'Royaume-Uni': 'GBP', Russie: 'RUB',
  Rwanda: 'RWF', Senegal: 'XOF', Slovenie: 'EUR', Somalie: 'USD', Suede: 'SEK', Suisse: 'CHF', Taiwan: 'TWD', Tchequie: 'CZK', Thailande: 'THB',
  Togo: 'XOF', Turquie: 'TRY', Ukraine: 'UAH', Venezuela: 'VES', 'Viet-Nam': 'VND', Yemen: 'YER', Zimbabwe: 'ZWG',
  Angola: 'AOA', Armenie: 'AMD', Azerbaidjan: 'AZN', Benin: 'XOF', Botswana: 'BWP', 'Burkina-Faso': 'XOF', Burundi: 'BIF', Cameroun: 'XOF', 'Cap-Vert': 'CVE',
  Centrafrique: 'XOF', Chypre: 'EUR', Comores: 'KMF', Congo: 'XOF', 'Congo-RDC': 'CDF', 'Cote-d-Ivoire': 'XOF', Djibouti: 'DJF', Equateur: 'USD', Erythree: 'ERN',
  Eswatini: 'SZL', Gabon: 'XOF', Gambie: 'GMD', Guinee: 'GNF', 'Guinee-Bissau': 'XOF', 'Guinee-equatoriale': 'XOF', Guyana: 'GYD', Kenya: 'KES',
  Kosovo: 'EUR', Lesotho: 'LSL', Lettonie: 'EUR', Liberia: 'USD', 'Macedoine-du-Nord': 'MKD', Malawi: 'MWK', Malte: 'EUR', Maurice: 'MUR',
  Mauritanie: 'MRU', Moldavie: 'MDL', Mozambique: 'MZN', Namibie: 'NAD', 'Saint-Marin': 'EUR', 'Sao-Tome-et-Principe': 'STN', Serbie: 'RSD',
  Seychelles: 'SCR', 'Sierra-Leone': 'SLE', Slovaquie: 'EUR', Soudan: 'SDG', 'Soudan-du-Sud': 'SSP', Suriname: 'SRD', Tanzanie: 'TZS', Tchad: 'XOF',
  Tunisie: 'TND', Uruguay: 'UYU', Zambie: 'ZMW',
  Afghanistan: 'AFN', Bahrein: 'BHD', Bhoutan: 'BTN', Birmanie: 'MMK', Brunei: 'BND', Cambodge: 'KHR', Groenland: 'DKK', Israel: 'ILS', Jordanie: 'JOD',
  Kirghizistan: 'KGS', Maldives: 'MVR', Ouzbekistan: 'UZS', Palestine: 'ILS', Singapour: 'SGD', 'Sri-Lanka': 'LKR', Syrie: 'SYP', Tadjikistan: 'TJS',
  'Timor-oriental': 'USD', Turkmenistan: 'TMT',
  'Antigua-et-Barbuda': 'XCD', Bahamas: 'BSD', Barbade: 'BBD', Belize: 'BZD', Dominique: 'XCD', Fidji: 'FJD', Grenade: 'XCD', Guatemala: 'GTQ', Haiti: 'HTG', Honduras: 'HNL',
  'Iles-Marshall': 'USD', 'Iles-Salomon': 'SBD', Jamaique: 'JMD', Kiribati: 'AUD', Micronesie: 'USD', Nauru: 'AUD', Nicaragua: 'NIO', Palaos: 'USD', 'Papouasie-Nouvelle-Guinee': 'PGK', 'Republique-dominicaine': 'DOP',
  'Saint-Christophe-et-Nieves': 'XCD', 'Sainte-Lucie': 'XCD', 'Saint-Vincent-et-les-Grenadines': 'XCD', Salvador: 'USD', Samoa: 'WST', Tonga: 'TOP', 'Trinite-et-Tobago': 'TTD', Tuvalu: 'AUD', Vanuatu: 'VUV',
};
/** Units of a currency for one US dollar, latest rate. */
// Without a reliable rate of the day: the average one of 2025.
export const RATE = (code) => DATA.m[code][5] ?? DATA.m[code][6][51];
const NOTE = { Irak: ' De 1991 à 1999, sous embargo, le dinar n’a pas de cours utilisable : les montants courants convertis s’interrompent.',
  Cuba: ' Jusqu’en 2020, le cours officiel de 1 peso pour 1 dollar ne valait que pour l’État et ses entreprises : la population changeait à 24 pesos pour 1 dollar. Les montants convertis de ces années sont donc très surévalués. Depuis 2021, les cours sont ceux de la Commission économique des Nations unies pour l’Amérique latine (CEPAL).' };

// A currency that has lost a lot since 2025 makes the converted counter lower than the charts.
const fall = (dir) => {
  const [name, , , feminine, , now, year] = DATA.m[CODE[dir]], lost = Math.round((1 - year[51] / now) * 100);
  return now && lost >= 15 ? ` ${feminine ? 'La' : 'Le'} ${name[0].toLowerCase()}${name.slice(1)} vaut ${lost} % de moins, en dollars, qu’en moyenne en 2025 : convertie, la dette du compteur est donc plus basse que celle des graphiques.` : '';
};

// Counters that go up are red, those that go down green.
export const PACE_CSS = '.up{color:var(--red)}.dn{color:light-dark(#0b7d3e,#4fc37f)}';
export const pace = (rate) => (rate < 0 ? 'dn' : 'up');

// In the address of pdf.js, so that browsers fetch a new version of it.
export const PDF_VERSION = md5(fs.readFileSync(path.join(ROOT, 'pdf.js')));

/** Image tag of a flag; its width follows the real proportions of the flag. */
export function flag(dir, height, base) {
  const file = ['svg', 'png'].map((e) => `${dir}.${e}`).find((f) => fs.existsSync(path.join(ROOT, 'drapeaux', f)));
  if (!file) throw new Error(`${dir}: no flag`);
  const b = fs.readFileSync(path.join(ROOT, 'drapeaux', file));
  let w, h;
  if (file.endsWith('png')) [w, h] = [b.readUInt32BE(16), b.readUInt32BE(20)];
  else {
    const tag = b.toString('utf8').match(/<svg[^>]*>/)[0], box = tag.match(/viewBox="([^"]+)"/);
    [w, h] = box ? box[1].trim().split(/[\s,]+/).slice(2).map(Number) : ['width', 'height'].map((k) => parseFloat(tag.match(new RegExp(` ${k}="([\\d.]+)`))[1]));
  }
  return `<img src="${base}drapeaux/${file}" width="${Math.round(height * w / h)}" height="${height}" alt="">`;
}

/** Menu with the page's own currency; devises.js adds the others. */
export const menu = (dir, attributes) => `<select ${attributes}><option value="${CODE[dir]}">${DATA.m[CODE[dir]][0]}</option></select>`;

// "button.b": the legends of the charts have a class b too.
export const BUTTON_CSS = `button.b{font:600 14px/1.2 Inter,sans-serif;min-height:44px;padding:0 14px;background:var(--bg);color:var(--ink);border:1px solid var(--mut);border-radius:4px;cursor:pointer}button.b:hover{border-color:var(--red)}button.b[disabled]{cursor:progress;color:var(--mut)}.cr{fill:light-dark(#b87b00,#e8b63c)}`;
export const CSS = `${BUTTON_CSS}
.pays{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;max-width:none!important;margin:0 0 16px!important;font-size:18px;font-weight:600}.pays .b{margin-left:auto}.pays .re{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:400;color:var(--mut)}.pays .re svg{width:20px;flex:none}.pays img{display:block;box-shadow:0 0 0 1px var(--grid)}
.ck .h:has(select){display:flex;flex-wrap:wrap;align-items:center;gap:0 6px}#dc{font-size:14px;min-height:32px;padding:0 6px;margin:2px 0}
@media(min-width:1101px){#dc{margin:-6px 0 -6px auto}}
@media(min-width:961px){.bar{flex-wrap:nowrap;gap:0 24px}.bar label[for=yr]{flex:1 1 220px;min-width:0}.bar label[for=yr] input{flex:1 1 0;min-width:0}.bar select{max-width:290px}}
@media(max-width:640px){.pays .b{margin-left:0}#dc{min-height:40px}.bar label[for=yr]{flex:1 1 60%}.bar label[for=yr] input{flex:1;min-width:0}.bar label[for=un],.bar label[for=dv]{font-size:0;gap:0;flex:1 1 40%;min-width:0}.bar select{width:100%;padding:0 6px;font-size:15px;text-overflow:ellipsis}}`;

/** The PDF maker is only loaded when the button is used. The counters are those of the moment of the click. */
export const pdfButton = (base) => `document.getElementById('pdf').onclick=e=>{const b=e.currentTarget,t=Date.now(),go=()=>window.PDF(b,t),s=document.createElement('script');if(window.PDF)return go();b.disabled=true;s.src='${base}pdf.js?v=${PDF_VERSION}';s.onload=go;s.onerror=()=>{b.disabled=false;b.textContent='Échec : réessayer'};document.head.append(s)}`;

/** Note at the bottom of the page. */
export function note(dir, hasClock, html) {
  const own = DATA.m[CODE[dir]][1], last = 1974 + +html.match(/\bL=(\d+),/)[1], current = html.includes('<option value="n">');
  return `<li><b>Devises.</b> Les montants sont en ${own}, sauf si une autre devise est choisie. Ceux « de ${last} » sont alors convertis au cours moyen de ${last}${current ? ', les montants courants au cours moyen de chaque année' : ''}${hasClock ? (DATA.m[CODE[dir]][5] ? ` et le compteur au cours du ${DAY}` : ' et le compteur aussi, faute d’un cours du jour fiable') : ''}.${current ? ' Un montant courant converti varie donc aussi avec le cours. Avant 1999, l’écu remplace l’euro.' : ''}${current && dir !== 'Cuba' ? ' Quand le cours officiel était fictif, il est remplacé par le cours corrigé de la Banque mondiale.' : ''}${NOTE[dir] || ''}${hasClock ? fall(dir) : ''} Sources : <a href="https://data.imf.org/en/datasets/IMF.RES:WEO">FMI</a>, <a href="https://data.worldbank.org/indicator/PA.NUS.FCRF">Banque mondiale</a>, <a href="https://ec.europa.eu/eurostat/databrowser/view/ert_bil_eur_a/default/table">Eurostat</a>${hasClock ? ', <a href="https://github.com/fawazahmed0/exchange-api">exchange-api</a> pour le cours du jour' : ''}. Le peso argentin, le rial iranien, le riyal yéménite, la livre libanaise, le bolivar, le peso cubain et le ZiG, trop instables, ne sont proposés que sur leur propre page.</li>`;
}

function swap(text, from, to, where) {
  if (text.split(from).length !== 2) throw new Error(`${where}: expected exactly one "${from}"`);
  return text.replace(from, () => to);
}

/** Lets devises.js convert the charts and the table. Done once: a patched page is left as it is. */
function hooks(dir, html) {
  if (html.includes('window.DV={')) return html;
  const where = `${dir}, chart code`, shares = html.includes(',HY=1;');
  const sym = html.match(/,SYM=("[^"]*")/)?.[1] ?? JSON.stringify(`${html.match(/un\.value=='g'\?' %':'([^']+)'/)[1].replace(/ (Md|G\$)(€?)/, (m, a, b) => (b ? ' Md €' : ' G$'))}`);
  const unit = sym.startsWith('" 000 Md') ? 1e12 : sym.startsWith('" M ') ? 1e6 : 1e9;
  let t = html.replace(/((?:livres|couronnes|hryvnias|roupies)[^<()]{0,25}) courants/g, '$1 courantes');
  // Position of the last known year: 51 is 2025. Eritrea stops in 2019.
  const last = +html.match(/const L=(\d+),/)?.[1];
  t = swap(t, `const L=${last},`, `const DV=window.DV={dir:'${dir}',cur:'${CODE[dir]}',sym:${sym},unit:${unit},pib:D.pib[${last}],${last === 51 ? '' : `last:${last},`}on:0,k:v=>v,n:v=>v};\nconst L=${last},`, where);
  t = swap(t, "u!='e'||un.value=='n'?v:un.value=='g'?v/D.pib[i]*100:v*def(L)/def(i)", "u!='e'?v:un.value=='g'?v/D.pib[i]*100:un.value=='n'?DV.n(v,i):DV.k(v*def(L)/def(i))", where);
  const from = t.match(/const unit=u=>[^;]*;/)[0], format = t.match(/const (?:KM=[^;]*?,)?fmt=\(v,u\)=>[^;]*;/)[0];
  t = swap(t, from, "const unit=u=>u=='e'?(un.value=='g'?' %':DV.sym):u=='%'?' %':u=='milliers'?' 000':'';", where);
  t = swap(t, format, "const fmt=(v,u)=>{const m=u=='e'&&un.value!='g';return v==n?'n. d.':u=='milliers'&&v<10?nf(v*1e3):m&&DV.sym.startsWith(' 000 ')?nf(+(v*1e3).toPrecision(v<100?3:4))+DV.sym.slice(4):nf(v,u=='%'||u=='e'&&(!m||Math.abs(v)<100)?DV.on&&m&&Math.abs(v)<1?2:1:0)+unit(u)};", where);
  t = swap(t, '">${nf(v,v%1?1:0)}${', '">${nf(v,v%1?Math.abs(s*10-Math.round(s*10))>1e-9?2:1:0)}${', where);
  t = swap(t, "$('t').innerHTML=", "const tab=()=>$('t').innerHTML=", where);
  if (!shares) t = swap(t, "`<td>${c[1][i]==n?'–':nf(c[1][i],['e','%','milliers'].includes(c[2])?1:0)}</td>`", "{const v=c[2]=='e'?DV.n(c[1][i],i):c[1][i];return`<td>${v==n?'–':nf(v,['e','%','milliers'].includes(c[2])?1:0)}</td>`}", where);
  return swap(t, 'const hot=window.claude?.hot;', 'DV.draw=()=>{all();tab()};tab();\nconst hot=window.claude?.hot;', where);
}

export function currency(dir, html) {
  let t = hooks(dir, html);
  const name = t.match(/<title>(.+?) 1974/)[1], kind = regime(dir);
  t = swap(t, '<h1>', `<!--clocks--><p class="pays">${flag(dir, 28, '../')}${name}${kind ? `<span class="re">${crown(20)}<span>${kind[0].toUpperCase()}${kind.slice(1)} (V-Dem, ${YEAR})</span></span>` : ''}<button class="b" id="pdf" type="button">Télécharger en PDF</button></p><!--/clocks--><h1>`, dir);
  t = swap(t, '</select></label></div>', `</select></label><!--clocks--><label for="dv">Devise ${menu(dir, 'id="dv"')}</label><!--/clocks--></div>`, dir);
  return swap(t, '</body>', `<!--clocks--><script src="../devises.js?v=${VERSION}" defer></script><script>${pdfButton('../')}</script><!--/clocks--></body>`, dir);
}
