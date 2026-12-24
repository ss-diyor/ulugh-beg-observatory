import * as THREE from 'three';
export const HAZE = new THREE.Color('#d9d3c0');
const frag = `varying vec3 vD;uniform vec3 sun;uniform float disc;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.07+vec2(3.1,1.7);a*=.5;}return s;}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);
vec3 zen=vec3(.105,.27,.56),mid=vec3(.33,.55,.78),hor=vec3(.69,.65,.53);
vec3 c=mix(hor,mid,smoothstep(0.,.2,y));c=mix(c,zen,smoothstep(.12,.85,y));
float s=max(dot(d,sun),0.);c+=vec3(1.,.82,.55)*(pow(s,7.)*.12+pow(s,90.)*.22);
vec2 u=d.xz/(d.y+.16);float w=fb(vec2(u.x*.75+u.y*.35,u.y*2.1-u.x*.5)+4.);
c=mix(c,vec3(.93,.91,.86),smoothstep(.52,.86,w)*.5*smoothstep(.03,.22,y));
c+=disc*vec3(1.,.93,.78)*smoothstep(.99955,.99985,dot(d,sun))*9.;
if(d.y<0.)c=mix(hor,vec3(.42,.35,.25),smoothstep(0.,-.35,d.y));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
export function createSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { sun: { value: new THREE.Vector3(0, 1, 0) }, disc: { value: 1 } }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}', fragmentShader: frag });
  const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); s.frustumCulled = false; s.renderOrder = -10; s.name = 'sky'; return s;
}
// Image-based fill light taken from the same sky.
export function skyEnvironment(renderer, sky) {
  const p = new THREE.PMREMGenerator(renderer), sc = new THREE.Scene(), c = sky.clone(); c.material = sky.material.clone(); c.material.uniforms.disc.value = 0; c.material.depthTest = false; sc.add(c);
  const rt = p.fromScene(sc, 0, .1, 10); p.dispose(); c.material.dispose(); return rt.texture;
}
