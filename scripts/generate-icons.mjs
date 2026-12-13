#!/usr/bin/env node
// Builds the app icons from assets/jm-mark.png: the owner's JM mark (white on black), cropped
// square and centred, without the name line (a placeholder logo for now).
// Each icon keeps the mark centred, with room around it for the platform's mask.
// Usage: node scripts/generate-icons.mjs   (writes public/icons/; needs ffmpeg)

import { mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(repo, "assets/jm-mark.png");
const OUT = path.join(repo, "public/icons");
// In the master the mark spans this share of the width; it is centred both ways.
const MARK_IN_MASTER = 680 / 696;

// name → [size px, share of the icon's width the mark takes, cut to a circle?]
// Installed-app icons stay square: iOS and Android cut their own shape.
const ICONS = {
  "favicon-48.png": [48, 0.7, true], // browser tab: round, see-through corners; mark inside the circle
  "icon-192.png": [192, 0.64],
  "icon-512.png": [512, 0.64],
  "apple-touch-icon.png": [180, 0.62], // iOS rounds the corners
  "icon-maskable-512.png": [512, 0.5], // Android masks to a circle: keep inside the safe zone
};

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
// A smooth-edged circle: alpha fades over one pixel at the rim.
const CIRCLE = "format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*clip(W/2-hypot(X-(W-1)/2,Y-(H-1)/2),0,1)'";
for (const [name, [size, share, round]] of Object.entries(ICONS)) {
  const scaled = Math.round((size * share) / MARK_IN_MASTER);
  const r = spawnSync("ffmpeg", [
    "-v", "error", "-y", "-i", SRC,
    "-vf", `scale=${scaled}:${scaled}:flags=lanczos,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=black,${round ? CIRCLE : "format=rgb24"}`,
    path.join(OUT, name),
  ]);
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${name}: ${r.stderr}`);
}
console.log(`wrote ${Object.keys(ICONS).length} icons to public/icons/`);
