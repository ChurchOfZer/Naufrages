// Writes index.html, the page that links to every country page: maps, then one tile per page with its curve and debt clock.
//
//   node tools/clocks.mjs && node tools/master.mjs
//
// The buttons above the tiles sort them; the menu converts the debt clocks (devises.js); pdf.js makes the PDF files.
// Everything is read from the country pages: headline, comparison chart (export/site-svg/comparaison.svg) and CSV.
// tools/map.json holds the outlines of the two maps, drawn from Natural Earth (public domain).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGES, clocks } from './clocks.mjs';
import { BUTTON_CSS, CODE, DAY, RATE, VERSION, flag, pdfButton } from './currency.mjs';
import { CROWNED, NOT_RATED, SOURCE, YEAR as REGIME_YEAR, crown, regime } from './regimes.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAP = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/map.json'), 'utf8'));
const NB = '\u00A0';

// First curve of each tile: the series named in the headline of the page.
const SERIES = {
  dette: { colour: '#257de0', name: 'Dette publique', label: /^Dette (publique|du Québec|totale)/ },
  impots: { colour: '#f2a600', name: 'Impôts et cotisations', label: /^Impôts/ },
  depenses: { colour: '#ee7fac', name: 'Dépenses publiques', label: /^Dépenses publiques/ },
};
const PIB = '#7a868d';
const NO_CLOCK = { Argentine: 'monnaie trop instable', Zimbabwe: 'monnaie trop instable', Venezuela: 'dette non publiée depuis 2015', Yemen: 'dette non publiée depuis 2015', Monaco: 'l’État n’a pas de dette' };

const num = (s) => parseFloat(s.replace(',', '.'));

function country(dir) {
  const html = fs.readFileSync(path.join(ROOT, dir, 'index.html'), 'utf8');
  const name = html.match(/<title>(.+?) 1974/)[1];
  const headline = html.match(/<h1>(.+?)<\/h1>/)[1];
  const since = +headline.match(/(?:Depuis|De) (\d{4})/)[1];
  const key = /impôts/.test(headline) ? 'impots' : /dépenses publiques/.test(headline) ? 'depenses' : 'dette';
  const svg = fs.readFileSync(path.join(ROOT, dir, 'export/site-svg/comparaison.svg'), 'utf8').replace(/&#160;/g, ' ');

  // Vertical scale: the gridlines carry "× 1", "× 2"... as labels, each doubling is the same height.
  const grid = [...svg.matchAll(/<line x1="138" [^>]*y1="([\d.]+)"[^>]*><\/line><text[^>]*text-anchor="end">× ([\d,]+)<\/text>/g)].map((m) => [num(m[2]), +m[1]]);
  const y1 = grid.find((g) => g[0] === 1)[1];
  const other = grid.find((g) => g[0] !== 1);
  const perDoubling = (y1 - other[1]) / Math.log2(other[0]);
  // Horizontal scale: from the year labels.
  const years = [...svg.matchAll(/<text x="([\d.]+)" [^>]*text-anchor="middle">(\d{4})<\/text>/g)].map((m) => [+m[2], +m[1]]);
  const [a, b] = [years[0], years.at(-1)];
  const perYear = (b[1] - a[1]) / (b[0] - a[0]);

  const curve = (colour) => svg.match(new RegExp(`<path fill="none" stroke="${colour}"[^>]* d="M([^"]+)"`))[1].split('L')
    .map((p) => p.trim().split(' ').map(Number))
    .map(([x, y]) => [a[0] + (x - a[1]) / perYear, 2 ** ((y1 - y) / perDoubling)]);
  const labels = [...svg.matchAll(/text-anchor="start">([^<]*?) × ([\d,]+)([^<]*)<\/text>/g)].map((m) => [m[1], m[2], m[3].trim()]);
  const label = (re) => labels.find((l) => re.test(l[0]) && !/multipli|divis/.test(l[0]));
  // The chart must be the one of this page: its last values are those of the headline ("multipliée par 4,1, l’économie par 3,7").
  const told = [...headline.matchAll(/par (?:près de )?([\d,]+)/g)].map((q) => Math.abs(Math.log(num(q[1]))));
  for (const [, v] of [label(SERIES[key].label), label(/^PIB/)]) if (!told.some((t) => Math.abs(t - Math.abs(Math.log(num(v)))) < 0.12)) throw new Error(`${dir}: "${headline}" but the chart says × ${v}`);
  return { dir, name, since, key, main: curve(SERIES[key].colour), pib: curve(PIB), mainLabel: label(SERIES[key].label), pibLabel: label(/^PIB/), ...clocks(dir) };
}

const list = Object.keys(PAGES).map(country).sort((p, q) => p.name.localeCompare(q.name, 'fr'));
for (const c of list) if (!c.debt && !NO_CLOCK[c.dir]) throw new Error(`${c.dir}: no debt clock and no reason given`);

// Tiles
const all = list.flatMap((c) => [...c.main, ...c.pib].map((p) => p[1]));
// A few curves plunge far below the others: they leave the frame, and the note above the tiles says so.
const FLOOR = 0.22;
const below = list.filter((c) => [...c.main, ...c.pib].some((p) => p[1] < FLOOR)).map((c) => c.name);
const lo = Math.log2(Math.max(FLOOR, Math.min(...all))), hi = Math.log2(Math.max(...all)) + 0.15;
const W = 510, H = 150;
const x = (year) => ((year - 1974) / 51 * W).toFixed(1);
const y = (v) => (H - (Math.log2(v) - lo) / (hi - lo) * H).toFixed(1);
const line = (pts) => 'M' + pts.map(([t, v]) => `${x(t)} ${y(v)}`).join('L');
const ticks = [];
for (let e = Math.ceil(lo); e <= hi; e++) if (e) ticks.push(`M0 ${y(2 ** e)}H${W}`);
const fr = (v) => v.toLocaleString('fr-FR').replace(/\s/g, NB);

const clock = (c) => {
  if (!c.debt) return `<p class="d">Pas de compteur de dette : ${NO_CLOCK[c.dir]}</p>`;
  const sign = PAGES[c.dir].cur[0], long = `${fr(c.debt.value)} ${sign}`.length > 26;
  return `<p class="d">Dette publique à cet instant <b${long ? ' class="l"' : ''} data-c="${CODE[c.dir]}" data-v="${c.debt.value}" data-r="${c.debt.rate.toFixed(3)}" data-t="${c.debt.date}T00:00:00Z">${fr(c.debt.value)}<span>${NB}${sign}</span></b></p>`;
};
// What the tiles are sorted by: debt in dollars on the day of the exchange rates, ratio and inflation. A figure from before 2020 does not count.
const pct = (v) => `${v.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace(/\s/g, NB)}${NB}%`;
const keys = (c) => {
  const ratio = c.ratio?.at(-1), day = Date.parse(`${VERSION}T12:00:00Z`);
  const usd = c.debt && (c.debt.value + c.debt.rate * (day - Date.parse(`${c.debt.date}T00:00:00Z`)) / 1e3) / RATE(CODE[c.dir]);
  return [['d', usd && Math.round(usd / 1e6)], ['q', ratio?.[0] >= 2020 ? ratio[1].toFixed(2) : null], ['i', c.inflation[1].toFixed(2)]].filter((k) => k[1] != null).map(([k, v]) => ` data-${k}="${v}"`).join('');
};
const facts = (c) => {
  const ratio = c.ratio?.at(-1);
  return `<li class="q"><i></i><span>Dette / PIB${ratio && ratio[0] !== 2025 ? ` (${ratio[0]})` : ''}</span><b>${ratio ? pct(ratio[1]) : 'pas de dette'}</b></li><li class="f"><i></i><span>Inflation ${c.inflation[0]}${c.dir === 'Monaco' ? ' (France)' : ''}</span><b>${pct(c.inflation[1])}</b></li>`;
};
// Long names may be cut here when a tile is narrow.
const HYPHENS = ['Bangla|desh', 'Biélo|russie', 'Herzé|govine', 'Indo|nésie', 'Kazakh|stan', 'Liechten|stein', 'Luxem|bourg', 'Mada|gascar', 'Monté|négro', 'Philip|pines', 'Thaï|lande', 'Zim|babwe'];
const cell = (c) => {
  const until = c.mainLabel[2]; // "(2024)" when the series stops early
  return `<li class="c"${keys(c)}><h2><a href="${c.dir}/">${flag(c.dir, 18, '')}<span>${HYPHENS.reduce((n, h) => n.replace(h.replace('|', ''), h.replace('|', '&shy;')), c.name)}</span>${regime(c.dir) ? crown(18, `Pas une démocratie : ${regime(c.dir)}`) : ''}</a></h2><span class="y">depuis ${c.since}</span>
<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><use href="#gr"/><path class="pib" d="${line(c.pib)}"/><path class="${c.key}" d="${line(c.main)}"/></svg>
<ul class="k"><li><i class="${c.key}"></i><span>${SERIES[c.key].name}${until ? ` ${until}` : ''}</span><b>×${NB}${c.mainLabel[1]}</b></li><li><i class="pib"></i><span>Économie (PIB)</span><b>×${NB}${c.pibLabel[1]}</b></li>${facts(c)}</ul>
${clock(c)}</li>`;
};

// Maps. Small countries get a dot, or a larger invisible area to aim at.
const DOTS = { world: { 'Iles-Caimans': 3.2, Liechtenstein: 1.9, Monaco: 1.9, Andorre: 1.9 }, europe: { Liechtenstein: 4.5, Monaco: 4, Andorre: 4 } };
const AIM = { world: { 'Iles-Caimans': 9, Koweit: 8, Taiwan: 9, 'Costa-Rica': 7, Georgie: 7, 'Emirats-arabes-unis': 7, Qatar: 6, Liban: 6, Rwanda: 6 }, europe: { Luxembourg: 9, Liechtenstein: 8, Monaco: 8, Andorre: 8 } };
const names = Object.fromEntries(list.map((c) => [c.dir, c.name]));
function map(kind, title) {
  const m = MAP[kind], on = Object.keys(names).filter((d) => m.c[d] || DOTS[kind][d]);
  // Québec lies on top of Canada; the countries with a dot come last, on top of their neighbours.
  const rank = (d) => (DOTS[kind][d] || AIM[kind][d] ? 2 : d === 'Quebec' ? 1 : 0);
  const circle = (d, r, cls) => (r ? `<circle${cls} cx="${m.cen[d][0]}" cy="${m.cen[d][1]}" r="${r}"/>` : '');
  const link = (d) => `<a href="${d}/" tabindex="-1" data-n="${names[d]}">${DOTS[kind][d] ? circle(d, DOTS[kind][d], '') : `<path d="${m.c[d]}"/>`}${circle(d, AIM[kind][d], ' class="h"')}</a>`;
  return `<svg class="${kind}" viewBox="0 0 ${m.w} ${m.h}" aria-label="${title}"><path class="r" d="${m.rest}"/>${on.sort((p, q) => rank(p) - rank(q)).map(link).join('\n')}</svg>`;
}
const missing = Object.keys(names).filter((d) => !MAP.world.c[d] && !DOTS.world[d]);
if (missing.length) throw new Error(`Not on the world map: ${missing}`);

const count = list.length - 1; // without Québec
const listed = (dirs) => dirs.map((d) => names[d]).sort((p, q) => p.localeCompare(q, 'fr')).join(', ').replace(/, ([^,]+)$/, ' et $1');
const noDebt = listed(list.filter((c) => !c.debt).map((c) => c.dir)), noRatio = listed(list.filter((c) => !(c.ratio?.at(-1)[0] >= 2020)).map((c) => c.dir));
const WORDS = { 52: 'Cinquante-deux', 55: 'Cinquante-cinq', 96: 'Quatre-vingt-seize' };
const some = WORDS[count] || String(count);
const description = `Dette publique, impôts, dépenses de l’État, agents publics, normes et inflation de ${some.toLowerCase()} pays et du Québec, année par année, de 1974 à 2025.`;
const html = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>NAUFRAGES : ${some.toLowerCase()} pays et le Québec, 1974–2025</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:title" content="NAUFRAGES : la magie de la démocratie">
<meta property="og:description" content="${description}">
<meta property="og:url" content="https://www.libertarien.net/Naufrages/">
<link rel="canonical" href="https://www.libertarien.net/Naufrages/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Source+Serif+4:wght@600&display=swap">
<style>
/* Same colours, fonts and red block as the country pages. */
:root{color-scheme:light dark;--bg:light-dark(#fff,#10191e);--ink:light-dark(#121212,#eef2f4);--mut:light-dark(#55626a,#a3b1b9);--grid:light-dark(#dfe6ea,#26343c);--red:light-dark(#e3120b,#ff5a4f);
--dette:light-dark(#257de0,#338ced);--impots:light-dark(#f2a600,#d28e05);--depenses:light-dark(#ee7fac,#e24d8b);--pib:light-dark(#7a868d,#8b9aa3)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:0 20px 56px}
header{position:relative}
header:before{content:"";display:block;width:56px;height:16px;background:var(--red);margin-bottom:22px}
a{color:inherit;text-underline-offset:3px}
.lt{position:absolute;right:0;top:0;height:38px;display:flex;align-items:center;font-size:14px;font-weight:600}
h1,h2{font-family:"Source Serif 4",Georgia,serif;font-weight:600;margin:0}
h1{font-size:clamp(46px,8vw,92px);line-height:1}
header .s{font:600 clamp(21px,2.7vw,30px)/1.2 "Source Serif 4",Georgia,serif;color:var(--red);margin-top:8px}
header p{max-width:62ch;margin:18px 0 0;font-size:18px;text-wrap:pretty}
.m{display:grid;grid-template-columns:minmax(0,1.72fr) minmax(0,1fr);gap:28px;align-items:center;margin:26px 0 0;position:relative}
.m svg{display:block;width:100%;height:auto;stroke:var(--bg);stroke-linejoin:round}
.world{stroke-width:.7}.europe{stroke-width:.9}
.m .r{fill:var(--grid)}.m a{fill:var(--mut);cursor:pointer;-webkit-tap-highlight-color:transparent}.m .h{fill:transparent;stroke:none}
.m a:hover,.m a.on{fill:var(--red)}
.tip{position:absolute;left:0;top:0;pointer-events:none;background:var(--ink);color:var(--bg);font-size:14px;font-weight:600;line-height:1;padding:7px 9px;white-space:nowrap;visibility:hidden}
.n{font-size:14px;color:var(--mut);max-width:88ch;margin:26px 0 0;text-wrap:pretty}
.v{margin:22px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:14px;color:var(--mut)}.v label{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;color:var(--ink);font-weight:600}
${BUTTON_CSS}
.t{margin:22px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;font-size:14px;font-weight:600}.t div{display:flex;flex-wrap:wrap}.t div .b{margin:0 -1px -1px 0;border-radius:0}.t div .b[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}.t>.b{margin-left:auto}
.e{margin:8px 0 0;font-size:14px;color:var(--mut);max-width:88ch;text-wrap:pretty}.e:empty{display:none}
select{font:16px Inter,sans-serif;min-height:44px;padding:0 10px;max-width:100%;background:var(--bg);color:var(--ink);border:1px solid var(--mut);border-radius:4px}
.l{list-style:none;margin:26px 0 0;padding:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0 28px}
.c{position:relative;border-top:2px solid var(--ink);padding-top:10px;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:subgrid;grid-row:span 4;align-items:baseline;gap:0 10px;margin-bottom:34px}
h2{font-size:20px;line-height:1.2}
h2 a{text-decoration:none;display:flex;gap:7px}h2 .cr{flex:none;margin-top:4px}.n .cr{vertical-align:-2px;margin-right:2px}.l.s{counter-reset:r}.l.s .c:not(.x){counter-increment:r}.l.s .c:not(.x) h2 a>span:before{content:counter(r)".\\00a0"}h2 img{flex:none;margin-top:3px;box-shadow:0 0 0 1px var(--grid)}
h2 a:after{content:"";position:absolute;inset:0}
.y{font-size:13px;color:var(--mut)}
.c>svg{grid-column:1/-1;display:block;width:100%;height:150px;margin:10px 0 8px}
.c>svg{overflow:hidden}.c>svg path,#gr path{fill:none;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.g{stroke:var(--grid)}.o{stroke:var(--mut)}
path.pib{stroke:var(--pib);stroke-width:2.2}path.dette{stroke:var(--dette);stroke-width:3}path.impots{stroke:var(--impots);stroke-width:3}path.depenses{stroke:var(--depenses);stroke-width:3}
.k{grid-column:1/-1;list-style:none;margin:0;padding:0;font-size:14px}
.k li{display:grid;grid-template-columns:16px minmax(0,1fr) auto;gap:8px;align-items:center;padding:2px 0}
.k i{height:3px;border-radius:2px}i.dette{background:var(--dette)}i.impots{background:var(--impots)}i.depenses{background:var(--depenses)}i.pib{background:var(--pib)}
.k .q{margin-top:5px;padding-top:7px;border-top:1px solid var(--grid)}.l[data-s=q] .q,.l[data-s=i] .f{color:var(--ink);font-weight:600}
.k b,.d b{font-variant-numeric:tabular-nums}
.d{container-type:inline-size;grid-column:1/-1;margin:8px 0 0;padding-top:7px;border-top:1px solid var(--grid);font-size:13px;color:var(--mut)}
.d b{display:block;font:600 clamp(15px,7.1cqi,21px)/1.3 "Source Serif 4",Georgia,serif;font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}.d .l{all:unset;display:block;font:600 clamp(13px,5.9cqi,18px)/1.5 "Source Serif 4",Georgia,serif;font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}
.c:hover{border-top-color:var(--red)}.c:hover h2 a{text-decoration:underline;text-decoration-color:var(--red);text-decoration-thickness:2px}
a:focus-visible{outline:none}.lt:focus-visible,select:focus-visible,h2 a:focus-visible:after{outline:3px solid var(--red);outline-offset:4px}
@media(max-width:1140px){.l{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:860px){.m{grid-template-columns:minmax(0,1fr);gap:22px}.europe{max-width:560px}}
@media(max-width:860px){.l{grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}}
@media(max-width:600px){.t>.b{margin-left:0}.l{grid-template-columns:minmax(0,1fr)}.y{grid-column:1/-1}.c{grid-template-rows:auto}.c>svg{height:130px}header p{font-size:17px}.world{stroke-width:.9}}
</style></head><body><main>
<header><a class="lt" href="https://www.libertarien.net/">Libertarien.net</a><h1>NAUFRAGES</h1>
<p class="s">La magie de la démocratie</p>
<p>${some} pays et le Québec, de 1974 à 2025 : dette publique, impôts, dépenses de l’État, agents publics, normes et inflation. Choisissez un pays sur la carte ou dans la liste.</p></header>
<div class="m">${map('world', 'Carte du monde. Les mêmes liens sont dans la liste qui suit.')}
${map('europe', 'Carte de l’Europe. Les mêmes liens sont dans la liste qui suit.')}<span class="tip" aria-hidden="true"></span></div>
<p class="n">Chaque courbe part de 1 l’année indiquée, hors inflation. L’échelle est la même pour tous : chaque ligne horizontale marque un doublement. ${below.length ? `Quelques courbes sortent du cadre par le bas : ${below.join(', ')}. ` : ''}La définition de la dette varie d’un pays à l’autre. Les compteurs sont des estimations : le dernier montant connu, prolongé au rythme de la dernière année.</p>
<p class="n">${crown(18)} La couronne signale les ${CROWNED.length} pays qui ne sont pas des démocraties en ${REGIME_YEAR} selon l’institut suédois V-Dem (<a href="${SOURCE}">Our World in Data</a>) : soit le pouvoir n’y est pas soumis à des élections pluralistes, soit le vote y a lieu sans concurrence libre et équitable. ${listed(NOT_RATED)} ne sont pas classés.</p>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><g id="gr"><path class="g" d="${ticks.join('')}"/><path class="o" d="M0 ${y(1)}H${W}"/></g></defs></svg>
<div class="t"><span id="tr">Trier par</span><div role="group" aria-labelledby="tr">${[['', 'Nom'], ['d', 'Dette'], ['q', 'Dette / PIB'], ['i', 'Inflation']].map(([k, w]) => `<button class="b" type="button" data-k="${k}" aria-pressed="${!k}">${w}</button>`).join('')}</div><button class="b" id="pdf" type="button">Tout télécharger en PDF (ZIP)</button></div>
<p class="e" id="so" role="status"></p>
<p class="v"><label for="dv">Compteurs de dette en <select id="dv"><option value="">monnaie nationale</option></select></label><span id="dx"></span></p>
<ul class="l">
${list.map(cell).join('\n')}
</ul>
</main><script>
// Debt clocks: same number for every visitor, it only depends on the time.
{const q=[...document.querySelectorAll('.d b')].map(b=>[b.firstChild,+b.dataset.v,+b.dataset.r,Date.parse(b.dataset.t),b]),f=new Intl.NumberFormat('fr-FR');
const tick=()=>{const t=Date.now();for(const[n,v,r,d,b]of q){const s=f.format(Math.floor((v+r*(t-d)/1e3)*(b.dataset.k||1))).replace(/\\s/g,'\\u00a0');if(n.data!==s)n.data=s}};
tick();window.tick=tick;setInterval(tick,matchMedia('(prefers-reduced-motion:reduce)').matches?1e3:100)}
// Sorting: largest first, tiles without the figure last.
{const u=document.querySelector('.l'),li=[...u.children],bs=document.querySelectorAll('[data-k]'),say={d:'Dettes converties au cours du ${DAY}. Sans compteur, donc en fin de liste : ${noDebt}.',q:'De la dette la plus lourde à la plus légère, par rapport au PIB. Sans chiffre récent, donc en fin de liste : ${noRatio}.',i:'Hausse des prix en ${Math.max(...list.map((c) => c.inflation[0]))}, dernière année complète, de la plus forte à la plus faible.'};
for(const b of bs)b.onclick=()=>{const k=b.dataset.k,v=e=>e.dataset[k]==null?-1/0:+e.dataset[k];for(const o of bs)o.setAttribute('aria-pressed',o===b);
u.className=k?'l s':'l';u.dataset.s=k;for(const e of li)e.classList.toggle('x',!!k&&e.dataset[k]==null);
u.append(...(k?[...li].sort((p,q)=>v(q)-v(p)||0):li));document.getElementById('so').textContent=say[k]||''}}
// Name of the country under the pointer.
{const m=document.querySelector('.m'),tip=m.querySelector('.tip');let on;
const off=()=>{on?.classList.remove('on');on=null;tip.style.visibility='hidden'};
m.addEventListener('pointermove',e=>{const a=e.target.closest('a');if(a!==on){off();if(a){on=a;a.classList.add('on');tip.textContent=a.dataset.n}}if(!a)return;
const r=m.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,w=tip.offsetWidth;tip.style.transform=\`translate(\${Math.max(0,Math.min(r.width-w,x-w/2))}px,\${y<44?y+22:y-40}px)\`;tip.style.visibility='visible'});
m.addEventListener('pointerleave',off)}
</script><script src="devises.js?v=${VERSION}" defer></script><script>${pdfButton('')}</script></body></html>
`;
fs.writeFileSync(path.join(ROOT, 'index.html'), html);
console.log(`index.html: ${list.length} pages, ${html.length} characters, curves from ${Math.min(...all).toFixed(2)} to ${Math.max(...all).toFixed(1)}`);
if (process.argv.includes('--list')) for (const c of list) console.log(c.name, c.key, c.since, c.mainLabel.join(' '), '| PIB', c.pibLabel[1], '| fin', c.main.at(-1)[0].toFixed(1), c.main.at(-1)[1].toFixed(2), c.pib.at(-1)[1].toFixed(2));
