// Draws the site's pictures that don't need a browser: the Rex Deck and Print Deck stills (a whole Stream Deck+, keys
// and touch strip, from the made-up decks in decks.mjs) as WebP at 1x and 2x, the Open Graph picture, and the
// favicon set drawn from icon.svg. Needs rsvg-convert, cwebp and ImageMagick (magick).
//
// Usage: node tools/pictures.mjs

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { decks, svgUrl } from "./decks.mjs";

const site = resolve(fileURLToPath(import.meta.url), "../..");
const images = join(site, "images");
mkdirSync(images, { recursive: true });

const png = (svg, width) => execFileSync("rsvg-convert", ["-w", String(width)], { input: svg });
const webp = (pixels, path) => execFileSync("cwebp", ["-quiet", "-q", "88", "-m", "6", "-o", path, "--", "-"], { input: pixels });

const stills = [["rex", "home"], ["rex", "inbox"], ["print", "home"], ["print", "both"]];
for (const [id, strip] of stills) {
  const svg = device(decks[id], decks[id].strips[strip]);
  for (const width of [800, 1600]) webp(png(svg, width), join(images, `${id}-deck-${strip}-${width}.webp`));
}

// Open Graph: the two decks side by side under the site's name, 1200 × 630.
const deckWidth = 540;
const deckHeight = Math.round((deckWidth * 466) / 800);
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#1e1e2e"/>
  <text x="40" y="104" font-family="Helvetica Neue, Arial, sans-serif" font-size="58" font-weight="700" fill="#cdd6f4">Stream Deck+ tools for the Mac</text>
  <text x="40" y="160" font-family="Helvetica Neue, Arial, sans-serif" font-size="30" fill="#a6adc8">Pocket Deck · Rex Deck · Print Deck · deck-attention</text>
  <image x="40" y="236" width="${deckWidth}" height="${deckHeight}" href="${svgUrl(device(decks.rex, decks.rex.strips.home))}"/>
  <image x="620" y="236" width="${deckWidth}" height="${deckHeight}" href="${svgUrl(device(decks.print, decks.print.strips.home))}"/>
</svg>`;
writeFileSync(join(site, "og.png"), png(og, 1200));

// The favicon set: a 32 px favicon.ico, and an apple-touch-icon with the icon at 140 px on a solid 180 px square.
const icon = readFileSync(join(site, "icon.svg"));
execFileSync("magick", ["png:-", join(site, "favicon.ico")], { input: png(icon, 32) });
const touch = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><rect width="180" height="180" fill="#1e1e2e"/><image x="20" y="20" width="140" height="140" href="${svgUrl(icon.toString().replace(/<style>[\s\S]*<\/style>/, "<style>.case { fill: #1e1e2e; } .strip { fill: #7f849c; }</style>"))}"/></svg>`;
writeFileSync(join(site, "apple-touch-icon.png"), png(touch, 180));

console.log(`Wrote ${stills.length * 2} stills, og.png, favicon.ico and apple-touch-icon.png`);

// The same 800 × 466 device the plugins' own previews draw: keys 144 px on a 160 px pitch, the strip in four quarters.
function device(deck, strip) {
  const keys = deck.keys.map(({ svg }, index) => place(svg, 88 + (index % 4) * 160, 18 + Math.floor(index / 4) * 160)).join("\n");
  const quarters = [0, 1, 2, 3].map((region) => place(deck.region(region, strip), region * 200, 348)).join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="466" viewBox="0 0 800 466">
    <rect width="800" height="466" rx="28" fill="#101015"/>
    ${keys}
    <rect y="342" width="800" height="112" rx="10" fill="#050507"/>
    ${quarters}
  </svg>`;
}

// Each key is its own image: nested inline, the keys' gradients would share ids and the first key's would tint them all.
function place(svg, x, y) {
  const width = /width="(\d+)"/.exec(svg)?.[1];
  const height = /height="(\d+)"/.exec(svg)?.[1];
  return `<image x="${x}" y="${y}" width="${width}" height="${height}" href="${svgUrl(svg)}"/>`;
}
