// The observing game: two noon readings, then the tilt of the Earth and the latitude of Samarkand.
import * as THREE from 'three';
import { ARC, arcPoint, noonAltitude, clamp, lerp } from './config.js';

const $ = id => document.getElementById(id), YEAR = 365.25;
export const HISTORIC = { tilt: 23 + 30 / 60 + 17 / 3600, lat: 39 + 37 / 60 + 28 / 3600 }; // Zij-i Sultani
export const MODERN = { tilt: 23 + 30 / 60 + 49 / 3600, lat: 39 + 40 / 60 + 29 / 3600 };   // tilt as of 1437
export const dm = v => { const m = Math.round(v * 60); return `${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′`; };
const dms = v => { const s = Math.round(v * 3600); return `${Math.floor(s / 3600)}° ${String(Math.floor(s / 60) % 60).padStart(2, '0')}′ ${String(s % 60).padStart(2, '0')}″`; };

// What to say about an attempted reading. Pure, so it can be tested on its own.
export function judgeReading(entry, truth, ringAlt) {
  const off = Math.abs(entry - truth) * 60;
  if (off <= 10) return { ok: true };
  if (Math.abs(ringAlt - truth) * 60 > 7) return { ok: false, say: `The ring is not centred on the light yet. Move it ${ringAlt > truth ? 'up' : 'down'} the arc.` };
  for (const d of [Math.floor(truth), Math.ceil(truth)]) if (Math.abs(entry - (2 * d - truth)) * 60 <= 10) return { ok: false, say: 'You counted the wrong way. The numbers fall as you go up the arc.' };
  if (off <= 70) return { ok: false, say: 'Nearly. Start from the closest plaque and recount the small ticks, 10′ each.' };
  return { ok: false, say: 'That is some way from the wire. Find the plaque closest to it first.' };
}
export function judgeTilt(entry, s, w) {
  if (Math.abs(entry - (s - w) / 2) * 60 <= 1.5) return { ok: true };
  if (Math.abs(entry - (s - w)) * 60 <= 3) return { ok: false, say: 'That is the whole swing. The tilt is half of it.' };
  return { ok: false, say: 'Take the winter reading from the summer one, then halve the result.' };
}
export function judgeLatitude(entry, s, w) {
  const mid = (s + w) / 2; if (Math.abs(entry - (90 - mid)) * 60 <= 1.5) return { ok: true };
  if (Math.abs(entry - mid) * 60 <= 3) return { ok: false, say: 'That is the middle of the swing. Now take it away from 90°.' };
  return { ok: false, say: 'Add the two readings, halve the sum, and take that away from 90°.' };
}

const fields = (d = '', m = '') => `<span class="dm"><input id="g-deg" type="number" inputmode="numeric" min="0" max="90" step="1" aria-label="Degrees" value="${d}"><b>°</b><input id="g-min" type="number" inputmode="numeric" min="0" max="59" step="1" aria-label="Minutes" value="${m}"><b>′</b></span>`;

export function createGame(app, { rig, solar, tools, canvas, calm, poke }) {
  const box = $('game'), DAYS = { summer: YEAR / 4, winter: YEAR * .75 }, ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let step = null, prev = null, reads = {}, sweep = null, drag = null, hints = 0, centre = 20;
  const truth = () => noonAltitude(DAYS[step]), reading = () => step === 'summer' || step === 'winter';
  const say = (t, good) => { const e = $('g-say'); if (e) { e.textContent = t; e.className = good ? 'good' : ''; } app.layout(); };
  const value = () => { const d = $('g-deg').value.trim(), m = $('g-min').value.trim(); if (d === '' || m === '') { say('Fill in both degrees and minutes.'); return null; } return +d + +m / 60; };

  function render(html, focus) {
    box.innerHTML = html; box.scrollTop = 0; (focus ? $(focus) : box.querySelector('h2')).focus({ preventScroll: true }); app.layout();
  }
  const foot = extra => `<p id="g-say" role="status"></p><div class="row end">${extra}<button type="button" class="quiet" data-do="leave">Leave</button></div>`;

  const steps = {
    intro() {
      tools.clear(); tools.ring.visible = tools.plaques.visible = false; app.setView('cutaway');
      render(`<h2 tabindex="-1">Measure the sky</h2><p>Two noon readings, one at each solstice, are enough to find the latitude of Samarkand and the tilt of the Earth.</p><p>You will lay a ring on the patch of sunlight and read the scale at its centre, as al-Khujandi did on an earlier arc at Ray.</p><div class="row"><button type="button" class="main" data-do="summer">Start at the summer solstice</button><button type="button" class="quiet" data-do="leave">Leave</button></div>`);
    },
    read(name) {
      hints = 0; tools.clear(); tools.ring.visible = tools.plaques.visible = true; const phi = 90 - truth(), s = arcPoint(phi), up = arcPoint(phi, -5.6); centre = phi;
      tools.set(phi + (name === 'summer' ? -1.05 : .72)); rig.controls.enabled = false;
      sweep = calm() ? null : { from: app.state.day, to: DAYS[name], t: 0, secs: name === 'winter' ? 3.6 : 2.4 }; if (!sweep) app.setDay(DAYS[name]);
      rig.flyTo([.3, up.y, up.z], [.3, s.y, s.z], name === 'winter' ? 3.6 : 2.4);
      render(`<h2 tabindex="-1">${name === 'summer' ? 'Summer' : 'Winter'} solstice, noon</h2><p>Drag the ring along the arc until it frames the light. Then read the scale where the wire crosses it.</p><p class="note">Plaques mark degrees and fall as you go up. Each small tick is 10′.</p>
        <form class="row"><span class="nudge" role="group" aria-label="Move the ring"><button type="button" data-do="up" aria-label="Ring up the arc">▲</button><button type="button" data-do="down" aria-label="Ring down the arc">▼</button></span>${fields()}<button class="main" id="g-go">Check</button></form>${foot('<button type="button" class="quiet" data-do="hint">Hint</button>')}`);
    },
    tilt() {
      settle(); tools.draw('tilt', reads.summer, reads.winter, '?');
      render(`<h2 tabindex="-1">Find the tilt of the Earth</h2>${ledger()}<p>Over a year the noon sun swings between these two heights. The tilt of the Earth is half of that swing.</p><form class="row">${fields()}<button class="main" id="g-go">Check</button></form>${foot('<button type="button" class="quiet" data-do="solve">Work it out for me</button>')}`);
    },
    lat() {
      tools.draw('lat', reads.summer, reads.winter, '?');
      render(`<h2 tabindex="-1">Find the latitude</h2>${ledger()}<p>Halfway between the readings is the sky’s equator. Your latitude is how far it lies from straight overhead: 90° minus that middle height.</p><form class="row">${fields()}<button class="main" id="g-go">Check</button></form>${foot('<button type="button" class="quiet" data-do="solve">Work it out for me</button>')}`);
    },
    result() {
      const e = Math.abs(reads.lat - MODERN.lat) * 60, t = Math.abs(reads.tilt - MODERN.tilt) * 60, r = v => v < .5 ? 'less than 1′' : Math.round(v) + '′', km = Math.round(e * 1.852);
      tools.draw('lat', reads.summer, reads.winter, dm(reads.lat));
      render(`<h2 tabindex="-1">Your results</h2><table><thead><tr><th></th><th scope="col">Tilt</th><th scope="col">Latitude</th></tr></thead><tbody><tr class="you"><th scope="row">You</th><td>${dm(reads.tilt)}</td><td>${dm(reads.lat)}</td></tr><tr><th scope="row">Ulugh Beg</th><td>${dms(HISTORIC.tilt)}</td><td>${dms(HISTORIC.lat)}</td></tr><tr><th scope="row">Modern</th><td>${dms(MODERN.tilt)}</td><td>${dms(MODERN.lat)}</td></tr></tbody></table>
        <p>Your tilt is off by ${r(t)} and your latitude by ${r(e)}${km ? `, about ${km} km on the ground` : ''}. Ulugh Beg’s were off by about 0.5′ and 3′.</p><p>An error shared by both readings cancels out of the tilt but not the latitude, which helps explain why his tilt was so much better.</p><p class="note">Modern tilt is for 1437. The model leaves out the bending of light in the air, which lifts the winter sun by about 2′.</p>
        <div class="row"><button type="button" class="main" data-do="again">Observe again</button><button type="button" class="quiet" data-do="leave">Done</button></div>`);
    }
  };
  const ledger = () => `<dl><div><dt>Summer</dt><dd>${dm(reads.summer)}</dd></div><div><dt>Winter</dt><dd>${dm(reads.winter)}</dd></div></dl>`;
  function settle() { sweep = null; tools.ring.visible = tools.plaques.visible = false; rig.controls.enabled = true; app.setView('cutaway'); }
  function go(name) { step = name; app.reading = reading(); solar.beam.visible = solar.beamCore.visible = !app.reading; (steps[name] || steps.read)(name); poke(); }

  function check() {
    const v = value(); if (v === null) return;
    const r = reading() ? judgeReading(v, truth(), tools.altitude) : (step === 'tilt' ? judgeTilt : judgeLatitude)(v, reads.summer, reads.winter);
    if (!r.ok) return say(r.say); accept(v);
  }
  function accept(v) {
    reads[step] = v; const next = { summer: ['winter', 'On to the winter solstice'], winter: ['tilt', 'Use the two readings'], tilt: ['lat', 'Now the latitude'], lat: ['result', 'See how you did'] }[step];
    if (!reading()) tools.draw(step, reads.summer, reads.winter, dm(v));
    for (const id of ['g-deg', 'g-min']) $(id).disabled = true;
    const b = $('g-go'); b.type = 'button'; b.dataset.do = next[0]; b.textContent = next[1]; b.focus({ preventScroll: true }); box.querySelector('.nudge')?.remove(); box.querySelectorAll('[data-do=hint],[data-do=solve]').forEach(e => e.remove());
    drag = null; say(reading() ? `Recorded: ${dm(v)}. You will see how close you were at the end.` : `Right: ${dm(v)}.`, true); poke();
  }
  function hint() {
    const t = truth(), hi = Math.ceil(t), n = Math.round((hi - t) * 6);
    say(hints++ ? `Start at the ${hi}° plaque and go up about ${n} small tick${n === 1 ? '' : 's'}. Each one takes 10′ off.` : `The light falls between ${hi}° and ${hi - 1}°.`);
  }
  const done = () => $('g-go')?.dataset.do, move = d => { if (!reading() || done()) return; tools.set(clamp(tools.phi + d, centre - 2.3, centre + 2.3)); $('g-say').textContent = ''; poke(); };
  const acts = { up: () => move(1 / 30), down: () => move(-1 / 30), hint, leave, again: () => { reads = {}; go('summer'); }, solve() { const v = step === 'tilt' ? (reads.summer - reads.winter) / 2 : 90 - (reads.summer + reads.winter) / 2, m = Math.round(v * 60); $('g-deg').value = Math.floor(m / 60); $('g-min').value = m % 60; accept(v); } };
  box.addEventListener('click', e => { const k = e.target.closest('[data-do]')?.dataset.do; if (k) acts[k] ? acts[k]() : go(k); });
  box.addEventListener('submit', e => { e.preventDefault(); if (!done()) check(); });

  const under = e => { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, rig.camera); return tools.pick(ray.ray); };
  canvas.addEventListener('pointerdown', e => { if (!reading() || done() || rig.fly) return; const p = under(e); if (p === null) return; drag = Math.abs(p - tools.phi) < .8 ? tools.phi - p : 0; try { canvas.setPointerCapture(e.pointerId); } catch { } move(p + drag - tools.phi); });
  canvas.addEventListener('pointermove', e => { if (drag === null) return; const p = under(e); if (p !== null) move(p + drag - tools.phi); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; });
  addEventListener('keydown', e => {
    if (!step) return; if (e.key === 'Escape') return leave(); if (e.target.tagName === 'INPUT') return;
    const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d && reading()) { e.preventDefault(); move(d / (e.shiftKey ? 6 : 60)); }
  });

  function start() {
    if (step) return; prev = { ...app.state }; reads = {}; app.observing = true; document.body.classList.add('observing'); app.closeDrawer(); box.hidden = false;
    tools.group.visible = true; solar.observe(true); app.setPins(false); app.setSolar(true); go('intro');
  }
  function leave() {
    if (!step) return; step = null; app.observing = app.reading = false; sweep = drag = null; document.body.classList.remove('observing'); box.hidden = true; box.innerHTML = '';
    tools.clear(); tools.group.visible = false; rig.controls.enabled = true; solar.beam.visible = solar.beamCore.visible = true; solar.observe(false); app.setDay(prev.day); app.setSolar(prev.solar); app.setPins(prev.pins); app.setView(prev.view || 'exterior'); $('observe').focus({ preventScroll: true });
  }
  $('observe').onclick = start;
  return { start, leave, tick(dt) { // carry the sun between solstices while the camera travels
    if (!sweep) return false; sweep.t = Math.min(1, sweep.t + dt / sweep.secs); const k = sweep.t; app.setDay(lerp(sweep.from, sweep.to, k * k * (3 - 2 * k))); if (k >= 1) sweep = null; return true;
  } };
}
