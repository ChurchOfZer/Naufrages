// Charts, notes and counter on immigration, crime and pay, made from society.json (society.mjs). Used by panels.mjs and clocks.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SOCIETY = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'society.json'), 'utf8'));
export const TITLES = { immigration: 'Immigration', etrangers: 'Habitants nés à l’étranger', homicides: 'Homicides', violences: 'Violences', vols: 'Vols et cambriolages', delits: 'Crimes et délits enregistrés', paie: 'Salaire des dirigeants et des fonctionnaires' };
const FIRST = 1974, LAST = 2025, NB = '\u00A0';
const list = (o, digits = 5) => [...Array(LAST - FIRST + 1)].map((_, i) => (o?.[FIRST + i] == null ? null : +o[FIRST + i].toPrecision(digits)));
const years = (o) => { const k = Object.keys(o).map(Number); return [k[0], k.at(-1)]; };
const span = (o) => { const [a, b] = years(o); return a === b ? `en ${a}` : b === LAST ? `depuis ${a}` : `de ${a} à ${b}`; };
const thousands = (o) => Object.fromEntries(Object.entries(o).map(([y, v]) => [y, v / 1e3]));
const LINK = (url, text) => `<a href="${url}">${text}</a>`;
const both = (list) => list.join(', ').replace(/, ([^,]+)$/, ' et $1');
const fr = (v) => v.toLocaleString('fr-FR');

const ENTRIES = { OCDE: 'étrangers entrés dans l’année pour s’installer, d’après l’OCDE', Eurostat: 'personnes venues s’installer dans l’année, citoyens de retour compris, d’après Eurostat', 'Statistique Canada': 'immigrants admis dans l’année, d’après Statistique Canada' };
/** { id: chart } in the format of panels.mjs. */
// A crime counted two or three times, always zero, makes no chart.
const empty = (o) => o && Object.values(o).every((v) => !v);
export function charts(dir) {
  const t = Object.fromEntries(Object.entries(SOCIETY[dir] ?? {}).filter(([k, o]) => k === 'src' || !empty(o))), out = {}, line = (name, o, colour, join) => [name, list(o), colour, ...(join ? [0, 0, 1] : [])];
  if (!SOCIETY[dir]) throw new Error(`${dir}: missing in society.json`);
  if (t.entrees || t.solde) out.immigration = { t: TITLES.immigration, u: 'milliers', m: 'line',
    d: `En milliers de personnes par an. ${t.entrees ? `Entrées : ${ENTRIES[t.src]}, ${span(t.entrees)}. ` : ''}${t.solde ? `Solde migratoire : arrivées moins départs, citoyens compris, ${dir === 'Quebec' ? 'avec l’étranger, d’après Statistique Canada' : 'estimation de l’ONU'}. Sous zéro, le pays perd des habitants.` : ''}${t.entrees ? '' : ' Le nombre des seules entrées n’a pas été trouvé.'}`,
    s: [...(t.entrees ? [line('Entrées', thousands(t.entrees), 2)] : []), ...(t.solde ? [line('Solde migratoire', thousands(t.solde), 1)] : [])] };
  if (t.etrangers) out.etrangers = { t: TITLES.etrangers, u: '%', m: 'line', d: `Part de la population née dans un autre pays, quelle que soit sa nationalité. Estimation de l’ONU, un point tous les cinq ans de 1990 à 2020, puis 2024.`, s: [line('Nés à l’étranger', t.etrangers, 1, true)] };
  if (t.homicides) out.homicides = { t: TITLES.homicides, u: 'pm', m: 'line', d: `Victimes d’homicides volontaires pour 100 000 habitants, ${span(t.homicides)}. C’est le chiffre qui se compare le mieux d’un pays à l’autre.`, s: [line('Homicides', t.homicides, 4, true)] };
  const violent = [['coups', 'Coups et blessures graves', 2], ['volv', 'Vols avec violence', 5]].filter(([k]) => t[k]), theft = [['vols', 'Vols', 1], ['camb', 'Cambriolages', 2], ['auto', 'Vols de véhicules', 3]].filter(([k]) => t[k]);
  const reported = (l) => `Faits enregistrés par la police, pour 100 000 habitants : ${both(l.map(([k, n]) => `${n.toLowerCase()} ${span(t[k])}`))}. Beaucoup de victimes ne portent pas plainte, et chaque pays a ses définitions : la tendance compte plus que le niveau.`;
  if (violent.length) out.violences = { t: TITLES.violences, u: 'pm', m: 'line', d: reported(violent), s: violent.map(([k, n, c]) => line(n, t[k], c, true)) };
  if (theft.length) out.vols = { t: TITLES.vols, u: 'pm', m: 'line', d: reported(theft), s: theft.map(([k, n, c]) => line(n, t[k], c, true)) };
  if (t.delits && Object.keys(t.delits).length >= 5) out.delits = { t: TITLES.delits, u: 'pm', m: 'line', d: `Total des infractions relevées par la police, pour 100 000 habitants, ${span(t.delits)}. Eurostat a ensuite arrêté cette série, trop dépendante des lois de chaque pays.`, s: [line('Crimes et délits', t.delits, 4, true)] };
  const pay = t.paie;
  if (pay) {
    const colours = /^Fonctionnaires/.test(pay.at(-1)[0]) ? [...[1, 2, 3, 4, 5].slice(0, pay.length - 1), 6] : [1, 2, 3, 4, 5];
    if (pay.length > 6) throw new Error(`${dir}: more than six pay lines`);
    // Every number of inhabitants, for the amounts as a multiple of GDP per head. Before the first or after the last known year: the nearest.
    const people = list(t.pop, 9).map((v, i, a) => v ?? a.slice(i).find(Boolean) ?? a.findLast(Boolean));
    out.paie = { t: TITLES.paie, u: 'sal', m: 'line', pop: people.some(Boolean) ? people : undefined, d: `Montants bruts par an, primes et frais non compris. ${pay.map(([n, s, o]) => `${n} : ${s}, ${span(o)}.`).join(' ')} Avec le choix « % du PIB », les salaires sont donnés en nombre de fois le PIB par habitant.${sentence(dir)}`,
      s: pay.map(([n, , o], i) => [n, list(o, 9), colours[i], 0, 0, 1]) };
  }
  return out;
}
function sentence(dir) {
  const c = SOCIETY[dir].chefs;
  if (!c) return '';
  const usd = (v) => `${fr(v).replace(/\s/g, NB)}${NB}dollars`;
  return ` Repère isolé, sans année certaine (${LINK('https://en.wikipedia.org/wiki/List_of_salaries_of_heads_of_state_and_government', 'Wikipédia')}) : ${[c[0] && `${usd(c[0])} par an pour le chef de l’État`, c[1] && `${usd(c[1])} pour le chef du gouvernement`].filter(Boolean).join(', ')}.`;
}

/** Notes for the footer. */
export function notes(dir) {
  const t = SOCIETY[dir], li = [], out = charts(dir), quebec = dir === 'Quebec', crime = ['homicides', 'violences', 'vols', 'delits'].some((k) => out[k]);
  const CANADA = (id, text) => LINK(`https://www150.statcan.gc.ca/t1/tbl1/fr/tv.action?pid=${id}01`, `Statistique Canada, tableau ${text}`);
  if (out.immigration || out.etrangers) li.push(`<b>Immigration.</b> ${quebec ? `${CANADA('17100008', '17-10-0008')}. Années de recensement, de juillet à juin. Le solde compte les résidents non permanents, pas les échanges avec les autres provinces.` : [t.entrees && (t.src === 'OCDE' ? `Entrées : ${LINK('https://data-explorer.oecd.org/', 'OCDE, base sur les migrations internationales')}, étrangers seulement ; chaque pays suit ses propres règles pour compter` : `Entrées : ${LINK('https://ec.europa.eu/eurostat/databrowser/view/migr_imm8', 'Eurostat, migr_imm8')}`), t.solde && `Solde : ${LINK('https://data.worldbank.org/indicator/SM.POP.NETM', 'Division de la population de l’ONU')}, par la Banque mondiale`, t.etrangers && `Nés à l’étranger : ${LINK('https://ourworldindata.org/grapher/migrant-stock-share', 'ONU, par Our World in Data')}`].filter(Boolean).join('. ')}. L’immigration irrégulière n’est comptée qu’en partie.${quebec ? '' : ' Les frontières ont pu changer : quand un État éclate, des habitants nés dans une autre partie deviennent « nés à l’étranger ».'}`);
  else li.push('<b>Immigration : pas de graphique.</b> Aucune série n’a été trouvée.');
  if (crime) li.push(`<b>Criminalité.</b> ${quebec ? `${CANADA('35100068', '35-10-0068')} pour les homicides, ${CANADA('35100177', '35-10-0177')} pour le reste.` : `${out.homicides ? `Homicides : ${LINK('https://ourworldindata.org/grapher/homicide-rate-unodc', 'Office des Nations unies contre la drogue et le crime (ONUDC)')}. ` : ''}${out.violences || out.vols ? `Violences et vols : ${LINK('https://data.unodc.org/', 'ONUDC')} ou ${LINK('https://ec.europa.eu/eurostat/databrowser/view/crim_off_cat', 'Eurostat')}, selon la série la plus longue. ` : ''}${out.delits ? `Total avant 2001 : ${LINK('https://ec.europa.eu/eurostat/databrowser/view/crim_gen', 'Eurostat')}. ` : ''}`}${dir === 'Royaume-Uni' && (out.violences || out.vols) ? 'Violences et vols : Angleterre et pays de Galles seulement. ' : ''} Quand un chiffre triple ou s’effondre d’une année à l’autre, la définition a changé : seules les années de même définition sont gardées.${out.homicides ? '' : ' Homicides : non trouvés.'}${out.vols ? '' : ' Vols : non trouvés.'}`.replace(/ {2,}/g, ' '));
  else li.push('<b>Criminalité : pas de graphique.</b> Aucune série n’a été trouvée.');
  const gap = 'Les salaires des ministres, des présidents de région et des hauts fonctionnaires ne sont réunis dans aucune base mondiale : ils ne figurent que pour les pays où une source nationale a été trouvée, et les années sans chiffre restent vides.';
  li.push(out.paie ? `<b>Salaire des dirigeants.</b> ${t.paie.some((p) => /interparlementaire/.test(p[1])) ? `Parlementaires : ${LINK('https://data.ipu.org/', 'Union interparlementaire, base Parline')} (CC BY-NC-SA), indemnité de base déclarée par chaque parlement, depuis 2013. ` : ''}${t.paie.some((p) => /OIT/.test(p[1])) ? `Fonctionnaires : ${LINK('https://ilostat.ilo.org/', 'OIT, ILOSTAT')}, d’après des enquêtes auprès des ménages ou des employeurs. ` : ''}${t.paie.some((p) => /Eurostat/.test(p[1])) ? `Fonctionnaires : ${LINK('https://ec.europa.eu/eurostat/databrowser/view/prc_rem_nr', 'Eurostat, prc_rem_nr')}. ` : ''}Les valeurs isolées et invraisemblables de ces bases sont écartées. ${gap}`
    : `<b>Salaire des dirigeants : pas de graphique.</b> Aucune série annuelle n’a été trouvée.${sentence(dir)}`);
  return li;
}

/** Yearly pace of the immigration counter: entries when they are recent, otherwise net migration. */
export function pace(dir) {
  const t = SOCIETY[dir], last = (o) => { const e = Object.entries(o ?? {}).at(-1); return e && [+e[0], e[1]]; }, a = last(t.entrees), b = last(t.solde);
  if (a && a[0] >= 2021 && a[1] >= 50) return { year: a[0], value: a[1], entries: true, from: t.src };
  if (b && b[0] >= 2021 && Math.abs(b[1]) >= 50) return { year: b[0], value: b[1] };
}
// Script pieces for the pages. sal: amounts in full units of currency, or multiples of GDP per head.
export const HELPERS = "let U0;const POP=()=>P.find(p=>p.id=='paie').pop,sal=(v,i)=>{U0??=DV.unit;const k=DV.on?DV.unit/U0:1,r=un.value=='g'?v/(D.pib[i]*U0/(POP()?.[i]||NaN)):(un.value=='n'?DV.n(v,i):DV.k(v*def(L)/def(i)))*k;return isFinite(r)&&r?r:n},sgn=()=>' '+DV.sym.replace(/^\\s*(000\\s+)?(Md|M(?=\\s))?\\s*/,''),salf=v=>un.value=='g'?'× '+nf(v,1)+' PIB par hab.':nf(v>=1e5?+v.toPrecision(4):v)+sgn();";
