// Compact avatar config -> deterministic 2D portrait renderer (SVG data URL).
// No large base64 stored in Firebase; portraits are generated client-side from saved config.
export const DEFAULT_AVATAR = { skin: 0, hair: 0, shirt: 0, pants: 0, shoes: 0, headwear: 'none', accessory: 'none' };

const SKINS = ['#f5c9a0', '#e0a878', '#c68642', '#8d5524', '#5c3317'];
const HAIRS = ['#1a1a1a', '#3b2416', '#8b5a2b', '#d4a017', '#c0392b', '#9b59b6'];
const SHIRTS = ['#22d3ee', '#ff2d4a', '#22c55e', '#facc15', '#a855f7', '#1f2937'];

export function normalizeAvatar(a) {
  return { ...DEFAULT_AVATAR, ...(a || {}) };
}

// Returns an SVG string for a circular avatar portrait.
export function avatarSvg(avatar, size = 48) {
  const a = normalizeAvatar(avatar);
  const skin = SKINS[a.skin % SKINS.length] || SKINS[0];
  const hair = HAIRS[a.hair % HAIRS.length] || HAIRS[0];
  const shirt = SHIRTS[a.shirt % SHIRTS.length] || SHIRTS[0];
  const r = size / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${r}" cy="${r}" r="${r}" fill="#1a2a3a"/>
    <circle cx="${r}" cy="${r * 1.05}" r="${r * 0.38}" fill="${skin}"/>
    <ellipse cx="${r}" cy="${r * 0.62}" rx="${r * 0.42}" ry="${r * 0.22}" fill="${hair}"/>
    <rect x="${r * 0.62}" y="${r * 1.25}" width="${r * 0.76}" height="${r * 0.5}" rx="${r * 0.15}" fill="${shirt}"/>
  </svg>`;
}

// Cache generated portrait data URLs by config hash.
const cache = new Map();
export function avatarDataUrl(avatar, size = 48) {
  const a = normalizeAvatar(avatar);
  const key = JSON.stringify(a) + ':' + size;
  if (cache.has(key)) return cache.get(key);
  const svg = avatarSvg(a, size);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  cache.set(key, url);
  return url;
}

export function avatarHash(avatar) {
  const a = normalizeAvatar(avatar);
  return [a.skin, a.hair, a.shirt, a.pants, a.shoes].join('-');
}
