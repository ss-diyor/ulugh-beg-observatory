// Dimensions in metres. Axes: +x east, +y up, +z south. Origin: drum centre at courtyard level.
export const LAT = 39.6747;           // Samarkand, degrees north
export const OBLIQUITY = 23.5136;     // early 15th century

export const ARC = {
  R: 40.2,                           // 1 degree = 70.2 cm on the scale
  cy: 29, cz: 19,                    // the aperture sits at the centre of the arc
  phi0: 0, phi1: 70,                 // zenith distance covered by the structure
  altMin: 20, altMax: 80,            // graduated part, as solar altitude
  gap: 0.255, rail: 0.56, half: 1.2, // half-gap, rail outer edge, trench half-width
  south: 19.8
};
export const FLOOR = 1.0;
export const DRUM = {
  storeys: [
    { R: 23.0, Ri: 20.6, y0: 1.0, y1: 10.4, bays: 24, w: 3.4, sill: 1.35, spring: 5.5, rise: 2.5, depth: 1.1, band: [9.0, 9.85], frame: 8.55 },
    { R: 22.2, Ri: 20.2, y0: 10.4, y1: 20.2, bays: 24, w: 3.1, sill: 11.7, spring: 15.3, rise: 2.2, depth: 0.8, band: [18.75, 19.65], frame: 18.2 },
    { R: 21.4, Ri: 19.9, y0: 20.2, y1: 29.2, bays: 48, w: 1.66, sill: 21.5, spring: 24.7, rise: 1.25, depth: 0.5, band: [26.75, 28.1], frame: 26.4 }
  ],
  roof: 29.2, slab: 28.6, parapet: 30.7,
  slot: { half: 0.45, y: 28.3, z: 18.3 } // meridian slot for the noon sun
};
export const PORTAL = { x: 27.2, half: 6.6, top: 17.6, w: 7.4, spring: 7.6, rise: 4.0, depth: 3.6 };
export const SITE = { court: 38, lower: 50, yLower: -2.4, yHill: -4.2, yPlain: -21 };
export const CUT = { x: -1.23, z: 27, floor: -14, closed: 45 };

export const rad = d => d * Math.PI / 180;
export const deg = r => r * 180 / Math.PI;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Point on the meridian plane at a zenith distance (deg), offset outward from the scale.
export function arcPoint(phi, off = 0) {
  const p = rad(phi), r = ARC.R + off;
  return { y: ARC.cy - r * Math.cos(p), z: ARC.cz - r * Math.sin(p) };
}
// Height of the (offset) arc above a given z.
export function arcY(z, off = 0) {
  const r = ARC.R + off, d = Math.max(0, ARC.cz - z);
  return d >= r ? Infinity : ARC.cy - Math.sqrt(r * r - d * d);
}
// Four-centred arch profile, s = 0 at the crown and 1 at the springing.
export const archShape = s => 0.8 * Math.sqrt(Math.max(0, 1 - s * s)) + 0.2 * (1 - s);

// Sun: day 0 = spring equinox (20 March).
export const declination = day => deg(Math.asin(Math.sin(rad(OBLIQUITY)) * Math.sin(2 * Math.PI * day / 365.25)));
export const noonAltitude = day => 90 - LAT + declination(day);

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
export const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 9, y * 2.1) * .28 + noise(x * 4.3, y * 4.3 + 5) * .17;

// Centre line (z) of the approach path for a given x.
export const pathZ = x => x < 140 ? 0 : 20 * (1 - Math.cos((x - 140) / 70));

export function hillHeight(x, z) {
  const r = Math.hypot(x, z), t = clamp((r - 56) / 88, 0, 1);
  const base = lerp(SITE.yHill, SITE.yPlain, 1 - Math.pow(1 - t, 1.7) * (1 - t * .55));
  const calm = x > 0 ? smooth(3.5, 16, Math.abs(z - pathZ(x))) : 1;
  let h = base + (fbm(x * .045 + 3, z * .045) - .5) * 5 * smooth(56, 95, r) * calm;
  h += (fbm(x * .009, z * .009 + 7) - .5) * 16 * smooth(170, 420, r);
  // Zeravshan foothills, highest to the south
  const south = .35 + .65 * smooth(-.4, .7, z / (r || 1));
  const ridge = 1 - Math.abs(fbm(x * .0021 + 11, z * .0021 + 2) * 2 - 1);
  return h + smooth(650, 1500, r) * south * (30 + 210 * ridge * ridge);
}
export function siteHeight(x, z) {
  const r = Math.hypot(x, z);
  return r < SITE.court + .4 ? 0 : r < SITE.lower + .4 ? SITE.yLower : hillHeight(x, z);
}
