// Compteur de dette des pages locales (États, provinces, villes). Appelé par gen.mjs.
// Dernière dette connue, plus la variation annuelle médiane des cinq dernières années connues, répartie sur chaque seconde.
// La médiane évite qu'un effacement de dette ou un changement de définition fausse le rythme. Dernier chiffre d'avant 2021 : le compteur n'avance pas.
const NB = '\u00a0', YEAR = 365.25 * 86400, OLDEST = 2021;
const fr = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\s/g, NB);
const words = (md, cur) => {
  const [v, u] = md < 1 ? [md * 1e3, 'million'] : [md, 'milliard'];
  return `${fr(v, v < 10 ? 2 : v < 1000 ? 1 : 0)}${NB}${u}${v >= 2 ? 's' : ''} ${/^e/.test(cur) ? 'd’' : 'de '}${cur}`;
};
/** Points connus → { y, v, r (milliards par an), from } ; r = médiane des variations annuelles. */
export const rhythm = (o) => {
  const y = Object.keys(o ?? {}).filter((k) => o[k] != null).map(Number).sort((a, b) => a - b).slice(-6);
  if (!y.length) return null;
  const d = y.slice(1).map((k, i) => (o[k] - o[y[i]]) / (k - y[i])).sort((a, b) => a - b), n = d.length;
  return { y: y.at(-1), v: o[y.at(-1)], from: y[0], r: n ? (n % 2 ? d[n >> 1] : (d[n / 2 - 1] + d[n / 2]) / 2) : 0 };
};
const SCRIPT = `{const d=document.getElementById('ck-d'),o=d.dataset,x=[...d.childNodes].find(n=>n.nodeType==3),tick=()=>{const t=Date.now(),a=o.t=='an'?Date.UTC(new Date(t).getUTCFullYear(),0):Date.parse(o.t);x.data=Math.floor(+o.v+o.r*(t-a)/1e3).toLocaleString('fr-FR').replace(/\\s/g,'\\u00a0')};tick();window.tick=tick;setInterval(tick,matchMedia('(prefers-reduced-motion:reduce)').matches?1e3:100)}`;
const wrap = (inner, script) => `<div class="ck" style="grid-template-columns:minmax(0,1fr)"><div>${inner}</div></div>${script ? `<script>${SCRIPT}</script>` : ''}`;
const speed = (r, sign) => { const s = Math.abs(r) * 1e9 / YEAR; return s < 0.1 ? [`${fr(s * 86400)}${NB}${sign}`, 'par jour'] : [`${fr(s, s < 10 ? 2 : 0)}${NB}${sign}`, 'par seconde']; };

/** end: fin d'année ('12-31'), fin juin de l'année ('06-30') ou 31 mars suivant ('03-31'). */
export function debtClock({ debt, title, cur, sym, end = '12-31', none, before }) {
  const p = rhythm(debt), sign = sym.replace(/^ Md /, '');
  if (!p) return wrap(`<p class="h">${title}</p>\n<p class="q"><b>Montant inconnu</b></p>\n<p>${none}</p>`);
  const late = { '12-31': `fin ${p.y}`, '06-30': before ? `au 30 juin ${p.y + 1}` : `à la fin de l’exercice ${p.y}`, '03-31': `au 31 mars ${p.y + 1}` }[end];
  if (p.y < OLDEST || !p.v) return wrap(`<p class="h">${title}</p>\n<p class="n" style="white-space:normal">${p.v ? words(p.v, cur) : `0${NB}${sign}`}</p>\n<p>${late[0].toUpperCase() + late.slice(1)}. ${p.v ? 'C’est le dernier chiffre trouvé, trop ancien pour estimer la dette d’aujourd’hui : le compteur n’avance donc pas.' : 'Le budget n’a plus de dette.'}</p>`);
  const t = end === '12-31' ? `${p.y + 1}-01-01` : end === '03-31' ? `${p.y + 1}-04-01` : `${p.y + (before ? 1 : 0)}-07-01`, v = Math.round(p.v * 1e9), r = p.r * 1e9 / YEAR;
  // Il faut qu'il reste au moins un tiers de la dette au 1er janvier 2028, sinon le rythme passé ne dit plus rien.
  if (v + r * (Date.UTC(2028, 0) - Date.parse(t)) / 1e3 < v / 3) return wrap(`<p class="h">${title}</p>\n<p class="n" style="white-space:normal">${words(p.v, cur)}</p>\n<p>${late[0].toUpperCase() + late.slice(1)}. La dette baisse si vite qu’elle serait bientôt nulle à ce rythme : le compteur n’avance donc pas.</p>`);
  const [q, per] = speed(p.r, sign);
  return wrap(`<p class="h">${title} à cet instant <span>(estimation)</span></p>
<p class="n ${p.r < 0 ? 'dn' : 'up'}${`${fr(v)} ${sign}`.length > 26 ? ' l' : ''}" id="ck-d" role="timer" data-v="${v}" data-r="${r.toFixed(4)}" data-t="${t}T00:00:00Z">${fr(v)}<span>${NB}${sign}</span></p>
<p>${p.r < 0 ? '−' : '+'}${NB}<span>${q}</span> ${per}, rythme médian de ${p.from} à ${p.y}. Dernier chiffre connu : ${words(p.v, cur)}, ${late}.</p>`, 1);
}

/** Mexique : seul le service de la dette est publié ; ce que l'État verse depuis le 1er janvier. */
export function serviceClock({ serv, cur, sym }) {
  const o = Object.fromEntries(Object.entries(serv ?? {}).filter(([, v]) => v > 0)), y = Object.keys(o).map(Number).sort((a, b) => a - b).slice(-5);
  if (y.length < 3 || y.at(-1) < OLDEST) return wrap(`<p class="h">Dette de l’État</p>\n<p class="q"><b>Montant inconnu</b></p>\n<p>Le montant total de la dette n’est pas publié dans cette source, ni un versement récent aux créanciers : pas de compteur.</p>`);
  const s = y.map((k) => o[k]).sort((a, b) => a - b), m = s[s.length >> 1], sign = sym.replace(/^ Md /, ''), [q, per] = speed(m, sign);
  return wrap(`<p class="h">Versé aux créanciers de l’État depuis le 1<sup>er</sup> janvier <span>(estimation)</span></p>
<p class="n up" id="ck-d" role="timer" data-v="0" data-r="${(m * 1e9 / YEAR).toFixed(4)}" data-t="an">${fr(m * 1e9)}<span>${NB}${sign}</span></p>
<p><span>${q}</span> ${per}, intérêts et remboursements, d’après la médiane de ${y[0]} à ${y.at(-1)}. Le montant total de la dette n’est pas dans cette source.</p>`, 1);
}
