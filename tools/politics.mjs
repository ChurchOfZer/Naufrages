// Reads politics.txt and draws the three political timelines (government, chamber, senate) at the top of the country
// pages, and the thin government strip of the master page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'politics.txt');
export const NAMES = { G: 'gauche', C: 'centre', D: 'droite', M: 'gauche et droite ensemble', N: 'sans parti (armée, monarchie, techniciens, parti unique)', P: 'aucune majorité', '-': 'pas de chambre', '?': 'non trouvé' };
const START = 1974, END = 2027;

/** { page: { gouvernement: [[from, to, code, label]…], chambre, senat } } */
export const POLITICS = {};
let page;
for (const [i, raw] of fs.readFileSync(FILE, 'utf8').split(/\r?\n/).entries()) {
  const line = raw.trim(), where = `politics.txt:${i + 1}`;
  if (!line || line.startsWith('#')) continue;
  const head = line.match(/^\[(.+)\]$/);
  if (head) { page = POLITICS[head[1]] = {}; continue; }
  const [, key, rest] = line.match(/^(gouvernement|chambre|senat):\s*(.*)$/) ?? [];
  if (!page || !key) throw new Error(`${where}: unreadable line`);
  const items = rest.split(';').map((s) => s.trim()).filter(Boolean).map((s) => {
    const m = s.match(/^(\d{4}(?:\.\d+)?)\s+([GCDMNP?-])(?:\s+(.*))?$/);
    if (!m) throw new Error(`${where}: "${s}"`);
    return [+m[1], m[2], m[3] ?? ''];
  });
  items.forEach((x, k) => { if (k && x[0] < items[k - 1][0]) throw new Error(`${where}: ${x[0]} comes after ${items[k - 1][0]}`); });
  page[key] = items.map(([from, code, label], k) => [Math.max(from, START), items[k + 1]?.[0] ?? END, code, label]).filter(([a, b]) => b > a);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const MONTHS = ['janv.', 'févr.', 'mars', 'avril', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const when = (t) => { const y = Math.floor(t + 1e-6), m = Math.min(11, Math.floor((t - y) * 12 + 1e-6)); return m || t % 1 > 0.01 ? `${MONTHS[m]} ${y}` : `${y}`; };
/** Neighbouring periods of the same colour, joined. */
const joined = (list) => list.reduce((out, [a, b, c]) => { const last = out.at(-1); if (last && last[2] === c && Math.abs(last[1] - a) < 0.01) last[1] = b; else out.push([a, b, c]); return out; }, []);

// Colours: warm for the left, blue for the right, as is usual in Europe. The letter in the block and the text say it too.
export const COLOURS = `--pg:light-dark(#d43d51,#e0566a);--pc:light-dark(#e0a100,#c98f00);--pd:light-dark(#1f6fd6,#4d8fe8);--pn:light-dark(#8b8b86,#85857f);--pp:light-dark(#c9c8c2,#4b4b48);--tg:light-dark(#c42f44,#f07a89);--tc:light-dark(#8a6100,#e0a52a);--td:light-dark(#1a62c0,#6ba4f5);--tn:light-dark(#666661,#a8a8a2)`;
// The words themselves: the same hues, darker or lighter so that they can be read as text.
export const TONE_CSS = `.to{font-style:normal;font-weight:600}.to-g{color:var(--tg)}.to-c{color:var(--tc)}.to-d{color:var(--td)}.to-n{color:var(--tn)}`;
// Also runs in the page, on the text of the period under the pointer: no reference to anything outside. Only where the text states the side, not in names of parties.
const tone = (s) => s.replace(/(^| : |, )(gauche et droite ensemble|gauche|droite|centre|sans parti)(?=$|[ ,.(])/gi, (m, a, w) => a + w.replace(/gauche|droite|centre|sans parti/gi, (x) => `<em class="to to-${{ s: 'n' }[x[0].toLowerCase()] || x[0].toLowerCase()}">${x}</em>`));
const CLASS = { G: 'pg', C: 'pc', D: 'pd', M: 'pm', N: 'pn', P: 'pp', '-': 'p0', '?': 'pq' };
export const CSS = `:root{${COLOURS}}${TONE_CSS}.po{margin:22px 0 4px}.po h2{margin:0 0 6px}.po .r{display:grid;grid-template-columns:112px 1fr;gap:0 10px;align-items:center;margin:5px 0;font-size:14px}.po .r>span{color:var(--mut)}.po .l{position:relative;height:22px;background:none}.po .l button{position:absolute;top:0;height:100%;padding:0;border:0;border-right:2px solid var(--bg);border-radius:0;min-width:1px;cursor:pointer;font:600 11px/22px Inter,sans-serif;color:#fff;overflow:hidden}.po .l button:hover,.po .l button:focus-visible,.po .l button.on{outline:2px solid var(--ink);outline-offset:0;z-index:1}.pg{background:var(--pg)}.pc{background:var(--pc)}.po .l .pc{color:#1b1b1a}.pd{background:var(--pd)}.pm{background:linear-gradient(var(--pg) 50%,var(--pd) 50%)}.pn{background:var(--pn)}.pp{background:var(--pp)}.po .l .pp{color:var(--ink)}.p0{background:none;box-shadow:inset 0 0 0 1px var(--grid)}.pq{background:repeating-linear-gradient(45deg,var(--grid) 0 3px,transparent 3px 6px)}.po .l .p0,.po .l .pq{color:var(--mut)}.po .a{position:relative;height:18px;font-size:12px;color:var(--mut)}.po .a i{position:absolute;font-style:normal;transform:translateX(-50%)}.po .t{min-height:3em;margin:2px 0 0;font-size:15px}.po ul{display:flex;flex-wrap:wrap;gap:2px 16px;list-style:none;margin:4px 0 0;padding:0;font-size:13px;color:var(--mut)}.po li{margin:0}.po li i{display:inline-block;width:12px;height:12px;margin-right:6px;vertical-align:-1px}@media(max-width:560px){.po .r{grid-template-columns:1fr}.po .r>span{line-height:1.2}}`;
const ROWS = [['gouvernement', 'Gouvernement'], ['chambre', 'Chambre'], ['senat', 'Sénat']];
const pct = (v) => `${+(v * 100).toFixed(3)}%`;

/** The three lines at the top of a country page. */
export function timeline(dir) {
  const p = POLITICS[dir];
  if (!p?.gouvernement) throw new Error(`${dir}: missing in politics.txt`);
  const used = new Set(), x = (t) => (t - START) / (END - START);
  const rows = ROWS.map(([key, name]) => {
    const list = p[key] ?? [];
    if (key === 'senat' && (!list.length || list.every((e) => e[2] === '-'))) return '';
    return `<div class="r"><span>${name}</span><div class="l">${list.map(([a, b, c, label]) => {
      used.add(c);
      const w = x(b) - x(a), text = `${name}, ${when(a)} – ${b === END ? 'aujourd’hui' : when(b)} : ${label ? `${label.replace(/^./, (s) => (/^(droite|gauche|centre)\b/.test(label) ? s.toUpperCase() : s))}${c === 'P' || /^(droite|gauche|centre)\b/i.test(label) ? '' : `, ${NAMES[c]}`}` : NAMES[c]}`;
      return `<button type="button" class="${CLASS[c]}" style="left:${pct(x(a))};width:${pct(w)}" aria-label="${esc(text)}"${w > 0.035 && 'GCDM'.includes(c) ? `>${{ G: 'G', C: 'C', D: 'D', M: 'G+D' }[c]}` : '>'}</button>`;
    }).join('')}</div></div>`;
  }).join('');
  const now = p.gouvernement.at(-1), none = !(p.senat ?? []).some((e) => e[2] !== '-');
  return `<section class="po" id="po"><h2>Couleur politique depuis 1974</h2>${rows}<div class="r" aria-hidden="true"><span></span><div class="a">${[1980, 1990, 2000, 2010, 2020].map((y) => `<i style="left:${pct(x(y))}">${y}</i>`).join('')}</div></div><p class="t" id="po-t" aria-live="polite">${tone(`Gouvernement actuel : ${esc(now[3] || NAMES[now[2]])}${now[3] ? `, ${NAMES[now[2]]}` : ''}`)}, depuis ${when(now[0])}.${none ? ' Ce pays n’a pas eu de sénat sur la période.' : ''}</p><ul>${'GCDMNP-?'.split('').filter((c) => used.has(c)).map((c) => `<li><i class="${CLASS[c]}"></i><span>${tone(NAMES[c])}</span></li>`).join('')}</ul></section>`;
}
export const SCRIPT = `{const tone=${tone};const s=document.getElementById('po'),t=document.getElementById('po-t'),f=e=>{const b=e.target.closest('button');if(!b)return;s.querySelector('.on')?.classList.remove('on');b.classList.add('on');t.textContent=b.getAttribute('aria-label');t.innerHTML=tone(t.innerHTML)};for(const k of['pointerover','focusin','click'])s.addEventListener(k,f)}`;
export const NOTE = '<b>Couleur politique</b> : parti du chef du gouvernement, ou du chef de l’État là où il dirige le gouvernement ; pour les chambres, le bloc majoritaire. Le classement gauche-droite vient de ParlGov et de V-Party (V-Dem, CC BY-SA), sinon de l’usage courant ; les années récentes sont classées à la main. Il simplifie : un même mot ne recouvre pas les mêmes politiques d’un pays ou d’une décennie à l’autre. La ligne au bas de chaque graphique reprend celle du gouvernement. Une proximité dans le temps avec une courbe ne prouve pas une cause.';

/** SVG rectangles of the government colours, for the small charts of the master page. x(year) gives the position of a 1 January. */
export const strip = (dir, x, y, height, last = 2026) => joined(POLITICS[dir].gouvernement).map(([a, b, c]) => [a, Math.min(b, last), c]).filter(([a, b]) => b > a)
  .flatMap(([a, b, c]) => (c === 'M' ? [[a, b, 'G', y, height / 2], [a, b, 'D', y + height / 2, height / 2]] : [[a, b, c, y, height]]))
  .map(([a, b, c, y, height]) => `<rect class="f${CLASS[c]}" x="${+x(a).toFixed(1)}" y="${y}" width="${+(x(b) - x(a)).toFixed(1)}" height="${height}"/>`).join('');
export const STRIP_CSS = `.fpg{fill:var(--pg)}.fpc{fill:var(--pc)}.fpd{fill:var(--pd)}.fpn{fill:var(--pn)}`;
/** For the charts of a country page: a script that draws the line of governments below the curves. x(year) gives the position of a 1 January. */
export const chartStrip = (dir) => {
  // The colours are written in full: the page to embed elsewhere does not have the variables.
  const tones = Object.fromEntries([...COLOURS.matchAll(/--p([gcdn]):(light-dark\([^)]*\))/g)].map((m) => [m[1].toUpperCase(), m[2]]));
  const list = POLITICS[dir].gouvernement.filter((e) => 'GCDMN'.includes(e[2])).map(([a, b, c, label]) => [a, b, c, `Gouvernement, ${when(a)} – ${b === END ? 'aujourd’hui' : when(b)} : ${label ? `${label}, ` : ''}${c === 'N' ? 'sans parti' : NAMES[c]}`]);
  return `const GOV=${JSON.stringify(list).replace(/</g, '\\u003c')},GT=${JSON.stringify(tones)},gov=(x,y,p=1974,q=2026)=>GOV.map(([a,b,c,l])=>{a=Math.max(a,p);b=Math.min(b,q);if(b<=a)return'';const r=(k,t,h)=>'<rect class="gv" x="'+x(a).toFixed(1)+'" y="'+t+'" width="'+(x(b)-x(a)).toFixed(1)+'" height="'+h+'" fill="'+GT[k]+'"><title>'+l.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</title></rect>';return c=='M'?r('G',y,2.5)+r('D',y+2.5,2.5):r(c,y,5)}).join('');`;
};
/** Years in power since 1974, by code. */
export const years = (dir) => {
  const sum = { G: 0, D: 0 };
  for (const [a, b, c] of POLITICS[dir].gouvernement) sum[c] = (sum[c] ?? 0) + Math.min(b, 2026.98) - a;
  return Object.fromEntries(Object.entries(sum).map(([c, v]) => [c, Math.round(v)]));
};
/** "gauche 24 ans, droite 27 ans", each side in its colour */
export const share = (dir) => {
  const sum = {};
  for (const [a, b, c] of POLITICS[dir].gouvernement) sum[c] = (sum[c] ?? 0) + Math.min(b, 2026.98) - a;
  return Object.entries(sum).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).map(([c, v]) => `${tone({ N: 'sans parti', '?': 'non trouvé' }[c] ?? NAMES[c])} ${Math.round(v)}\u00a0ans`).join(", ").replace(/\b1\u00a0ans/g, "1\u00a0an");
};
