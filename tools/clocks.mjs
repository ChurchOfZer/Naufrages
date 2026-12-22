// Writes the debt clock, the law clock and the link to the master page into every country page.
//
//   node tools/clocks.mjs
//
// Run it again once the CSV files in <Country>/export/ have a new year, or after a page was regenerated:
// it replaces what it wrote before. The clocks are estimates:
// - debt: last known amount, plus last year's increase spread evenly over each second;
// - laws: average of the last three known years, spread evenly over the current year.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const YEAR = 365.25 * 86400; // seconds
const TOTAL = /^Dette publique : Dette publique totale/;
const EUR = ['€', 'd’euros'];

// debt: column of the CSV, currency sign and words. laws: columns that are added up.
const PAGES = {
  Allemagne: { debt: TOTAL, cur: EUR, laws: [/^Lois fédérales/, /^Règlements fédéraux/], what: 'Lois et règlements fédéraux' },
  Argentine: {
    laws: [/^Lois nationales/, /^Décrets du pouvoir/], what: 'Lois et décrets nationaux',
    note: 'Pas de compteur pour la dette : elle n’est connue ici qu’en % du PIB et change trop brutalement avec le peso, de 155 % en 2023 à 85 % en 2024.',
  },
  Australie: { debt: TOTAL, cur: ['$', 'de dollars australiens'], laws: [/^Lois fédérales/], what: 'Lois fédérales', one: 'loi', next: 'Prochaine loi', note: 'Les règlements ne sont pas comptés, faute de chiffre annuel depuis 2016.' },
  Belgique: { debt: TOTAL, cur: EUR, laws: [/^Pages du Moniteur/], what: 'Pages du Moniteur belge', one: 'page', next: 'Prochaine page', note: 'Le compteur du Moniteur mesure un volume de pages, pas un nombre de lois.' },
  Bresil: {
    // Known only as a share of GDP: 84.001 % of 10,943.3 in 2023 and 87.284 % of 11,779.3 billion reais in 2024.
    values: [[2023, 0.84001 * 10943.3e9], [2024, 0.87284 * 11779.3e9]], cur: ['R$', 'de réaux'],
    laws: [/^Lois fédérales/, /^Textes du gouvernement/, /^Décrets fédéraux/], what: 'Lois et décrets fédéraux',
    note: 'La dette, connue en % du PIB, est convertie en réaux avec le PIB de la même année.',
  },
  Canada: { debt: TOTAL, cur: ['$', 'de dollars'], laws: [/^Lois sanctionnées/, /^Règlements enregistrés/, /^Décrets/], what: 'Lois, règlements et décrets fédéraux' },
  'Coree-du-Sud': { debt: TOTAL, cur: ['₩', 'de wons'], laws: [/^Lois : /, /^Décrets présidentiels/, /^Arrêtés/], what: 'Lois, décrets et arrêtés', note: 'Les derniers chiffres connus sont plus anciens que pour les autres pays : l’estimation est donc plus fragile.' },
  Espagne: { debt: TOTAL, cur: EUR, laws: [/^Lois de l’État/, /^Décrets royaux/], what: 'Lois et décrets royaux' },
  France: { debt: TOTAL, cur: EUR, laws: [/^Lois adoptées : Lois, hors/, /^Lois adoptées : Lois ratifiant/, /^Ordonnances/, /^Décrets publiés/, /^Arrêtés publiés/], what: 'Lois, ordonnances, décrets et arrêtés' },
  Italie: { debt: TOTAL, cur: EUR, laws: [/^Lois du Parlement/, /^Décrets à valeur de loi : Décrets-lois/, /^Décrets à valeur de loi : Décrets législatifs/, /^Décrets du président/], what: 'Lois et décrets' },
  Japon: { debt: TOTAL, cur: ['¥', 'de yens'], laws: [/^Lois de la Diète/, /^Décrets du gouvernement/], what: 'Lois et décrets' },
  'Pays-Bas': { debt: TOTAL, cur: EUR, laws: [/^Textes du Staatsblad/], what: 'Textes du Staatsblad' },
  Portugal: { debt: TOTAL, cur: EUR, note: 'Pas de compteur pour les lois, faute de décompte annuel.' },
  // The year is the start of the fiscal year: "2025" is the debt on 31 March 2026.
  Quebec: { debt: /^Dette brute/, cur: ['$', 'de dollars'], title: 'Dette du Québec', at: (y) => [`${y + 1}-04-01`, `au 31 mars ${y + 1}`], pace: 'au rythme du dernier exercice', laws: [/^Lois du Québec : Lois sanctionnées/, /^Décrets/], what: 'Lois et décrets' },
  'Royaume-Uni': { debt: TOTAL, cur: ['£', 'de livres'], laws: [/^Lois du Parlement/, /^Règlements/], what: 'Lois et règlements' },
  Suisse: { debt: TOTAL, cur: ['CHF', 'de francs'], laws: [/^Lois fédérales/, /^Ordonnances du Conseil/, /^Ordonnances des départements/], what: 'Lois et ordonnances fédérales' },
};

const NB = '\u00A0';
const fr = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

function readCsv(dir) {
  const folder = path.join(ROOT, dir, 'export');
  const text = fs.readFileSync(path.join(folder, fs.readdirSync(folder).find((f) => f.endsWith('.csv'))), 'utf8').replace(/^\uFEFF/, '');
  const rows = text.trim().split(/\r?\n/).map((l) => [...l.matchAll(/(?:^|;)(?:"((?:[^"]|"")*)"|([^;]*))/g)].map((m) => m[1] ?? m[2]));
  return (re) => {
    const found = rows[0].flatMap((h, i) => (re.test(h) ? [i] : []));
    if (found.length !== 1) throw new Error(`${dir}: ${found.length} columns match ${re}`);
    const i = found[0];
    return { head: rows[0][i], values: rows.slice(1).filter((r) => r[i]).map((r) => [+r[0], +r[i].replace(',', '.')]) };
  };
}

/** "2023 à 2025", or "2021, 2024 et 2025" when years are missing. */
const span = (years) => (years.at(-1) - years[0] === years.length - 1 ? `${years[0]} à ${years.at(-1)}` : `${years.slice(0, -1).join(', ')} et ${years.at(-1)}`);

export function clocks(dir) {
  const p = PAGES[dir], column = readCsv(dir), out = {};
  if (p.debt || p.values) {
    let values = p.values;
    if (!values) {
      const c = column(p.debt);
      const unit = /milliers de milliards/.test(c.head) ? 1e12 : /milliards|Md€|G\$/.test(c.head) ? 1e9 : 0;
      if (!unit) throw new Error(`${dir}: unknown unit in "${c.head}"`);
      values = c.values.map(([y, v]) => [y, v * unit]);
    }
    const [[y0, v0], [y1, v1]] = values.slice(-2);
    if (y1 - y0 !== 1) throw new Error(`${dir}: debt years ${y0} and ${y1} do not follow each other`);
    const [date, when] = p.at ? p.at(y1) : [`${y1 + 1}-01-01`, `fin ${y1}`];
    out.debt = { value: Math.round(v1), rate: (v1 - v0) / YEAR, date, when, year: y1 };
  }
  if (p.laws) {
    const series = p.laws.map((re) => column(re).values.slice(-3));
    const spans = series.map((s) => span(s.map((v) => v[0])));
    out.laws = { perYear: series.reduce((t, s) => t + s.reduce((a, v) => a + v[1], 0) / s.length, 0), spans, span: [...new Set(spans)] };
  }
  return out;
}

const CSS = `.ck{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 32px;margin:26px 0 28px}.ck>div{border-top:2px solid var(--ink);padding-top:10px;container-type:inline-size}
.ck p{margin:0;max-width:none;font-size:14px;color:var(--mut)}.ck .h{color:var(--ink);font-weight:600}.ck .h span{font-weight:400;color:var(--mut)}
.ck .n{font:600 clamp(22px,7.2cqi,42px)/1.25 "Source Serif 4",Georgia,serif;font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap;margin:2px 0 4px}.ck b{color:var(--ink);font-weight:600;font-variant-numeric:tabular-nums}
@media(max-width:640px){.ck{grid-template-columns:minmax(0,1fr)}}`;

// Same number for every visitor: it only depends on the time. Drawn right after the markup, so nothing jumps.
// Plain no-break spaces between the digits: the narrow ones of fr-FR are hard to see at this size.
const SCRIPT = `{const e=i=>document.getElementById(i),d=e('ck-d'),l=e('ck-l'),c=e('ck-c'),f=v=>Math.floor(v).toLocaleString('fr-FR').replace(/\\s/g,'\\u00a0'),z=v=>String(v).padStart(2,'0');
const tick=()=>{const t=Date.now();if(d)d.firstChild.data=f(+d.dataset.v+d.dataset.r*(t-Date.parse(d.dataset.t))/1e3);
if(l){const y=new Date(t).getUTCFullYear(),a=Date.UTC(y,0),b=Date.UTC(y+1,0),x=l.dataset.y*(t-a)/(b-a),s=Math.ceil((1-x%1)*(b-a)/l.dataset.y/1e3),j=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60;
l.textContent=f(x)+'\\u00a0'+l.dataset.u+(x<2?'':'s');c.textContent=(j?j+'\\u00a0j ':'')+(j||h?z(h)+'\\u00a0h ':'')+z(m)+'\\u00a0min '+z(s%60)+'\\u00a0s'}};
tick();setInterval(tick,matchMedia('(prefers-reduced-motion:reduce)').matches?1e3:100)}`;

function block(dir) {
  const p = PAGES[dir], { debt, laws } = clocks(dir), parts = [];
  if (debt) {
    const [sign, words] = p.cur, big = debt.value >= 1e15 || p.cur[0] === '₩';
    const last = big ? `${fr(debt.value / 1e12)}${NB}milliers de milliards ${words}` : `${fr(debt.value / 1e9)}${NB}milliards ${words}`;
    parts.push(`<div><p class="h">${p.title || 'Dette publique'} à cet instant <span>(estimation)</span></p>
<p class="n" id="ck-d" role="timer" data-v="${debt.value}" data-r="${debt.rate.toFixed(3)}" data-t="${debt.date}T00:00:00Z">${fr(debt.value)}<span>${NB}${sign}</span></p>
<p>+${NB}${fr(debt.rate)}${NB}${sign} par seconde, ${p.pace || `au rythme de ${debt.year}`}. Dernier chiffre connu : ${last}, ${debt.when}.</p></div>`);
  }
  if (laws) {
    const one = p.one || 'texte';
    parts.push(`<div><p class="h">${p.what} depuis le 1<sup>er</sup> janvier <span>(estimation)</span></p>
<p class="n" id="ck-l" role="timer" data-y="${laws.perYear.toFixed(3)}" data-u="${one}">${fr(laws.perYear)}${NB}${one}s par an</p>
<p>${p.next || 'Prochain texte'} dans <b id="ck-c">…</b>, au rythme moyen de ${laws.span[0]}.</p></div>`);
  }
  return `<!--clocks--><div class="ck">\n${parts.join('\n')}\n</div><script>${SCRIPT}</script><!--/clocks-->`;
}

function note(dir) {
  const p = PAGES[dir], { debt, laws } = clocks(dir), s = ['Les compteurs en haut de page sont des estimations, pas des relevés : personne ne publie ces chiffres en temps réel.'];
  if (debt) s.push(`Dette : dernier montant connu, ${debt.when}, augmenté chaque seconde ${p.pace || `au rythme de ${debt.year}`}.`);
  if (laws) {
    const other = laws.span.length > 1 ? ` (arrêtés : ${laws.spans.at(-1)})` : '';
    s.push(`${p.one === 'page' ? 'Pages' : 'Textes'} : moyenne annuelle de ${laws.span[0]}${other}, répartie également sur l’année en cours, selon les mêmes comptages que les graphiques.`);
  }
  if (p.note) s.push(p.note);
  return `<!--clocks--><li><b>Compteurs.</b> ${s.join(' ')}</li><!--/clocks-->`;
}

function once(text, from, to, where) {
  if (text.split(from).length !== 2) throw new Error(`${where}: expected exactly one "${from}"`);
  return text.replace(from, () => to);
}

export function render(dir, html) {
  // Remove what an earlier run wrote.
  let t = html.replace(/\n?<!--clocks-->[\s\S]*?<!--\/clocks-->/g, '').replace(/\/\*clocks\*\/[\s\S]*?\/\*\/clocks\*\/\n/, '');
  // Link to the master page, when a regenerated page lacks it.
  if (!t.includes('/Naufrages/">Naufrages</a>')) {
    t = once(t, '<a class="lt" href="https://libertarien.net/" target="_blank" rel="noopener">Libertarien.net</a>',
      '<nav class="lt"><a href="https://www.libertarien.net/Naufrages/">Naufrages</a><a href="https://libertarien.net/" target="_blank" rel="noopener">Libertarien.net</a></nav>', dir);
    t = once(t, 'align-items:center;font-size:14px;font-weight:600}', 'align-items:center;gap:18px;font-size:14px;font-weight:600}.lt a{line-height:38px}', dir);
  }
  t = once(t, '</style>', `/*clocks*/${CSS}/*/clocks*/\n</style>`, dir);
  t = once(t, '</h1>', `</h1>\n${block(dir)}`, dir);
  // The page says that nothing is estimated: that stays true for the charts and the table only.
  t = t.replace(/rien n’est estimé(?! dans)/, 'rien n’est estimé dans les courbes ni dans le tableau');
  const first = t.match(/<li><b>Aucune série officielle homogène[^\n]*<\/li>/);
  if (!first) throw new Error(`${dir}: first note not found`);
  return once(t, first[0], `${first[0]}\n${note(dir)}`, dir);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pages = Object.keys(PAGES).map((dir) => {
    const file = path.join(ROOT, dir, 'index.html');
    return [file, render(dir, fs.readFileSync(file, 'utf8'))];
  });
  for (const [file, html] of pages) fs.writeFileSync(file, html);
  console.log(`${pages.length} pages written`);
}
