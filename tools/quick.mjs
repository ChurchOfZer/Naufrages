// Makes naufrage-en.webp, the English version of naufrage.webp: « VITE » becomes « QUICK » on the three posters.
//
//   node tools/quick.mjs
//
// Starts from naufrages.png, the owner's original (kept out of Git). The old word is filled in from the paper around it, then
// the new one is drawn in the same slant, with the ink and the grain of the original. The « ! » and « VOTE ! » are untouched.
// Needs Edge or Chrome (BROWSER variable if it is elsewhere) and a connection for the font.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = path.join(ROOT, 'naufrage-en.webp');
const browser = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
if (!browser) throw new Error('No Edge or Chrome found: give its path in the BROWSER variable');
// Corners of the word on each poster (top left, top right, bottom right, bottom left), and the grey between ink and paper.
const POSTERS = [
  { q: [[1184, 312], [1324, 254], [1339, 298], [1202, 355]], cut: 62 },
  { q: [[754.5, 422], [800.5, 386], [807.5, 410], [762, 444.5]], cut: 125 },
  { q: [[892.5, 456], [953.5, 422], [966, 457.5], [905, 492]], cut: 95 },
];
const inPage = async (POSTERS) => {
  const i = document.querySelector('img'); if (!i.complete) await new Promise((r) => { i.onload = r; });
  await document.fonts.load('900 100px Archivo');
  const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d');
  x.filter = 'grayscale(1)'; x.drawImage(i, 0, 0); x.filter = 'none';
  const W = c.width, D = x.getImageData(0, 0, W, c.height), g = new Float32Array(W * c.height);
  for (let k = 0; k < g.length; k++) g[k] = D.data[4 * k];
  // The word, large, cut to its own edges.
  const t = Object.assign(document.createElement('canvas'), { width: 2400, height: 700 }), y = t.getContext('2d', { willReadFrequently: true });
  y.font = '900 500px Archivo'; y.fontStretch = 'semi-condensed'; y.letterSpacing = '6px'; y.fillText('QUICK', 60, 560);
  const cap = y.measureText('I'), all = y.measureText('QUICK'), x0 = 60 - all.actualBoundingBoxLeft, tw = all.actualBoundingBoxRight + all.actualBoundingBoxLeft - 6, y0 = 560 - cap.actualBoundingBoxAscent, th = cap.actualBoundingBoxAscent;
  const T = y.getImageData(0, 0, 2400, 700).data;
  let seed = 7; const rnd = () => { let s = 0; for (let k = 0; k < 6; k++) { seed = (seed * 16807) % 2147483647; s += seed / 2147483647; } return (s - 3) / 0.707; };
  for (const { q, cut } of POSTERS) {
    const [A, B, C, E] = q, X = q.map((p) => p[0]), Y = q.map((p) => p[1]), l = Math.floor(Math.min(...X)) - 12, r = Math.ceil(Math.max(...X)) + 12, u = Math.floor(Math.min(...Y)) - 12, d = Math.ceil(Math.max(...Y)) + 12, w = r - l, h = d - u;
    // Square to quad, then its inverse.
    const dx1 = B[0] - C[0], dx2 = E[0] - C[0], dx3 = A[0] - B[0] + C[0] - E[0], dy1 = B[1] - C[1], dy2 = E[1] - C[1], dy3 = A[1] - B[1] + C[1] - E[1], de = dx1 * dy2 - dx2 * dy1;
    const G = (dx3 * dy2 - dx2 * dy3) / de, H = (dx1 * dy3 - dx3 * dy1) / de, a = B[0] - A[0] + G * B[0], b = E[0] - A[0] + H * E[0], e = B[1] - A[1] + G * B[1], f = E[1] - A[1] + H * E[1], m = A[0], n = A[1];
    const I = [f - n * H, m * H - b, b * n - m * f, n * G - e, a - m * G, m * e - a * n, e * H - f * G, b * G - a * H, a * f - b * e];
    const back = (px, py) => { const z = I[6] * px + I[7] * py + I[8]; return [(I[0] * px + I[1] * py + I[2]) / z, (I[3] * px + I[4] * py + I[5]) / z]; };
    const at = (px, py) => (py + u) * W + px + l, mask = new Uint8Array(w * h); let ink = [], res = [];
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const [s, v] = back(px + l + 0.5, py + u + 0.5); if (s > -0.03 && s < 1.03 && v > -0.07 && v < 1.06 && g[at(px, py)] < cut) { mask[py * w + px] = 1; ink.push(g[at(px, py)]); } }
    ink.sort((p, o) => p - o); const INK = ink[Math.floor(ink.length * 0.4)];
    const wide = mask.slice(); for (let py = 3; py < h - 3; py++) for (let px = 3; px < w - 3; px++) if (mask[py * w + px]) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) if (j * j + k * k < 7) wide[(py + j) * w + px + k] = 1;
    // Grain of the paper: difference with the mean of the neighbours.
    for (let py = 2; py < h - 2; py++) for (let px = 2; px < w - 2; px++) { const [s, v] = back(px + l + 0.5, py + u + 0.5); if (s < 0 || s > 1 || v < 0 || v > 1) continue; let ok = 1, sum = 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { ok &= !wide[(py + j) * w + px + k]; sum += g[at(px + k, py + j)]; } if (ok) res.push((g[at(px, py)] - sum / 9) ** 2); }
    const sigma = Math.sqrt(res.reduce((p, o) => p + o, 0) / (res.length || 1)) * 1.3;
    const P = new Float32Array(w * h); let mean = 0, cnt = 0; for (let k = 0; k < w * h; k++) { P[k] = g[at(k % w, (k / w) | 0)]; }
    for (let k = 0; k < w * h; k++) if (!wide[k]) { const [s, v] = back((k % w) + l, ((k / w) | 0) + u); if (s > 0 && s < 1 && v > 0 && v < 1) { mean += P[k]; cnt++; } } mean /= cnt;
    for (let k = 0; k < w * h; k++) if (wide[k]) P[k] = mean;
    for (let it = 0; it < 1500; it++) for (let py = 1; py < h - 1; py++) for (let px = 1; px < w - 1; px++) { const k = py * w + px; if (wide[k]) P[k] = (P[k - 1] + P[k + 1] + P[k - w] + P[k + w]) / 4; }
    for (let py = 1; py < h - 1; py++) for (let px = 1; px < w - 1; px++) {
      let cov = 0; const R = cut === 62 ? 0.9 : 0.6; // the letters of the large poster have softer edges
      for (let j = 0; j < 8; j++) for (let k = 0; k < 8; k++) { const [s, v] = back(px + l + 0.5 + ((k + 0.5) / 8 - 0.5) * 2 * R, py + u + 0.5 + ((j + 0.5) / 8 - 0.5) * 2 * R), tx = Math.round(x0 + s * tw), ty = Math.round(y0 + (v > 1 ? 1 + (v - 1) * 2.4 : v) * th); if (tx >= 0 && tx < 2400 && ty >= 0 && ty < 700) cov += T[4 * (ty * 2400 + tx) + 3] / 255; }
      cov /= 64; const k = py * w + px; if (!wide[k] && !cov) continue;
      const base = wide[k] ? P[k] + rnd() * sigma : P[k]; g[at(px, py)] = base * (1 - cov) + (INK + rnd() * sigma * 0.5) * cov;
    }
  }
  for (let k = 0; k < g.length; k++) D.data[4 * k] = D.data[4 * k + 1] = D.data[4 * k + 2] = Math.max(0, Math.min(255, Math.round(g[k])));
  x.putImageData(D, 0, 0);
  document.body.textContent = `@@${c.toDataURL('image/webp', 0.82)}@@${document.fonts.check('900 100px Archivo')}@@`;
};
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'quick-')), page = path.join(work, 'p.html');
try {
  fs.writeFileSync(page, `<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,900&display=block"><body><img src="data:image/png;base64,${fs.readFileSync(path.join(ROOT, 'naufrages.png')).toString('base64')}"><script>(${inPage})(${JSON.stringify(POSTERS)}).catch(e=>document.body.textContent='ERR '+e.stack)</script>`);
  const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${path.join(work, 'profile')}`, '--virtual-time-budget=20000', '--dump-dom', pathToFileURL(page).href], { encoding: 'utf8', maxBuffer: 1e8, timeout: 60000 });
  const m = r.stdout.match(/@@data:image\/webp;base64,([^@]*)@@(\w+)@@/);
  if (!m) throw new Error(`No picture: ${r.stdout.replace(/base64,[^"]*/g, '').slice(0, 600)}`);
  fs.writeFileSync(OUT, Buffer.from(m[1], 'base64'));
  console.log(`naufrage-en.webp: ${Math.round(fs.statSync(OUT).size / 1024)} KB, font loaded: ${m[2]}`);
} finally { try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* the browser may still hold its profile for a moment */ } }
