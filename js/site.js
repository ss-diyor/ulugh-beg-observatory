// Terraced hill, retaining walls, paths, planting, figures and the excavated pit.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { SITE, CUT, ARC, FLOOR, arcY, arcPoint, siteHeight, hillHeight, pathZ, smooth, lerp, fbm, rng, clamp } from './config.js';

function terrain(M) {
  const nr = 132, na = 300, r0 = SITE.lower + .3, r1 = 2200, pos = [], uv = [], col = [], idx = [], c = new THREE.Color();
  const dry = new THREE.Color('#e2d8c0'), grass = new THREE.Color('#b3b48f'), loess = new THREE.Color('#d6bf9e'), rock = new THREE.Color('#a99a8c');
  for (let i = 0; i <= nr; i++) {
    const r = r0 * Math.pow(r1 / r0, i / nr);
    for (let j = 0; j <= na; j++) {
      const a = j / na * Math.PI * 2, x = r * Math.cos(a), z = -r * Math.sin(a), y = hillHeight(x, z);
      pos.push(x, y, z); uv.push(x / 15, -z / 15);
      const n = fbm(x * .02 + 40, z * .02), e = 1.5, sl = Math.hypot(hillHeight(x + e, z) - y, hillHeight(x, z + e) - y) / e;
      c.copy(dry).lerp(grass, smooth(.42, .68, n) * .85).lerp(loess, smooth(.22, .5, sl) * .8).lerp(rock, smooth(20, 110, y)); col.push(c.r, c.g, c.b);
    }
  }
  const w = na + 1; for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const k = i * w + j; idx.push(k, k + w, k + w + 1, k, k + w + 1, k + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, M.steppe); m.receiveShadow = true; m.name = 'terrain'; return m;
}

function terraces(b) {
  const { court: C, lower: L, yLower: yl, yHill: yh } = SITE, T = Math.PI * 2, g1 = 5.2 / C, g2 = 4.2 / L;
  b.ring('paving', 23, C - .5, -.5, 0, 0, T, { inner: false, step: 2 });
  b.ring('stone', 29.6, 30.1, -.2, .03, 0, T, { inner: false }); b.ring('stone', 36.7, 37.5, -.2, .05, 0, T, { inner: false }); // kerbs dividing the court
  for (let k = 0; k < 24; k++) { // radial paving lines
    const a = (k + .5) * T / 24, c = Math.cos(a), s = Math.sin(a), w = .22, P = (r, q) => [r * c - q * s, .025, -(r * s + q * c)];
    b.quad('stone', P(25.4, -w), P(36.7, -w), P(36.7, w), P(25.4, w), [[0, 0], [11.3, 0], [11.3, .44], [0, .44]]);
  }
  b.ring('stone', C - .6, C + .4, yl - .6, 0, 0, T); b.ring('stone', C - .5, C + .5, yl - .1, yl + .5, 0, T, { inner: false }); // retaining wall with a battered foot
  b.ring('brick', C - .45, C + .25, 0, .85, g1, T - g1); b.ring('stone', C - .58, C + .4, .85, 1.02, g1, T - g1, { bottom: true });
  b.ring('gravel', C + .3, L - .4, yl - .3, yl, 0, T, { inner: false, step: 3 });
  b.ring('stone', L - .5, L + .5, yh - 2.5, yl, 0, T); b.ring('stone', L - .5, L + .38, yl, yl + .5, g2, T - g2);
  for (const s of [1, -1]) { // gate piers
    b.box('brick', C - .8, C + .7, 0, 1.75, s * 5.2 - .7 * (s < 0) * 2, s * 5.2 + .7 * (s > 0) * 2, 'b'); b.box('stone', C - .95, C + .85, 1.75, 2, s * 5.2 - .15 - 1.4 * (s < 0), s * 5.2 + .15 + 1.4 * (s > 0));
  }
  b.stairs('stone', C + .4, C + 5, yl, 0, 4.5, 13); b.stairs('stone', L + .5, L + 4.4, yh, yl, 3.6, 10);
  for (const s of [1, -1]) {
    b.box('stone', C + .4, C + 5.2, yl - .1, .3, s > 0 ? 4.5 : -5.2, s > 0 ? 5.2 : -4.5, 'bw');
    b.box('stone', L + .5, L + 4.6, yh - .3, yl + .3, s > 0 ? 3.6 : -4.3, s > 0 ? 4.3 : -3.6, 'bw');
  }
  // lower terrace walk linking the two flights, and the path down the hill
  b.box('paving', C + 5, L - .4, yl - .2, yl + .04, -3.4, 3.4, 'bw');
  const X0 = L + 4.4, X1 = 330, n = 150, P = (x, s, o = 0) => { const e = .5, dz = (pathZ(x + e) - pathZ(x - e)), l = Math.hypot(1, dz), cx = x - s * dz / l, cz = pathZ(x) + s / l; return [cx, Math.max(hillHeight(cx, cz), hillHeight(x, pathZ(x))) + .1 + o, cz]; };
  let run = 0;
  for (let i = 0; i < n; i++) {
    const p = X0 + (X1 - X0) * Math.pow(i / n, 1.35), q = X0 + (X1 - X0) * Math.pow((i + 1) / n, 1.35), l = q - p, h = 2.2;
    b.quad('paving', P(p, h), P(q, h), P(q, -h), P(p, -h), [[run, 0], [run + l, 0], [run + l, 2 * h], [run, 2 * h]]);
    for (const s of [h, -h - .3]) { const a = P(p, s, .14), c = P(q, s, .14), d = P(q, s + .3, .14), e = P(p, s + .3, .14), D = v => [v[0], v[1] - .5, v[2]]; b.quad('stone', e, d, c, a, [[run, 0], [run + l, 0], [run + l, .3], [run, .3]]); b.quad('stone', D(e), D(d), d, e, [[run, 0], [run + l, 0], [run + l, .5], [run, .5]]); b.quad('stone', D(c), D(a), a, c, [[run + l, 0], [run, 0], [run, .5], [run + l, .5]]); }
    run += l;
  }
}

function planting(M) {
  const G = new THREE.Group(), r = rng(77), d = new THREE.Object3D(), c = new THREE.Color();
  { // dry steppe tufts
    const p = []; for (let k = 0; k < 7; k++) { const a = k * .9, x = Math.cos(a), z = Math.sin(a), h = .55 + (k % 3) * .2; p.push(-z * .07 + x * .1, 0, x * .07 + z * .1, z * .07 + x * .1, 0, -x * .07 + z * .1, x * .42, h, z * .42); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
    const N = 5200, I = new THREE.InstancedMesh(g, M.tuft, N); let i = 0, guard = 0;
    while (i < N && guard++ < N * 6) {
      const R = 53 + Math.pow(r(), 1.5) * 170, a = r() * 6.283, x = R * Math.cos(a), z = R * Math.sin(a); if (x > 0 && Math.abs(z - pathZ(x)) < 4.8) continue; if (fbm(x * .05, z * .05) < .42 && r() < .8) continue;
      const s = .5 + r() * .9; d.position.set(x, hillHeight(x, z) - .05, z); d.rotation.set(0, r() * 6, 0); d.scale.set(s, s * (.7 + r() * .6), s); d.updateMatrix(); I.setMatrixAt(i, d.matrix); I.setColorAt(i++, c.setHSL(.115 + r() * .045, .28 + r() * .14, .2 + r() * .13));
    }
    I.count = i; I.receiveShadow = true; G.add(I);
  }
  { // a few trees near the foot of the hill, where water runs
    const g = new THREE.IcosahedronGeometry(1, 3), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = .72 + fbm(x * 2.6 + 9 + y, z * 2.6 + y * 1.7) * .6; q.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals();
    const N = 64, A = new THREE.InstancedMesh(g, M.leaf, N * 3), B = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .2, 1, 6).translate(0, .5, 0), M.wood, N); let a = 0;
    for (let i = 0; i < N; i++) {
      const grove = [[.55, 185], [-.95, 200], [2.5, 215], [-2.2, 230]][i % 4], an = grove[0] + (r() - .5) * .75, R = grove[1] + (r() - .5) * 60, x = R * Math.cos(an), z = -R * Math.sin(an), y = hillHeight(x, z), h = 5 + r() * 5, tall = r() < .4;
      d.rotation.set(0, r() * 6, 0); d.position.set(x, y - .2, z); d.scale.set(1.3, h * .6, 1.3); d.updateMatrix(); B.setMatrixAt(i, d.matrix);
      for (let k = 0; k < 3; k++) { const w = tall ? 1.1 : 2 + r(); d.position.set(x + (tall ? 0 : (r() - .5) * 2.6), y + h * (tall ? .45 + k * .27 : .75) + (tall ? 0 : r() * 1.6), z + (tall ? 0 : (r() - .5) * 2.6)); d.scale.set(w * (1 - k * .16), tall ? h * .3 : w * .85, w * (1 - k * .16)); d.rotation.set(0, r() * 6, 0); d.updateMatrix(); A.setMatrixAt(a, d.matrix); A.setColorAt(a++, c.setHSL(.17 + r() * .05, .2, .5 + r() * .2)); }
    }
    A.castShadow = B.castShadow = false; G.add(A, B);
  }
  return G;
}

function figures(M) { // robed astronomers, 1.7 m tall, for scale
  const st = (p) => arcPoint(p, .34), spots = [[33.6, 0, 8.6, 1], [34.4, 0, 9.5, 0], [29.2, 1.03, -4.6, 2], [41, -1.05, 1.2, 1], [58.5, null, .8, 0], [-.88, st(29.5).y, st(29.5).z, 1], [.88, st(33).y, st(33).z, 2], [6.4, 29.2, -6.4, 0], [7.4, 29.2, 7, 1], [2.1, 10.42 - 9.39, 4.6, 2], [2.1, 10.43, -6.0, 0], [32, 0, -13, 1]];
  const prof = [[.0, 0], [.33, 0], [.3, .3], [.23, .85], [.25, 1.2], [.2, 1.36], [.07, 1.44], [0, 1.45]].map(p => new THREE.Vector2(...p));
  const N = spots.length, body = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 14), M.robe, N), face = new THREE.InstancedMesh(new THREE.SphereGeometry(.105, 12, 10), new THREE.MeshStandardMaterial({ color: 0xa87650, roughness: .9 }), N), turban = new THREE.InstancedMesh(new THREE.SphereGeometry(.165, 14, 8).scale(1, .62, 1), M.skin, N), d = new THREE.Object3D(), c = new THREE.Color(), cols = ['#2f4a72', '#7c3f2c', '#4d6b5f'];
  spots.forEach(([x, y, z, k], i) => { y ??= hillHeight(x, z) + .1; for (const [m, h] of [[body, 0], [face, 1.52], [turban, 1.64]]) { d.position.set(x, y + h, z); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.castShadow = true; } body.setColorAt(i, c.set(cols[k])); });
  const G = new THREE.Group(); G.add(body, face, turban); return G;
}

// Earth faces of the cutting. They lie inside the hill, so they need no switching off.
class Pit {
  constructor(M) {
    this.group = new THREE.Group(); this.group.name = 'pit'; const D = CUT.floor, Z = CUT.z, b = new Builder(M), v = y => clamp(1 + y / -D, 0, 1);
    const wallTop = (x, z) => { const r = Math.hypot(x, z); return Math.abs(r - SITE.court) < .35 ? .84 : Math.abs(r - SITE.lower) < .4 ? SITE.yLower + .49 : siteHeight(x, z) - .02; };
    const x = CUT.x + .003, n = 216, mouth = z => arcY(z, .72);
    for (let i = 0; i < n; i++) { // section face, leaving the trench void open
      const p = -Z + 2 * Z * i / n, q = -Z + 2 * Z * (i + 1) / n, m = (p + q) / 2, void_ = m < ARC.south && mouth(m) < 0, low = arcPoint(0, .72).y, f = z => z > ARC.cz ? low : Math.min(0, mouth(z));
      const a = void_ ? f(p) : 0, c = void_ ? f(q) : 0;
      b.quad('earth', [x, D, p], [x, D, q], [x, c, q], [x, a, p], [[p / 54, 0], [q / 54, 0], [q / 54, v(c)], [p / 54, v(a)]], null, true);
    }
    for (const s of [1, -1]) for (let X = CUT.x; X > -135; X -= .4) { // side faces following the terraces
      const X2 = X - .4, a = wallTop(X, Z), c = wallTop(X2, Z * s) , a2 = wallTop(X, Z * s); if (a2 < D && c < D) break; void a;
      b.quad('earth', [X2, D, s * Z], [X, D, s * Z], [X, Math.max(D, a2), s * Z], [X2, Math.max(D, c), s * Z], [[X2 / 54, 0], [X / 54, 0], [X / 54, v(a2)], [X2 / 54, v(c)]], s > 0 ? null : null, true);
    }
    const built = b.build('pit', { cast: false }); this.group.add(built);
    this.nx = 60; this.nz = 28; const g = new THREE.PlaneGeometry(1, 1, this.nx, this.nz), q = g.attributes.position, uv = g.attributes.uv; this.h = new Float32Array(q.count);
    for (let i = 0; i < q.count; i++) { const X = CUT.x - (q.getX(i) + .5) * 134, z = -q.getY(i) * 2 * Z; q.setXYZ(i, X, 0, z); uv.setXY(i, X / 6, z / 6); this.h[i] = siteHeight(X, z) - .12; }
    const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
    this.floor = new THREE.Mesh(g, M.pitFloor); this.floor.receiveShadow = true; this.floor.frustumCulled = false; this.group.add(this.floor); this.set(CUT.closed);
  }
  set(cutY) { // the floor sinks with the falling section plane
    const y = Math.max(CUT.floor, cutY); this.group.visible = cutY < CUT.closed - .01; this.floor.visible = cutY < .5;
    if (!this.floor.visible) return; const q = this.floor.geometry.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, Math.min(y, this.h[i])); q.needsUpdate = true; this.floor.geometry.computeVertexNormals();
  }
}

export function createSite(M) {
  const G = new THREE.Group(); G.name = 'site'; const b = new Builder(M); terraces(b); const pit = new Pit(M);
  G.add(terrain(M), b.build('terraces'), planting(M), figures(M), pit.group); return { group: G, pit };
}
