import * as THREE from 'three';
import * as T from './textures.js';
import { CUT } from './config.js';

// Shared section planes. With clipIntersection a fragment goes only when it is behind all four,
// so one box west of the meridian is removed from building and hill alike.
export const cutPlanes = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), -CUT.x),
  new THREE.Plane(new THREE.Vector3(0, -1, 0), CUT.closed),
  new THREE.Plane(new THREE.Vector3(0, 0, 1), -CUT.z),
  new THREE.Plane(new THREE.Vector3(0, 0, -1), -CUT.z)
];
export const clippable = m => Object.assign(m, { clippingPlanes: cutPlanes, clipIntersection: true, clipShadows: true });

// World-space weathering: broad tonal drift, rain streaks and dust at the foot of walls.
function weather(m, amount = 1, dust = 0) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 wpx = vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwpx = instanceMatrix*wpx;\n#endif\nvWP = (modelMatrix*wpx).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;
      float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float wA=n3(vWP*.11)*.6+n3(vWP*.47+5.)*.4, wS=n3(vec3(vWP.x*1.7,vWP.y*.16,vWP.z*1.7));
      diffuseColor.rgb*=1.+${amount.toFixed(2)}*((wA-.5)*.42+(wS-.5)*.2);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.44,.29),${dust.toFixed(2)}*smoothstep(3.4,0.,vWP.y)*(.35+.65*wA));`);
  };
  m.customProgramCacheKey = () => `w${amount}|${dust}`;
  return m;
}
const STEPS = [
  ['brick', T.brick], ['bannai', T.bannai], ['stone', T.stone], ['paving', T.paving], ['roofing', T.roofing], ['marble', T.marble], ['tile', T.tile], ['band', T.band],
  ['lattice', T.lattice], ['wood', T.wood], ['steppe', T.steppe], ['gravel', T.gravel], ['plaster', T.plaster], ['earth', T.earth]
];
// Lets the progress bar paint. Timers are throttled in background tabs; messages are not.
const breathe = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
export async function createMaterials(progress) {
  const t = {};
  for (let i = 0; i < STEPS.length; i++) { t[STEPS[i][0]] = STEPS[i][1](); progress((i + 1) / STEPS.length); await breathe(); }
  const std = (tex, o = {}) => {
    const { nk = 1, ...rest } = o;
    const m = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normalMap, normalScale: new THREE.Vector2(nk, nk), roughness: .92, metalness: 0, ...rest });
    m.userData.size = tex.size; return m;
  };
  const D = THREE.DoubleSide;
  const M = {
    brick: weather(std(t.brick, { nk: .7 }), 1, .5),
    bannai: weather(std(t.bannai, { roughness: .8, nk: .6 }), .9, .3),
    brickCut: std(t.brick, { color: 0xd09c88, side: D }),
    stone: weather(std(t.stone), .9, .35),
    step: std(t.stone, { color: 0xa8967c }),
    paving: weather(std(t.paving), 1.1),
    roofing: weather(std(t.roofing), 1),
    marble: std(t.marble, { roughness: .28, nk: .6 }),
    lining: weather(std(t.marble, { roughness: .5, color: 0xd9d0bd }), .7),
    tile: weather(std(t.tile, { roughness: .3, nk: .6 }), .5),
    band: weather(std(t.band, { roughness: .3, nk: .6 }), .5),
    lattice: std(t.lattice),
    wood: std(t.wood, { roughness: .7 }),
    plaster: weather(std(t.plaster, { side: D, color: 0xe6d8bf }), .7),
    steppe: weather(std(t.steppe, { roughness: 1, vertexColors: true }), 1.3),
    gravel: weather(std(t.gravel, { roughness: 1 }), 1.1),
    earth: std(t.earth, { roughness: 1, side: D, nk: 1.2 }),
    pitFloor: weather(std(t.gravel, { roughness: 1, color: 0xc6bba6 }), 1.2),
    bronze: new THREE.MeshStandardMaterial({ color: 0x9a6b34, metalness: .85, roughness: .38 }),
    robe: new THREE.MeshStandardMaterial({ roughness: .95 }),
    skin: new THREE.MeshStandardMaterial({ roughness: .9, color: 0xefe6d2 }),
    leaf: weather(new THREE.MeshStandardMaterial({ roughness: 1, color: 0x6f7445 }), 1.4),
    tuft: new THREE.MeshStandardMaterial({ roughness: 1, side: D })
  };
  const open = new Set(['earth', 'pitFloor', 'brickCut']); // drawn on or beyond the section itself
  for (const k in M) { M[k].name = k; M[k].userData.size ||= 1; if (!open.has(k)) clippable(M[k]); }
  return M;
}
