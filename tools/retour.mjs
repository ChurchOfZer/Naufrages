// Puts the link back to the category at the top of every page: a country => world, a state (or Québec) => North America, a city => Cities.
//   node tools/retour.mjs      run it after gen.mjs / villes.mjs, before tools/en/build.mjs. Running it twice changes nothing.
import fs from 'node:fs';
import { write } from './ecrire.mjs';
import path from 'node:path';
import { ROOT, COUNTRIES, LOCAL } from './en/lib.mjs';

const CSS = '/*retour*/.lt a.up,.lb a.lt.up{display:inline-flex;align-items:center;height:30px;line-height:1;padding:0 11px;border-radius:4px;background:var(--ink,#111);color:var(--bg,#fff);text-decoration:none;white-space:nowrap}.up:hover,.up:focus-visible{text-decoration:underline}@media(max-width:480px){.lt a.up,.lb a.lt.up{padding:0 8px;font-size:13px}}@media print{.up{display:none!important}}/*fin retour*/';
let n = 0, bad = [];
for (const dir of [...COUNTRIES, ...LOCAL]) {
  const f = path.join(ROOT, dir, 'index.html'), old = fs.readFileSync(f, 'utf8');
  let h = old.replace(/\/\*retour\*\/[\s\S]*?\/\*fin retour\*\//g, '');
  if (dir.includes('/')) h = h.replace(/<a class="lt(?: up)?" href="\.\.\/">(?:← )?/, '<a class="lt up" href="../">← ');
  else if (dir === 'Quebec') h = h.replace(/<a (?:class="up" href="[^"]*">← [^<]*|href="https:\/\/www\.libertarien\.net\/Naufrages\/">Naufrages)<\/a>/, '<a class="up" href="../Amerique-du-Nord/">← Toute l’Amérique du Nord</a>');
  else h = h.replace(/<a (?:class="up" href="\.\.\/">← Tous les pays|href="https:\/\/www\.libertarien\.net\/Naufrages\/">Naufrages)<\/a>/, '<a class="up" href="../">← Tous les pays</a>');
  h = h.replace('</style>', () => CSS + '</style>');
  if (!/<a class="(?:lt )?up" href="\.\.\/(?:Amerique-du-Nord\/)?">← /.test(h)) bad.push(dir);
  if (h !== old) { write(f, h); n++; }
}
console.log(`${COUNTRIES.length + LOCAL.length} pages, ${n} written, without link: ${bad.join(', ') || 'none'}`);
