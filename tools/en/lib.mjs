// Cuts the French pages into sentences, for tools/en/build.mjs (which writes the English pages) and tools/en/missing.mjs.
// A sentence is reduced to a model: numbers become #, months MM, the name of a country PP, links <a>. So one translation serves many pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const has = (d) => fs.existsSync(path.join(ROOT, d, 'index.html'));
const GROUPS = ['Amerique-du-Nord', 'Villes'];
export const COUNTRIES = fs.readdirSync(ROOT).filter((d) => d !== 'en' && !GROUPS.includes(d) && !d.startsWith('.') && has(d));
export const LOCAL = GROUPS.flatMap((g) => fs.readdirSync(path.join(ROOT, g)).filter((d) => has(`${g}/${d}`)).map((d) => `${g}/${d}`));
export const read = (d) => fs.readFileSync(path.join(ROOT, d, 'index.html'), 'utf8');
export const nameOf = (html) => html.match(/<title>(.+?) 1974/)?.[1] ?? '';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT = { 'janv.': 'Jan', 'févr.': 'Feb', 'avr.': 'Apr', 'juil.': 'Jul', 'juill.': 'Jul', 'sept.': 'Sep', 'oct.': 'Oct', 'nov.': 'Nov', 'déc.': 'Dec' };
export const month = (m) => SHORT[m] ?? EN[MONTHS.indexOf(m)];
export const number = (s) => s.replace(/(\d)[\s\u00a0\u202f](?=\d)/g, '$1,').replace(/(\d),(\d+)(?=\D|$)/g, (m, a, b, at, all) => (/[\s\u00a0\u202f]/.test(s[at + a.length] ?? '') ? m : `${a}.${b}`));

const esc = (s) => s.replace(/[.*+?()[\]]/g, '\\$&');
let names;
const nameRe = () => (names ??= new RegExp(`(?<![\\p{L}-])(${COUNTRIES.map((d) => nameOf(read(d))).filter(Boolean).sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}-])`, 'gu'));
const monthRe = new RegExp(`(?<!\\p{L})(${[...Object.keys(SHORT), ...MONTHS].map(esc).join('|')})(?!\\p{L})`, 'gu');
const numRe = /\d{1,3}(?:[\u00a0\u202f ]\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;

// model + the values taken out, in order
export const model = (s) => {
  const v = { a: [], '#': [], M: [], P: [], t: [] };
  let q = s.replace(/<(\/?)([a-z]+)([^>]*)>/g, (m, end, tag, rest) => { if (!end && rest) { v.t.push(rest); return `<${tag}*>`; } return m; });
  q = q.replace(/[\u00a0\u202f]/g, ' ');
  q = q.replace(monthRe, (m) => { v.M.push(m); return 'MM'; });
  q = q.replace(nameRe(), (m) => { v.P.push(m); return 'PP'; });
  q = q.replace(numRe, (m) => { v['#'].push(m); return '#'; });
  return [q, v];
};
export const sentences = (s) => s.split(/(?<=[.!?…](?:\s?»|\)|<\/[abi]>)?)(\s+)(?=(?:<[a-z][^>]*>)?[«]?\s?[A-ZÀ-Ý«])/);

const BLOCK = /^\/?(?:p|li|h1|h2|h3|div|section|main|header|footer|ul|ol|tr|td|th|table|label|option|optgroup|select|button|svg|text|title|head|body|html|meta|link|summary|details|figure|figcaption|output|g|path|rect|thead|tbody|nav|input|img|circle|line|use|defs)$/;
export const letters = (s) => /\p{L}{2}/u.test(s.replace(/<[^>]*>/g, '').replace(/&\w+;/g, ''));

// Calls tr(text, kind) for every text of the page and puts the answer in its place.
export const walk = (html, tr) => {
  const text = (s) => { if (!letters(s) && !/\d/.test(s)) return s; const [, a, b, c] = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return a + tr(b, 'text') + c; };
  const attr = (tag) => tag.replace(/ (aria-label|title|alt|placeholder|label|data-u)="([^"]*)"/g, (m, k, v) => (letters(v) ? ` ${k}="${tr(v, 'attr')}"` : m))
    .replace(/^(<meta (?:name|property)="(?:description|og:title|og:description|og:image:alt|claude:search|twitter:title|twitter:description)" content=")([^"]*)/, (m, a, v) => a + tr(v, 'attr'));
  let out = '', run = '';
  const flush = () => { out += text(run); run = ''; };
  for (const p of html.replace(/<!--(?:\/?(?:plus|clocks|local|lang)|fin plus)-->/g, '').split(/(<script[^>]*>[\s\S]*?<\/script>|<style[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<[^>]+>)/)) {
    if (!p) continue;
    if (/^<script/.test(p)) { flush(); out += p.replace(/(>)([\s\S]*)(<\/script>)$/, (m, a, b, c) => a + tr(b, 'script') + c); }
    else if (/^<(style|!)/.test(p)) { flush(); out += p; }
    else if (p[0] === '<') { const tag = p.match(/^<(\/?[a-z0-9]+)/i)[1]; if (BLOCK.test(tag)) { flush(); out += attr(p); } else run += attr(p); }
    else run += p;
  }
  flush();
  return out;
};

// In the script of a page, the data lines are translated here; the code itself is changed by build.mjs.
export const strings = (js, tr) => js.split('\n').map((l) => {
  // Lines written by hand (France, Canada…) use single quotes.
  if (/^\s*(?:const [PI]=\[)?(?:\/\*plus\*\/)?(?:\{id:|\[')/.test(l)) l = l.replace(/"(?:[^"\\]|\\.)*"|'((?:[^'\\]|\\.)*)'/g, (m, s) => (s === undefined || /^[a-z0-9]{0,12}$/i.test(s) && !/^[A-ZÀ-Ý][a-zà-ÿ]+$|^[A-Z]{2,}$/.test(s) || !letters(s) ? m : JSON.stringify(tr(s, 'data')).replace(/^"|"$/g, "'").replace(/\\"/g, '"')));
  if (!/"/.test(l) || /^(const (DV|\$|D|sal)=|window\.DV|vol:|\{?const e=i)/.test(l) || /getElementById/.test(l)) return l;
  const cut = l.indexOf('const GOV=');
  return (cut > 0 ? l.slice(0, cut) : '') + l.slice(Math.max(cut, 0)).replace(/"((?:[^"\\]|\\.)*)"/g, (m, s) => (/^[a-zA-Z]{0,12}$/.test(s) && !/^[A-ZÀ-Ý][a-zà-ÿ]+$|^[A-Z]{2,}$/.test(s) || !letters(s) || /light-dark/.test(s) ? m : JSON.stringify(tr(s, 'data'))));
}).join('\n');
