// Tools for the observing game: the ring laid over the sunspot, degree plaques and the angle diagram.
import * as THREE from 'three';
import { ARC, CUT, arcPoint, rad, deg } from './config.js';
import { textTexture } from './textures.js';

const X = CUT.x - .08; // diagram plane, just west of everything the cutaway leaves standing

function plaques() { // one atlas and one mesh for all the numerals, 20 to 80
  const cols = 8, rows = 8, W = 128, H = 80, c = document.createElement('canvas'); c.width = cols * W; c.height = rows * H;
  const g = c.getContext('2d'), pos = [], uv = [], idx = []; g.font = '600 58px "Reem Kufi","Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let alt = ARC.altMin, i = 0; alt <= ARC.altMax; alt++, i++) {
    const cx = i % cols, cy = i / cols | 0, x = cx * W, y = cy * H; g.fillStyle = '#14305c'; g.fillRect(x, y, W, H); g.fillStyle = '#fff3d6'; g.fillText(alt + '°', x + W / 2 + 4, y + H / 2 + 3);
    const h = .1 / ARC.R * 180 / Math.PI, phi = 90 - alt, a = arcPoint(phi - h, -.03), b = arcPoint(phi + h, -.03), k = pos.length / 3;
    pos.push(.58, a.y, a.z, .9, a.y, a.z, .9, b.y, b.z, .58, b.y, b.z);
    const u0 = cx / cols, u1 = (cx + 1) / cols, v0 = 1 - (cy + 1) / rows, v1 = 1 - cy / rows; uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx);
  return new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.DoubleSide }));
}

export class ObservingTools {
  constructor(M) {
    this.group = new THREE.Group(); this.group.name = 'observing'; this.group.visible = false;
    this.ring = new THREE.Group(); const dark = new THREE.MeshBasicMaterial({ color: '#4a1f0a' }), wire = (w, h) => new THREE.Mesh(new THREE.BoxGeometry(w, h, .008), dark);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(.335, .022, 12, 72), M.bronze); hoop.castShadow = true;
    this.ring.add(hoop, wire(1.14, .009), wire(.009, .67)); this.group.add(this.ring);
    this.plaques = plaques(); this.group.add(this.plaques); this.diagram = new THREE.Group(); this.group.add(this.diagram); this.set(20);
  }
  set(phi) { this.phi = phi; const p = arcPoint(phi, -.03); this.ring.position.set(0, p.y, p.z); this.ring.rotation.x = rad(phi) - Math.PI / 2; }
  get altitude() { return 90 - this.phi; }
  // Zenith distance where a view ray meets the scale.
  pick(ray) {
    const oy = ray.origin.y - ARC.cy, oz = ray.origin.z - ARC.cz, { y, z } = ray.direction, a = y * y + z * z, b = oy * y + oz * z, q = b * b - a * (oy * oy + oz * oz - ARC.R ** 2); if (q < 0) return null;
    const t = (-b + Math.sqrt(q)) / a; return deg(Math.atan2(-(oz + z * t), -(oy + y * t)));
  }
  clear() {
    this.diagram.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.diagram.clear();
  }
  // kind 'tilt' shades the swing either side of its middle; 'lat' shades from the plumb line to that middle.
  draw(kind, summer, winter, label) {
    this.clear(); const zs = 90 - summer, zw = 90 - winter, ze = (zs + zw) / 2, G = this.diagram, P = (phi, r) => [X, ARC.cy - r * Math.cos(rad(phi)), ARC.cz - r * Math.sin(rad(phi))];
    const mesh = (pos, color, opacity, x = 0) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.position.x = -x; m.renderOrder = 6 + x * 50; G.add(m); };
    const sector = (a, b, r, color, o) => { const p = [], n = 40; for (let i = 0; i < n; i++) p.push(...P(0, 0), ...P(a + (b - a) * i / n, r), ...P(a + (b - a) * (i + 1) / n, r)); mesh(p, color, o); };
    const line = (phi, r, w, color) => { const p = rad(phi), n = [w / 2 * Math.sin(p), -w / 2 * Math.cos(p)], a = P(0, 0), b = P(phi, r), off = (q, s) => [q[0], q[1] + n[0] * s, q[2] + n[1] * s]; mesh([...off(a, 1), ...off(b, 1), ...off(b, -1), ...off(a, 1), ...off(b, -1), ...off(a, -1)], color, 1, .02); };
    const text = (t, phi, r, h) => { const tx = textTexture(t, '#0d2142'), p = P(phi, r), m = new THREE.Mesh(new THREE.PlaneGeometry(h * tx.userData.aspect, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false })); m.position.set(X - .05, p[1], p[2]); m.rotation.y = -Math.PI / 2; m.renderOrder = 9; G.add(m); };
    if (kind === 'tilt') {
      sector(zs, ze, 24, '#5fd0cf', .8); sector(ze, zw, 24, '#f0c987', .8); text(label, (zs + ze) / 2, 17.5, 3.2); text(label, (ze + zw) / 2, 17.5, 3.2);
    } else { sector(0, ze, 24, '#5fd0cf', .8); text(label, (zs + ze) / 2 + 1, 18.5, 2.6); line(0, ARC.R, .16, '#0d2142'); }
    line(zs, ARC.R, .16, '#fff3d6'); line(zw, ARC.R, .16, '#fff3d6'); line(ze, ARC.R, .2, '#14305c');
  }
}
