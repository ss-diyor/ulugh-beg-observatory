import * as THREE from 'three';
import { archShape } from './config.js';

// Collects quads per material and turns them into one mesh each.
export class Builder {
  constructor(M) { this.M = M; this.b = {}; }
  // a,b,c,d counter-clockwise from the visible side; uv in metres unless raw; n = optional 4 normals
  quad(mat, a, b, c, d, uv, n, raw) {
    const g = this.b[mat] ||= { p: [], n: [], t: [], i: [] }, k = g.p.length / 3, s = raw ? 1 : 1 / this.M[mat].userData.size;
    if (!n) {
      const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      const q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...q);
      if (l < 1e-9) return; const m = q.map(v => v / l); n = [m, m, m, m];
    }
    g.p.push(...a, ...b, ...c, ...d); g.n.push(...n[0], ...n[1], ...n[2], ...n[3]);
    for (const t of uv) g.t.push(t[0] * s, t[1] * s);
    g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  box(mat, x0, x1, y0, y1, z0, z1, skip = '') {
    const q = (id, a, b, c, d, w, h, ou, ov) => skip.includes(id) || this.quad(mat, a, b, c, d, [[ou, ov], [ou + w, ov], [ou + w, ov + h], [ou, ov + h]]);
    const X = x1 - x0, Y = y1 - y0, Z = z1 - z0;
    q('e', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], Z, Y, -z1, y0);
    q('w', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], Z, Y, z0, y0);
    q('s', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], X, Y, x0, y0);
    q('n', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], X, Y, -x1, y0);
    q('t', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], X, Z, x0, -z1);
    q('b', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], X, Z, x0, z0);
  }
  // Curved wall segment, angles counter-clockwise from east seen from above
  ring(mat, Ri, Ro, y0, y1, a0 = 0, a1 = Math.PI * 2, { cx = 0, cz = 0, top = mat, inner = true, step = 1.2, bottom = false } = {}) {
    const n = Math.max(6, Math.ceil((a1 - a0) * Ro / step)), P = (r, a, y) => [cx + r * Math.cos(a), y, cz - r * Math.sin(a)], N = (a, s) => [s * Math.cos(a), 0, -s * Math.sin(a)];
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, ua = a * Ro, ub = b * Ro;
      this.quad(mat, P(Ro, a, y0), P(Ro, b, y0), P(Ro, b, y1), P(Ro, a, y1), [[ua, y0], [ub, y0], [ub, y1], [ua, y1]], [N(a, 1), N(b, 1), N(b, 1), N(a, 1)]);
      if (inner) this.quad(mat, P(Ri, b, y0), P(Ri, a, y0), P(Ri, a, y1), P(Ri, b, y1), [[-ub, y0], [-ua, y0], [-ua, y1], [-ub, y1]], [N(b, -1), N(a, -1), N(a, -1), N(b, -1)]);
      const flat = (r, q, y) => { const p = P(r, q, y); return [p[0], -p[2]]; };
      this.quad(top, P(Ri, a, y1), P(Ro, a, y1), P(Ro, b, y1), P(Ri, b, y1), [flat(Ri, a, 0), flat(Ro, a, 0), flat(Ro, b, 0), flat(Ri, b, 0)]);
      if (bottom) this.quad(mat, P(Ro, a, y0), P(Ri, a, y0), P(Ri, b, y0), P(Ro, b, y0), [flat(Ro, a, 0), flat(Ri, a, 0), flat(Ri, b, 0), flat(Ro, b, 0)]);
    }
    if (a1 - a0 < Math.PI * 2 - 1e-4) {
      const w = Ro - Ri, uv = [[0, y0], [w, y0], [w, y1], [0, y1]];
      this.quad(mat, P(Ri, a0, y0), P(Ro, a0, y0), P(Ro, a0, y1), P(Ri, a0, y1), uv);
      this.quad(mat, P(Ro, a1, y0), P(Ri, a1, y0), P(Ri, a1, y1), P(Ro, a1, y1), uv);
    }
  }
  /* Wall with pointed-arch openings on any surface. map(u, y, d) gives a point; u runs right and d out,
     both as seen from the front. Openings are blind niches when `back` names a material. */
  facade(mat, map, u0, u1, y0, y1, openings, { step = 1.1, notch } = {}) {
    const nrm = u => { const a = map(u, 0, 0), b = map(u, 0, 1); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
    const top = (typeof y1 === 'function') ? y1 : () => y1;
    const strip = (m, ua, ub, a0, b0, a1, b1, d = 0) => {
      if (a1 - a0 < 1e-4 && b1 - b0 < 1e-4) return;
      const na = nrm(ua), nb = nrm(ub);
      this.quad(m, map(ua, a0, d), map(ub, b0, d), map(ub, b1, d), map(ua, a1, d), [[ua, a0], [ub, b0], [ub, b1], [ua, a1]], [na, nb, nb, na]);
    };
    const plain = (a, b) => {
      const cuts = [a, b]; if (notch) for (const e of [notch.u - notch.half, notch.u + notch.half]) if (e > a && e < b) cuts.push(e);
      cuts.sort((p, q) => p - q);
      for (let k = 0; k < cuts.length - 1; k++) {
        const s = cuts[k], e = cuts[k + 1], n = Math.max(1, Math.ceil((e - s) / step)), cutHere = notch && Math.abs((s + e) / 2 - notch.u) < notch.half;
        for (let i = 0; i < n; i++) { const p = s + (e - s) * i / n, q = s + (e - s) * (i + 1) / n; strip(mat, p, q, y0, y0, cutHere ? notch.y : top(p), cutHere ? notch.y : top(q)); }
      }
    };
    let u = u0;
    for (const o of openings) {
      const L = o.u - o.w / 2, R = o.u + o.w / 2, K = o.seg || 7, us = [], ys = [];
      if (L > u) plain(u, L);
      for (let k = -K; k <= K; k++) { const s = Math.sin(k / K * Math.PI / 2); us.push(o.u + s * o.w / 2); ys.push(o.spring + o.rise * archShape(Math.abs(s))); }
      for (let k = 0; k < us.length - 1; k++) {
        if (o.sill > y0) strip(mat, us[k], us[k + 1], y0, y0, o.sill, o.sill);
        const f = o.frame && o.spandrel ? o.frame : 0;
        if (f) { strip(o.spandrel, us[k], us[k + 1], ys[k], ys[k + 1], f, f, .03); strip(mat, us[k], us[k + 1], f, f, top(us[k]), top(us[k + 1])); }
        else strip(mat, us[k], us[k + 1], ys[k], ys[k + 1], top(us[k]), top(us[k + 1]));
        if (o.back) strip(o.back, us[k], us[k + 1], o.sill, o.sill, ys[k], ys[k + 1], -o.depth);
      }
      const line = [[L, o.sill], ...us.map((v, i) => [v, ys[i]]), [R, o.sill], [L, o.sill]]; let run = 0;
      for (let k = 0; k < line.length - 1; k++) {
        const [pu, py] = line[k], [qu, qy] = line[k + 1], len = Math.hypot(qu - pu, qy - py); if (len < 1e-5) continue;
        this.quad(o.reveal || mat, map(pu, py, 0), map(pu, py, -o.depth), map(qu, qy, -o.depth), map(qu, qy, 0), [[0, run], [o.depth, run], [o.depth, run + len], [0, run + len]]);
        run += len;
      }
      u = R;
    }
    if (u < u1) plain(u, u1);
  }
  // Flat strip on a mapped surface with v stretched 0..1 (friezes). vertical = run the pattern upward.
  frieze(mat, map, u0, u1, y0, y1, d = .035, vertical = false) {
    const s = this.M[mat].userData.size * (vertical ? (u1 - u0) : (y1 - y0)) / 1.25, n = vertical ? 1 : Math.max(1, Math.ceil((u1 - u0) / 1.1));
    for (let i = 0; i < n; i++) {
      const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n;
      const uv = vertical ? [[y0 / s, 1], [y0 / s, 0], [y1 / s, 0], [y1 / s, 1]] : [[a / s, 0], [b / s, 0], [b / s, 1], [a / s, 1]];
      this.quad(mat, map(a, y0, d), map(b, y0, d), map(b, y1, d), map(a, y1, d), uv, null, true);
    }
  }
  // Straight flight climbing toward -x from (x1, y0) to (x0, y1)
  stairs(mat, x0, x1, y0, y1, half, n) {
    const run = (x1 - x0) / n, rise = (y1 - y0) / n;
    for (let i = 0; i < n; i++) this.box(mat, x0, x1 - run * i, y0 + rise * i, y0 + rise * (i + 1), -half, half, 'wb');
  }
  // Flat polygon at height y from [x, z] outline
  poly(mat, pts, y, up = true) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ShapeGeometry(s), q = g.attributes.position, ix = g.index.array;
    const b = this.b[mat] ||= { p: [], n: [], t: [], i: [] }, k = b.p.length / 3, z = 1 / this.M[mat].userData.size;
    for (let i = 0; i < q.count; i++) { b.p.push(q.getX(i), y, -q.getY(i)); b.n.push(0, up ? 1 : -1, 0); b.t.push(q.getX(i) * z, q.getY(i) * z); }
    for (let i = 0; i < ix.length; i += 3) up ? b.i.push(k + ix[i], k + ix[i + 1], k + ix[i + 2]) : b.i.push(k + ix[i], k + ix[i + 2], k + ix[i + 1]);
    g.dispose();
  }
  build(name, { cast = true, receive = true } = {}) {
    const G = new THREE.Group(); G.name = name;
    for (const k in this.b) {
      const { p, n, t, i } = this.b[k], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(i);
      const m = new THREE.Mesh(g, this.M[k]); m.name = `${name}:${k}`; m.castShadow = cast; m.receiveShadow = receive; G.add(m);
    }
    this.b = {}; return G;
  }
}
export function disposeTree(root) {
  const seen = new Set(), kill = o => { if (o && !seen.has(o)) { seen.add(o); o.dispose(); } };
  root.traverse(o => { kill(o.geometry); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) kill(m[k]); kill(m); } });
  root.clear();
}
