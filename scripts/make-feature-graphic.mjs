// Draws the Play Store feature graphic (1024x500) in the style of the app icon.
// Output: assets/feature-graphic-1024x500.png
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const W = 1024, H = 500;

const stars = [[60, 60, 2], [210, 30, 1.5], [330, 90, 2], [470, 40, 1.5], [520, 150, 2], [610, 70, 1.5],
  [960, 60, 2], [990, 210, 1.5], [880, 30, 1.5], [40, 300, 1.5], [420, 460, 1.5], [980, 420, 2], [700, 30, 1.5]]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dfe4ff" opacity="0.7"/>`).join('');

// A gem as the game draws it: a gold faceted diamond.
const gem = (x, y, s) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <polygon points="0,-22 16,0 0,22 -16,0" fill="#ffd34d"/>
    <polygon points="0,-22 16,0 0,0" fill="#ffe89a"/>
    <polygon points="0,22 -16,0 0,0" fill="#c9971c"/>
    <polygon points="0,-22 16,0 0,22 -16,0" fill="none" stroke="#fff3c4" stroke-width="2" opacity="0.8"/>
  </g>`;

// The icon's scene (designed on a 1024 square), redrawn here at 500 px tall on the right.
const scene = `
  <g transform="translate(470 0) scale(0.4883)">
    <circle cx="660" cy="300" r="130" fill="url(#goalGlow)"/>
    <ellipse cx="660" cy="318" rx="46" ry="14" fill="none" stroke="#5dff9e" stroke-width="9"/>
    <polygon points="700,322 720,330 560,1024 470,1024" fill="url(#beamSide)"/>
    <polygon points="640,316 700,322 470,1024 170,1024" fill="url(#beamTop)"/>
    <polygon points="640,316 700,322 470,1024 170,1024" fill="none" stroke="#c3caff" stroke-width="5" stroke-linejoin="round" opacity="0.8"/>
    <polygon points="668,330 674,330 330,1024 312,1024" fill="#c3caff" opacity="0.35"/>
    ${gem(662, 365, 0.9)}
    <ellipse cx="478" cy="676" rx="150" ry="40" fill="url(#shadow)"/>
    <circle cx="470" cy="548" r="138" fill="url(#ball)"/>
    <ellipse cx="420" cy="480" rx="44" ry="26" fill="#fff6e0" opacity="0.75" transform="rotate(-30 420 480)"/>
    <path d="M318 590 l-34 96 M282 520 l-48 134 M352 662 l-26 72" stroke="#c3caff" stroke-width="12" stroke-linecap="round" opacity="0.6"/>
  </g>
  <!-- gems floating beside the track, toward the goal -->
  ${gem(850, 330, 1.0)}${gem(905, 255, 0.8)}${gem(945, 190, 0.6)}`;

const font = `'Segoe UI', Roboto, system-ui, sans-serif`;
const text = `
  <text x="70" y="215" font-family="${font}" font-weight="800" font-size="88" fill="#ffffff" letter-spacing="-1">Beam Roller</text>
  <text x="74" y="275" font-family="${font}" font-weight="600" font-size="34" fill="#c3caff">Tilt. Roll. Beat the clock.</text>
  <g font-family="${font}" font-weight="600" font-size="22" fill="#ffffff">
    <rect x="72" y="315" rx="17" width="128" height="34" fill="#4654e0" opacity="0.85"/>
    <text x="136" y="339" text-anchor="middle">9 levels</text>
    <rect x="212" y="315" rx="17" width="186" height="34" fill="#4654e0" opacity="0.85"/>
    <text x="305" y="339" text-anchor="middle">Daily challenge</text>
    <rect x="410" y="315" rx="17" width="186" height="34" fill="#4654e0" opacity="0.85"/>
    <text x="503" y="339" text-anchor="middle">Race your ghost</text>
  </g>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="sky" cx="72%" cy="35%" r="85%">
      <stop offset="0" stop-color="#26306a"/>
      <stop offset="0.55" stop-color="#121a3c"/>
      <stop offset="1" stop-color="#0b1020"/>
    </radialGradient>
    <linearGradient id="beamTop" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#7f8cff"/><stop offset="1" stop-color="#4654e0"/>
    </linearGradient>
    <linearGradient id="beamSide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3341b8"/><stop offset="1" stop-color="#1c2470"/>
    </linearGradient>
    <radialGradient id="ball" cx="36%" cy="32%" r="70%">
      <stop offset="0" stop-color="#ffe3a8"/><stop offset="0.35" stop-color="#f0a04b"/>
      <stop offset="0.8" stop-color="#b4581c"/><stop offset="1" stop-color="#6e3010"/>
    </radialGradient>
    <radialGradient id="goalGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#8dffbd" stop-opacity="0.9"/><stop offset="1" stop-color="#2ecc71" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="shadow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#05081a" stop-opacity="0.55"/><stop offset="1" stop-color="#05081a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${stars}${scene}${text}
</svg>`;

mkdirSync('assets', { recursive: true });
await sharp(Buffer.from(svg)).png().toFile('assets/feature-graphic-1024x500.png');
console.log('Wrote assets/feature-graphic-1024x500.png');
