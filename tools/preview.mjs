// Takes the picture that social networks show under a link to the main page: apercu.jpg, the title over the shipwreck, 1200 x 630.
//
//   node tools/preview.mjs && node tools/master.mjs
//   node tools/preview.mjs en && node tools/en/build.mjs     the English one, en/apercu.jpg
//
// Run it after a change to the title, the line under it or naufrage.webp. master.mjs then puts a new address in the page (?v=…),
// so that networks fetch the new picture instead of their stored copy.
// Needs Microsoft Edge or Chrome (path in the BROWSER variable if it is elsewhere), and a connection for the fonts. Windows turns the picture into a JPEG.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', process.argv[2] === 'en' ? 'en' : ''), OUT = path.join(ROOT, 'apercu.jpg');
const WIDTH = 1200, HEIGHT = 630;
const browser = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!browser) throw new Error('No Edge or Chrome found: give its path in the BROWSER variable');

// Only the title, the line under it and the ship.
const STYLE = `<style>html{overflow:hidden}body>*:not(main),header~*,header>*:not(.hero):not(h1):not(.s){display:none!important}main{max-width:none;padding:0}header{width:1200px;height:630px;padding:0 0 0 48px}header:before{margin-bottom:34px}h1{font-size:128px}header .s{font-size:44px;margin-top:10px}.hero img{object-position:58% 50%}.hero:after{background:linear-gradient(rgba(8,8,8,.78) 0,rgba(8,8,8,.6) 34%,transparent 58%)}</style>`;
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
  execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Drawing; $i=[Drawing.Image]::FromFile('${shot}'); $c=[Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|?{$_.MimeType -eq 'image/jpeg'}; $p=New-Object Drawing.Imaging.EncoderParameters 1; $p.Param[0]=New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality),([long]86); $i.Save('${OUT}',$c,$p); $i.Dispose()`]);
  console.log(`apercu.jpg: ${WIDTH} x ${HEIGHT}, ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
} finally {
  fs.rmSync(page, { force: true });
  try { fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch { /* the browser may still hold its profile for a moment */ }
}
