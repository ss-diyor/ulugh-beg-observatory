// Preset views, eased flights around the drum, and collision with ground and walls.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { siteHeight, arcY, clamp, lerp, ARC, CUT, DRUM } from './config.js';

export const VIEWS = {
  exterior: { name: 'Exterior', pos: [84, 27, 62], at: [4, 7, 0], w: 86, cut: false },
  cutaway: { name: 'Cutaway arc', pos: [-88, 11, 16], at: [0, 7, 0], w: 66, cut: true },
  top: { name: 'Top-down', pos: [0, 128, .5], at: [0, 0, 0], w: 84, cut: false },
  entrance: { name: 'Entrance', pos: [62, 1.2, 8], at: [22, 8.4, -.5], w: 23, cut: false }
};
export class CameraRig {
  constructor(camera, dom, reduced) {
    this.camera = camera; this.cutOpen = 0; this.reduced = reduced;
    const c = this.controls = new OrbitControls(camera, dom); c.enableDamping = true; c.dampingFactor = .07; c.minDistance = 4; c.maxDistance = 330; c.maxPolarAngle = Math.PI * .56; c.rotateSpeed = .6; c.zoomSpeed = .8; c.panSpeed = .7;
    c.addEventListener('start', () => { this.fly = null; this.view = null; this.onleave?.(); });
  }
  frame(id) { // widen the distance on narrow windows so the subject still fits
    const v = VIEWS[id], at = new THREE.Vector3(...v.at), pos = new THREE.Vector3(...v.pos), h = 2 * Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect, need = v.w / h, d = pos.distanceTo(at);
    if (need > d) pos.sub(at).multiplyScalar(need / d).add(at);
    return { pos, at };
  }
  jump(id) { const { pos, at } = this.frame(id); this.view = id; this.camera.position.copy(pos); this.controls.target.copy(at); this.controls.update(); }
  go(id, secs = 2) {
    if (this.reduced()) return this.jump(id);
    const { pos, at } = this.frame(id), p = this.camera.position, cyl = v => [Math.hypot(v.x, v.z), Math.atan2(v.z, v.x), v.y], a = cyl(p), b = cyl(pos);
    if (b[0] < 3) b[1] = Math.PI / 2; if (a[0] < 3) a[1] = Math.PI / 2; let da = b[1] - a[1]; da = Math.atan2(Math.sin(da), Math.cos(da));
    this.fly = { t: 0, secs, a, b, da, t0: this.controls.target.clone(), t1: at }; this.view = id;
  }
  flyTo(pos, at, secs = 2) { // straight line, for moves inside the trench
    this.view = null; const p1 = new THREE.Vector3(...pos), t1 = new THREE.Vector3(...at);
    if (this.reduced()) { this.fly = null; this.camera.position.copy(p1); this.controls.target.copy(t1); this.controls.update(); return; }
    this.fly = { t: 0, secs, p0: this.camera.position.clone(), p1, t0: this.controls.target.clone(), t1 };
  }
  groundAt(x, z) {
    const h = siteHeight(x, z), r = Math.hypot(x, z);
    if (this.cutOpen > .5 && x < CUT.x && Math.abs(z) < CUT.z) return Math.min(h, CUT.floor);
    if (this.cutOpen > .5 && Math.abs(x) <= ARC.half && z > -18.7 && z < ARC.south) return arcY(z, .3); // down in the trench
    if (r < 22 && !this.cutOpen) return DRUM.roof;
    return x > 23 && x < 31 && Math.abs(z) < 8 ? 1 : h; // entry terrace
  }
  update(dt) {
    const c = this.controls, p = this.camera.position, t = c.target;
    if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / f.secs); const k = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
      if (f.p1) p.lerpVectors(f.p0, f.p1, k); else {
      const r = lerp(f.a[0], f.b[0], k), an = f.a[1] + f.da * k; let y = lerp(f.a[2], f.b[2], k); if (r < 34 && !this.cutOpen) y = Math.max(y, 34);
      p.set(r * Math.cos(an), y, r * Math.sin(an)); }
      t.lerpVectors(f.t0, f.t1, k); if (f.t >= 1) this.fly = null;
    }
    t.x = clamp(t.x, -90, 90); t.z = clamp(t.z, -90, 90); t.y = clamp(t.y, -11, 40);
    const moved = c.update(dt);
    const r = Math.hypot(p.x, p.z), solid = 25.2; let fixed = false;
    if (!this.cutOpen && r < solid && p.y < DRUM.parapet) { const k = solid / (r || 1); p.x *= k; p.z *= k; fixed = true; } // stay outside the drum
    if (!this.cutOpen && p.x > 0 && p.x < 28.6 && Math.abs(p.z) < 7.6 && p.y < 19.6) { p.x = 28.6; fixed = true; } // and outside the portal
    const min = this.groundAt(p.x, p.z) + 1.5; if (p.y < min) { p.y = min; fixed = true; }
    if (fixed) this.camera.lookAt(t);
    return moved || fixed && this.last?.distanceToSquared(p) > 1e-6 || !!this.fly || ((this.last ||= new THREE.Vector3()).copy(p), false);
  }
}
