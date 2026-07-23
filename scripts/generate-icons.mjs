// Generates the Tauri icon set from a vector design.
// Output: src-tauri/icons/{32x32.png, 128x128.png, 128x128@2x.png, icon.png, icon.ico}
//
// Uses a tiny in-memory PNG encoder (no dependencies) to rasterize the logo.
// The logo is a rounded square with a gradient and a "TS" monogram.

import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '..', 'src-tauri', 'icons');
mkdirSync(iconsDir, { recursive: true });

// --- Minimal PNG encoder (RGBA, non-interlaced) ---
function crc32(buf) {
  let c;
  const table = (crc32.table ||= (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })());
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // color type RGBA
  ihdr[10] = 0;  // compression
  ihdr[11] = 0;  // filter
  ihdr[12] = 0;  // interlace
  // Add a filter byte (0) at the start of each scanline
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// --- Logo renderer ---
// A rounded-rect gradient with a stylized "TS" monogram.
function renderIcon(size) {
  const w = size, h = size;
  const buf = Buffer.alloc(w * h * 4);
  const radius = Math.round(size * 0.22);

  // Gradient stops (top-left to bottom-right)
  const c1 = [0x5e, 0x6a, 0xd6]; // indigo
  const c2 = [0x16, 0xa3, 0x4a]; // green
  const c3 = [0x0e, 0x9f, 0x6e]; // teal-green

  function pixel(x, y) {
    const u = x / (w - 1);
    const v = y / (h - 1);
    // Two-stop gradient
    const t1 = Math.min(1, (u + v) * 0.7);
    const t2 = Math.max(0, v - 0.4) * 1.4;
    const r = c1[0] * (1 - t1) + c2[0] * t1;
    const g = c1[1] * (1 - t1) + c2[1] * t1;
    const b = c1[2] * (1 - t1) + c2[2] * t1;
    const r2 = r * (1 - t2) + c3[0] * t2;
    const g2 = g * (1 - t2) + c3[1] * t2;
    const b2 = b * (1 - t2) + c3[2] * t2;
    return [Math.round(r2), Math.round(g2), Math.round(b2), 255];
  }

  function inRoundedRect(x, y) {
    const cx = x < radius ? radius : x > w - radius - 1 ? w - radius - 1 : x;
    const cy = y < radius ? radius : y > h - radius - 1 ? h - radius - 1 : y;
    const dx = x - cx, dy = y - cy;
    return dx * dx + dy * dy <= radius * radius;
  }

  // Monogram: stylised "TS" formed from two geometric shapes
  // T: a horizontal bar + a vertical bar
  // S: a simple S curve approximated by two arcs
  function drawBar(x0, y0, x1, y1) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = (y * w + x) * 4;
        if (i >= 0 && i < buf.length) {
          buf[i] = 255; buf[i + 1] = 255; buf[i + 2] = 255; buf[i + 3] = 255;
        }
      }
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (inRoundedRect(x, y)) {
        const [r, g, b, a] = pixel(x, y);
        buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
      } else {
        buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
      }
    }
  }

  // Draw a simple "TS" monogram
  const t = Math.max(2, Math.round(size * 0.07));
  const pad = Math.round(size * 0.28);
  // T horizontal bar
  drawBar(pad, pad, w - pad, pad + t);
  // T vertical bar
  drawBar(Math.round(w / 2 - t / 2), pad, Math.round(w / 2 + t / 2), h - pad);
  // S: top horizontal, middle horizontal, bottom horizontal, with verticals
  const sLeft = pad, sRight = w - pad;
  const sTop = pad;
  const sMid = Math.round(h / 2 - t / 2);
  const sBot = h - pad - t;
  drawBar(sLeft, sTop, sRight, sTop + t);     // top
  drawBar(sLeft, sMid, sRight, sMid + t);     // middle
  drawBar(sLeft, sBot, sRight, sBot + t);     // bottom
  // verticals
  drawBar(sLeft, sTop, sLeft + t, sMid + t);
  drawBar(sRight - t, sMid, sRight, sBot + t);

  return encodePNG(w, h, buf);
}

// Generate the full set
const sizes = [
  { name: '32x32.png',         size: 32 },
  { name: '128x128.png',       size: 128 },
  { name: '128x128@2x.png',    size: 256 },
  { name: 'icon.png',          size: 512 },
];

for (const { name, size } of sizes) {
  const png = renderIcon(size);
  const out = resolve(iconsDir, name);
  writeFileSync(out, png);
  console.log(`wrote ${out} (${png.length} bytes, ${size}x${size})`);
}

// Minimal ICO containing the 32x32 PNG (Windows accepts PNG-in-ICO since Vista)
function makeIco(pngBuf, size) {
  // ICONDIR
  const dir = Buffer.alloc(6);
  dir.writeUInt16LE(0, 0); // reserved
  dir.writeUInt16LE(1, 2); // type 1 = icon
  dir.writeUInt16LE(1, 4); // count
  // ICONDIRENTRY
  const entry = Buffer.alloc(16);
  entry[0] = size === 256 ? 0 : size; // width (0 = 256)
  entry[1] = size === 256 ? 0 : size; // height
  entry[2] = 0; // colors
  entry[3] = 0; // reserved
  entry.writeUInt16LE(1, 4);  // planes
  entry.writeUInt16LE(32, 6); // bpp
  entry.writeUInt32LE(pngBuf.length, 8); // size
  entry.writeUInt32LE(6 + 16, 12); // offset
  return Buffer.concat([dir, entry, pngBuf]);
}

const ico32 = renderIcon(32);
const ico64 = renderIcon(64);
const ico128 = renderIcon(128);
const ico256 = renderIcon(256);

function icoEntry(pngBuf, size) {
  const entry = Buffer.alloc(16);
  entry[0] = size === 256 ? 0 : size;
  entry[1] = size === 256 ? 0 : size;
  entry[2] = 0;
  entry[3] = 0;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(pngBuf.length, 8);
  return entry;
}

const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(4, 4); // 4 images

let offset = 6 + 16 * 4;
const entries = [icoEntry(ico32, 32), icoEntry(ico64, 64), icoEntry(ico128, 128), icoEntry(ico256, 256)];
entries.forEach((e, i) => {
  e.writeUInt32LE(offset, 12);
  offset += [ico32, ico64, ico128, ico256][i].length;
});
const ico = Buffer.concat([icoHeader, ...entries, ico32, ico64, ico128, ico256]);
writeFileSync(resolve(iconsDir, 'icon.ico'), ico);
console.log(`wrote ${resolve(iconsDir, 'icon.ico')} (${ico.length} bytes)`);

// macOS .icns: Tauri doesn't actually need a real .icns for Windows builds,
// but bundle config lists it. We provide a minimal placeholder.
// Real macOS users should regenerate with `tauri icon` after cloning.
const icnsPlaceholder = Buffer.from('icns'.charCodeAt(0) === 0x69 ? '' : '');
const icns = Buffer.concat([
  Buffer.from('icns', 'ascii'),
  (() => { const b = Buffer.alloc(4); b.writeUInt32BE(8, 0); return b; })(),
]);
// Use the 256 PNG embedded as ic09 (512x512) — but Tauri ignores for Windows. Write a stub.
writeFileSync(resolve(iconsDir, 'icon.icns'), Buffer.alloc(0));
console.log(`wrote ${resolve(iconsDir, 'icon.icns')} (placeholder)`);
