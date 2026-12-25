// Makes the PDF of a country page or, on the three main pages, a ZIP with the PDF of every page. Loaded on the first click.
// Nothing is sent anywhere: the browser loads the page in a hidden frame, freezes its counters at the moment of the click
// and turns text and charts into vector PDF. Fonts: polices/ (Inter and Source Serif 4, SIL Open Font License).
(() => {
  const BASE = new URL('.', document.currentScript.src), SITE = 'https://www.libertarien.net/Naufrages/';
  const W = 595.28, H = 841.89, L = 40, R = W - 40, WIDE = R - L, BOTTOM = H - 48;
  const INK = [18, 18, 18], MUT = [85, 98, 106], GRID = [214, 222, 227], RED = [227, 18, 11], GREEN = [11, 125, 62], GOLD = [184, 123, 0];
  /** Red for a counter that goes up, green for one that goes down. */
  const tint = (e) => (e?.classList.contains('up') ? RED : e?.classList.contains('dn') ? GREEN : INK);
  const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const join = (parts) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  };
  const deflate = async (data) => (typeof CompressionStream === 'undefined' ? null : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()));
  const n2 = (v) => +v.toFixed(2);
  const hex = (v, l = 4) => v.toString(16).padStart(l, '0');

  // ---- Fonts: TrueType files, cut down to the characters used in each PDF.
  function readFont(buffer, name) {
    const v = new DataView(buffer), t = {}, u8 = new Uint8Array(buffer);
    for (let i = 0; i < v.getUint16(4); i++) {
      const p = 12 + 16 * i;
      t[String.fromCharCode(...u8.subarray(p, p + 4))] = [v.getUint32(p + 8), v.getUint32(p + 12)];
    }
    const em = v.getUint16(t.head[0] + 18), long = v.getInt16(t.head[0] + 50), glyphs = v.getUint16(t.maxp[0] + 4), metrics = v.getUint16(t.hhea[0] + 34);
    const map = new Map(), cmap = t.cmap[0];
    for (let i = 0; i < v.getUint16(cmap + 2); i++) {
      const s = cmap + v.getUint32(cmap + 8 + 8 * i);
      if (v.getUint16(s) !== 4) continue;
      const segs = v.getUint16(s + 6) / 2;
      for (let k = 0; k < segs; k++) {
        const end = v.getUint16(s + 14 + 2 * k), start = v.getUint16(s + 16 + 2 * (segs + k)), delta = v.getUint16(s + 16 + 2 * (2 * segs + k)), where = s + 16 + 2 * (3 * segs + k), range = v.getUint16(where);
        for (let c = start; c <= end && c < 0xffff; c++) {
          let g = c;
          if (range) g = v.getUint16(where + range + 2 * (c - start));
          if (g || !range) g = (g + delta) & 0xffff;
          if (g) map.set(c, g);
        }
      }
    }
    const loca = (g) => t.glyf[0] + (long ? v.getUint32(t.loca[0] + 4 * g) : 2 * v.getUint16(t.loca[0] + 2 * g));
    const width = (g) => v.getUint16(t.hmtx[0] + 4 * Math.min(g, metrics - 1)) / em * 1000;
    const box = [36, 38, 40, 42].map((o) => Math.round(v.getInt16(t.head[0] + o) / em * 1000));
    const subset = (used) => {
      const keep = new Set([0, ...used]);
      for (const g of keep) { // accented letters are made of other glyphs
        const p = loca(g);
        if (loca(g + 1) === p || v.getInt16(p) >= 0) continue;
        for (let q = p + 10, flags = 32; flags & 32;) {
          flags = v.getUint16(q);
          keep.add(v.getUint16(q + 2));
          q += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 64 ? 4 : flags & 128 ? 8 : 0);
        }
      }
      const parts = [], index = new DataView(new ArrayBuffer(4 * glyphs + 4));
      let at = 0;
      for (let g = 0; g < glyphs; g++) {
        index.setUint32(4 * g, at);
        if (!keep.has(g)) continue;
        const d = u8.subarray(loca(g), loca(g + 1)), pad = (4 - d.length % 4) % 4;
        parts.push(d, new Uint8Array(pad));
        at += d.length + pad;
      }
      index.setUint32(4 * glyphs, at);
      const tables = { glyf: join(parts), loca: new Uint8Array(index.buffer) };
      for (const k of ['cvt ', 'fpgm', 'head', 'hhea', 'hmtx', 'maxp', 'prep']) if (t[k]) tables[k] = u8.slice(t[k][0], t[k][0] + t[k][1]);
      new DataView(tables.head.buffer).setInt16(50, 1); // long offsets
      const tags = Object.keys(tables).sort(), head = new DataView(new ArrayBuffer(12 + 16 * tags.length)), p2 = Math.floor(Math.log2(tags.length)), out = [new Uint8Array(head.buffer)];
      head.setUint32(0, 0x10000); head.setUint16(4, tags.length); head.setUint16(6, 16 * 2 ** p2); head.setUint16(8, p2); head.setUint16(10, 16 * (tags.length - 2 ** p2));
      let offset = 12 + 16 * tags.length;
      tags.forEach((tag, i) => {
        const d = tables[tag], padded = new Uint8Array(Math.ceil(d.length / 4) * 4), dv = new DataView(padded.buffer);
        padded.set(d);
        let sum = 0;
        for (let q = 0; q < padded.length; q += 4) sum = (sum + dv.getUint32(q)) >>> 0;
        for (let q = 0; q < 4; q++) head.setUint8(12 + 16 * i + q, tag.charCodeAt(q));
        head.setUint32(16 + 16 * i, sum); head.setUint32(20 + 16 * i, offset); head.setUint32(24 + 16 * i, d.length);
        out.push(padded);
        offset += padded.length;
      });
      return join(out);
    };
    return { name, map, width, box, subset, up: Math.round(v.getInt16(t.hhea[0] + 4) / em * 1000), down: Math.round(v.getInt16(t.hhea[0] + 6) / em * 1000) };
  }
  let fonts;
  const loadFonts = () => (fonts ??= Promise.all([['r', 'Inter-400', 'Inter-Regular'], ['b', 'Inter-600', 'Inter-SemiBold'], ['s', 'SourceSerif4-600', 'SourceSerif4-SemiBold']].map(async ([k, file, name]) => {
    const r = await fetch(new URL(`polices/${file}.ttf`, BASE));
    if (!r.ok) throw new Error(`${file}: ${r.status}`);
    return [k, readFont(await r.arrayBuffer(), name)];
  })).then(Object.fromEntries).catch((e) => { fonts = null; throw e; }));

  // ---- A PDF document. Coordinates are in points from the top left corner.
  class Doc {
    constructor(F) { this.F = F; this.used = { r: new Map(), b: new Map(), s: new Map() }; this.pages = []; this.images = []; this.add(); }
    add() { this.page = { ops: [], links: [] }; this.pages.push(this.page); this.y = 40; }
    op(s) { this.page.ops.push(s); }
    // Characters missing from the serif font (some currency signs) come from Inter.
    runs(text, f) {
      const out = [];
      for (const ch of String(text)) {
        const c = ch.codePointAt(0), k = this.F[f].map.has(c) ? f : this.F.b.map.has(c) ? 'b' : null;
        if (!k) { if (c !== 0xad) console.warn(`PDF: no glyph for ${ch} (${c.toString(16)})`); continue; }
        if (out.at(-1)?.[0] !== k) out.push([k, []]);
        out.at(-1)[1].push(c);
      }
      return out;
    }
    width(text, f, size) { return this.runs(text, f).reduce((t, [k, cs]) => t + cs.reduce((a, c) => a + this.F[k].width(this.F[k].map.get(c)), 0), 0) * size / 1000; }
    color([r, g, b], stroke) { this.op(`${[r, g, b].map((v) => +(v / 255).toFixed(3)).join(' ')} ${stroke ? 'RG' : 'rg'}`); }
    text(x, y, text, f, size, color = INK, align = 0) {
      const w = this.width(text, f, size);
      x -= w * align;
      this.color(color);
      for (const [k, cs] of this.runs(text, f)) {
        const gs = cs.map((c) => { const g = this.F[k].map.get(c); this.used[k].set(g, c); return g; });
        this.op(`BT /${k} ${n2(size)} Tf ${n2(x)} ${n2(H - y)} Td <${gs.map((g) => hex(g)).join('')}> Tj ET`);
        x += cs.reduce((a, c) => a + this.F[k].width(this.F[k].map.get(c)), 0) * size / 1000;
      }
      return w;
    }
    rect(x, y, w, h, color) { this.color(color); this.op(`${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re f`); }
    line(x1, y1, x2, y2, color, width = 0.6) { this.color(color, 1); this.op(`${width} w ${n2(x1)} ${n2(H - y1)} m ${n2(x2)} ${n2(H - y2)} l S`); }
    // Path data made of M, L, h and Z, scaled by s from the origin (x, y).
    path(d, x, y, sx, sy = sx) {
      const o = [];
      let cx = 0, cy = 0;
      for (const [, c, a] of d.matchAll(/([MLlhZz])([^MLlhZz]*)/g)) {
        const v = (a.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) || []).map(Number);
        if (/z/i.test(c)) { o.push('h'); continue; }
        if (c === 'h') { cx += Math.max(v[0], 0.1); o.push(`${n2(x + cx * sx)} ${n2(H - y - cy * sy)} l`); continue; }
        for (let i = 0; i < v.length; i += 2) {
          if (c === 'l') { cx += v[i]; cy += v[i + 1]; } else { cx = v[i]; cy = v[i + 1]; }
          o.push(`${n2(x + cx * sx)} ${n2(H - y - cy * sy)} ${c === 'M' && !i ? 'm' : 'l'}`);
        }
      }
      this.op(o.join(' '));
    }
    crown(x, y, w) { this.color(GOLD); this.path('M1.5 4L6.1 8.2L10 1L13.9 8.2L18.5 4L16.8 13L3.2 13ZM3.2 14.5L16.8 14.5L16.8 17L3.2 17Z', x, y, w / 20); this.op('f'); }
    // Rich text: segments [{ s, f, color, href }] broken into lines. Returns the lines, drawn with put().
    wrap(segments, max, size) {
      const lines = [[]];
      let w = 0;
      for (const g of segments) {
        for (const word of g.s.match(/ |[^ ]+/g) || []) {
          const ww = this.width(word, g.f || 'r', size), line = lines.at(-1);
          if (word === ' ') { if (line.length) { line.push({ ...g, s: ' ', w: ww }); w += ww; } continue; }
          // A word may be made of several segments: "(" + link + ")". Move all of it to the next line.
          if (w + ww > max && line.some((p) => p.s === ' ')) {
            const from = line.findLastIndex((p) => p.s === ' '), tail = line.splice(from).slice(1);
            lines.push(tail);
            w = tail.reduce((t, p) => t + p.w, 0);
          }
          lines.at(-1).push({ ...g, s: word, w: ww });
          w += ww;
        }
      }
      return lines.filter((l) => l.length);
    }
    put(lines, x, y, size, leading) {
      for (const line of lines) {
        let cx = x;
        // Neighbours with the same look are drawn together.
        for (let i = 0; i < line.length;) {
          let j = i, s = '', w = 0;
          for (; j < line.length && line[j].f === line[i].f && line[j].href === line[i].href && line[j].color === line[i].color; j++) { s += line[j].s; w += line[j].w; }
          this.text(cx, y, s, line[i].f || 'r', size, line[i].color || MUT);
          if (line[i].href) { this.page.links.push([cx, y - size, w, size * 1.3, line[i].href]); this.line(cx, y + 1.2, cx + w, y + 1.2, line[i].color || MUT, 0.3); }
          cx += w;
          i = j;
        }
        y += leading;
      }
      return y;
    }
    image(jpeg, w, h, x, y, height) {
      this.images.push([jpeg, w, h]);
      const width = height * w / h;
      this.op(`q ${n2(width)} 0 0 ${n2(height)} ${n2(x)} ${n2(H - y - height)} cm /I${this.images.length} Do Q`);
      this.color(GRID, 1);
      this.op(`0.5 w ${n2(x)} ${n2(H - y - height)} ${n2(width)} ${n2(height)} re S`);
      return width;
    }
    async bytes(title, subject, date) {
      const objects = [], add = (o) => objects.push(o), ref = (i) => `${i} 0 R`;
      const stream = async (dict, data, raw) => {
        const z = raw ? null : await deflate(data);
        return [bytes(`<<${dict}/Length ${(z || data).length}${z ? '/Filter/FlateDecode' : ''}>>stream\n`), z || data, bytes('\nendstream')];
      };
      const utf16 = (s) => `<feff${[...Array(s.length)].map((_, i) => hex(s.charCodeAt(i))).join('')}>`;
      add(null); add(null); // 1: catalogue, 2: list of pages
      const fontRefs = [];
      for (const [k, used] of Object.entries(this.used)) {
        if (!used.size) continue;
        const f = this.F[k], gs = [...used.keys()].sort((a, b) => a - b), name = `${[...f.name].slice(0, 6).map((c, i) => String.fromCharCode(65 + (c.charCodeAt(0) + i * 7 + used.size) % 26)).join('')}+${f.name}`, data = f.subset(gs);
        const file = add(await stream(`/Length1 ${data.length}`, data));
        const desc = add(`<</Type/FontDescriptor/FontName/${name}/Flags 4/FontBBox[${f.box.join(' ')}]/ItalicAngle 0/Ascent ${f.up}/Descent ${f.down}/CapHeight 700/StemV 90/FontFile2 ${ref(file)}>>`);
        const cid = add(`<</Type/Font/Subtype/CIDFontType2/BaseFont/${name}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${ref(desc)}/CIDToGIDMap/Identity/DW 0/W[${gs.map((g) => `${g}[${n2(f.width(g))}]`).join('')}]>>`);
        const pairs = gs.map((g) => `<${hex(g)}><${hex(used.get(g))}>`), blocks = [];
        for (let i = 0; i < pairs.length; i += 100) blocks.push(`${Math.min(100, pairs.length - i)} beginbfchar\n${pairs.slice(i, i + 100).join('\n')}\nendbfchar`);
        const uni = add(await stream('', bytes(`/CIDInit/ProcSet findresource begin 12 dict begin begincmap/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def/CMapName/Adobe-Identity-UCS def/CMapType 2 def\n1 begincodespacerange<0000><ffff>endcodespacerange\n${blocks.join('\n')}\nendcmap CMapName currentdict/CMap defineresource pop end end`)));
        fontRefs.push(`/${k} ${ref(add(`<</Type/Font/Subtype/Type0/BaseFont/${name}/Encoding/Identity-H/DescendantFonts[${ref(cid)}]/ToUnicode ${ref(uni)}>>`))}`);
      }
      const pictures = [];
      for (const [i, [jpeg, w, h]] of this.images.entries()) pictures.push(`/I${i + 1} ${ref(add(await stream(`/Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode`, jpeg, true)))}`);
      const resources = add(`<</Font<<${fontRefs.join('')}>>/XObject<<${pictures.join('')}>>>>`), kids = [];
      for (const p of this.pages) {
        const content = add(await stream('', bytes(p.ops.join('\n'))));
        const links = p.links.map(([x, y, w, h, url]) => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${n2(x)} ${n2(H - y - h)} ${n2(x + w)} ${n2(H - y)}]/A<</S/URI/URI(${encodeURI(decodeURI(url)).replace(/[()\\]/g, '\\$&')})>>>>`);
        kids.push(ref(add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources ${ref(resources)}/Contents ${ref(content)}/Annots[${links.join('')}]>>`)));
      }
      objects[0] = `<</Type/Catalog/Pages 2 0 R/Lang(fr-FR)/ViewerPreferences<</DisplayDocTitle true>>>>`;
      objects[1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.join(' ')}]>>`;
      const z = -date.getTimezoneOffset(), two = (v) => String(v).padStart(2, '0');
      const info = add(`<</Title ${utf16(title)}/Subject ${utf16(subject)}/Author(Libertarien.net)/CreationDate(D:${date.getFullYear()}${[date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()].map(two).join('')}${z < 0 ? '-' : '+'}${two(Math.floor(Math.abs(z) / 60))}'${two(Math.abs(z) % 60)}')>>`);
      const parts = [bytes('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n')], at = [];
      let size = parts[0].length;
      const push = (b) => { parts.push(b); size += b.length; };
      objects.forEach((o, i) => {
        at.push(size);
        push(bytes(`${i + 1} 0 obj\n`));
        for (const b of typeof o === 'string' ? [bytes(o)] : o) push(b);
        push(bytes('\nendobj\n'));
      });
      push(bytes(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size ${objects.length + 1}/Root 1 0 R/Info ${ref(info)}>>\nstartxref\n${at.length ? size : 0}\n%%EOF`));
      return join(parts);
    }
  }

  // ---- From the page to the PDF
  const rgb = (c) => { const v = (c.match(/-?[\d.]+/g) || []).map(Number); return /^color\(/.test(c) ? v.slice(0, 3).map((q) => q * 255) : v.slice(0, 3); };
  const rich = (node, look = {}) => {
    const out = [];
    for (const c of node.childNodes) {
      if (c.nodeType === 3) { const s = c.data.replace(/[ \n\r\t]+/g, ' ').replace(/ (?=[%:;?!»])/g, '\u00a0').replace(/« /g, '«\u00a0'); if (s) out.push({ ...look, s }); } else if (c.nodeType === 1 && !/^(SELECT|SCRIPT|BUTTON|svg)$/i.test(c.tagName)) out.push(...rich(c, c.tagName === 'B' ? { ...look, f: 'b', color: INK } : c.tagName === 'A' ? { ...look, href: c.href } : look));
    }
    return out;
  };
  const plain = (node) => rich(node).map((g) => g.s).join('').trim();

  // Charts are lines, paths, bars and labels.
  function chart(doc, svg, x, y, scale) {
    const view = svg.ownerDocument.defaultView;
    for (const e of svg.children) {
      const css = view.getComputedStyle(e), a = (k) => parseFloat(e.getAttribute(k)) || 0, stroke = css.stroke !== 'none' && rgb(css.stroke), fill = css.fill !== 'none' && rgb(css.fill);
      if (e.tagName === 'line') doc.line(x + a('x1') * scale, y + a('y1') * scale, x + a('x2') * scale, y + a('y2') * scale, stroke, n2(parseFloat(css.strokeWidth) * scale));
      else if (e.tagName === 'rect') doc.rect(x + a('x') * scale, y + a('y') * scale, a('width') * scale, a('height') * scale, fill);
      else if (e.tagName === 'path') {
        if (fill) doc.color(fill);
        if (stroke) {
          const dash = css.strokeDasharray === 'none' ? '' : css.strokeDasharray.match(/[\d.]+/g).map((v) => n2(v * scale)).join(' ');
          doc.color(stroke, 1);
          doc.op(`${n2(parseFloat(css.strokeWidth) * scale)} w 1 j ${css.strokeLinecap === 'round' ? 1 : 0} J [${dash}] 0 d`);
        }
        doc.path(e.getAttribute('d'), x, y, scale);
        doc.op(`${fill && stroke ? 'B' : fill ? 'f' : 'S'}${stroke ? ' [] 0 d 0 J' : ''}`);
      } else if (e.tagName === 'text') {
        const size = parseFloat(css.fontSize) * scale, parts = [...e.childNodes].map((c) => [c.textContent, c.nodeType === 1 && +view.getComputedStyle(c).fontWeight >= 600 ? 'b' : +css.fontWeight >= 600 ? 'b' : 'r']);
        const total = parts.reduce((t, [s, f]) => t + doc.width(s, f, size), 0), anchor = css.textAnchor;
        let cx = x + a('x') * scale - (anchor === 'end' ? total : anchor === 'middle' ? total / 2 : 0);
        for (const [s, f] of parts) cx += doc.text(cx, y + a('y') * scale, s, f, size, fill);
      }
    }
  }

  // Flags become JPEG pictures.
  async function picture(img) {
    let src = img.src;
    const ratio = img.getAttribute('width') / img.getAttribute('height'), h = 96;
    if (/\.svg/.test(src)) {
      let s = await (await fetch(src)).text();
      const root = s.match(/<svg[^>]*>/)[0]; // some browsers only draw SVG files that state their size
      s = s.replace(root, root.replace(/ (width|height)="[^"]*"/g, '').replace('<svg', `<svg width="${Math.round(h * ratio)}" height="${h}"${/viewBox/.test(root) ? '' : ` viewBox="0 0 ${root.match(/ width="([\d.]+)/)[1]} ${root.match(/ height="([\d.]+)/)[1]}"`}`));
      src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
    }
    const i = new Image();
    i.src = src;
    await i.decode();
    const c = document.createElement('canvas');
    // True proportions: the width in the page is rounded.
    const natural = i.naturalWidth && /\.png/.test(img.src) ? i.naturalWidth / i.naturalHeight : ratio;
    c.height = h;
    c.width = Math.round(h * natural);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, h);
    g.drawImage(i, 0, 0, c.width, h);
    if (src !== img.src) URL.revokeObjectURL(src);
    return [bytes(atob(c.toDataURL('image/jpeg', 0.92).split(',')[1])), c.width, h];
  }

  const moment = (t) => {
    const d = new Date(t), day = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er '), time = d.toLocaleTimeString('fr-FR');
    return { day, time, full: `${day} à ${time}`, file: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
  };

  function top(doc, link) {
    doc.rect(L, 0, 32, 26, RED);
    const s = 'libertarien.net/Naufrages', w = doc.width(s, 'b', 8);
    doc.text(R - w, 24, s, 'b', 8, INK);
    doc.page.links.push([R - w, 14, w, 14, link]);
  }
  function footers(doc, text, link) {
    doc.pages.forEach((p, i) => {
      doc.page = p;
      doc.line(L, H - 34, R, H - 34, GRID, 0.5);
      doc.text(L, H - 22, text, 'r', 7, MUT);
      doc.page.links.push([L, H - 32, doc.width(text, 'r', 7), 14, link]);
      doc.text(R, H - 22, `${i + 1} / ${doc.pages.length}`, 'r', 7, MUT, 1);
    });
  }

  // Loads a page in a hidden frame that is always 977 pixels wide, whatever the screen, and puts it in the wanted state.
  async function open(url, state, t) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-3000px;top:0;width:977px;height:1200px;border:0;visibility:hidden';
    f.tabIndex = -1;
    f.setAttribute('aria-hidden', 'true');
    const loaded = new Promise((ok, no) => { f.onload = ok; setTimeout(() => no(new Error(`${url}: too slow`)), 45000); });
    f.src = url;
    document.body.append(f);
    try {
      await loaded;
      const w = f.contentWindow, d = f.contentDocument, set = (id, value, type) => {
        const e = d.getElementById(id);
        if (!e || value == null || value === '' || e.value === value || (e.options && ![...e.options].some((o) => o.value === value))) return;
        e.value = value;
        e.dispatchEvent(new w.Event(type, { bubbles: true }));
      };
      if (!w.DV) throw new Error(`${url}: not a country page`);
      d.documentElement.dataset.theme = 'light';
      set('dv', state.currency, 'change');
      set('un', state.unit, 'change');
      set('yr', state.year, 'input');
      w.Date.now = () => t; // the counters stop at the moment of the click
      w.tick?.();
      return { f, w, d };
    } catch (e) { f.remove(); throw e; }
  }

  async function country(url, state, t) {
    const F = await loadFonts(), { f, w, d } = await open(url, state, t), $ = (s) => d.querySelector(s);
    try {
      const doc = new Doc(F), when = moment(t), link = `${SITE}${w.DV.dir}/`, name = d.title.match(/^(.+?) 1974/)[1];
      top(doc, link);
      // Flag, name, crown
      const flag = $('.pays img'), kind = $('.pays .re');
      let x = flag ? L + doc.image(...await picture(flag), L, 42, 16) + 8 : L;
      x += doc.text(x, 54, name, 'b', 11) + 12;
      if (kind) { doc.crown(x, 44.500, 13); doc.text(x + 18, 54, plain(kind), 'r', 8.5, MUT); }
      // Headline
      let lines = doc.wrap([{ s: plain($('h1')), f: 's', color: INK }], WIDE, 21);
      doc.y = doc.put(lines, L, 84, 21, 23.500) - 8;
      // Political colour of the government and the chambers
      const po = $('.po');
      if (po) {
        doc.y += 6;
        const bx = L + 74, bw = R - bx;
        for (const row of [...po.querySelectorAll('.r')].filter((e) => e.querySelector('button'))) {
          doc.text(L, doc.y + 7.500, plain(row.children[0]), 'r', 8, MUT);
          for (const b of row.querySelectorAll('button')) {
            const at = bx + parseFloat(b.style.left) / 100 * bw, wide = Math.max(0.4, parseFloat(b.style.width) / 100 * bw - 0.8), both = /gauche et droite/.test(b.getAttribute('aria-label')), tone = (v) => { const e = d.createElement('i'); e.style.color = `var(${v})`; po.append(e); const c = rgb(w.getComputedStyle(e).color); e.remove(); return c; };
            if (both) { doc.rect(at, doc.y, wide, 5, tone('--pg')); doc.rect(at, doc.y + 5, wide, 5, tone('--pd')); }
            else if (!/pas de chambre/.test(b.getAttribute('aria-label'))) doc.rect(at, doc.y, wide, 10, b.classList.contains('pq') ? GRID : rgb(w.getComputedStyle(b).backgroundColor));
          }
          doc.y += 13;
        }
        for (const y of [1980, 1990, 2000, 2010, 2020]) doc.text(bx + (y - 1974) / 53 * bw, doc.y + 6, String(y), 'r', 7, MUT);
        doc.y += 12;
        const legend = [['--pg', 'gauche'], ['--pc', 'centre'], ['--pd', 'droite'], ['--pn', 'sans parti'], ['--pp', 'aucune majorité']];
        doc.y = doc.put(doc.wrap(rich($('#po-t')), WIDE, 8), L, doc.y + 6, 8, 11);
        let lx = L;
        for (const [v, n] of legend) { const e = d.createElement('i'); e.style.color = `var(${v})`; po.append(e); doc.rect(lx, doc.y - 5.500, 9, 6, rgb(w.getComputedStyle(e).color)); e.remove(); lx += 13; lx += doc.text(lx, doc.y, n, 'r', 7.5, MUT) + 12; }
        if (po.querySelector('.r .pq')) { doc.rect(lx, doc.y - 5.500, 9, 6, GRID); doc.text(lx + 13, doc.y, 'non trouvé', 'r', 7.5, MUT); }
        doc.y += 14;
      }
      // Counters
      const blocks = [...d.querySelectorAll('.ck > div')];
      if (blocks.length) {
        doc.text(L, doc.y + 8, `Compteurs relevés le ${when.full}`, 'b', 8.5, RED);
        doc.y += 17;
        const gap = 22, cw = (WIDE - gap) / 2;
        let start = doc.y, low = start;
        blocks.forEach((b, i) => {
          if (i && i % 2 === 0) start = low + 6;
          const bx = L + (i % 2) * (cw + gap);
          doc.line(bx, start, bx + cw, start, INK, 1);
          let y = start + 12;
          for (const p of b.children) {
            if (p.classList.contains('n')) {
              const s = plain(p), size = Math.min(19, 19 * cw / doc.width(s, 's', 19));
              doc.text(bx, y + 10, s, 's', size, tint(p));
              y += 23;
            } else y = doc.put(doc.wrap(rich(p, p.classList.contains('h') ? { f: 'b', color: INK } : {}), cw, p.classList.contains('q') ? 9 : 8), bx, y, p.classList.contains('q') ? 9 : 8, p.classList.contains('q') ? 13 : 11);
          }
          low = Math.max(low, y);
        });
        doc.y = low + 4;
      }
      // Figures below the counters
      const cells = [...d.querySelectorAll('.fx > div')];
      if (cells.length) {
        // Up to five side by side; more go on a second row.
        const across = cells.length > 5 ? 4 : cells.length, gap = 14, cw = (WIDE - gap * (across - 1)) / across;
        doc.line(L, doc.y, R, doc.y, GRID, 0.6);
        let start = doc.y + 13, low = start;
        cells.forEach((c, i) => {
          if (i && i % across === 0) start = low + 6;
          const [h, v, t] = c.children, x = L + (i % across) * (cw + gap);
          let y = doc.put(doc.wrap([{ s: plain(h), f: 'b', color: INK }], cw, 7.5), x, start, 7.5, 10);
          doc.text(x, y + 6, plain(v), 's', 13);
          low = Math.max(low, doc.put(doc.wrap(rich(t), cw, 7), x, y + 17, 7, 9.5));
        });
        doc.y = low;
      }
      // Introduction and main chart
      const lede = [...d.querySelectorAll('header p')].find((p) => !p.closest('.ck, .fx, .po') && !p.classList.contains('pays'));
      if (lede) doc.y = doc.put(doc.wrap(rich(lede), WIDE, 9), L, doc.y + 10, 9, 12.500);
      const idx = $('#idx'), s0 = 0.92 * WIDE / idx.clientWidth, h0 = +idx.getAttribute('height');
      doc.y += 4;
      chart(doc, idx, L, doc.y, s0);
      doc.y += h0 * s0 + 14;
      // Charts
      const caption = `Valeurs de ${$('#yr').value}, montants ${$('#un').selectedOptions[0].text}`;
      const lw = 178, cx = L + lw + 16;
      let first = true;
      for (const sec of d.querySelectorAll('#ps > section')) {
        const svg = sec.querySelector('svg'), scale = (R - cx) / svg.clientWidth, ch = svg.getAttribute('height') * scale;
        const title = doc.wrap([{ s: plain(sec.querySelector('h2')), f: 's', color: INK }], lw, 12.5);
        const keys = [...sec.querySelectorAll('.k li')].map((li) => {
          const [i, label, value] = li.children, v = value.textContent;
          return { c: rgb(w.getComputedStyle(i).backgroundColor), clear: /^rgba\(.*, 0\)$|transparent/.test(w.getComputedStyle(i).backgroundColor), box: i.classList.contains('b'), v, l: doc.wrap([{ s: label.textContent }], lw - 22 - doc.width(v, 'b', 8), 8) };
        });
        const about = doc.wrap(rich(sec.querySelector('p')), lw, 7.5);
        const height = Math.max(ch, title.length * 14 + 4 + keys.reduce((t, k) => t + k.l.length * 10 + 2, 0) + 4 + about.length * 10);
        if (doc.y + height + (first ? 16 : 0) > BOTTOM) { doc.add(); first = true; }
        if (first) { doc.text(L, doc.y + 4, caption, 'b', 8.5, MUT); doc.y += 16; first = false; }
        doc.line(L, doc.y, R, doc.y, GRID, 0.6);
        let y = doc.put(title, L, doc.y + 17, 12.5, 14) - 1;
        for (const k of keys) {
          if (!k.clear) { if (k.box) doc.rect(L, y - 6, 9, 6, k.c); else doc.rect(L, y - 3.500, 9, 1.700, k.c); }
          doc.text(L + lw, y, k.v, 'b', 8, INK, 1);
          y = doc.put(k.l.map((l) => l.map((q) => ({ ...q, color: INK }))), L + 14, y, 8, 10) + 2;
        }
        doc.put(about, L, y + 4, 7.5, 10);
        chart(doc, svg, cx, doc.y + 6, scale);
        doc.y += height + 15;
      }
      // Notes, in two columns
      const heading = $('footer h2'), gap = 22, cw = (WIDE - gap) / 2;
      const notes = [...d.querySelectorAll('footer li')].map((e) => doc.wrap(rich(e), cw, 7.5)).concat([doc.wrap([{ s: 'Toutes les données, année par année, sont dans le tableau de la page ' }, { s: link.replace('https://www.', ''), href: link }, { s: '.' }], cw, 7.5)]);
      // On a page of their own rather than spilling over by a few lines.
      const total = notes.reduce((t, li) => t + li.length * 10.2 + 4, 0), room = (y0) => 2 * (BOTTOM - y0) - 20;
      if (doc.y > BOTTOM - 170 || (total > room(doc.y + 38) && total < room(78))) doc.add();
      const notesPage = doc.pages.length;
      doc.line(L, doc.y, R, doc.y, INK, 1);
      doc.text(L, doc.y + 20, plain(heading), 's', 14);
      doc.y += 38;
      let start = doc.y, col = 0, y = start;
      // Columns of the same height when everything fits on the page.
      const low = total < room(start) ? start + total / 2 : BOTTOM;
      for (const li of notes) {
        for (const [i, line] of li.entries()) {
          if (y > (col || doc.pages.length > notesPage ? BOTTOM : low) || (!i && !col && low < BOTTOM && y + li.length * 5 > low)) {
            if (col) { doc.add(); start = doc.y + 4; col = 0; } else col = 1;
            y = start;
          }
          y = doc.put([line], L + col * (cw + gap), y, 7.5, 10.2);
        }
        y += 4;
      }
      footers(doc, `Naufrages : ${name}. Page et compteurs du ${when.full}.`, link);
      return { name: `naufrages-${w.DV.dir.split("/").pop().toLowerCase()}-${when.file}.pdf`, data: await doc.bytes(`Naufrages : ${name}, 1974–2025`, `Compteurs relevés le ${when.full}`, new Date(t)) };
    } finally { f.remove(); }
  }

  // Tables of the other figures the tiles can be sorted by. Columns: key, heading in two lines, width.
  const TABLES = [
    ['Impôts, emploi, armée, police et aide', 'La libération fiscale compte toutes les dépenses publiques, déficit compris. Sauf indication, elle est de la même année qu’elles. ', [['t', 'Impôts', '/ PIB', 48], ['j', 'Libération', 'fiscale', 46], ['s', 'Dépenses', '/ PIB', 48], ['c', 'Chômage', '', 45], ['a', 'Armée', '/ PIB', 41], ['m', 'Militaires', '', 38], ['p', 'Police', '/ PIB', 42], ['o', 'Policiers', '', 48], ['r', 'Aide reçue', '/ PIB', 42], ['g', 'Aide versée', '/ PIB', 43]]],
    ['Règles, liberté économique et victimes de la police', 'Liberté économique : indice Fraser sur 10, indice Heritage sur 100 (édition 2026). Normes : règles sur les produits notifiées à l’OMC depuis 1995. Textes sur le travail : registre de l’OIT. Impôt foncier : taux moyen sur la valeur des logements, puis part du PIB. Tués par la police : pour un million d’habitants, puis en un an. ', [['x', 'Fraser', '', 34], ['hf', 'Heritage', '', 38], ['w', 'Normes', '', 34], ['l', 'Textes', 'travail', 52], ['e', 'Ordres', 'prof.', 38], ['h', 'Professions', 'réglem.', 46], ['b', 'Foncier', 'taux', 50], ['y', 'Foncier', '/ PIB', 50], ['k', 'Tués', '/ million', 52], ['z', 'Tués', '', 46]]],
    ['Immigration, criminalité et politique', 'Solde migratoire : arrivées moins départs, pour 1 000 habitants. Homicides, coups et vols : pour 100 000 habitants, faits enregistrés. Député : salaire annuel, en nombre de fois le PIB par habitant. Gauche, droite : années de gouvernement depuis 1974. ', [['im', 'Solde', 'migr.', 54], ['et', 'Nés à', 'l’étranger', 62], ['ho', 'Homicides', '', 54], ['co', 'Coups', '', 58], ['vo', 'Vols', '', 60], ['mp', 'Député', '', 52], ['ga', 'Gauche', 'années', 44], ['dr', 'Droite', 'années', 44]]],
  ];
  function more(doc, tiles, { K, show, val, year, sorted }, [title, about, cols]) {
    const at = (i) => R - cols.slice(i + 1).reduce((t, c) => t + c[3], 0);
    const head = () => {
      doc.text(L, doc.y, 'Pays', 'b', 7);
      cols.forEach(([k, a, b], i) => { doc.text(at(i), doc.y - 8, a, 'b', 7, INK, 1); doc.text(at(i), doc.y, k === 'j' ? b : `${b} ${K[k].usual || ''}`.trim(), 'b', 7, INK, 1); });
      doc.y += 5;
      doc.line(L, doc.y, R, doc.y, INK, 1);
      doc.y += 11;
    };
    doc.add();
    doc.text(L, 58, title, 's', 16);
    doc.y = doc.put(doc.wrap([{ s: `Une année entre parenthèses remplace celle de l’en-tête. ${about}Un tiret : pas de chiffre depuis 2015. Les définitions et les sources sont au bas de la page de chaque pays.` }], WIDE, 8), L, 74, 8, 11) + 16;
    head();
    const row = Math.max(11.5, Math.min(15, (2 * BOTTOM - doc.y - 70) / (tiles.length + 1)));
    let rank = 0;
    for (const c of tiles) {
      if (doc.y > BOTTOM) { doc.add(); doc.y = 54; head(); }
      doc.text(L, doc.y, `${sorted && !c.e.classList.contains('x') ? `${++rank}. ` : ''}${c.name}`, 'b', 7);
      cols.forEach(([k], i) => { const v = val(c.e, k), y = k === 'j' && year(c.e, 'j') === year(c.e, 's') ? '' : year(c.e, k); doc.text(at(i), doc.y, v == null ? '–' : `${y ? `(${y.slice(2)}) ` : ''}${show(v, K[k].unit)}`, sorted === k ? 'b' : 'r', 6.5, v == null ? MUT : INK, 1); });
      doc.line(L, doc.y + 3.8, R, doc.y + 3.8, GRID, 0.4);
      doc.y += row;
    }
  }

  // Curves and line of governments of a tile, on the row of a table.
  function mini(doc, e) {
    for (const p of e.querySelectorAll('svg:not(.cr) path')) {
      doc.color(p.classList.contains('pib') ? [122, 134, 141] : p.classList.contains('impots') ? [242, 166, 0] : p.classList.contains('depenses') ? [238, 127, 172] : [37, 125, 224], 1);
      doc.op('q 0.8 w 1 j');
      doc.op(`${n2(L + 146)} ${n2(H - doc.y - 2)} 50 11.5 re W n`);
      doc.path(p.getAttribute('d'), L + 146, doc.y - 9.500, 50 / 510, 11.5 / 150);
      doc.op('S Q');
    }
    // Line of governments
    for (const q of e.querySelectorAll('svg:not(.cr) rect')) { const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((k) => +q.getAttribute(k)); doc.rect(L + 146 + x * 50 / 510, doc.y + 2.200 + (y - 156) / 9 * 1.600, w * 50 / 510, h / 9 * 1.600, rgb(getComputedStyle(q).fill)); }
  }

  // Table of the states and provinces, or of the cities, in the order shown on their page.
  async function local(t) {
    const doc = new Doc(await loadFonts()), when = moment(t), title = document.querySelector('header .s').textContent, cols = [R - 160, R - 80, R];
    top(doc, SITE);
    doc.text(L, 76, 'Naufrages', 's', 30);
    doc.text(L, 96, title, 's', 14, RED);
    doc.y = doc.put(doc.wrap([{ s: `Page du ${when.full}. `, f: 'b', color: INK }, { s: place() === 'villes' ? '' : 'Dette, dépenses et impôts sont en % du PIB. ' }, { s: 'Dernier chiffre connu de chaque page ; son année est dans le PDF de la page. Les courbes montrent, hors inflation, la dette en bleu, les dépenses publiques en rose, les impôts en jaune et le PIB en gris. Au-dessous, la couleur politique depuis 1974 : rouge à gauche, jaune au centre, bleu à droite, gris sans parti ou non trouvé.' }], WIDE, 8.5), L, 116, 8.5, 12) + 14;
    const head = (name) => {
      doc.text(L, doc.y, name, 'b', 10);
      ['Dette', 'Dépenses', 'Impôts'].forEach((s, i) => doc.text(cols[i], doc.y, s, 'b', 8, INK, 1));
      doc.y += 5;
      doc.line(L, doc.y, R, doc.y, INK, 1);
      doc.y += 12;
    };
    for (const u of document.querySelectorAll('.l')) {
      const name = u.closest('section').querySelector('h2 span').textContent;
      if (doc.y > BOTTOM - 45) { doc.add(); doc.y = 48; }
      head(name);
      for (const e of u.children) {
        if (doc.y > BOTTOM) { doc.add(); doc.y = 48; head(name); }
        const a = e.querySelector('h2 a'), w = doc.text(L, doc.y, a.textContent, 'b', 8.5);
        doc.page.links.push([L, doc.y - 9, w, 12, new URL(a.href).href.replace(BASE.href, SITE)]);
        mini(doc, e);
        ['q', 's', 't'].forEach((k, i) => doc.text(cols[i], doc.y, e.querySelector(`[data-f=${k}] b`)?.textContent ?? '–', 'r', 8.5, INK, 1));
        doc.line(L, doc.y + 4.2, R, doc.y + 4.2, GRID, 0.4);
        doc.y += 14;
      }
      doc.y += 14;
    }
    footers(doc, `Naufrages. Page du ${when.full}.`, SITE);
    return { name: `naufrages-0-${place()}-${when.file}.pdf`, data: await doc.bytes(`Naufrages : ${title}`, `Page du ${when.full}`, new Date(t)) };
  }
  const place = () => location.pathname.split('/').filter((s) => s && s !== 'index.html').pop().toLowerCase();

  // Table of all countries, in the order and currency shown on the master page.
  async function overview(t) {
    const doc = new Doc(await loadFonts()), when = moment(t), now = Date.now;
    Date.now = () => t;
    window.tick?.();
    Date.now = now;
    const { K, show, val, year } = window.TRI, sorted = document.getElementById('ks').value, tiles = [...document.querySelectorAll('.l > .c')].map((e) => {
      const row = (k) => e.querySelector(`[data-f=${k}]`).children, [q, i] = [row('q'), row('i')], debt = e.querySelector('.d b');
      return { e, name: e.querySelector('h2 span').textContent.replace(/\u00ad/g, ''), crown: !!e.querySelector('h2 .cr'), href: e.querySelector('h2 a').href, since: e.querySelector('.y').textContent, debt: debt ? debt.textContent : 'pas de compteur', none: !debt, tint: tint(debt), ratio: q[2].textContent, old: q[1].textContent.match(/\(\d+\)/)?.[0], inflation: i[2].textContent, year: i[1].textContent.match(/\(\d+\)/)?.[0] };
    });
    top(doc, SITE);
    doc.text(L, 76, 'Naufrages', 's', 30);
    doc.text(L, 96, document.querySelector('header .s').textContent, 's', 14, RED);
    doc.y = doc.put(doc.wrap([{ s: `Compteurs relevés le ${when.full}. ` , f: 'b', color: INK }, { s: `Ce sont des estimations : le dernier montant connu, prolongé au rythme de la dernière année.${` ${document.getElementById('so').textContent}`.trimEnd()} Les courbes montrent, hors inflation, la dette (ou, à défaut, les impôts), les dépenses publiques en rose et le PIB en gris. Au-dessous, la couleur du gouvernement depuis 1974 : rouge à gauche, jaune au centre, bleu à droite, gris sans parti. La couronne signale les pays qui ne sont pas des démocraties selon l’institut V-Dem.` }], WIDE, 8.5), L, 116, 8.5, 12) + 10;
    // The year of most countries goes into the heading; the others show theirs.
    const cols = [L, L + 190, L + 372, L + 446, R];
    const head = () => {
      doc.text(cols[0], doc.y, 'Pays', 'b', 8);
      doc.text(cols[2], doc.y, 'Dette publique', 'b', 8, INK, 1);
      doc.text(cols[3], doc.y, 'Dette / PIB', 'b', 8, INK, 1);
      doc.text(cols[4], doc.y, `Inflation ${K.i.usual}`, 'b', 8, INK, 1);
      doc.y += 5;
      doc.line(L, doc.y, R, doc.y, INK, 1);
      doc.y += 12;
    };
    head();
    // Two pages: the rows get as high as the space allows.
    const row = Math.max(12, Math.min(15, (2 * BOTTOM - doc.y - 65) / (tiles.length + 1)));
    let rank = 0;
    for (const c of tiles) {
      if (doc.y > BOTTOM) { doc.add(); doc.y = 48; head(); }
      const label = `${sorted && !c.e.classList.contains('x') ? `${++rank}. ` : ''}${c.name}`, w = doc.text(L, doc.y, label, 'b', 8.5);
      doc.page.links.push([L, doc.y - 9, w, 12, new URL(c.href).href.replace(BASE.href, SITE)]);
      if (c.crown) doc.crown(L + w + 5, doc.y - 7.500, 9);
      mini(doc, c.e);
      doc.text(cols[2], doc.y, c.debt, c.none ? 'r' : 'b', 8.5, c.none ? MUT : c.tint, 1);
      doc.text(cols[3], doc.y, `${c.old ? `${c.old} ` : ''}${c.ratio}`, 'r', 8.5, INK, 1);
      doc.text(cols[4], doc.y, `${c.year ? `${c.year} ` : ''}${c.inflation}`, 'r', 8.5, INK, 1);
      doc.line(L, doc.y + 4.2, R, doc.y + 4.2, GRID, 0.4);
      doc.y += row;
    }
    for (const table of TABLES) more(doc, tiles, { K, show, val, year, sorted }, table);
    footers(doc, `Naufrages. Compteurs du ${when.full}.`, SITE);
    return { name: `naufrages-0-tous-les-pays-${when.file}.pdf`, data: await doc.bytes('Naufrages : tous les pays', `Compteurs relevés le ${when.full}`, new Date(t)) };
  }

  // ---- ZIP without compression: the PDF files are already compressed.
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  function zip(files, t) {
    const d = new Date(t), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), parts = [], central = [];
    let at = 0;
    const record = (fields) => { const v = new DataView(new ArrayBuffer(fields.reduce((n, f) => n + f[0], 0))); let p = 0; for (const [s, x] of fields) { if (s === 2) v.setUint16(p, x, true); else v.setUint32(p, x, true); p += s; } return new Uint8Array(v.buffer); };
    for (const { name, data } of files) {
      let c = 0xffffffff;
      for (const b of data) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
      const common = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, date], [4, (c ^ 0xffffffff) >>> 0], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
      parts.push(record([[4, 0x04034b50], ...common]), bytes(name), data);
      central.push(record([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), bytes(name));
      at += 30 + name.length + data.length;
    }
    const size = central.reduce((n, p) => n + p.length, 0);
    return new Blob([...parts, ...central, record([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])], { type: 'application/zip' });
  }

  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  // Also used by the tests: the files, without saving them.
  const value = (id) => document.getElementById(id)?.value;
  window.PDF = async (button, t, only) => {
    const label = button.dataset.l ??= button.textContent, all = document.querySelector('ul.l');
    button.disabled = true;
    try {
      if (location.protocol === 'file:') throw new Error('online only');
      if (!all) {
        button.textContent = 'Préparation du PDF…';
        const file = await country(location.pathname, { currency: value('dv'), unit: value('un'), year: value('yr') }, t);
        if (only) return [file];
        save(new Blob([file.data], { type: 'application/pdf' }), file.name);
      } else {
        const first = await (window.TRI ? overview : local)(t), dirs = [...document.querySelectorAll('.l h2 a')].map((a) => a.getAttribute('href')).sort(), files = [];
        let next = 0, done = 0;
        button.textContent = `Préparation : 0 / ${dirs.length}`;
        await Promise.all([...Array(4)].map(async () => {
          while (next < dirs.length) {
            const i = next++, load = () => country(dirs[i], { currency: value('dv') }, t);
            files[i] = await load().catch(load); // one more try
            button.textContent = `Préparation : ${++done} / ${dirs.length}`;
          }
        }));
        files.unshift(first);
        if (only) return files;
        save(zip(files, t), `naufrages-${window.TRI ? '' : `${place()}-`}${moment(t).file}.zip`);
      }
      button.textContent = label;
    } catch (e) {
      console.error(e);
      button.textContent = location.protocol === 'file:' ? 'Fonctionne seulement en ligne' : 'Échec : réessayer';
      if (only) throw e;
    } finally { button.disabled = false; }
  };
  window.PDF.zip = zip;
})();
