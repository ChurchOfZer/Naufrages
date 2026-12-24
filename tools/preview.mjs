// Takes the picture that social networks show under a link to the main page: apercu.png, the top of index.html, 1200 x 630.
//
//   node tools/preview.mjs && node tools/master.mjs
//   node tools/preview.mjs en && node tools/en/build.mjs     the English one, en/apercu.png
//
// Run it after a change to the title, the introduction or the maps. master.mjs then puts a new address in the page (?v=…),
// so that networks fetch the new picture instead of their stored copy.
// Needs Microsoft Edge or Chrome (path in the BROWSER variable if it is elsewhere), and a connection for the fonts.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', process.argv[2] === 'en' ? 'en' : ''), OUT = path.join(ROOT, 'apercu.png');
const WIDTH = 1200, HEIGHT = 630;
const browser = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!browser) throw new Error('No Edge or Chrome found: give its path in the BROWSER variable');

// Dark colours, and tighter spacing so that both maps are whole.
const STYLE = `<style>:root{color-scheme:dark}html{overflow:hidden}main{max-width:none;padding:0 36px}header:before{margin-bottom:12px}h1{font-size:84px}header .s{font-size:31px;margin-top:4px}
header p:not(.s){max-width:none;margin-top:10px;font-size:19px;line-height:1.42}.lt{right:0}.m{grid-template-columns:690px 402px;justify-content:space-between;align-items:center;margin-top:12px}</style>`;
const page = path.join(ROOT, `.apercu-${process.pid}.html`), work = fs.mkdtempSync(path.join(os.tmpdir(), 'apercu-')), shot = path.join(work, 'apercu.png');
try {
  fs.writeFileSync(page, fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('</head>', () => `${STYLE}</head>`));
  spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', `--user-data-dir=${path.join(work, 'profile')}`, `--window-size=${WIDTH},${HEIGHT}`, '--virtual-time-budget=8000', `--screenshot=${shot}`, pathToFileURL(page).href], { timeout: 45000 });
  // On Windows the command returns before the picture is written: wait for its last bytes.
  const whole = () => fs.existsSync(shot) && fs.readFileSync(shot).includes('IEND');
  for (const end = Date.now() + 40000; !whole() && Date.now() < end;) await new Promise((r) => setTimeout(r, 200));
  if (!whole()) throw new Error('The browser made no picture');
  const png = fs.readFileSync(shot), size = [png.readUInt32BE(16), png.readUInt32BE(20)];
  if (size[0] !== WIDTH || size[1] !== HEIGHT) throw new Error(`Picture of ${size.join(' x ')} instead of ${WIDTH} x ${HEIGHT}`);
  fs.writeFileSync(OUT, png);
  console.log(`apercu.png: ${WIDTH} x ${HEIGHT}, ${Math.round(png.length / 1024)} KB`);
} finally {
  fs.rmSync(page, { force: true });
  try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* the browser may still hold its profile for a moment */ }
}
