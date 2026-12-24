// Procedural canvas textures. Every generator returns { map, normalMap, size } with size in metres per repeat.
import * as THREE from 'three';
import { rng, clamp } from './config.js';

let ANISO = 8;
export const setAnisotropy = n => { ANISO = Math.min(12, n); };

function canvas(w, h, fill) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (fill) { g.fillStyle = fill; g.fillRect(0, 0, w, h); }
  return [c, g];
}
function toTex(c, srgb = true, clampV = false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.wrapT = clampV ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = ANISO;
  return t;
}
// Height canvas (grey) to tangent-space normal map, wrapping at the edges.
function normals(c, k = 2) {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data;
  const [o, g] = canvas(w, h), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) {
    const up = ((y - 1 + h) % h) * w, dn = ((y + 1) % h) * w, me = y * w;
    for (let x = 0; x < w; x++) {
      const dx = (s[(me + (x + w - 1) % w) * 4] - s[(me + (x + 1) % w) * 4]) / 255 * k;
      const dy = (s[(dn + x) * 4] - s[(up + x) * 4]) / 255 * k;
      const l = 1 / Math.hypot(dx, dy, 1), i = (me + x) * 4;
      d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  return toTex(o, false);
}
function grain(g, amount, r) {
  const { width: w, height: h } = g.canvas, im = g.getImageData(0, 0, w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
// Soft blob repeated across edges so the tile stays seamless.
function blob(g, x, y, rad, col, a) {
  const { width: w, height: h } = g.canvas;
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
    const X = x + ox, Y = y + oy;
    if (X + rad < 0 || Y + rad < 0 || X - rad > w || Y - rad > h) continue;
    const q = g.createRadialGradient(X, Y, 0, X, Y, rad);
    q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = q; g.fillRect(X - rad, Y - rad, rad * 2, rad * 2);
  }
}
const rgb = (c, k = 1) => `rgb(${c.map(v => clamp(v * k, 0, 255) | 0)})`;

const GLAZE = [74, 146, 146], TURQ = [38, 148, 156], COBALT = [30, 62, 128], CREAM = [226, 214, 186], OCHRE = [190, 138, 66];

// Flat square Timurid bricks (27 x 5.5 cm). Pattern(c, r) may return a glaze colour.
function brickwork(cols, rows, size, seed, pattern) {
  const N = 1024, r = rng(seed), [c, g] = canvas(N, N, '#b3a285'), [hc, hg] = canvas(N, N, '#4a4a4a');
  const bw = N / cols, bh = N / rows, m = Math.max(1.6, bh * .17);
  const tones = [[196, 152, 108], [205, 164, 120], [187, 141, 98], [211, 172, 130], [178, 130, 90], [200, 157, 116]];
  for (let y = 0; y < rows; y++) for (let x = -1; x < cols; x++) {
    const px = (x + (y % 2 ? .5 : 0)) * bw, py = y * bh, seedx = (x + cols) % cols;
    const local = rng(seed * 977 + y * 131 + seedx * 17), glaze = pattern && pattern(seedx, y, y % 2);
    const base = glaze || tones[local() * tones.length | 0], k = .9 + local() * .2;
    const jx = local() * m * .5, jy = local() * m * .3;
    g.fillStyle = rgb(base, k); g.fillRect(px + m / 2 + jx, py + m / 2 + jy, bw - m, bh - m);
    g.fillStyle = `rgba(60,34,18,.22)`; g.fillRect(px + m / 2 + jx, py + bh - m / 2 - m * .5, bw - m, m * .5);
    const lum = 175 + local() * 60 | 0;
    hg.fillStyle = `rgb(${lum},${lum},${lum})`; hg.fillRect(px + m / 2 + jx, py + m / 2 + jy, bw - m, bh - m);
    if (local() < .07) { hg.fillStyle = g.fillStyle = 'rgba(70,48,32,.5)'; const s = bh * (.3 + local() * .5); g.fillRect(px + local() * bw, py + m, s, s * .6); hg.fillRect(px + local() * bw, py + m, s, s * .6); }
  }
  for (let i = 0; i < 34; i++) blob(g, r() * N, r() * N, 60 + r() * 190, r() < .5 ? '92,62,40' : '236,214,176', .05 + r() * .09);
  grain(g, 20, r); grain(hg, 26, r);
  return { map: toTex(c), normalMap: normals(hc, 2.2), size };
}
export const brick = () => brickwork(8, 30, 2.2, 7);
// Banna'i: glazed bricks set in the bond to draw a lozenge net.
export const bannai = () => brickwork(16, 64, 4.7, 11, (x, y, odd) => {
  const u = x * 2 + (odd ? 1 : 0), v = Math.floor(y / 2) % 32;
  if ((u + v) % 32 < 2 || (u - v + 64) % 32 < 2) return GLAZE;
  if (Math.abs(((u + 16) % 32) - 16) + Math.abs(v - 16) <= 1) return COBALT;
  return null;
});

function masonry({ N = 1024, size, rows, minW, maxW, tones, joint, seed, j = 5, bump = 2, cut = 1 }) {
  const r = rng(seed), [c, g] = canvas(N, N, joint), [hc, hg] = canvas(N, N, '#303030'), bh = N / rows;
  for (let y = 0; y < rows; y++) {
    const xs = []; let x = 0; while (x < N - N * minW) { xs.push(x); x += N * (minW + r() * (maxW - minW)); } xs.push(N);
    const off = r() * N;
    for (let i = 0; i < xs.length - 1; i++) {
      const w = xs[i + 1] - xs[i], t = tones[r() * tones.length | 0], k = .92 + r() * .16, lum = 150 + r() * 70 | 0;
      for (const o of [0, -N]) {
        const X = xs[i] + off + o; if (X > N || X + w < 0) continue;
        g.fillStyle = rgb(t, k); g.fillRect(X + j / 2, y * bh + j / 2, w - j, bh - j);
        g.fillStyle = 'rgba(255,246,224,.2)'; g.fillRect(X + j / 2, y * bh + j / 2, w - j, 3 * cut);
        g.fillStyle = 'rgba(50,36,24,.2)'; g.fillRect(X + j / 2, (y + 1) * bh - j / 2 - 3 * cut, w - j, 3 * cut);
        hg.fillStyle = `rgb(${lum},${lum},${lum})`; hg.fillRect(X + j / 2, y * bh + j / 2, w - j, bh - j);
      }
    }
  }
  for (let i = 0; i < 40; i++) blob(g, r() * N, r() * N, 30 + r() * 170, r() < .55 ? '96,80,60' : '250,238,212', .04 + r() * .09);
  for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, s = 1 + r() * 4; blob(hg, x, y, s * 2, '40,40,40', .5); blob(g, x, y, s * 1.6, '80,66,50', .25); }
  grain(g, 16, r); grain(hg, 18, r);
  return { map: toTex(c), normalMap: normals(hc, bump), size };
}
export const stone = () => masonry({ size: 3.2, rows: 8, minW: .16, maxW: .3, seed: 21, joint: '#8d7d66', tones: [[196, 182, 154], [206, 193, 166], [186, 170, 142], [201, 184, 150]] });
export const paving = () => masonry({ size: 4.8, rows: 7, minW: .13, maxW: .22, seed: 33, joint: '#8f8069', j: 6, bump: 1.4, tones: [[190, 174, 146], [201, 186, 158], [180, 163, 135], [194, 172, 138]] });
export const roofing = () => masonry({ size: 3, rows: 10, minW: .1, maxW: .1001, seed: 41, joint: '#9b8768', j: 5, bump: 1.3, tones: [[196, 162, 123], [201, 168, 129], [191, 156, 117]] });

export function marble() {
  const N = 1024, r = rng(5), [c, g] = canvas(N, N, '#dcd8cd'), [hc, hg] = canvas(N, N, '#c8c8c8');
  for (let i = 0; i < 46; i++) blob(g, r() * N, r() * N, 60 + r() * 220, r() < .5 ? '176,176,172' : '255,253,246', .1 + r() * .14);
  for (let i = 0; i < 30; i++) {
    let x = r() * N, y = r() * N, a = .7 + r() * .6; g.lineWidth = .6 + r() * 2.6; g.strokeStyle = `rgba(112,116,120,${.12 + r() * .25})`;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 26; k++) { a += (r() - .5) * .7; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); }
    g.stroke();
  }
  for (const q of [0, N / 2]) { // slab joints
    g.fillStyle = 'rgba(92,86,74,.75)'; g.fillRect(0, q, N, 4); g.fillRect(q ? 0 : N * .5, q, 4, N / 2);
    hg.fillStyle = '#404040'; hg.fillRect(0, q, N, 4); hg.fillRect(q ? 0 : N * .5, q, 4, N / 2);
  }
  grain(g, 7, r);
  return { map: toTex(c), normalMap: normals(hc, 1.2), size: 2.8 };
}

// Eight-point star and cross tessellation, two repeats across.
function starCross(g, hg, N, y0, cell, nx, ny, ground, star, core) {
  const poly = (G, x, y, R, col) => { G.fillStyle = col; G.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? R * .765 : R; G.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } G.closePath(); G.fill(); };
  g.fillStyle = rgb(CREAM); g.fillRect(0, y0, nx * cell, ny * cell); if (hg) { hg.fillStyle = '#555'; hg.fillRect(0, y0, nx * cell, ny * cell); }
  const r = rng(3), gr = cell * .03;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { // crosses sit at cell corners
    const x = i * cell, y = y0 + j * cell; g.save(); g.beginPath(); g.rect(0, y0, nx * cell, ny * cell); g.clip();
    const k = .9 + ((i % nx) * 7 + (j % ny) * 3) % 5 * .04;
    g.fillStyle = rgb(ground, k);
    g.beginPath(); const a = cell * .5 - gr, b = cell * .207 - gr * .4;
    [[a, 0], [b, b], [0, a], [-b, b], [-a, 0], [-b, -b], [0, -a], [b, -b]].forEach(p => g.lineTo(x + p[0], y + p[1])); g.closePath(); g.fill();
    g.restore();
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + .5) * cell, y = y0 + (j + .5) * cell;
    poly(g, x, y, cell * .5 - gr * .4, rgb(star, .9 + r() * .2)); poly(g, x, y, cell * .3, rgb(CREAM)); poly(g, x, y, cell * .26, rgb(core, .95 + r() * .1)); poly(g, x, y, cell * .09, rgb(OCHRE));
    if (hg) poly(hg, x, y, cell * .47, '#bbb');
  }
}
export function tile() {
  const N = 512, r = rng(8), [c, g] = canvas(N, N), [hc, hg] = canvas(N, N);
  starCross(g, hg, N, 0, N / 2, 2, 2, COBALT, TURQ, COBALT);
  for (let i = 0; i < 10; i++) blob(g, r() * N, r() * N, 20 + r() * 60, '196,166,128', .28);
  grain(g, 14, r);
  return { map: toTex(c), normalMap: normals(hc, .8), size: 1.5 };
}
// Horizontal frieze; v runs 0..1 over the band height.
export function band() {
  const W = 1024, H = 256, r = rng(9), [c, g] = canvas(W, H, rgb(COBALT)), [hc, hg] = canvas(W, H, '#999');
  starCross(g, null, W, H / 2 - 64, 128, 8, 1, COBALT, TURQ, COBALT);
  g.fillStyle = rgb(CREAM); for (const y of [0, 44, H - 50, H - 6]) g.fillRect(0, y, W, 6);
  for (let i = 0; i < 32; i++) for (const y of [8, H - 42]) { g.fillStyle = rgb(i % 2 ? TURQ : COBALT, .92 + r() * .16); g.fillRect(i * 32 + 2, y, 28, 34); if (i % 2 === 0) { g.fillStyle = rgb(OCHRE); g.fillRect(i * 32 + 11, y + 12, 10, 10); } }
  hg.fillStyle = '#555'; for (let i = 0; i <= 32; i++) hg.fillRect(i * 32 - 1, 0, 3, H);
  for (let i = 0; i < 12; i++) blob(g, r() * W, r() * H, 16 + r() * 50, '198,164,126', .34);
  grain(g, 14, r);
  return { map: toTex(c), normalMap: normals(hc, .8), size: 5 };
}
// Pierced window grille.
export function lattice() {
  const N = 512, r = rng(12), [c, g] = canvas(N, N, '#1d1a18'), [hc, hg] = canvas(N, N, '#000');
  for (const [G, col] of [[g, '#c7b189'], [hg, '#fff']]) {
    G.strokeStyle = col; G.lineWidth = 15; const s = N / 4;
    for (let i = -4; i <= 8; i++) { G.beginPath(); G.moveTo(i * s, 0); G.lineTo(i * s + N, N); G.moveTo(i * s, N); G.lineTo(i * s + N, 0); G.stroke(); }
    G.lineWidth = 11; for (let y = 0; y <= 4; y++) for (let x = 0; x <= 4; x++) { G.beginPath(); G.arc(x * s, y * s, s * .3, 0, 7); G.stroke(); }
  }
  grain(g, 16, r);
  return { map: toTex(c), normalMap: normals(hc, 1.6), size: 1.3 };
}
export function wood() {
  const N = 512, r = rng(14), [c, g] = canvas(N, N, '#6d4a2e'), [hc, hg] = canvas(N, N, '#888');
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,24,12' : '150,108,70'},${.06 + r() * .14})`; g.fillRect(r() * N, 0, 1 + r() * 4, N); }
  for (const G of [g, hg]) for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { G.strokeStyle = G === g ? '#2f1d10' : '#222'; G.lineWidth = 8; G.strokeRect(x * 256 + 26, y * 128 + 18, 204, 92); G.strokeRect(x * 256 + 62, y * 128 + 44, 132, 40); }
  for (const G of [g, hg]) { G.fillStyle = G === g ? '#21140b' : '#000'; G.fillRect(0, 0, 5, N); G.fillRect(254, 0, 5, N); }
  return { map: toTex(c), normalMap: normals(hc, 1.6), size: 2.6 };
}
function speckle(size, seed, base, spots, n, bump, N = 1024) {
  const r = rng(seed), [c, g] = canvas(N, N, base), [hc, hg] = canvas(N, N, '#808080');
  for (let i = 0; i < 70; i++) blob(g, r() * N, r() * N, 60 + r() * 220, spots[r() * spots.length | 0], .1 + r() * .16);
  for (let i = 0; i < n; i++) {
    const x = r() * N, y = r() * N, s = .8 + r() * r() * 5, q = r();
    g.fillStyle = `rgba(${spots[r() * spots.length | 0]},${.25 + r() * .5})`; g.beginPath(); g.ellipse(x, y, s, s * (.5 + q * .5), q * 3, 0, 7); g.fill();
    hg.fillStyle = `rgba(${q < .5 ? '255,255,255' : '20,20,20'},.4)`; hg.beginPath(); hg.ellipse(x, y, s, s * .7, q * 3, 0, 7); hg.fill();
  }
  grain(g, 22, r); grain(hg, 24, r);
  return { map: toTex(c), normalMap: normals(hc, bump), size };
}
export const steppe = () => speckle(15, 51, '#b59f73', ['146,130,84', '199,178,132', '164,138,96', '128,118,74', '210,190,148', '172,150,104'], 7000, 1.5);
export const gravel = () => speckle(6, 52, '#b9a47e', ['150,130,98', '206,188,152', '172,150,114'], 7000, 1.3);
export const plaster = () => speckle(5, 53, '#cdbb9b', ['190,170,136', '224,212,186', '176,156,124'], 500, .5, 512);

// Loess over weathered bedrock. v = 0..1 over the depth of the excavation.
export function earth() {
  const W = 2048, H = 512, r = rng(61), [c, g] = canvas(W, H), [hc, hg] = canvas(W, H, '#808080');
  const layers = [[0, '#a98a60'], [.05, '#b8976a'], [.17, '#c3a479'], [.24, '#ab8659'], [.38, '#b99a70'], [.48, '#9d8264'], [.62, '#948069'], [.78, '#877664'], [1, '#76695b']];
  const wav = (x, s) => Math.sin(x / W * 6.283 * 2 + s) * 9 + Math.sin(x / W * 6.283 * 5 + s * 2.3) * 5;
  g.fillStyle = layers[0][1]; g.fillRect(0, 0, W, H);
  layers.slice(1, -1).forEach(([t, col], i) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, t * H + wav(x, i * 1.7)); g.lineTo(W, H); g.fill(); });
  for (let i = 0; i < 260; i++) { const y = r() * H, x0 = r() * W, l = 80 + r() * 420; g.strokeStyle = hg.strokeStyle = `rgba(${r() < .5 ? '70,52,34' : '226,206,168'},${.07 + r() * .16})`; g.lineWidth = hg.lineWidth = 1 + r() * 3; for (const G of [g, hg]) { G.beginPath(); for (let x = 0; x <= l; x += 20) G.lineTo(x0 + x, y + wav(x0 + x, i * .13) * .5); G.stroke(); } }
  for (let i = 0; i < 900; i++) { const y = H * (.45 + r() * .55), x = r() * W, s = 3 + r() * 15; g.fillStyle = `rgba(${r() < .5 ? '96,82,68' : '168,150,126'},.45)`; hg.fillStyle = `rgba(${r() < .5 ? '30,30,30' : '230,230,230'},.45)`; for (const G of [g, hg]) { G.beginPath(); for (let k = 0; k < 6; k++) G.lineTo(x + Math.cos(k * 1.05 + s) * s * (1 + k % 2 * .5), y + Math.sin(k * 1.05 + s) * s * .55); G.fill(); } }
  grain(g, 20, r); grain(hg, 24, r);
  return { map: toTex(c, true, true), normalMap: normals(hc, 2), size: 54 };
}
export function textTexture(text, color, font = '600 96px "Reem Kufi", "Segoe UI", sans-serif') {
  const [c, g] = canvas(8, 8); g.font = font; const w = Math.ceil(g.measureText(text).width) + 24;
  c.width = w; c.height = 150; g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 78);
  const t = toTex(c); t.userData = { aspect: w / 150 }; return t;
}
