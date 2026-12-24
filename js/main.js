import * as THREE from 'three';
import { createMaterials, cutPlanes } from './materials.js';
import { setAnisotropy } from './textures.js';
import { createBuilding } from './building.js';
import { createSextant, SolarMeridian } from './sextant.js';
import { createSite } from './site.js';
import { createSky, skyEnvironment, HAZE } from './sky.js';
import { CameraRig, VIEWS } from './cameras.js';
import { Pins } from './pins.js';
import { createHud } from './hud.js';
import { disposeTree } from './builder.js';
import { ObservingTools } from './ring.js';
import { createGame } from './game.js';
import { CUT, lerp } from './config.js';

const $ = id => document.getElementById(id), fail = m => { $('load').hidden = false; $('load').classList.add('err'); $('loadmsg').textContent = m; };
const calm = matchMedia('(prefers-reduced-motion: reduce)'), stage = $('stage');

async function start() {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' }); }
  catch { return fail('This model needs WebGL 2, which is switched off or missing in this browser.'); }
  renderer.debug.checkShaderErrors = false; // skips the blocking driver log read on each program
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.localClippingEnabled = true;
  setAnisotropy(renderer.capabilities.getMaxAnisotropy());
  try { await Promise.race([document.fonts.load('600 40px "Reem Kufi"', '0°'), new Promise(r => setTimeout(r, 1500))]); } catch { }

  const M = await createMaterials(p => { $('bar').style.width = p * 80 + '%'; });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .5, 5000), sky = createSky();
  scene.fog = new THREE.Fog(HAZE, 260, 2300);
  const sextant = createSextant(M), site = createSite(M), solar = new SolarMeridian(), tools = new ObservingTools(M);
  scene.add(sky, createBuilding(M), sextant.group, site.group, solar.group, tools.group);

  // daylight
  const SUN = { day: new THREE.Vector3(.8, .58, .14).normalize(), cut: new THREE.Vector3(-.66, .62, .46).normalize() };
  const sun = new THREE.DirectionalLight('#ffe9c6', 3.5), sunDir = SUN.day.clone();
  sun.castShadow = true; sun.shadow.mapSize.set(matchMedia('(pointer: coarse)').matches ? 2048 : 4096, matchMedia('(pointer: coarse)').matches ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 330 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 2.5;
  sun.target.position.set(0, 6, 0); scene.add(sun, sun.target, new THREE.HemisphereLight('#e6e2d8', '#c09a6a', .75));
  const fill = new THREE.DirectionalLight('#ffe6c8', 0); fill.position.set(-90, 45, 25); scene.add(fill); // lifts the section faces, which turn away from a noon sun
  sky.material.uniforms.sun.value.copy(sunDir); scene.environment = skyEnvironment(renderer, sky); scene.environmentIntensity = .46;

  const state = { view: 'exterior', cut: false, solar: false, pins: true, day: 92 };
  const rig = new CameraRig(camera, renderer.domElement, () => calm.matches), pins = new Pins($('pins'), document.querySelector('header'), v => { app.setView(v); if (v === 'top') app.setSolar(true); });
  let cutT = 0, dirty = 2, w = 1, h = 1, shadows = true, cap = 2; const room = { at: [1, 0, 0], goal: [1, 0, 0] };
  const want = () => state.solar ? solar.direction : state.cut ? SUN.cut : SUN.day, poke = () => { dirty = 2; };
  const app = window.observatory = {
    state, renderer, rig,
    setView(id) { if (!VIEWS[id]) return; state.view = id; const c = VIEWS[id].cut; if (c !== null) state.cut = c; rig.go(id); this.sync(); },
    setCutaway(on) { state.cut = on; if (!on && state.view === 'cutaway') state.view = null; this.sync(); },
    setSolar(on) { state.solar = on; solar.group.visible = on; this.sync(); },
    setPins(on) { state.pins = on; pins.show(on); this.sync(); },
    setDay(d) { state.day = d; solar.setDay(d); shadows = true; this.sync(); },
    layout(now) { // keep the picture clear of the open panel: above it on phones, beside it on wider windows
      const d = !$('game').hidden ? $('game') : $('drawer'), pw = d.offsetWidth;
      room.goal = d.hidden ? [1, 0, 0] : w <= 600 ? [1, 0, d.offsetHeight / 2] : app.reading ? [1, pw / 2, 0] : w > 1250 ? [1, 0, 0] : [w / (w - pw * .85), 0, 0];
      if (now || calm.matches) { room.at = [...room.goal]; app.applyRoom(); } poke();
    },
    applyRoom() { const [k, x, y] = room.at; if (k === 1 && !x && !y) camera.clearViewOffset(); else camera.setViewOffset(w, h, x, y - (k - 1) * h / 2, w * k, h * k); },
    sync() { hud.sync(state); poke(); },
    dispose() { renderer.setAnimationLoop(null); rig.controls.dispose(); ro.disconnect(); disposeTree(scene); scene.environment?.dispose(); sun.shadow.dispose(); renderer.dispose(); }
  };
  const hud = createHud(app); rig.onleave = () => { state.view = null; pins.close(); app.sync(); };

  const game = app.game = createGame(app, { rig, solar, tools, canvas: renderer.domElement, calm: () => calm.matches, poke });

  function applyCut(k) {
    const y = k <= 0 ? CUT.closed : lerp(34, CUT.floor, k); cutPlanes[1].constant = y; site.pit.set(y); rig.cutOpen = k; sextant.scale.visible = k > .97;
    solar.plane.material.uniforms.a.value = lerp(.2, .1, k); fill.intensity = k * .9; shadows = true;
  }
  function resize() {
    w = Math.max(1, stage.clientWidth); h = Math.max(1, stage.clientHeight); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); app.layout(true); if (rig.view && !rig.fly) rig.jump(rig.view); pins.sizes = null; poke();
  }
  const ro = new ResizeObserver(resize); ro.observe(stage);

  solar.setDay(state.day); applyCut(0); resize(); rig.jump('exterior'); app.sync();
  const placeSun = () => { sun.position.copy(sun.target.position).addScaledVector(sunDir, 160); sky.material.uniforms.sun.value.copy(sunDir); shadows = true; }; placeSun();

  const clock = { last: 0, slow: 0 };
  function frame(now) {
    const raw = (now - clock.last) / 1000, dt = Math.min(.05, raw); clock.last = now; let busy = game.tick(dt); busy = rig.update(dt) || busy;
    if (room.at.some((v, i) => v !== room.goal[i])) { const q = 1 - Math.exp(-dt * 9); room.at = room.at.map((v, i) => Math.abs(v - room.goal[i]) < (i ? .5 : .002) ? room.goal[i] : lerp(v, room.goal[i], q)); app.applyRoom(); busy = true; }
    const goal = state.cut ? 1 : 0;
    if (cutT !== goal) { cutT = calm.matches ? goal : goal > cutT ? Math.min(1, cutT + dt / 1.6) : Math.max(0, cutT - dt / 1.2); applyCut(cutT * cutT * (3 - 2 * cutT)); busy = true; }
    const target = want(); if (sunDir.distanceToSquared(target) > 1e-7) { if (calm.matches || sunDir.distanceTo(target) < .004) sunDir.copy(target); else sunDir.lerp(target, 1 - Math.exp(-dt * 4)).normalize(); placeSun(); busy = true; }
    if (busy) dirty = 2; if (dirty <= 0) return; dirty--; // the scene is still: draw only when something changed
    if (shadows) { renderer.shadowMap.needsUpdate = true; shadows = false; }
    renderer.render(scene, camera); pins.update(camera, w, h, cutT > .5);
    if (busy && raw < .2) { clock.slow = clock.slow * .95 + raw * .05; if (clock.slow > .03 && cap > 1) { cap = Math.max(1, cap - .5); clock.slow = .016; resize(); } } // trade resolution for smooth motion
  }
  try { await renderer.compileAsync(scene, camera); } catch { }
  $('bar').style.width = '100%'; renderer.setAnimationLoop(frame); $('load').hidden = true; document.body.classList.add('ready');
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics context was lost. Reload the page to bring the model back.'); });
  addEventListener('pagehide', e => { if (!e.persisted) app.dispose(); });
}
start().catch(e => { console.error(e); fail('The model could not be built: ' + e.message); });
