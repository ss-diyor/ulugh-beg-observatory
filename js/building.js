// Drum, portal, interior galleries, roof and its instruments.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { ARC, DRUM, PORTAL, FLOOR, CUT, archShape, arcY, arcPoint } from './config.js';

const drumMap = R => (u, y, d) => { const a = u / R, r = R + d; return [r * Math.cos(a), y, -r * Math.sin(a)]; };
const drumInner = R => (u, y, d) => { const a = -u / R, r = R - d; return [r * Math.cos(a), y, -r * Math.sin(a)]; };
const SOUTH = -Math.PI / 2, GAP = Math.asin(DRUM.slot.half / 21.4);

// Rings that run all round, listed once so the section faces can be derived from them.
const RINGS = [
  ['stone', 20.6, 25.4, 0, .34], ['stone', 20.6, 24.9, .34, .67], ['stone', 20.6, 24.4, .67, FLOOR],
  ['brick', 22.6, 23.32, 10.02, 10.4], ['brick', 21.6, 22.5, 19.84, 20.2], ['brick', 21, 21.78, 28.35, 28.7]
];

function drum(b) {
  DRUM.storeys.forEach((s, i) => {
    const map = drumMap(s.R), T = Math.PI, stepA = 2 * T / s.bays, ops = [], last = i === 2;
    for (let k = 0; k < s.bays; k++) {
      ops.push({ u: (-T + (k + .5) * stepA) * s.R, w: s.w, sill: s.sill, spring: s.spring, rise: s.rise, depth: s.depth, back: i === 1 ? 'lattice' : 'brick', frame: s.frame, spandrel: i === 1 ? 'tile' : null });
    }
    const notch = last ? { u: SOUTH * s.R, half: DRUM.slot.half, y: DRUM.slot.y } : null;
    b.facade(last ? 'bannai' : 'brick', map, -T * s.R, T * s.R, s.y0, s.y1, ops, { notch });
    b.facade('plaster', drumInner(s.Ri), -T * s.Ri, T * s.Ri, s.y0, s.y1, [], { notch: notch && { ...notch, u: -SOUTH * s.Ri } });
    for (const o of ops) {
      const L = o.u - o.w / 2, R = o.u + o.w / 2;
      if (i < 2) { // glazed fillet framing each bay
        const m = i ? .34 : .42, w = .2;
        b.frieze('tile', map, L - m - w, L - m, s.sill, s.frame + .2, .05, true); b.frieze('tile', map, R + m, R + m + w, s.sill, s.frame + .2, .05, true);
        b.frieze('tile', map, L - m - w, R + m + w, s.frame + .2, s.frame + .42, .05);
      }
      if (i === 0) { // smaller window set in the back wall of the ground-floor niche
        const back = (u, y, d) => map(u, y, d - s.depth + .02), sub = { u: o.u, w: 1.7, sill: 2.5, spring: 4.6, rise: 1.2 };
        for (let k = -6; k < 6; k++) {
          const p = Math.sin(k / 12 * Math.PI), q = Math.sin((k + 1) / 12 * Math.PI), Y = t => sub.spring + sub.rise * archShape(Math.abs(t)), a = o.u + p * .85, c = o.u + q * .85;
          b.quad('lattice', back(a, sub.sill, 0), back(c, sub.sill, 0), back(c, Y(q), 0), back(a, Y(p), 0), [[a, sub.sill], [c, sub.sill], [c, Y(q)], [a, Y(p)]]);
        }
        b.frieze('band', back, o.u - 1.05, o.u + 1.05, 1.95, 2.38, .03);
      }
      if (last) b.frieze('tile', map, L - .12, R + .12, s.sill - .32, s.sill - .1, .04);
    }
    b.frieze('band', map, -T * s.R, T * s.R, s.band[0], s.band[1], .05);
  });
  for (const [m, Ri, Ro, y0, y1] of RINGS) b.ring(m, Ri, Ro, y0, y1, SOUTH + (y1 > 28.3 && y1 < 29 ? GAP : 0), SOUTH + Math.PI * 2 - (y1 > 28.3 && y1 < 29 ? GAP : 0), { inner: false, bottom: true });
  // parapet with coping, open at the meridian slot
  b.ring('brick', 20.9, 21.5, DRUM.roof, DRUM.parapet - .18, SOUTH + GAP, SOUTH + Math.PI * 2 - GAP);
  b.ring('stone', 20.8, 21.62, DRUM.parapet - .18, DRUM.parapet, SOUTH + GAP, SOUTH + Math.PI * 2 - GAP, { bottom: true });
  b.frieze('band', drumMap(21.5), (SOUTH + GAP) * 21.5, (SOUTH + Math.PI * 2 - GAP) * 21.5, 29.55, 30.25, .04);
}

function roof(b) {
  const disc = (R, w, z) => { const p = [], n = 120, e = Math.asin(w / R); for (let i = 0; i <= n; i++) { const a = SOUTH + e + (Math.PI * 2 - 2 * e) * i / n; p.push([R * Math.cos(a), -R * Math.sin(a)]); } p.push([-w, z], [w, z]); return p; };
  const { half, z, y } = DRUM.slot;
  b.poly('roofing', disc(21.4, half, z), DRUM.roof); b.poly('plaster', disc(20, half, z), DRUM.slab, false);
  b.quad('stone', [half, y, 21.4], [half, y, z], [half, 29.2, z], [half, 29.2, 21.4], [[0, 0], [3, 0], [3, 1], [0, 1]].map(q => q)); // east jamb seen from the slot
  b.quad('stone', [-half, y, z], [-half, y, 21.4], [-half, 29.2, 21.4], [-half, 29.2, z], [[0, 0], [3, 0], [3, 1], [0, 1]]);
  b.quad('stone', [-half, DRUM.slab, z], [half, DRUM.slab, z], [half, 29.2, z], [-half, 29.2, z], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  b.box('stone', -half, half, y - .1, y, 19.8, 21.4);
  for (const s of [-1, 1]) b.box('marble', s > 0 ? half : -half - .22, s > 0 ? half + .22 : -half, 29.2, 29.42, z, 20.8, 'b'); // marble curb beside the slot
}

function interior(b) {
  const wall = 2.4, zTop = DRUM.slab;
  for (const s of [1, -1]) {
    // corridor walls either side of the arc, three tiers of arches looking on to the instrument
    const inner = s > 0 ? (u, y, d) => [ARC.half - d, y, u] : (u, y, d) => [-1.26 + d, y, -u];
    const outer = s > 0 ? (u, y, d) => [wall + d, y, -u] : (u, y, d) => [-wall - d, y, u];
    DRUM.storeys.forEach((st, i) => {
      const y1 = i === 2 ? zTop : st.y1, ops = [], zr = Math.sqrt(st.Ri ** 2 - 1.44) - .02;
      for (let k = -3; k <= 3; k++) ops.push({ u: k * 5.2, w: 3.1, sill: st.y0 + (i ? .95 : 0), spring: st.y0 + 5.1, rise: 2, depth: (wall - ARC.half) / 2, back: null });
      b.facade('brick', inner, -zr, zr, st.y0, y1, ops, { step: 6 }); b.facade('plaster', outer, -zr, zr, st.y0, y1, ops, { step: 6 });
      b.frieze('band', inner, -zr, zr, st.y0 + 8.05, st.y0 + 8.45, s > 0 ? .03 : .006);
      // storey floors, one half-disc each side
      const half = (R, x) => { const p = [], a = Math.acos(x / R); for (let k = 0; k <= 48; k++) { const t = -a + 2 * a * k / 48; p.push([s * R * Math.cos(t), -s * R * Math.sin(t)]); } return p; };
      const edge = s > 0 ? ARC.half + .02 : 1.27; // west side stays clear of the section plane
      b.poly('paving', half(st.Ri + .05, edge), st.y0 + .01); if (i) b.poly('plaster', half(st.Ri + .3, edge), st.y0 - .45, false);
      // radial partitions divide the galleries into rooms
      for (const a of [-.9, 0, .9]) {
        const c = Math.cos(a), n = Math.sin(a), r0 = wall / c, L = st.Ri - r0, w = .45, off = (u, d, y) => [s * ((r0 + u) * c - d * n), y, -(r0 + u) * n - d * c];
        const f = q => (u, y, d) => off(q > 0 ? u : L - u, q * (w + d), y), op = [{ u: L / 2, w: 3.4, sill: st.y0 + .01, spring: st.y0 + 4.6, rise: 2.2, depth: w, back: null }];
        for (const q of [1, -1]) b.facade('plaster', f(q * s), 0, L, st.y0, y1 - (i < 2 ? .45 : 0), op, { step: 5 });
      }
    });
    b.box('stone', s > 0 ? ARC.half : -2.4, s > 0 ? 2.4 : -1.26, FLOOR - .02, FLOOR + .03, -20, 20, 'b');
  }
  b.box('stone', -ARC.half, ARC.half, FLOOR - 1, FLOOR, ARC.south, 20.7, 'bn');
}

function portal(b) {
  const P = PORTAL, map = (u, y, d) => [P.x + d, y, -u], h = P.half, spr = 13.1;
  b.facade('brick', map, -h, h, 0, P.top, [{ u: 0, w: P.w, sill: FLOOR, spring: P.spring, rise: P.rise, depth: P.depth, back: 'plaster', reveal: 'bannai', frame: spr, spandrel: 'tile', seg: 12 }], { step: 2 });
  // nested rectangular frames
  for (const [a, c, y, w, m] of [[P.w / 2 + .12, P.w / 2 + .5, spr + .1, .38, 'tile'], [P.w / 2 + .85, P.w / 2 + 2.05, spr + .95, 1.2, 'band']]) {
    b.frieze(m, map, a, c, FLOOR, y, .06, true); b.frieze(m, map, -c, -a, FLOOR, y, .06, true); b.frieze(m, map, -c, c, y, y + w, .06);
  }
  b.frieze('tile', map, -h + .5, h - .5, 16.1, 16.4, .06);
  const side = s => (u, y, d) => [s > 0 ? P.x - 7 + u : P.x - u, y, s * (h + d)];
  for (const s of [1, -1]) {
    b.facade('bannai', side(s), 0, 7, 0, P.top, [], { step: 7 });
    b.frieze('band', side(s), 0, 7, 15.2, 16.2, .05);
  }
  b.box('stone', P.x - 7, P.x + .28, P.top, P.top + .42, -h - .28, h + .28); b.box('brick', P.x - 7, P.x + .1, P.top + .42, P.top + 1.15, -h - .1, h + .1, 'b'); b.box('stone', P.x - 7, P.x + .2, P.top + 1.15, P.top + 1.33, -h - .2, h + .2);
  // back wall of the iwan: timber door, tiled surround and a grille above
  const bk = (u, y, d) => [P.x - P.depth + d, y, -u];
  b.frieze('tile', bk, -1.95, -1.6, FLOOR, 5.5, .05, true); b.frieze('tile', bk, 1.6, 1.95, FLOOR, 5.5, .05, true); b.frieze('band', bk, -1.95, 1.95, 5.5, 6.2, .05);
  b.quad('wood', bk(-1.3, FLOOR, .08), bk(1.3, FLOOR, .08), bk(1.3, 5.1, .08), bk(-1.3, 5.1, .08), [[0, 0], [2.6, 0], [2.6, 4.1], [0, 4.1]]);
  b.frieze('band', bk, -P.w / 2, P.w / 2, 6.85, 7.5, .03);
  for (let k = -8; k < 8; k++) { const p = Math.sin(k / 16 * Math.PI), q = Math.sin((k + 1) / 16 * Math.PI), Y = t => 8.7 + 1.5 * archShape(Math.abs(t)); b.quad('lattice', bk(p * 1.5, 7.7, .05), bk(q * 1.5, 7.7, .05), bk(q * 1.5, Y(q), .05), bk(p * 1.5, Y(p), .05), [[p * 1.5, 7.7], [q * 1.5, 7.7], [q * 1.5, Y(q)], [p * 1.5, Y(p)]]); }
  // engaged corner shafts
  for (const s of [1, -1]) {
    b.ring('brick', 0, .5, .5, P.top - .1, 0, Math.PI * 2, { cx: P.x, cz: s * h, inner: false, step: .3 });
    b.ring('stone', 0, .68, 0, FLOOR + .7, 0, Math.PI * 2, { cx: P.x, cz: s * h, inner: false, step: .3 });
    for (const y of [5, 9.5, 14]) b.ring('tile', 0, .56, y, y + .45, 0, Math.PI * 2, { cx: P.x, cz: s * h, inner: false, step: .3 });
  }
  // entry terrace and flight
  b.box('stone', 23, 30.6, 0, FLOOR, -7.8, 7.8, 'bw'); b.stairs('stone', 30.6, 32.6, 0, FLOOR, 5.2, 6);
  for (const s of [1, -1]) b.box('stone', 30.6, 32.7, 0, FLOOR + .3, s > 0 ? 5.2 : -5.9, s > 0 ? 5.9 : -5.2, 'bw');
  b.box('paving', 23.7, 30.5, FLOOR, FLOOR + .03, -7.6, 7.6, 'bwens');
}

// Solid faces where the section plane passes through masonry.
function sectionFaces(b) {
  const x = CUT.x + .005, at = R => Math.sqrt(R * R - x * x);
  const face = (za, zb, y0, y1) => { for (const s of [1, -1]) { const p = s > 0 ? za : -zb, q = s > 0 ? zb : -za; b.quad('brickCut', [x, y0, p], [x, y0, q], [x, y1, q], [x, y1, p], [[p, y0], [q, y0], [q, y1], [p, y1]]); } };
  for (const s of DRUM.storeys) {
    const zi = at(s.Ri), zo = at(s.R), bay = 2 * Math.PI / s.bays * s.R, u = Math.asin(-x / s.R) * s.R, t = Math.abs(u - bay / 2) / (s.w / 2);
    if (t < 1) { const yA = s.spring + s.rise * archShape(t); face(zi, zo, s.y0, s.sill); face(zi, zo - s.depth, s.sill, yA); face(zi, zo, yA, s.y1); }
    else face(zi, zo, s.y0, s.y1);
  }
  for (const [, , Ro, y0, y1] of RINGS) face(at(y1 <= FLOOR ? 20.6 : Ro - 1), at(Ro), y0, y1);
  face(0, at(20.3), DRUM.slab, DRUM.roof); face(at(20.9), at(21.5), DRUM.roof, DRUM.parapet - .18); face(at(20.8), at(21.62), DRUM.parapet - .18, DRUM.parapet);
  face(20, 23.6, -2.4, 0);                                             // wall footings in the hill
  const zn = arcPoint(0).z - Math.sqrt((ARC.R + .7) ** 2 - (ARC.cy - 0) ** 2); // floor slab north of the trench mouth
  b.quad('brickCut', [x, 0, -20.6], [x, 0, zn], [x, FLOOR, zn], [x, FLOOR, -20.6], [[0, 0], [zn + 20.6, 0], [zn + 20.6, 1], [0, 1]]);
}

function instruments(M) {
  const G = new THREE.Group(); G.name = 'roof-instruments';
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const y = DRUM.roof;
  { // armillary sphere, polar axis tilted to the latitude
    const s = new THREE.Group(); s.position.set(10, y + 3.3, -4.5);
    const ring = (R, w, rx, ry) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, w, 8, 56), M.bronze); m.rotation.set(rx, ry, 0); m.castShadow = true; return m; };
    s.add(ring(1.9, .07, Math.PI / 2, 0), ring(1.85, .07, 0, Math.PI / 2));
    const e = new THREE.Group(); e.rotation.x = -(90 - 39.67) * Math.PI / 180 + Math.PI; e.add(ring(1.62, .05, Math.PI / 2, 0), ring(1.6, .05, 0, 0), ring(1.6, .05, 0, Math.PI / 2), ring(1.5, .05, Math.PI / 2 + .41, 0)); s.add(e);
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 3.5, 8), M.bronze); e.add(ax); G.add(s);
    add(new THREE.CylinderGeometry(1.5, 1.7, .5, 32), M.stone, 10, y + .25, -4.5);
    for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(.07, .1, 2.85, 8), M.bronze, 10 + 1.62 * Math.cos(i * 1.571 + .78), y + 1.9, -4.5 + 1.62 * Math.sin(i * 1.571 + .78));
  }
  { // triquetrum (parallactic ruler)
    add(new THREE.BoxGeometry(.3, 5, .3), M.wood, 9, y + 2.5, 8.6); const a = .62;
    add(new THREE.BoxGeometry(.14, 4.6, .14), M.wood, 9, y + 4.8 - 2.3 * Math.cos(a), 8.6 - 2.3 * Math.sin(a), a);
    add(new THREE.BoxGeometry(.12, 2.8, .12), M.wood, 9, y + .85, 8.6 - 1.38, Math.PI / 2 - .12);
    add(new THREE.CylinderGeometry(.9, 1, .3, 24), M.stone, 9, y + .15, 8.6);
  }
  const b = new Builder(M); // azimuth circle
  b.ring('brick', 3, 3.45, y, y + .95, 0, Math.PI * 2, { cx: -10, cz: -2, step: .5 }); b.ring('marble', 2.95, 3.5, y + .95, y + 1.07, 0, Math.PI * 2, { cx: -10, cz: -2, step: .5, bottom: true });
  G.add(b.build('azimuth')); add(new THREE.CylinderGeometry(.09, .12, 2.6, 10), M.bronze, -10, y + 1.3, -2); add(new THREE.BoxGeometry(6.7, .1, .16), M.bronze, -10, y + 1.2, -2, 0, .6);
  return G;
}

export function createBuilding(M) {
  const G = new THREE.Group(); G.name = 'building';
  const b = new Builder(M); drum(b); roof(b); interior(b); portal(b); sectionFaces(b);
  G.add(b.build('observatory'), instruments(M));
  return G;
}
