// Writes the English version of every page under en/, and the Fr/En switch at the top of the French pages.
//   node tools/en/build.mjs            all pages
//   node tools/en/build.mjs Portugal   only these pages (nothing else is touched)
//   node tools/en/build.mjs --check    writes nothing, lists what has no translation
// Run it last: it reads the finished French pages. Sentences are in phrases.txt, names in names.mjs; numbers are copied from the page.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, COUNTRIES, LOCAL, read, month, number, model, sentences, letters, walk, strings } from './lib.mjs';
import { COUNTRY, PLACE, CURRENCY, POLITICS, OFFICE, SIGN, UNIT } from './names.mjs';
import { DEVISES, PDF } from './scripts.mjs';
import crypto from 'node:crypto';

const SITE = 'https://www.libertarien.net/Naufrages/', DASH = '[–-]';
const args = process.argv.slice(2), CHECK = args.includes('--check'), only = args.filter((a) => !a.startsWith('--'));
const PORTALS = ['', 'Amerique-du-Nord', 'Villes'];
const pages = only.length ? only : [...PORTALS, ...COUNTRIES, ...LOCAL];

// ---- Sentences
export const norm = (q) => { let s = q.replace(/^<b>([^<]*)<\/b>/, '$1'); s = s.replace(/[.]$/, '').trim(); return s ? s[0].toLowerCase() + s.slice(1) : s; };
const PHRASES = new Map();
for (const pair of fs.readFileSync(path.join(ROOT, 'tools/en/phrases.txt'), 'utf8').replace(/\r/g, '').split('\n').slice(1).join('\n').split(/\n\n+/)) {
  const [fr, en] = pair.replace(/^\n/, '').split('\n');
  if (en) PHRASES.set(norm(fr), en);
}
const missing = new Map(), odd = new Map();
let page = '';
const lack = (s) => { missing.set(s, page); return s; };
const warn = (why, s) => odd.set(`${why}: ${s}`, page);

const local = () => /\//.test(page);
const place = (fr) => { const n = fr.replace(/\u00ad|&shy;/g, '').trim(); return (local() ? PLACE[n] : null) ?? COUNTRY[n] ?? PLACE[n] ?? n; };
const bare = (n) => n.replace(/^the /, '');
const up = (s) => s.replace(/^((?:<[^>]*>|[“"(])*)(\p{Ll})/u, (m, a, b) => a + b.toUpperCase());
const poss = (n) => (/s$/.test(n) ? `${n}’` : `${n}’s`);
const isUp = (s) => /^(?:<[^>]*>|[«"(\s])*\p{Lu}/u.test(s);
const date = (s) => s.replace(/\p{L}+\.?/gu, (w) => month(w) ?? w).replace(/aujourd’hui/g, 'today').replace(/\b1er\b/g, '1');
const ordinal = (n) => n + (/1[123]$/.test(n) ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n.at(-1)] ?? 'th');

const fill = (en, v, src) => {
  const at = { '#': 0, M: 0, P: 0, t: 0 };
  const count = (re) => (en.match(re) ?? []).length;
  if (count(/MM/g) !== v.M.length || count(/<[a-z]+\*>/g) !== v.t.length || (count(/PP|P0/g) && count(/PP|P0/g) !== v.P.length) || count(/#/g) !== v['#'].length) warn('count', `${src} => ${en}`);
  return en.replace(/#([12])(?=\D|$)|#|MM|PP|P0|<([a-z]+)\*>/g, (m, i, tag) => {
    if (i) return number(v['#'][i - 1] ?? m);
    if (m === '#') return number(v['#'][at['#']++] ?? m);
    if (m === 'MM') return month(v.M[at.M++]) ?? m;
    if (m === 'PP') return place(v.P[at.P++] ?? m);
    if (m === 'P0') return bare(place(v.P[at.P++] ?? m));
    return `<${tag}${v.t[at.t++]}>`;
  }).replace(/(\d+)(<sup>)?th\b/g, (m, n, sup) => (sup ? `${n}<sup>${ordinal(n).slice(-2)}` : ordinal(n)));
};

// ---- Texts made by a rule
const SIGNS = new Set(fs.readFileSync(path.join(ROOT, 'devises.js'), 'utf8').match(/"[A-Z]{3}":\["[^"]*","[^"]*","[^"]*"/g).map((s) => JSON.parse(`[${s.split('[')[1]}]`)[2]));
for (const s of ['cedis', 'nairas']) SIGNS.add(s); // only written in full, on the pages of Accra and Abuja
for (const s of ['$', 'kr', 'K', 'BD', 'MVR', 'AFN', 'pesos']) SIGNS.add(s);
const sign = (s) => SIGN[s] ?? s;
// €275 bn, but AFN 275 bn.
const money = (s, n) => /^\p{Ll}{4}/u.test(s) ? `${n} ${s}` : `${sign(s)}${/\p{L}\.?$/u.test(sign(s)) ? '\u00a0' : ''}${n}`;
const CUR = Object.keys(CURRENCY).sort((a, b) => b.length - a.length);
const currency = (s) => { const c = s.trim(); if (CURRENCY[c]) return CURRENCY[c]; const k = c.replace(/^(?:dollars) (?:de la|des|du|de l’|de|d’) ?/, ''); return k !== c ? `${bare(place(k))} dollars` : null; };
const SCALE = { 'milliers de milliards': 'trillion', milliards: 'billion', millions: 'million', milliers: 'thousand' };
const amount = (s, plural) => { // "milliards d’euros" → "billions of euros"
  const m = s.match(/^(?:(milliers de milliards|milliards|millions|milliers) (?:de |d’))?(.+?)( courante?s?)?$/), c = currency(m[2]);
  return c && `${m[1] ? SCALE[m[1]] + (plural ? 's of ' : ' ') : ''}${m[3] ? 'current ' : ''}${c}`;
};
const NOUN = { 'l’impôt foncier': 'property tax has', 'l’économie': 'economy has', 'la dette publique': 'public debt has', 'la dette': 'debt has', 'les dépenses publiques': 'public spending has', 'les dépenses': 'spending has', 'les recettes publiques': 'public revenue has', 'les impôts et taxes': 'taxes have', 'les impôts': 'taxes have', 'les taxes': 'taxes have', 'les recettes': 'revenue has' };
let self = ''; // name of the page in English
const headline = (s) => {
  const m = s.match(/^(?:Depuis (\d+)|De (\d+) à (\d+)), (la dette publique|la dette|les dépenses publiques|les dépenses|les recettes publiques|les impôts et taxes|les impôts|les taxes|les recettes|l’impôt foncier|l’économie) ?([^,]*?) (?:a|ont|est) ((?:été|restée?s?) .*?)(\.?)$/);
  if (!m || /\. /.test(m[6])) return null;
  const near = { 'près de ': 'nearly ', 'plus de ': 'more than ' };
  const [first, second, ...rest] = m[6].split(/(?:, | et )(?=l’économie|ses impôts|ses dépenses|les dépenses)/);
  if (rest.length) return null;
  const change = (t) => {
    if (/restée?s? stables?$/.test(t)) return 'remained stable';
    const c = t.match(/(?:(multipli|divis)ée?s? )?par (près de |plus de )?([\d,]+)$/);
    return c && `${c[1] ? `${c[1] === 'divis' ? 'divided' : 'multiplied'} ` : ''}by ${near[c[2]] ?? ''}${number(c[3])}`;
  };
  const a = change(first), b = second && change(second);
  if (!a || (second && !b)) return null;
  const who = second && { 'l’économi': 'the economy', 'ses impôt': 'its taxes', 'ses dépen': 'its spending', 'les dépen': 'public spending' }[second.slice(0, 9)];
  const state = /^de l’État /.test(m[5]) && page.startsWith('Amerique') && !/State/.test(self) ? ' state' : '';
  return `${m[1] ? `Since ${m[1]}` : `From ${m[2]} to ${m[3]}`}, ${poss(self)}${state} ${NOUN[m[4]]} ${/^re/.test(a) ? a : `been ${a}`}${second ? `, ${who} ${b}` : ''}${m[7]}`;
};

const GLOSS = Object.keys(POLITICS).sort((a, b) => b.length - a.length);
const glossRe = new RegExp(`(?<![\\p{L}’'])(${GLOSS.map((k) => k.replace(/[.*+?()[\]]/g, '\\$&')).join('|')})(?![\\p{L}])`, 'gu');
export const residue = new Map();
const side = (s) => s.split(/(<[^>]*>)/).map((p) => {
  if (p[0] === '<') return p;
  const keep = [], out = p.replace(/’/g, '’').replace(glossRe, (m, g, at, all) => {
    if (all[at - 1] === '-' && /^\p{Ll}/u.test(m)) return m;
    keep.push(POLITICS[m]); return `\u0001${keep.length - 1}\u0002`; });
  for (const w of out.match(/(?<![\p{L}’'.-])[a-zà-ÿœ]{2,}(?:[’'][a-zà-ÿ]+)?/gu) ?? []) if (!residue.has(w)) residue.set(w, `${page}: ${p}`);
  return date(out).replace(/(\d)[ \u00a0]%/g, '$1%').replace(/(?<=\p{L}) à (?=\p{Lu})/gu, ' to ').replace(/\u0001(\d+)\u0002/g, (m, i) => keep[i]);
}).join('');
const politics = (s) => {
  if (/[^.\s]{2}\. (Ce|La|Le|Les|L’|Un|Une|Aucun|Pas|Avant|Au|En|Depuis) /.test(s)) return null;
  const stop = s.endsWith('.') && !/\b[A-Z]\.$/.test(s) ? '.' : '', t = stop ? s.slice(0, -1) : s;
  let m = t.match(/^(Gouvernement|Chambre|Sénat|Maire|Conseil|Exécutif|Gouverneur|Premier ministre|Parlement|Assemblée|Chef de la ville|Ministre), ([^:]*?) – ([^:]*?) : ([\s\S]*)$/);
  if (m) return `${OFFICE[m[1]]}, ${date(m[2])} – ${date(m[3])}: ${side(m[4])}${stop}`;
  m = t.match(/^(Gouvernement|Chambre|Sénat|Maire|Conseil|Exécutif|Gouverneur|Premier ministre|Parlement|Assemblée|Chef de la ville|Ministre) actuel(?:le)? : ([\s\S]*?)(?:, depuis ((?:[\p{L}.]+ )?\d+))?$/u);
  if (m) return `Current ${OFFICE[m[1]].toLowerCase()}: ${side(m[2])}${m[3] ? `, since ${date(m[3])}` : ''}${stop}`;
  m = t.match(/^Aujourd’hui : ([\s\S]*?)(?: ; ce camp gouverne depuis ([^;,]*))?$/);
  if (m) return `Today: ${side(m[1]).replace(/since (\p{L}+\.?)/gu, (x, w) => `since ${month(w) ?? w}`)}${m[2] ? `; this side has governed since ${date(m[2])}` : ''}${stop}`;
  m = t.match(/^Au pouvoir : ([\s\S]*)$/);
  if (m) return `In power: ${side(m[1]).replace(/(\d+)( |\u00a0)ans?\b/g, (x, n) => `${n} year${n === '1' ? '' : 's'}`)}${stop}`;
  return null;
};
const WORD = { norme: 'rule', texte: 'text', loi: 'law', page: 'page', personne: 'person', arrivée: 'arrival' };
const TOPIC = Object.fromEntries(`dette=debt|recettes publiques=public revenue|dépenses publiques=public spending|masse monétaire=money supply|inflation=inflation|impôts=taxes|subventions=subsidies|agents publics=public employees|lois=laws|ordonnances=ordinances|décrets=decrees|règlements=regulations|pages du moniteur belge=pages of the official gazette|textes à valeur de loi=texts with the force of law|dette fédérale=federal debt|provinciale=provincial debt|municipale=municipal debt|TPS=GST|décrets fédéraux=federal orders in council|décrets présidentiels=presidential decrees|arrêtés ministériels=ministerial orders|textes=texts|décrets royaux=royal decrees|dette publique=public debt|dette locale=local debt|TVA=VAT|arrêtés=orders|dépenses de l’État=government spending|décrets à valeur de loi=decrees with the force of law|dette du Québec=Quebec’s debt|des municipalités=municipal debt|TVQ=QST|dépenses du gouvernement=government spending|arrêtés du gouvernement=government orders|lois fédérales=federal laws|ordon. départements=departmental ordinances`.split('|').map((x) => x.split('=')));
const LIST = Object.keys(COUNTRY);
// "Bénin, Cuba et Yémen" → names in English order; null when one of them is not a country.
const known = new Set([...LOCAL.map((d) => read(d).match(/<title>(.+?) \d{4}/)?.[1]), ...COUNTRIES.map((d) => read(d).match(/<title>(.+?) 1974/)?.[1]), ...LIST]);
const list = (s) => {
  const n = s.split(/, | et /).map((x) => x.trim());
  if (n.length < 2 || !n.every((x) => known.has(x) || (local() || PORTALS.includes(page)) && PLACE[x])) return null;
  const e = n.map(place).sort((a, b) => bare(a).localeCompare(bare(b), 'en'));
  return `${e.slice(0, -1).join(', ')} and ${e.at(-1)}`;
};
const NUM = '[−+-]?\\d[\\d\\s\\u00a0\\u202f]*(?:,\\d+)?';
const PER = { seconde: 'second', jour: 'day' };
const plenty = (n, s) => { const c = amount(s.replace(/\u00a0/g, ' ').replace(/^(milliard|million) /, '$1s ')); return c && `${number(n)} ${c}`; };
const rules = [
  // The debt counter of the states, provinces and cities (tools/local/compteur.mjs)
  [/^([+−-]) <span>([\d\s\u00a0\u202f,]+?)[\s\u00a0](\D+?)<\/span> par (seconde|jour), rythme médian de (\d+) à (\d+)\.$/, (m) => `${m[1]} <span>${money(m[3], number(m[2]))}</span> per ${PER[m[4]]}, the median pace of ${m[5]} to ${m[6]}.`],
  [/^<span>([\d\s\u00a0\u202f,]+?)[\s\u00a0](\D+?)<\/span> par (seconde|jour), intérêts et remboursements, d’après la médiane de (\d+) à (\d+)\.$/, (m) => `<span>${money(m[2], number(m[1]))}</span> per ${PER[m[3]]}, interest and repayments, from the median of ${m[4]} to ${m[5]}.`],
  [/^Dernier chiffre connu : ([\d\s\u00a0\u202f,]+?)[\s\u00a0](\D+?), (fin|à la fin de l’exercice|au (\d+) (\p{L}+)) (\d+)\.$/u, (m) => { const c = plenty(m[1], m[2]); return c && `Latest known figure: ${c}, ${m[4] ? `on ${m[4]} ${month(m[5])} ${m[6]}` : `end of ${m[3] === 'fin' ? '' : 'fiscal year '}${m[6]}`}.`; }],
  [/^([\d\s\u00a0\u202f,]+?)[\s\u00a0]((?:milliards?|millions?) \D+)$/, (m) => plenty(m[1], m[2])],
  [/^Fin (\d{4})\.$/, (m) => `End of ${m[1]}.`],
  [/^(.+?) (\d{4}[–-]\d{4}) en parallèle$/, (m) => `${up(bare(place(m[1])))} ${m[2]} in parallel`],
  [/^NAUFRAGES : ([^:]+?)(, \d{4}[–-]\d{4})?$/, (m) => (known.has(m[1]) || PLACE[m[1]] || m[1] === self || m[1] === bare(self) || local() ? `SHIPWRECKS: ${bare(place(m[1]))}${m[2] ?? ''}` : null)],
  [/^(en % )?du PIB (?:de la |de l’|du |des |de |d’)(.+?)(?:, (exercice )?([\d–-]+))?$/, (m) => (known.has(m[2]) || PLACE[m[2]] || LOCAL.length && local() ? `${m[1] ? 'as a % ' : ''}of ${poss(place(m[2]))} GDP${m[4] ? `, ${m[3] ? 'fiscal year ' : ''}${m[4]}` : ''}` : null)],
  [/^Lois et règlements (?:de la |de l’|du |des |de |d’)(.+)$/, (m) => `Laws and regulations of ${place(m[1])}`],
  [/^en (.+) de (\d{4})$/, (m) => { const c = currency(m[1]); return c && `in ${m[2]} ${c}`; }],
  [/^en (.+?) courante?s?$/, (m) => { const c = currency(m[1]); return c && `in current ${c}`; }],
  [/^Les montants sont en (.+), sauf si une autre devise est choisie\.$/, (m) => { const c = currency(m[1]); return c && `Amounts are in ${c}, unless another currency is selected.`; }],
  [/^Toutes les données, année par année \(montants en (.+)\)$/, (m) => { const c = amount(m[1], true); return c && `All the data, year by year (amounts in ${c})`; }],
  [/^Les graphiques en montants sont gradués en (.+)\.$/, (m) => { const c = amount(m[1], true); return c && `Charts of amounts are scaled in ${c}.`; }],
  [/^<b>PIB et (.+) de (\d{4})\.<\/b>$/, (m) => { const c = currency(m[1]); return c && `<b>GDP and ${m[2]} ${c}.</b>`; }],
  [/^Dernier chiffre connu : (<span[^>]*>)([\d\s\u00a0\u202f,]+?)[\s\u00a0](\D+?)<\/span>, fin (?:(\p{L}+\.?) )?([\d–-]+)\.(<span[^>]*><\/span>)?$/u, (m) => { const c = amount(m[3].replace(/\u00a0/g, ' ')); return c && `Latest known figure: ${m[1]}${number(m[2])} ${c}</span>, end of ${m[4] ? `${month(m[4])} ` : ''}${m[5]}.${m[6] ?? ''}`; }],
  [/^([+−-]) (<span[^>]*>)([\d\s\u00a0\u202f,]+?)[\s\u00a0](\D+?)<\/span> par seconde, au rythme (de ([\d–-]+)|du dernier exercice)\.$/, (m) => `${m[1]} ${m[2]}${money(m[4], number(m[3]))}</span> per second, at the pace of ${m[6] ?? 'the last fiscal year'}.`],
  [/^([\d\s\u00a0\u202f,]+)<span>[\s\u00a0]?([^<]+)<\/span>$/, (m) => (SIGNS.has(m[2].trim()) ? local() && /^1/.test(money(m[2].trim(), '1')) ? `${number(m[1])}<span>${money(m[2].trim(), '')}</span>` : `<span>${money(m[2].trim(), '')}</span>${number(m[1])}` : null)],
  [new RegExp(`^(${NUM})[\\s\\u00a0](?:(000 Md|Md|M)[\\s\\u00a0])?(\\D+)$`), (m) => (SIGNS.has(m[3].trim()) ? money(m[3].trim(), `${number(m[1])}${{ Md: '\u00a0bn', M: '\u00a0m', '000 Md': '\u00a0tn' }[m[2]] ?? ''}`) : null)],
  [/^(.+)$/, (m) => (known.has(m[1].replace(/&shy;|\u00ad/g, '')) || PLACE[m[1]] && (local() || PORTALS.includes(page)) ? /&shy;/.test(m[1]) && place(m[1]) === m[1].replace(/&shy;/g, '') ? m[1] : bare(place(m[1])) : null)],
  [/^([\d\s\u00a0\u202f]+) (normes?|textes?|lois?|pages?|personnes?|arrivées?)$/, (m) => { const n = number(m[1]), w = WORD[m[2].replace(/s$/, '')]; return `${n} ${n === '1' ? w : w === 'person' ? 'people' : `${w}s`}`; }],
  [/^(norme|texte|loi|page|personne|arrivée)$/, (m) => WORD[m[1]]],
  [/^Aucune série budgétaire \S+ comparable n’existe pour (la période soviétique|cette période)( ; les courbes commencent dans les années (\d+))?\.$/, (m) => `No comparable budget series exists for ${m[1] === 'cette période' ? 'this period' : 'the Soviet period'}${m[2] ? `; the curves start in the ${m[3]}s` : ''}.`],
  [/^Graphiques annuels sur (?:la |l’|le |les )?(.+?) de (\d+) à (\d+), alignés sur le même axe du temps : (.+)\.$/, (m) => { const t = m[4].split(/, | et /).map((x) => TOPIC[x] ?? lack(x)); return `Annual charts for ${place(m[1])} from ${m[2]} to ${m[3]}, on the same time axis: ${t.slice(0, -1).join(', ')}${t.length > 1 ? ' and ' : ''}${t.at(-1)}.`; }],
  [/^(\D[^:]*) : ([^:]+?)\.$/, (m) => { const l = known.has(m[2]) ? bare(place(m[2])) : list(m[2]); return l && `${one(m[1])}: ${l}.`; }],
  [/^(.+) ne sont pas classés\.$/, (m) => { const l = list(m[1]); return l && `${up(l)} are not ranked.`; }],
  [/^((?:<a [^>]*>[^<]+<\/a>){2,})$/, (m) => (/[^>]*#[A-Z]{2}"/.test(m[1]) ? m[1].replace(/>([^<]+)</g, (x, n) => `>${bare(place(n))}<`) : null)],
  [/^(.+)$/, (m) => UNIT[m[1]] ?? null],
  [/^1er (\p{L}+)$/u, (m) => (month(m[1]) ? `1 ${month(m[1])}` : null)],
  [/^depuis (\d{4})$/, (m) => `since ${m[1]}`],
];
const numeric = (s) => number(s).replace(/(\d)[\s\u00a0\u202f]%/g, '$1%').replace(/ : /g, ': ');

const one = (s) => {
  const raw = s.replace(/&#39;|'/g, '’');
  let r = headline(raw) ?? politics(raw);
  if (r != null) return r;
  const text = raw.replace(/[\u00a0\u202f]/g, ' ');
  for (const [re, f] of rules) { const m = raw.match(re) ?? text.match(re); if (m && (r = f(m)) != null) return r; }
  const [q, v] = model(raw), hit = PHRASES.get(norm(q));
  if (hit) {
    const all = /^<b>([^<]*)<\/b>$/.test(q), lead = !all && /^<b>[^<]*<\/b>/.test(q);
    let e = fill(hit, v, q);
    if (page.startsWith('Amerique')) e = e.replace(/([Cc])entral government/g, (m, c) => (c === 'C' ? 'State' : 'state')); // « l’État » is a state there
    const dot = /\.$/.test(all ? q.slice(0, -4) : q) && !/[.!?…]$/.test(e);
    if (lead) {
      if (/\{.*\}/.test(e)) e = e.replace('{', '<b>').replace('}', '</b>');
      else { const c = e.match(/^[^<:,.]*?(?=:|,|\.)/)?.[0]; if (c) e = `<b>${c}</b>${e.slice(c.length)}`; else warn('bold', `${q} => ${e}`); }
    } else e = e.replace(/[{}]/g, '');
    if (dot) e += '.';
    if (all) e = `<b>${e}</b>`;
    return isUp(raw) || /^PP/.test(q) ? up(e) : e;
  }
  if (!letters(raw.replace(/<[^>]*>/g, '')) || !letters(q.replace(/MM|PP|<[^>]*>/g, ''))) { // figures, dates and names alone
    return numeric(raw.replace(/\p{L}+\.?/gu, (w) => month(w) ?? w)).replace(/<sup>er<\/sup>/g, '').replace(/^.+$/, (x) => (v.P.length ? raw.replace(v.P[0], bare(place(v.P[0]))) : x));
  }
  return lack(s);
};
const memo = new Map();
const tr = (s, kind) => { // the same text on the same page is translated once
  if (memo.page !== page) { memo.clear(); memo.page = page; }
  if (!memo.has(s)) memo.set(s, translate(s, kind));
  return memo.get(s);
};
const translate = (s) => {
  if (!s.trim()) return s;
  const whole = s.replace(/&#39;/g, '’'), direct = headline(whole) ?? politics(whole);
  if (direct != null) return direct;
  if (extra[s.trim()] != null) return extra[s.trim()];
  // Tiles and legends of the entry pages: each piece between two tags on its own.
  if (PORTALS.includes(page) && /<(span|i|b)\b/.test(s) && !/<a href="http/.test(s)) {
    const m = s.match(/^(<i[^>]*><\/i><span>)(Au pouvoir : [\s\S]*)(<\/span>)$/);
    if (m) return m[1] + politics(m[2].replace(/(>gauche<\/em>) et (<em[^>]*>droite<\/em>) ensemble/g, '$1 et $2 ‹ensemble›')).replace(/‹ensemble›/g, 'together') + m[3];
    const d = s.match(/^(Dette publique à cet instant )(<b[^>]*>)([\s\S]*)<\/b>$/);
    if (d) return `Public debt right now ${d[2]}${one(d[3])}</b>`;
    return s.split(/(<[^>]*>)/).map((p) => (p[0] === '<' ? p : p.replace(/^(\s*)([\s\S]*?)(\s*)$/, (x, a, b, c) => a + (b && (letters(b) || /\d/.test(b)) ? tr(b) : b) + c))).join('');
  }
  return sentences(s).flatMap((p) => p.split(/(?<=\.)( )(?=\d+ pages sans chiffre)/)).map((p) => (/\S/.test(p) && (letters(p) || /\d/.test(p)) ? one(p) : p)).join('');
};

// ---- Texts of the three entry pages: portals.txt, French line then English line.
const extra = {};
if (fs.existsSync(path.join(ROOT, 'tools/en/portals.txt'))) for (const pair of fs.readFileSync(path.join(ROOT, 'tools/en/portals.txt'), 'utf8').replace(/\r/g, '').split(/\n\n+/)) { const [fr, en] = pair.trim().split('\n'); if (en) extra[fr] = en; }

// ---- Code of the pages: [French, English]. A string must be there in at least one page, or the build stops.
const CODE = [
  [/toLocaleString\('fr-FR'/g, "toLocaleString('en-GB'"], [/NumberFormat\('fr-FR'\)/g, "NumberFormat('en-GB')"],
  ["'n. d.'", "'n/a'"], [/' %'/g, "'%'"], ["'plus de 100 %'", "'over 100%'"], ["' PIB par hab.'", "' GDP per head'"],
  [/MOIS=\[[^\]]*\]/g, "MOIS=['January','February','March','April','May','June','July','August','September','October','November','December']"],
  [/MO=\['[^\]]*\]/g, "MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','end Dec']"],
  ["return'jamais'", "return'never'"], [/\(q==1\?'1er':q\)/g, '(q)'],
  [".replace(\"Impôts et cotisations\",\"Impôts, cotis.\").replace(/^Dépenses/,\"Dép.\").replace(\" publiques\",\" publ.\")", '.replace("Taxes and contributions","Taxes, contrib.").replace(/ spending$/," spend.")'],
  ["'nouvelle méthode'", "'new method'"], ['>nouvelle méthode<', '>new method<'], ["'pas de chiffre fiable'", "'no reliable figure'"],
  [/p\.t\+' : '/g, "p.t+': '"], ["' (milliers)'", "' (thousands)'"], ["'Prix du PIB, hausse annuelle (%)'", "'GDP prices, annual rise (%)'"], ["['PIB',D.pib", "['GDP',D.pib"], ['<th>Année</th>', '<th>Year</th>'],
  ['/^(Aide |Dépenses (militaires|de police)|Armée|Police|Impôt foncier)/', '/^((International |Foreign )?[Aa]id|Military|Police|Army|Property tax)/'],
  ["'Résultats : '", "'Results: '"], ["'Aucun résultat'", "'No result'"],
  ["'Échec : réessayer'", "'Failed: try again'"], ["'\\u00a0j '", "'\\u00a0d '"],
  ['/(^| : |, )(gauche et droite ensemble|gauche|droite|centre|sans parti)(?=$|[ ,.(])/gi', '/(^|: |, )(left and right together|left|right|centre|non-party)(?=$|[ ,.(])/gi'],
  ['/gauche|droite|centre|sans parti/gi', '/left|right|centre|non-party/gi'], ["{ s: 'n' }[", "{ l: 'g', r: 'd' }["],
  [/o\.u\+\(x<2\?'':'s'\)/g, "(x<2?o.u:o.u=='person'?'people':o.u+'s')"],
  ["u=='milliers'?' 000'", "u=='milliers'?',000'"], [".replace('Impôts et cotisations','Impôts, cotis.')", ".replace('Taxes and contributions','Taxes, contrib.')"], [".replace('Aide aux entreprises','Aide entrepr.').replace('Dépenses fédérales','Dép. fédérales')", ".replace('Aid to businesses','Business aid').replace('Federal spending','Federal spend.')"], [".replace(/^Dépenses (de|du) /,'Dép. $1 ')", ".replace(/ spending$/,' spend.')"],
  ["return 'jamais'", "return 'never'"], ["q === 1 ? '1er' : q", 'q'], [/MONTHS=\[[^\]]*\]/g, 'MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"]'], [/\\u00a0%`/g, '%`'],
  ["'Du plus tôt au plus tard':'Du plus tard au plus tôt'", "'From earliest to latest':'From latest to earliest'"], ["'Du plus petit au plus grand':'Du plus grand au plus petit'", "'From smallest to largest':'From largest to smallest'"], ["'De Z à A':'De A à Z'", "'From Z to A':'From A to Z'"],
  ['d.firstChild.data=f(', 'd.lastChild.data=f('], ['[b.firstChild,', '[b.lastChild,'],
];
// Amounts: the sign of the currency comes first.
const EN = `const EN=s=>s.replace(/^([−-]?)([\\d.,]+)(?:\\s(Md|M|k))?\\s(\\D+)$/,(m,n,v,u,c)=>/^[a-z]{4}/.test(c)?m.replace(' Md','\\u00a0bn').replace(/ M /,'\\u00a0m '):n+c+(/[a-z]\\.?$/i.test(c)?'\\u00a0':'')+v+({Md:'\\u00a0bn',M:'\\u00a0m',k:'k'}[u]||''));`;
const used = new Set();
const code = (js) => {
  let s = js;
  CODE.forEach(([a, b], i) => { const t = typeof a === 'string' ? s.replaceAll(a, () => b) : s.replace(a, () => b); if (t !== s) used.add(i); s = t; });
  s = s.replace(/sym:" G\$"/, 'sym:" Md $"'); // Canada, Quebec
  s = s.replace(/sym:"( (?:000 )?(?:Md |M )?)([^"]*)"/, (m, a, b) => `sym:${JSON.stringify(a + sign(b.trim()))}`);
  s = s.replace(/SYM="( (?:000 )?(?:Md |M )?)([^"]*)"/, (m, a, b) => `SYM=${JSON.stringify(a + sign(b.trim()))}`)
    .replace(/(const KM=.*),fmt=\(v,u\)=>/, (m, a) => `${EN}\n${a},fmt=(v,u)=>{const s=fmt0(v,u);return u=='e'&&un.value!='g'?EN(s):s},fmt0=(v,u)=>`);
  if (/const fmt=\(v,u\)=>/.test(s)) {
    s = s.replace(/const fmt=\(v,u\)=>/, `${EN}\nconst fmt=(v,u)=>{const s=fmt0(v,u);return u=='sal'||u=='e'&&un.value!='g'?EN(s):s},fmt0=(v,u)=>`);
  }
  return s;
};

// ---- devises.js and pdf.js in English, next to the English pages
const shared = (file, texts) => {
  let t = fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r/g, '');
  for (const [a, b] of texts) { if (!t.includes(a)) throw new Error(`${file}: text not found, see scripts.mjs: ${a}`); t = t.replaceAll(a, () => b); }
  return t;
};
const FILES = {
  'devises.js': shared('devises.js', DEVISES).replace(/"([A-Z]{3})":\["([^"]*)","([^"]*)","([^"]*)"/g, (m, c, one, many, s) => `"${c}":${JSON.stringify([UNIT[one] ?? one, currency(many) ?? lack(many), sign(s)]).slice(0, -1)}`)
    .replace('m[4] >= 0);', 'm[4] >= 0).sort((a, b) => a[1][0].localeCompare(b[1][0]));'),
  'pdf.js': shared('pdf.js', PDF),
};
const picture = path.join(ROOT, 'en/apercu.jpg'), PREVIEW = fs.existsSync(picture) ? crypto.createHash('md5').update(fs.readFileSync(picture)).digest('hex').slice(0, 8) : '0';
const SHIP = crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, 'naufrage-en.webp'))).digest('hex').slice(0, 8);
const VERSION = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, crypto.createHash('md5').update(v).digest('hex').slice(0, 8)]));

// ---- Addresses: files shared with the French pages are one level further up.
const NAV = new Set(PORTALS);
const isPage = (p) => { const d = p.replace(/^\/|\/$/g, ''); return NAV.has(d) || COUNTRIES.includes(d) || LOCAL.includes(d); };
const address = (dir, url) => {
  if (/^(https?:|#|\/|data:|mailto:|javascript:)/.test(url) || !url) return url;
  const file = decodeURI(url.split(/[?#]/)[0]), target = path.posix.normalize(path.posix.join(dir || '.', file)).replace(/^\.$|^\.\/$/, '');
  if (FILES[target]) return `${url.split('?')[0]}?v=${VERSION[target]}`;
  return isPage(target) ? url : `../${url}`;
};
const uri = (d) => (d ? `${encodeURI(d)}/` : '');
export const head = (dir) => `<link rel="alternate" hreflang="fr" href="${SITE}${uri(dir)}"><link rel="alternate" hreflang="en" href="${SITE}en/${uri(dir)}">`;
const depth = (dir) => (dir ? '../'.repeat(dir.split('/').length) : '');
const CSS = '.lg{display:inline-flex;border:1px solid var(--mut);border-radius:4px;overflow:hidden;font-size:14px;font-weight:600;line-height:1}.lt .lg a,.lg a,.lg b{display:flex;align-items:center;height:30px;padding:0 10px;line-height:1;text-decoration:none;color:inherit}.lg b{background:var(--ink);color:var(--bg)}.lg a:hover{color:var(--red)}.lg a:focus-visible{outline:3px solid var(--red);outline-offset:-3px}.lb{position:absolute;right:0;top:0;height:38px;display:flex;align-items:center;gap:18px}.lb>.lt{position:static}@media(max-width:480px){.lt,.lb{gap:9px!important}.lt .lg a,.lg a,.lg b{padding:0 7px}}';
// Pages with a chart: link back, PDF button, then the language, on one row. On a phone the row goes under the red mark and the button says « PDF ».
const ROW = '.lt #pdf,.lb #pdf{min-height:32px;height:32px;padding:0 11px;line-height:1;white-space:nowrap}.lt,.lb{gap:12px}@media(max-width:640px){.lt>a:not(.up){display:none}.lt #pdf:not([data-l]),.lb #pdf:not([data-l]){font-size:0}.lt #pdf:not([data-l]):after,.lb #pdf:not([data-l]):after{content:"PDF ↓";content:"PDF ↓" / "";font-size:13px}.lt #pdf[data-l],.lb #pdf[data-l]{font-size:11px;line-height:1.15;white-space:normal;max-width:96px;padding:0 6px}}@media(max-width:480px){header:before{margin-bottom:62px}.lt,.lb{top:28px;left:0;right:auto;max-width:100%}.lt,.lb{gap:7px!important}.lt a.up,.lb a.lt.up{flex:none;font-size:12.5px;padding:0 7px}.lt #pdf,.lb #pdf{flex:none;padding:0 8px}.lt .lg,.lb .lg{flex:none}}@media(max-width:360px){.lt a.up,.lb a.lt.up{font-size:11px;padding:0 5px;letter-spacing:-.01em}.lt,.lb{gap:5px!important}.lt #pdf,.lb #pdf{padding:0 6px}.lt .lg a,.lt .lg b,.lb .lg a,.lb .lg b{padding:0 6px;font-size:13px}}';
const button = (dir, en) => {
  const other = en ? `${depth(dir)}../${uri(dir)}` : `${depth(dir)}en/${uri(dir)}`, [on, off, lang, word] = en ? ['En', 'Fr', 'fr', 'Version française'] : ['Fr', 'En', 'en', 'English version'];
  const a = `<a href="${other}" hreflang="${lang}" lang="${lang}" title="${word}" aria-label="${word}">${off}</a>`, b = `<b aria-current="true">${on}</b>`;
  return `<!--lang--><span class="lg" role="group" aria-label="${en ? 'Language' : 'Langue'}">${en ? a + b : b + a}</span><!--/lang-->`;
};
// The style goes inside the page’s own <style>: clocks.mjs expects a single one.
const PDFBTN = /<button class="b" id="pdf"[^>]*>[^<]*<\/button>/;
const strip = (h) => h.replace(/<!--lang-->[\s\S]*?<!--\/lang-->/g, '').replace(/\/\*lang\*\/[\s\S]*?\/\*fin lang\*\//g, '').replace(/<span class="lb">(<a class="lt(?: up)?"[\s\S]*?<\/a>)<\/span>/, '$1')
  .replace(/(<p class="pays">)((?:(?!<\/p>)[\s\S])*)<\/p>/, (m, a, b) => (b.includes('id="pdf"') ? m : `${a}${b}${h.match(PDFBTN)[0]}</p>`));
const addSwitch = (h, dir, en) => {
  let s = strip(h), pdf = '';
  if (/<p class="pays">/.test(s)) s = s.replace(PDFBTN, (m) => { pdf = m; return ''; });
  s = s.replace(/<\/style>/, () => `/*lang*/${CSS}${pdf && ROW}/*fin lang*/</style>`).replace(/<\/head>/, () => `<!--lang-->${head(dir)}<!--/lang--></head>`);
  if (/<div class="lt">/.test(s)) return s.replace(/<div class="lt">/, (m) => m + button(dir, en));
  const row = button(dir, en).replace('<!--lang-->', () => `<!--lang-->${pdf}`);
  if (pdf && /<nav class="lt"[^>]*>/.test(s)) return s.replace(/(<nav class="lt"[^>]*>[\s\S]*?)<\/nav>/, (m, a) => `${a}${row}</nav>`);
  if (/<nav class="lt"[^>]*>/.test(s)) return s.replace(/<nav class="lt"[^>]*>/, (m) => m + button(dir, en));
  if (/<a class="lt(?: up)?"/.test(s)) return s.replace(/<a class="lt(?: up)?"[\s\S]*?<\/a>/, (m) => `<span class="lb">${m}${row}</span>`);
  throw new Error(`${dir}: no place for the switch`);
};

// ---- One page
const tidy = (fr, dir) => {
  let h = strip(fr);
  h = walk(h, (s, kind) => (kind === 'script' ? strings(code(s).replace(/<\/?(?:script)[^>]*>/g, (m) => m), (t) => (/\$\{|^'\+|var\(--|^&|<a |^ (Md|M|000 Md) |^Taxes, contrib|^(January|February|March|April|May|June|July|August|September|October|November|December)$|^ spend|^Taxes and contributions$/.test(t) && !/<a href/.test(t) ? t : tr(t, 'data'))) : tr(s, kind)));
  h = h.replace(/<meta name="claude:search"[^>]*>\n?/g, '').replace(/<html lang="fr"/, '<html lang="en"');
  h = h.replace(/ (src|href|data-polices)="([^"]*)"/g, (m, k, u) => ` ${k}="${address(dir, u)}"`).replace(/s\.src='([^']*)'/g, (m, u) => `s.src='${address(dir, u)}'`);
  // Letters of the political strip: left, right.
  h = h.replace(/>(G\+D|G|D)<\/button>/g, (m, l) => `>${{ G: 'L', D: 'R', 'G+D': 'L+R' }[l]}</button>`);
  h = h.replace(/<a ([^>]*)href="https:\/\/(?:www\.)?libertarien\.net\/Naufrages\//g, `<a $1href="${SITE}en/`);
  h = h.replace(/(<link rel="canonical" href="|<meta property="og:url" content=")https:\/\/www\.libertarien\.net\/Naufrages\//g, `$1${SITE}en/`);
  h = h.replace(/(<meta property="og:image" content=")[^"]*/, (m, a) => `${a}${SITE}en/apercu.jpg?v=${PREVIEW}`).replace(/(<meta property="og:image:alt" content=")[^"]*/, '$1In black and white, the title SHIPWRECKS in front of a sinking liner covered with “Quick! Vote!” posters.');
  h = h.replace(/\.\.\/naufrage\.webp\?v=\w+/, () => `../naufrage-en.webp?v=${SHIP}`);
  h = h.replace(/<\/title>/, '</title>\n<meta property="og:locale" content="en_GB">');
  return h;
};
// Tiles and lists of names, in the order of the English names.
const sortTiles = (h) => h.replace(/(<ul class="l">)([\s\S]*?)(\n?<\/ul>(?=\s*(?:<\/section>|<\/main>|<section|<\/div>)))/g, (m, a, body, z) => {
  const t = body.split(/\n(?=<li class="c")/), first = /^\s*<li class="c"/.test(t[0]) ? '' : t.shift();
  const key = (x) => x.match(/<h2><a[^>]*><span>([^<]*)/)?.[1].replace(/\u00ad/g, '') ?? '';
  return `${a}${first}${first || body[0] !== '\n' ? '' : '\n'}${t.map((x) => x.replace(/^\n|\n$/g, '')).sort((x, y) => key(x).localeCompare(key(y), 'en')).join('\n')}${z}`;
});

// Cities: the countries, in the order of their English names, in the links and on the page.
const sortCountries = (h) => {
  const by = (list, re) => { const key = (x) => x.match(re)[1].replace(/^the /i, ''); return [...list].sort((x, y) => key(x).localeCompare(key(y), 'en')); };
  h = h.replace(/(<nav class="j"[^>]*>)(.*?)(<\/nav>)/, (m, a, b, z) => a + by(b.match(/<a .*?<\/a>/g), />([^<]*)</).join('') + z);
  const all = h.match(/<section><h2 class="pg"[\s\S]*?<\/section>/g), sorted = by(all, /<span>([^<]*)</);
  let i = 0;
  return h.replace(/<section><h2 class="pg"[\s\S]*?<\/section>/g, () => sorted[i++]);
};

let written = 0;
const put = (file, text) => { if (CHECK) return; if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return; fs.mkdirSync(path.dirname(file), { recursive: true });
  // Another program (antivirus, indexer) can hold a file for a moment: try again, up to 5 seconds.
  for (let i = 0; ; i++) try { fs.writeFileSync(file, text); break; } catch (e) { if (i >= 20) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250); }
  written++; };
for (const [k, v] of Object.entries(FILES)) put(path.join(ROOT, 'en', k), v);
for (const dir of pages) {
  page = dir;
  const fr = strip(read(dir)), name = fr.match(/<title>(.+?) \d{4}[–-]\d{4} en parallèle/)?.[1] ?? '';
  self = place(name);
  let en = tidy(fr, dir);
  if (PORTALS.includes(dir)) en = sortTiles(en);
  if (dir === 'Villes') en = sortCountries(en);
  put(path.join(ROOT, 'en', dir, 'index.html'), addSwitch(en, dir, true));
  put(path.join(ROOT, dir, 'index.html'), addSwitch(fr, dir, false));
}
console.log(`${pages.length} pages, ${written} files written`);
if (!only.length) CODE.forEach(([a], i) => { if (!used.has(i)) odd.set(`code not found: ${a}`, ''); });
const show = (title, m) => { if (m.size) console.log(`\n${title}: ${m.size}\n${[...m].map(([s, p]) => `- ${s}   [${p}]`).join('\n')}`); };
show('No translation', missing);
show('To check', odd);
show('Words of the political lines left as they are', residue);
if (missing.size) process.exitCode = 1;
