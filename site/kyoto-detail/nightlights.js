// night light without real lights: soft pools of light painted on the ground under street lamps, lantern strings and
// shop doors (additive quads), glow halos around the lamps (additive points), and lit windows that vary from house to
// house (some bright, some dim, some dark) instead of every paper window glowing the same.
import { THREE, MAT } from './core.js';
import { H } from './plan.js';
import { POLES, doorX } from './clutter.js';

let G = null;
function radial(soft) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  if (soft) { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t;
}
export function makeNightLights(plots, dress) {
  const pools = [], halos = [];
  const addPool = (x, z, r, col) => pools.push([x, z, r, col]);
  for (const q of POLES) {
    if (q.small) continue;
    const yaw = Math.atan2(q.next ? q.next.x - q.x : 1, q.next ? q.next.z - q.z : 0) + Math.PI / 2;
    const P = new THREE.Matrix4().makeRotationY(yaw).setPosition(q.x, H(q.x, q.z), q.z); const lamp = new THREE.Vector3(0, 5.66, 1.0).applyMatrix4(P);
    addPool(lamp.x, lamp.z, 4.2, 0xd8b890); halos.push([lamp, 3.4, 0xfff0d8]);
  }
  for (const p of plots) {
    const st = p.style; if (!st) continue; const dx = doorX(st, p.w);
    const q = p.S.clone().addScaledVector(p.d, dx).addScaledVector(p.n, 0.9 - (st.setback || 0));
    if (st.shop) addPool(q.x, q.z, st.signs?.neon ? 2.6 : 2.3, st.signs?.neon ? 0xd8708c : 0xd89a60);
    else if ((p.s * 7.3 + p.w * 3.1) % 1 < 0.3) addPool(q.x, q.z, 1.6, 0xc8955c);
  }
  // lantern strings: one pool under the middle of each, a halo on each lantern
  if (dress) dress.traverse(o => { if (o.isInstancedMesh && (o.material === MAT.dressLanternR || o.material === MAT.dressLanternW)) { const m = new THREE.Matrix4(), v = new THREE.Vector3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); v.setFromMatrixPosition(m); halos.push([v.clone(), 2.2, o.material === MAT.dressLanternR ? 0xff8a5a : 0xffe0b0]); if (i % 4 === 0) addPool(v.x, v.z, 2.2, o.material === MAT.dressLanternR ? 0xff9a6a : 0xffd8a0); } } });
  G = new THREE.Group(); G.name = 'nightlights'; G.visible = false;
  const geo = new THREE.PlaneGeometry(2, 2); geo.rotateX(-Math.PI / 2);
  const pm = new THREE.MeshBasicMaterial({ map: radial(false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, fog: true, toneMapped: false });
  const im = new THREE.InstancedMesh(geo, pm, pools.length); const M = new THREE.Matrix4(), c = new THREE.Color();
  pools.forEach(([x, z, r, col], i) => { M.makeScale(r, 1, r).setPosition(x, H(x, z, true) + 0.03, z); im.setMatrixAt(i, M); im.setColorAt(i, c.set(col)); });
  im.frustumCulled = false; im.renderOrder = 2; G.add(im); G.userData.pools = im;
  const hp = new Float32Array(halos.length * 3), hc = new Float32Array(halos.length * 3), hs = new Float32Array(halos.length);
  halos.forEach(([v, s, col], i) => { hp.set([v.x, v.y, v.z], i * 3); c.set(col); hc.set([c.r, c.g, c.b], i * 3); hs[i] = s; });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hg.setAttribute('color', new THREE.BufferAttribute(hc, 3)); hg.setAttribute('hsize', new THREE.BufferAttribute(hs, 1));
  const hm = new THREE.PointsMaterial({ map: radial(true), vertexColors: true, size: 1, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, toneMapped: false });
  hm.onBeforeCompile = sh => { sh.vertexShader = 'attribute float hsize;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * hsize;'); if (/halodbg/.test(location.search)) console.log('HALO VS ' + /size \* hsize/.test(sh.vertexShader)); };
  hm.customProgramCacheKey = () => 'halo';
  const pts = new THREE.Points(hg, hm); pts.frustumCulled = false; pts.renderOrder = 3; G.add(pts); G.userData.halos = pts;
  G.userData.count = { pools: pools.length, halos: halos.length };
  // lit paper windows: brightness varies by window (a hash of the world position, in cells about a window wide)
  for (const k of ['paperGlow']) { const m = MAT[k]; if (!m || m.userData.winVar) continue; m.userData.winVar = true; const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); sh.uniforms.uWinVar = U.uWinVar; sh.fragmentShader = 'uniform float uWinVar;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { vec3 wc = floor( vBkP / vec3( 1.9, 2.6, 1.9 ) ); float hsh = fract( sin( dot( wc, vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 );
    float lvl = hsh < 0.1 ? 0.08 : hsh < 0.3 ? 0.55 : hsh < 0.8 ? 1.1 : 1.6; totalEmissiveRadiance *= mix( 1.0, lvl, uWinVar ); }`); };
    const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null; m.customProgramCacheKey = () => 'win|' + (key ? key() : ''); m.needsUpdate = true; }
  return G;
}
const U = { uWinVar: { value: 0 } };
// k: 0 by day, 0.5 at dusk, 1 at night
export function setNight(k) {
  U.uWinVar.value = k > 0 ? 1 : 0;
  if (!G) return; G.visible = k > 0;
  G.userData.pools.material.opacity = 0.32 * k; G.userData.halos.material.opacity = 0.9 * k;
}
