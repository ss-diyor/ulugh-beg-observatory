// Callouts projected from world space to HTML buttons, with leaders and overlap handling.
import * as THREE from 'three';
import { ARC, DRUM, CUT, arcPoint, siteHeight } from './config.js';
const PINS = [
  { id: 'drum', name: 'Observatory Drum', text: 'Three storeys of brick, 46 m across and about 30 m high.', view: 'exterior', lift: 34 },
  { id: 'arc', name: 'Meridian Arc Trench', text: 'Radius 40.2 m, sunk 11 m into the hill. One degree is 70.2 cm.', view: 'cutaway', lift: 46 },
  { id: 'terrace', name: 'Entry Terrace', text: 'Raised stone landing before the portal, reached from the court.', view: 'entrance', lift: 40 },
  { id: 'axis', name: 'Sightline Axis', text: 'Noon light enters here, at the centre of the arc, due south.', view: 'top', lift: 62 }
];
export class Pins {
  constructor(layer, title, onpick) {
    this.title = title; this.layer = layer; this.v = new THREE.Vector3(); this.on = true;
    this.items = PINS.map(p => {
      const el = document.createElement('button'); el.className = 'pin'; el.id = 'pin-' + p.id; el.type = 'button'; el.innerHTML = `<b>${p.name}</b><span>${p.text}</span>`;
      const line = document.createElement('i'); line.className = 'leader'; layer.append(line, el);
      el.onclick = () => { const was = el.classList.contains('open'); this.close(); if (!was) { el.classList.add('open'); onpick(p.view); } this.sizes = null; };
      return { ...p, el, line, pos: new THREE.Vector3() };
    });
  }
  close() { this.items.forEach(i => i.el.classList.remove('open')); this.sizes = null; }
  show(on) { this.on = on; this.layer.hidden = !on; this.sizes = null; }
  anchor(p, cam, cut) {
    if (p.id === 'drum') { let a = Math.atan2(cam.position.z, cam.position.x) - .85; if (cut) a = -.4; return p.pos.set(21.6 * Math.cos(a), DRUM.parapet, 21.6 * Math.sin(a)); }
    if (p.id === 'arc') { const q = arcPoint(24); return cut ? p.pos.set(-1.2, q.y, q.z) : cam.position.y > 60 ? p.pos.set(0, DRUM.roof, -5) : p.pos.set(0, 1, 23.2); }
    if (p.id === 'terrace') return p.pos.set(30.2, 1.1, -6.4);
    return p.pos.set(0, ARC.cy + 1, ARC.cz + .6);
  }
  hidden(p, cam, cut) { // is the drum in the way? analytic ray against the cylinder
    if (p.id === 'drum' || cut && p.id !== 'terrace') return false;
    const o = cam.position, d = p.pos.clone().sub(o), R = 22;
    for (let k = 1; k < 24; k++) { // or the hill?
      const s = k / 24, x = o.x + d.x * s, z = o.z + d.z * s; if (cut && x < CUT.x && Math.abs(z) < CUT.z) continue; if (o.y + d.y * s < siteHeight(x, z) - .3) return true;
    }
    const A = d.x ** 2 + d.z ** 2, B = 2 * (o.x * d.x + o.z * d.z), C = o.x ** 2 + o.z ** 2 - R * R, q = B * B - 4 * A * C; if (q < 0) return false;
    const t = (-B - Math.sqrt(q)) / (2 * A), y = o.y + d.y * t; return t > 0 && t < (p.id === 'axis' ? .93 : .97) && y < 30.7 && y > 0;
  }
  update(cam, w, h, cut) {
    if (!this.on) return;
    this.sizes ||= this.items.map(i => [i.el.offsetWidth, i.el.offsetHeight]);
    const placed = [[0, 0, this.title.offsetWidth, this.title.offsetHeight]];
    this.items.forEach((p, i) => {
      const v = this.v.copy(this.anchor(p, cam, cut)).project(cam), x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, off = v.z > 1 || x < -20 || x > w + 20 || y < 30 || y > h + 10 || this.hidden(p, cam, cut);
      p.el.classList.toggle('off', off); p.line.classList.toggle('off', off); if (off) return;
      const [bw, bh] = this.sizes[i], bx = Math.min(w - bw - 10, Math.max(10, x - bw / 2)); let by = Math.max(12, y - p.lift - bh); if (by + bh > y - 8) by = y + 22;
      for (let k = 0; k < 6; k++) { const hit = placed.find(q => bx < q[0] + q[2] + 6 && bx + bw + 6 > q[0] && by < q[1] + q[3] + 6 && by + bh + 6 > q[1]); if (!hit) break; by = hit[1] - bh - 8 > 12 ? hit[1] - bh - 8 : hit[1] + hit[3] + 8; }
      placed.push([bx, by, bw, bh]);
      const ly = by + bh < y ? by + bh : by; p.el.style.transform = `translate(${bx.toFixed(1)}px,${by.toFixed(1)}px)`;
      p.line.style.transform = `translate(${x.toFixed(1)}px,${Math.min(ly, y).toFixed(1)}px)`; p.line.style.height = Math.abs(y - ly).toFixed(1) + 'px';
    });
  }
}
