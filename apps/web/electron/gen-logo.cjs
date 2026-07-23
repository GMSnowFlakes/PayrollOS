const sharp = require('sharp');
const path = require('path');

const SIZE = 512;
const svg = `<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg">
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
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000" flood-opacity="0.4"/>
    </filter>
  </defs>
  <rect x="16" y="16" width="${SIZE - 32}" height="${SIZE - 32}" rx="96" ry="96" fill="url(#bg)" filter="url(#shadow)"/>
  <rect x="16" y="16" width="${SIZE - 32}" height="${SIZE / 2}" rx="96" ry="96" fill="#ffffff" opacity="0.03"/>
  <g filter="url(#shadow)">
    <ellipse cx="256" cy="344" rx="80" ry="20" fill="url(#accent)" opacity="0.5"/>
    <ellipse cx="256" cy="312" rx="80" ry="20" fill="url(#accent)" opacity="0.75"/>
    <ellipse cx="256" cy="280" rx="80" ry="20" fill="url(#accent)"/>
  </g>
  <text x="256" y="184" font-family="Segoe UI, Helvetica, Arial, sans-serif" font-size="128" font-weight="800"
        fill="#f1f5f9" text-anchor="middle" dominant-baseline="middle" letter-spacing="-4">P</text>
  <rect x="96" y="428" width="320" height="4" rx="2" fill="#fbbf24" opacity="0.3"/>
</svg>`;

sharp(Buffer.from(svg)).png().toFile(path.join(__dirname, '..', 'public', 'logo.png')).then(() => {
  console.log('Logo PNG generated: public/logo.png');
});
