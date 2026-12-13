#!/usr/bin/env node
// Draws the app icon (a gold peak with a star over a dark night sky) as PNG and SVG.
// Dependency-free: rasterizes with signed-distance tests and encodes PNG with node:zlib.
// Usage: node scripts/generate-icons.mjs   (writes public/icons/)

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

const BG = [163, 48, 27]; // panel vermilion (top of the sky)
const RING = [255, 201, 77]; // accent saffron
const GOLD = [255, 201, 77];
const GOLD_DARK = [217, 150, 43];
const STAR = [255, 242, 222];
const SKY_END = [74, 19, 12]; // inset rust (bottom of the sky)

// Shapes in a 0..1 coordinate space.
const peak = [[0.18, 0.78], [0.5, 0.26], [0.82, 0.78]];
const peakShadow = [[0.5, 0.26], [0.82, 0.78], [0.5, 0.78]];
const snow = [[0.5, 0.26], [0.6, 0.42], [0.54, 0.39], [0.5, 0.44], [0.46, 0.39], [0.4, 0.42]];

function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inStar(x, y, cx, cy, r) {
  const pts = [];
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI / 4) * k - Math.PI / 2;
    const rr = k % 2 === 0 ? r : r * 0.32;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return inPoly(x, y, pts);
}

function colorAt(x, y, opaque = false) {
  const dx = x - 0.5;
  const dy = y - 0.5;
  const d = Math.hypot(dx, dy);
  if (!opaque) {
    if (d > 0.5) return null; // transparent outside the disc
    if (d > 0.46) return RING;
  }
  if (inStar(x, y, 0.5, 0.15, 0.075)) return STAR;
  if (inPoly(x, y, snow)) return STAR;
  if (inPoly(x, y, peakShadow)) return GOLD_DARK;
  if (inPoly(x, y, peak)) return GOLD;
  // Sky gradient
  const t = Math.min(1, Math.max(0, y));
  return BG.map((c, i) => Math.round(c + t * (SKY_END[i] - c)));
}

// `scale` < 1 shrinks the artwork toward the centre (maskable icons must keep it in the inner 80%).
function render(size, opaque = false, scale = 1) {
  const SS = 4; // supersampling for smooth edges
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0; // filter: none
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++)
        for (let sx = 0; sx < SS; sx++) {
          const u = 0.5 + ((px + (sx + 0.5) / SS) / size - 0.5) / scale;
          const v = 0.5 + ((py + (sy + 0.5) / SS) / size - 0.5) / scale;
          const c = colorAt(u, v, opaque);
          if (c) { r += c[0]; g += c[1]; b += c[2]; a += 255; }
        }
      const n = SS * SS;
      const o = py * (size * 4 + 1) + 1 + px * 4;
      const cov = a / 255;
      raw[o] = cov ? Math.round(r / cov) : 0;
      raw[o + 1] = cov ? Math.round(g / cov) : 0;
      raw[o + 2] = cov ? Math.round(b / cov) : 0;
      raw[o + 3] = Math.round(a / n);
    }
  }
  return png(size, size, raw);
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const pts = (poly) => poly.map(([x, y]) => `${(x * 100).toFixed(1)},${(y * 100).toFixed(1)}`).join(" ");
const starPts = (() => {
  const p = [];
  for (let k = 0; k < 8; k++) {
    const a = (Math.PI / 4) * k - Math.PI / 2;
    const rr = k % 2 === 0 ? 7.5 : 2.4;
    p.push(`${(50 + Math.cos(a) * rr).toFixed(1)},${(15 + Math.sin(a) * rr).toFixed(1)}`);
  }
  return p.join(" ");
})();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(${BG})"/><stop offset="1" stop-color="rgb(${SKY_END})"/></linearGradient></defs>
<circle cx="50" cy="50" r="50" fill="rgb(${RING})"/><circle cx="50" cy="50" r="46" fill="url(#sky)"/>
<polygon points="${pts(peak)}" fill="rgb(${GOLD})"/><polygon points="${pts(peakShadow)}" fill="rgb(${GOLD_DARK})"/>
<polygon points="${pts(snow)}" fill="rgb(${STAR})"/><polygon points="${starPts}" fill="rgb(${STAR})"/>
</svg>
`;

mkdirSync(OUT, { recursive: true });
for (const size of [192, 512]) writeFileSync(path.join(OUT, `icon-${size}.png`), render(size));
// iOS home-screen icon: full-bleed and opaque; iOS rounds the corners itself.
writeFileSync(path.join(OUT, "apple-touch-icon.png"), render(180, true));
// Maskable icon for Android: opaque background, art kept inside the central safe zone.
writeFileSync(path.join(OUT, "icon-maskable-512.png"), render(512, true, 0.75));
writeFileSync(path.join(OUT, "icon.svg"), svg);
console.log(`icons written to ${path.relative(process.cwd(), OUT)}`);
