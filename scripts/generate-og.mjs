#!/usr/bin/env node
/**
 * Generate the social preview card and PNG icons from source SVG definitions.
 * Run with: pnpm og
 */
import { mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const PUBLIC = join(ROOT, 'public');

const SANS = "'Lato', 'DejaVu Sans', 'Liberation Sans', sans-serif";
const SERIF = "'DejaVu Serif', Georgia, serif";
const MONO = "'DejaVu Sans Mono', 'Liberation Mono', monospace";

const ogSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a0f16"/>
      <stop offset="0.55" stop-color="#06080b"/>
      <stop offset="1" stop-color="#070b10"/>
    </linearGradient>
    <radialGradient id="glowLime" cx="86%" cy="18%" r="58%">
      <stop offset="0" stop-color="#b8f26b" stop-opacity="0.24"/>
      <stop offset="0.5" stop-color="#b8f26b" stop-opacity="0.07"/>
      <stop offset="1" stop-color="#b8f26b" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowCyan" cx="8%" cy="96%" r="52%">
      <stop offset="0" stop-color="#6fe3e1" stop-opacity="0.14"/>
      <stop offset="1" stop-color="#6fe3e1" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lime" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#dcffa8"/>
      <stop offset="0.55" stop-color="#b8f26b"/>
      <stop offset="1" stop-color="#7fdc62"/>
    </linearGradient>
    <linearGradient id="word" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#dcffa8"/>
      <stop offset="0.48" stop-color="#b8f26b"/>
      <stop offset="1" stop-color="#6fe3e1"/>
    </linearGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="#ffffff" stroke-opacity="0.045" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glowLime)"/>
  <rect width="1200" height="630" fill="url(#glowCyan)"/>

  <!-- giant terminal watermark -->
  <text x="760" y="452" font-family="${MONO}" font-size="300" font-weight="700" fill="#b8f26b" opacity="0.055" letter-spacing="-18">&gt;_</text>

  <!-- brand -->
  <rect x="72" y="58" width="52" height="52" rx="15" fill="url(#lime)"/>
  <path d="M86 74 96 84 86 94" fill="none" stroke="#07110a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M101 94h10" fill="none" stroke="#07110a" stroke-width="6" stroke-linecap="round"/>
  <text x="140" y="94" font-family="${SANS}" font-size="30" font-weight="700" fill="#eef3f8" letter-spacing="-0.5">sealanco<tspan fill="#7f8ea3" font-weight="400">.blog</tspan></text>

  <text x="1128" y="90" text-anchor="end" font-family="${MONO}" font-size="17" fill="#8b98a9" letter-spacing="2.5">GNU/LINUX · EMACS · BASH · C · PYTHON</text>

  <!-- headline -->
  <text x="70" y="278" font-family="${SANS}" font-size="96" font-weight="700" fill="#eef3f8" letter-spacing="-3.5">Linux, código e</text>
  <text x="68" y="398" font-family="${SERIF}" font-size="118" font-style="italic" font-weight="700" fill="url(#word)" letter-spacing="-3">liberdade.</text>

  <text x="74" y="466" font-family="${SANS}" font-size="27" fill="#b5c1d0">Notes on free software, small tools and the craft of writing code.</text>

  <line x1="72" y1="512" x2="1128" y2="512" stroke="#ffffff" stroke-opacity="0.1"/>

  <!-- footer -->
  <text x="72" y="558" font-family="${SANS}" font-size="25" font-weight="700" fill="#eef3f8">Sérgio A. A. Coutinho</text>
  <text x="72" y="592" font-family="${MONO}" font-size="17" fill="#7f8ea3">Portugal · 45 years old · GNU/Linux user</text>

  <rect x="866" y="534" width="262" height="48" rx="14" fill="#06090d" fill-opacity="0.8" stroke="#b8f26b" stroke-opacity="0.28"/>
  <circle cx="888" cy="558" r="5" fill="#b8f26b"/>
  <text x="904" y="564" font-family="${MONO}" font-size="17" fill="#eef3f8"><tspan fill="#b8f26b">$</tspan> echo "stay curious"</text>

  <!-- frame -->
  <rect x="0.5" y="0.5" width="1199" height="629" fill="none" stroke="#ffffff" stroke-opacity="0.09"/>
</svg>
`;

async function main() {
  await mkdir(PUBLIC, { recursive: true });

  const ogBuffer = Buffer.from(ogSvg);
  await sharp(ogBuffer).png({ compressionLevel: 9 }).toFile(join(PUBLIC, 'og.png'));

  const faviconSvg = await readFile(join(PUBLIC, 'favicon.svg'));
  const icons = [
    { name: 'favicon-32.png', size: 32 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'icon-192.png', size: 192 },
    { name: 'icon-512.png', size: 512 },
  ];

  for (const icon of icons) {
    await sharp(faviconSvg, { density: 384 }).resize(icon.size, icon.size).png().toFile(join(PUBLIC, icon.name));
  }

  console.log('Generated public/og.png and PNG icons.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
