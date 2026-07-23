// Generates a premium 256x256 ICO for PayrollOS using sharp + to-ico
// Design: Dark navy rounded square with a bold "P" mark + dollar/coins accent
const sharp = require('sharp');
const toIco = require('to-ico');
const fs = require('fs');
const path = require('path');

const SIZE = 256;

const svg = `
<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="accent" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#d97706"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="3" stdDeviation="4" flood-color="#000" flood-opacity="0.4"/>
    </filter>
  </defs>

  <rect x="8" y="8" width="${SIZE - 16}" height="${SIZE - 16}" rx="48" ry="48" fill="url(#bg)" filter="url(#shadow)"/>
  <rect x="8" y="8" width="${SIZE - 16}" height="${SIZE / 2}" rx="48" ry="48" fill="#ffffff" opacity="0.03"/>

  <!-- Coin stack accent -->
  <g filter="url(#shadow)">
    <ellipse cx="128" cy="172" rx="40" ry="10" fill="url(#accent)" opacity="0.5"/>
    <ellipse cx="128" cy="156" rx="40" ry="10" fill="url(#accent)" opacity="0.75"/>
    <ellipse cx="128" cy="140" rx="40" ry="10" fill="url(#accent)"/>
  </g>

  <!-- "P" letter mark -->
  <text x="128" y="92" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="64" font-weight="800"
        fill="#f1f5f9" text-anchor="middle" dominant-baseline="middle" letter-spacing="-2">P</text>

  <rect x="48" y="214" width="160" height="2" rx="1" fill="#fbbf24" opacity="0.3"/>
</svg>
`;

(async () => {
  const pngBuffer = await sharp(Buffer.from(svg))
    .resize(SIZE, SIZE)
    .png()
    .toBuffer();

  const sizes = [256, 128, 64, 48, 32, 16];
  const pngs = [];
  for (const s of sizes) {
    const buf = await sharp(pngBuffer).resize(s, s).png().toBuffer();
    pngs.push(buf);
  }

  const ico = await toIco(pngs);
  const outPath = path.join(__dirname, 'icon.ico');
  fs.writeFileSync(outPath, ico);
  console.log(`Icon generated: ${outPath} (${ico.length} bytes)`);
})();
