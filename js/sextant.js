// The meridian arc: trench, twin marble rails, stairs, graduation, aperture and noon beam.
import * as THREE from 'three';
import { Builder } from './builder.js';
import { ARC, FLOOR, CUT, LAT, OBLIQUITY, arcPoint, arcY, archShape, rad, noonAltitude } from './config.js';
import { textTexture } from './textures.js';

const ABJAD = { 20: 'ك', 25: 'كه', 30: 'ل', 35: 'له', 40: 'م', 45: 'مه', 50: 'ن', 55: 'نه', 60: 'س', 65: 'سه', 70: 'ع', 75: 'عه', 80: 'ف' };

function trench(b) {
  const { gap, rail, half, R, south } = ARC, N = 140;
  const mouth = ARC.cz - Math.sqrt(R * R - (ARC.cy - FLOOR) ** 2);
  for (let i = 0; i < N; i++) { // swept rails and the channel between them
    const a = i / N * ARC.phi1, c = (i + 1) / N * ARC.phi1, A = arcPoint(a), C = arcPoint(c), Ao = arcPoint(a, .62), Co = arcPoint(c, .62), l0 = rad(a) * R, l1 = rad(c) * R;
    for (const s of [1, -1]) {
      const x0 = s > 0 ? gap : -rail, x1 = s > 0 ? rail : -gap;
      b.quad('marble', [x0, A.y, A.z], [x1, A.y, A.z], [x1, C.y, C.z], [x0, C.y, C.z], [[x0, l0], [x1, l0], [x1, l1], [x0, l1]]);
      b.quad('marble', [x1, Ao.y, Ao.z], [x1, Co.y, Co.z], [x1, C.y, C.z], [x1, A.y, A.z], [[l0, 0], [l1, 0], [l1, .62], [l0, .62]]);
      b.quad('marble', [x0, Co.y, Co.z], [x0, Ao.y, Ao.z], [x0, A.y, A.z], [x0, C.y, C.z], [[l1, 0], [l0, 0], [l0, .62], [l1, .62]]);
    }
    b.quad('stone', [-gap, Ao.y, Ao.z], [gap, Ao.y, Ao.z], [gap, Co.y, Co.z], [-gap, Co.y, Co.z], [[0, l0], [.5, l0], [.5, l1], [0, l1]]);
  }
  // stairs outside each rail; each step is one stone
  const dl = .37, n = Math.floor(rad(ARC.phi1) * R / dl);
  for (let i = 0; i < n; i++) {
    const A = arcPoint(i / n * ARC.phi1, .34), C = arcPoint((i + 1) / n * ARC.phi1, .34), y0 = arcPoint(i / n * ARC.phi1, .75).y - .1;
    b.box('step', rail, half, y0, C.y, C.z, A.z, 'be'); b.box('step', -half, -rail, y0, C.y, C.z, A.z, 'be');
  }
  b.box('stone', -half, half, arcPoint(0).y - .75, arcPoint(0, .34).y, ARC.cz, south, 'b');
  // lined trench walls: marble dado following the arc, brick above
  const cols = 60, dado = z => Math.min(FLOOR, z > ARC.cz ? arcPoint(0, -1.7).y : arcY(z, -1.7)), low = z => z > ARC.cz ? arcPoint(0, .7).y : Math.min(FLOOR, arcY(z, .7));
  const zN = ARC.cz - Math.sqrt((R + .7) ** 2 - (ARC.cy - FLOOR) ** 2);
  for (let i = 0; i < cols; i++) {
    const p = zN + (south - zN) * i / cols, q = zN + (south - zN) * (i + 1) / cols;
    for (const s of [1, -1]) {
      const x = s > 0 ? half : -1.26, put = (m, f, g) => {
        const v = s > 0 ? [[x, f(p), p], [x, f(q), q], [x, g(q), q], [x, g(p), p]] : [[x, f(q), q], [x, f(p), p], [x, g(p), p], [x, g(q), q]];
        if (g(p) - f(p) > 1e-3 || g(q) - f(q) > 1e-3) b.quad(m, ...v, v.map(k => [k[2], k[1]]));
      };
      put('lining', low, dado); put('brick', dado, () => FLOOR);
    }
  }
  b.box('brick', -half - .1, half + .1, arcPoint(0, .7).y, FLOOR, south, south + .4, 'bs');
  // masonry carrying the upper arc above the floor, relieved by two arches
  const map = s => (u, y, d) => s > 0 ? [-half - d + .0, y, u] : [half - .01 + d, y, -u];
  const z0 = arcPoint(ARC.phi1).z, zi = -20.1;
  const top = z => z < z0 ? arcPoint(ARC.phi1, .3).y : Math.max(FLOOR, arcY(z, .5));
  const vaults = [[-17.4, 2.5, 5.2, 1.7], [-13.9, 1.9, 2.4, 1.1]], ops = k => vaults.map(([u, w, spring, rise]) => ({ u: u * k, w, sill: FLOOR, spring, rise, depth: 1.1, back: 'plaster' })).sort((p, q) => p.u - q.u);
  b.facade('brick', map(1), zi, mouth + .8, FLOOR - .6, top, ops(1), { step: .4 });
  b.facade('brick', map(-1), -mouth - .8, -zi, FLOOR - .6, u => top(-u), ops(-1), { step: .4 });
  b.box('stone', -half, half, top(zi) - .1, top(zi), zi, z0 + .05, 'b');
  const e = arcPoint(ARC.phi1), eo = arcPoint(ARC.phi1, .7); b.box('marble', -rail, rail, eo.y - .5, e.y, e.z - .35, e.z);
}

function graduations() {
  const G = new THREE.Group(); G.name = 'graduations';
  const { gap, rail, R } = ARC, d = new THREE.Object3D(), major = [], minor = [];
  for (let m = 0; m <= (ARC.altMax - ARC.altMin) * 6; m++) (m % 6 ? minor : major).push(90 - ARC.altMin - m / 6);
  const ink = new THREE.MeshBasicMaterial({ color: '#54300f' }), inst = (list, w, t) => { // unlit, so the fine lines stay crisp
    const I = new THREE.InstancedMesh(new THREE.BoxGeometry(w, .012, t), ink, list.length * 2); let i = 0;
    for (const phi of list) for (const s of [1, -1]) { const p = arcPoint(phi, -.003); d.position.set(s * (gap + w / 2), p.y, p.z); d.rotation.set(rad(phi), 0, 0); d.updateMatrix(); I.setMatrixAt(i++, d.matrix); }
    G.add(I);
  };
  inst(major, rail - gap, .03); inst(minor.filter(p => Math.round(p * 6) % 3), .15, .012); inst(minor.filter(p => Math.round(p * 6) % 3 === 0), .22, .016); // 10 and 30 minutes
  for (const [alt, ch] of Object.entries(ABJAD)) { // abjad numerals cut in the western rail
    const phi = 90 - alt - .28, p = arcPoint(phi, -.012), tx = textTexture(ch, '#3a2c1c', '700 100px "Noto Naskh Arabic","Traditional Arabic","Times New Roman",serif'), h = .26;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(h * tx.userData.aspect, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(-(gap + rail) / 2, p.y, p.z); m.rotation.set(rad(phi) - Math.PI / 2, 0, 0); G.add(m);
  }
  return G;
}

// Drawing-style degree scale laid on the section plane; only shown with the cutaway.
function sectionScale() {
  const G = new THREE.Group(); G.name = 'section-scale'; const pos = [], x = CUT.x - .14, ink = '#fff3d6';
  const wedge = (list, p, h, a, b, X) => { const q = (r, f) => [X, ARC.cy - r * Math.cos(f), ARC.cz - r * Math.sin(f)], A = q(ARC.R + a, p - h), B = q(ARC.R + a, p + h), C = q(ARC.R + b, p + h), D = q(ARC.R + b, p - h); list.push(...A, ...B, ...C, ...A, ...C, ...D); };
  const bar = (phi, a, b, w) => wedge(pos, rad(phi), w / 2 / ARC.R, a, b, x), plate = [];
  for (let phi = 8.5; phi < 71.5; phi += .5) wedge(plate, rad(phi + .25), rad(.2501), .8, 4.15, x + .02);
  for (let alt = ARC.altMin; alt <= ARC.altMax; alt++) bar(90 - alt, .95, alt % 10 === 0 ? 2.1 : alt % 5 === 0 ? 1.8 : 1.45, alt % 10 === 0 ? .16 : .09);
  const mesh = (list, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); G.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false }))); };
  mesh(plate, '#14305c'); mesh(pos, ink);
  for (let alt = 20; alt <= 80; alt += 10) { // numerals follow the curve
    const phi = 90 - alt, tx = textTexture(alt + '\u00b0', ink), p = arcPoint(phi, 3.05), h = 2.3, m = new THREE.Mesh(new THREE.PlaneGeometry(h * tx.userData.aspect, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(x - .03, p.y, p.z); m.rotation.set(0, -Math.PI / 2, 0); m.rotateZ(-rad(phi)); G.add(m);
  }
  return G;
}

function aperture(M) { // pierced bronze plate at the exact centre of the arc
  const G = new THREE.Group(); G.name = 'aperture'; G.position.set(0, ARC.cy, ARC.cz);
  const s = new THREE.Shape(); s.moveTo(-.45, -.45); s.lineTo(.45, -.45); s.lineTo(.45, .45); s.lineTo(-.45, .45); s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, .125, 0, Math.PI * 2, true); s.holes.push(h);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 20 }), M.bronze); plate.position.z = -.025; plate.castShadow = true;
  const tilt = new THREE.Group(); tilt.add(plate); tilt.rotation.x = -rad(90 - LAT); G.add(tilt); // faces the noon sun at the equinox
  // The screen around the plate: it only casts shadow, so the sole light on the scale is the sunspot itself.
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.3, .4, 2), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); screen.position.set(0, -.57, 0); screen.castShadow = true; G.add(screen);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.2, 10).rotateZ(Math.PI / 2), M.bronze); bar.position.y = -.5; G.add(bar);
  return G;
}

export class SolarMeridian {
  constructor() {
    this.group = new THREE.Group(); this.group.name = 'solar-meridian'; this.group.visible = false;
    // Meridian plane, fading out with distance from the drum
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(110, 74).rotateY(-Math.PI / 2).translate(0, 23, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: .2 } },
      vertexShader: 'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: 'varying vec3 p;uniform float a;void main(){float f=(1.-smoothstep(22.,54.,abs(p.z)))*(1.-smoothstep(30.,58.,p.y));gl_FragColor=vec4(1.,.8,.36,a*f);\n#include <colorspace_fragment>\n}' }));
    plane.renderOrder = 3; this.plane = plane;
    const disc = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([p, a]) => q.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); };
    const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false });
    const cyl = (r0, r1, m) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 20, 1, true).translate(0, .5, 0), m); c.renderOrder = 4; return c; };
    this.sky = cyl(.13, .13, glow('#fff0b8', .75)); this.core = cyl(.055, .055, glow('#ffffff', .95));
    this.beam = cyl(.13, .3, glow('#ffd76a', .5)); this.beamCore = cyl(.045, .05, glow('#fff8dc', .95));
    this.spot = new THREE.Mesh(new THREE.CircleGeometry(.3, 40), glow('#fff3b0', .95)); this.halo = new THREE.Mesh(new THREE.CircleGeometry(.62, 40), glow('#ffcf5a', .35));
    this.spot.material.map = disc([[0, 1], [.8, .92], [.95, .5], [1, 0]]); this.halo.material.map = disc([[0, 1], [.45, .8], [1, 0]]);
    this.group.add(plane, this.sky, this.core, this.beam, this.beamCore, this.halo, this.spot);
    const mk = (alt) => { const p = arcPoint(90 - alt), g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, ARC.cy, ARC.cz), new THREE.Vector3(0, p.y, p.z)]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffe7a6', transparent: true, opacity: .65 })); this.group.add(l); this.rays.push(l); }; this.rays = [];
    [90 - LAT + OBLIQUITY, 90 - LAT, 90 - LAT - OBLIQUITY].forEach(mk);
    this.light = new THREE.PointLight('#ffd27a', 0, 14, 1.6); this.group.add(this.light);
  }
  observe(on) { // fade the shaft so it does not hide the scale during the game
    this.watching = on; this.beam.material.opacity = on ? .1 : .5; this.beamCore.material.opacity = on ? .16 : .95; this.spot.material.opacity = on ? .8 : .95;
    this.plane.visible = !on; for (const r of this.rays) r.visible = !on; this.light.intensity = on ? 5 : 26;
  }
  setDay(day) {
    const alt = noonAltitude(day), a = rad(alt), C = new THREE.Vector3(0, ARC.cy, ARC.cz), dir = new THREE.Vector3(0, Math.sin(a), Math.cos(a)), up = new THREE.Vector3(0, 1, 0), P = arcPoint(90 - alt);
    const q = new THREE.Quaternion().setFromUnitVectors(up, dir), qi = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().negate());
    for (const m of [this.sky, this.core]) { m.position.copy(C); m.quaternion.copy(q); m.scale.set(1, 70, 1); }
    for (const m of [this.beam, this.beamCore]) { m.position.copy(C); m.quaternion.copy(qi); m.scale.set(1, ARC.R, 1); }
    this.spot.position.copy(C).addScaledVector(dir, -ARC.R + .03); this.halo.position.copy(C).addScaledVector(dir, -ARC.R + .02);
    for (const m of [this.spot, this.halo]) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    this.light.position.set(0, P.y, P.z).addScaledVector(dir, 1.6); this.light.intensity = this.watching ? 5 : 26;
    this.direction = dir; return alt;
  }
}

export function createSextant(M) {
  const G = new THREE.Group(); G.name = 'sextant';
  const b = new Builder(M); trench(b); G.add(b.build('arc'));
  const scale = sectionScale(); scale.visible = false;
  G.add(graduations(), scale, aperture(M));
  return { group: G, scale };
}
