// baked light (done once when the town has loaded, nothing per frame): a top-down height map of the whole town,
// from which a GPU pass works out how open the sky is (ambient occlusion) and whether the sun is blocked, at a set
// of heights. Every lit material looks these up by its world position: corners, eave undersides, street edges by
// the walls and the backs of carved parts get darker, so the relief reads like the temple's. Same method as the
// Taiwan arcade street v2, extended to more height layers because this town climbs from the river bed to the temple.
import { THREE } from './core.js';

export const BK = { x0: -245, x1: 125, z0: -172, z1: 128, W: 2048, H: 2048 };
const LV = [-2.5, -1, 0.3, 1.5, 3, 4.5, 6, 8, 10, 12.5, 16, 24];
export const SUN = new THREE.Vector3(0.45, 0.85, 0.3).normalize();
const U = { bkA0: { value: null }, bkA1: { value: null }, bkA2: { value: null }, bkS0: { value: null }, bkS1: { value: null }, bkS2: { value: null }, bkB: { value: new THREE.Vector4(BK.x0, BK.z1, 1 / (BK.x1 - BK.x0), 1 / (BK.z1 - BK.z0)) }, bkOn: { value: 0 }, bkIn: { value: 0.12 }, bkSky: { value: new THREE.Color(0.16, 0.2, 0.3) } };
export function setIndoorLight(v) { U.bkIn.value = v; }
// cool sky light that fills sun shadows (so shaded wood stays brown-blue instead of black); set per time of day
export function setSkyFill(r, g, b) { U.bkSky.value.setRGB(r, g, b); } // warm lamp light in covered places (rooms, under eaves), stronger at night
const V = 'varying vec3 vBkP;\nvarying vec3 vBkN;\n';
const F = `varying vec3 vBkP;
varying vec3 vBkN;
uniform sampler2D bkA0; uniform sampler2D bkA1; uniform sampler2D bkA2; uniform sampler2D bkS0; uniform sampler2D bkS1; uniform sampler2D bkS2; uniform vec4 bkB; uniform float bkOn; uniform float bkIn; uniform vec3 bkSky;
float bkL(vec4 a, vec4 b, vec4 c, float y) {
  float L[12]; L[0]=${LV[0].toFixed(1)}; L[1]=${LV[1].toFixed(1)}; L[2]=${LV[2].toFixed(1)}; L[3]=${LV[3].toFixed(1)}; L[4]=${LV[4].toFixed(1)}; L[5]=${LV[5].toFixed(1)}; L[6]=${LV[6].toFixed(1)}; L[7]=${LV[7].toFixed(1)}; L[8]=${LV[8].toFixed(1)}; L[9]=${LV[9].toFixed(1)}; L[10]=${LV[10].toFixed(1)}; L[11]=${LV[11].toFixed(1)};
  float v[12]; v[0]=a.x; v[1]=a.y; v[2]=a.z; v[3]=a.w; v[4]=b.x; v[5]=b.y; v[6]=b.z; v[7]=b.w; v[8]=c.x; v[9]=c.y; v[10]=c.z; v[11]=c.w;
  if (y <= L[0]) return v[0];
  for (int i = 0; i < 11; i++) { if (y < L[i + 1]) return mix(v[i], v[i + 1], (y - L[i]) / (L[i + 1] - L[i])); }
  return v[11];
}
`;
export function patchBake(m) {
  if (!m || !(m.isMeshStandardMaterial) || m.userData.bk) return; m.userData.bk = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = V + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 bkw = vec4(transformed, 1.0); vec3 bkn = objectNormal;
  #ifdef USE_BATCHING
  bkw = batchingMatrix * bkw; bkn = mat3(batchingMatrix) * bkn;
  #endif
  #ifdef USE_INSTANCING
  bkw = instanceMatrix * bkw; bkn = mat3(instanceMatrix) * bkn;
  #endif
  bkw = modelMatrix * bkw; vBkP = bkw.xyz; vBkN = normalize(mat3(modelMatrix) * bkn);`);
    sh.fragmentShader = F + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  if (bkOn > 0.5) {
    vec3 bn = normalize(vBkN); vec2 bp = vBkP.xz + bn.xz * 0.3;
    vec2 buv = vec2((bp.x - bkB.x) * bkB.z, (bkB.y - bp.y) * bkB.w);
    if (buv.x > 0.0 && buv.x < 1.0 && buv.y > 0.0 && buv.y < 1.0) {
      float by = vBkP.y + 0.05;
      float bRaw = bkL(texture2D(bkA0, buv), texture2D(bkA1, buv), texture2D(bkA2, buv), by); float bAO = 0.58 + 0.42 * bRaw;
      float bSH = bkL(texture2D(bkS0, buv), texture2D(bkS1, buv), texture2D(bkS2, buv), by);
      reflectedLight.indirectDiffuse *= bAO; reflectedLight.indirectSpecular *= mix(1.0, bAO, 0.8);
      reflectedLight.directDiffuse *= bSH; reflectedLight.directSpecular *= bSH;
      reflectedLight.indirectDiffuse += material.diffuseColor * bkSky * (1.0 - bSH) * bAO * (0.75 + 0.25 * bn.y);
      reflectedLight.indirectDiffuse += material.diffuseColor * vec3(1.0, 0.8, 0.55) * bkIn * (1.0 - smoothstep(0.08, 0.4, bRaw));
    }
  }`);
  };
  const key = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : null;
  m.customProgramCacheKey = () => 'bk|' + (key ? key() : '');
  m.needsUpdate = true;
}
export function patchScene(scene) { scene.traverse(o => { if (!o.isMesh && !o.isBatchedMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) patchBake(m); }); }

// res: bake map resolution (default 2048; phones rebake at 1024 when a mood moves the sun)
export function bake(renderer, scene, res = BK.W) {
  const t0 = performance.now();
  if (U._rts) { for (const rt of U._rts) rt.dispose(); U._rts = []; } // free the previous bake before making a new one
  const cx = (BK.x0 + BK.x1) / 2, cz = (BK.z0 + BK.z1) / 2, hx = (BK.x1 - BK.x0) / 2, hz = (BK.z1 - BK.z0) / 2;
  const cam = new THREE.OrthographicCamera(-hx, hx, hz, -hz, 0, 300);
  cam.position.set(cx, 250, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const hm = new THREE.WebGLRenderTarget(res, res, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const bg = scene.background, fog = scene.fog, hidden = [];
  // the GLB extras are not part of the baked light map (they sit on the ground and use their own baked lighting)
  scene.traverse(o => { if (o.userData.isBackdrop || o.isPoints || o.isLineSegments || o.isSkinnedMesh || o.name === 'extras') { if (o.visible) { hidden.push(o); o.visible = false; } } });
  scene.background = null; scene.fog = null;
  // swap every material for a depth material (scene.overrideMaterial skips the town's BatchedMeshes)
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), swapped = [];
  scene.traverse(o => { if ((o.isMesh || o.isBatchedMesh) && o.visible && !o.isSkinnedMesh) { swapped.push([o, o.material]); o.material = dm; } });
  const cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(hm); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(scene, cam);
  for (const [o, m] of swapped) o.material = m; dm.dispose(); scene.background = bg; scene.fog = fog; for (const o of hidden) o.visible = true; renderer.setClearColor(cc, ca);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: { hm: { value: hm.texture }, B: { value: U.bkB.value }, Y: { value: new THREE.Vector4() }, mode: { value: 0 }, sun: { value: SUN } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `#include <packing>
uniform sampler2D hm; uniform vec4 B; uniform vec4 Y; uniform int mode; uniform vec3 sun; varying vec2 vUv;
float Hh(vec2 uv) { return 250.0 - unpackRGBAToDepth(texture2D(hm, uv)) * 300.0; }
vec2 off(vec2 o) { return vec2(o.x * B.z, -o.y * B.w); }
float ao(float y) {
  float s = 0.0;
  for (int d = 0; d < 8; d++) { float a = float(d) * 0.785398 + 0.2; vec2 dir = vec2(cos(a), sin(a));
    for (int k = 0; k < 4; k++) { float r = 0.5 * pow(2.1, float(k)); float h = Hh(vUv + off(dir * r)); s += clamp(1.0 - (h - y) / (r * 1.3), 0.0, 1.0); } }
  float cover = Hh(vUv) > y + 0.4 ? 0.55 : 1.0;
  return s / 32.0 * cover;
}
float sh(float y) {
  if (Hh(vUv) > y + 0.4) return 0.0;
  vec2 lh = normalize(sun.xz); float te = sun.y / length(sun.xz); float occ = 0.0; float t = 0.2;
  for (int k = 0; k < 44; k++) { float h = Hh(vUv + off(lh * t)); occ = max(occ, smoothstep(0.0, 0.2 + t * 0.03, h - (y + t * te))); t = t * 1.1 + 0.06; if (t > 70.0) break; }
  return 1.0 - occ;
}
void main() { gl_FragColor = mode == 0 ? vec4(ao(Y.x), ao(Y.y), ao(Y.z), ao(Y.w)) : vec4(sh(Y.x), sh(Y.y), sh(Y.z), sh(Y.w)); }`,
  });
  const qs = new THREE.Scene(); qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const out = [];
  for (const mode of [0, 1]) for (let g = 0; g < 3; g++) {
    const rt = new THREE.WebGLRenderTarget(res, res, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    mat.uniforms.mode.value = mode; mat.uniforms.Y.value.set(...LV.slice(g * 4, g * 4 + 4));
    renderer.setRenderTarget(rt); renderer.render(qs, quadCam); out.push(rt.texture); (U._rts || (U._rts = [])).push(rt);
  }
  renderer.setRenderTarget(null);
  [U.bkA0.value, U.bkA1.value, U.bkA2.value, U.bkS0.value, U.bkS1.value, U.bkS2.value] = out;
  U.bkOn.value = 1;
  if (location.search.includes('bkdbg')) { const px = new Uint8Array(4); const rd = (x, z) => { const u = Math.floor((x - BK.x0) / (BK.x1 - BK.x0) * BK.W), v = Math.floor((BK.z1 - z) / (BK.z1 - BK.z0) * BK.H); renderer.readRenderTargetPixels(U._rts[0], u, v, 1, 1, px); const a = [...px]; renderer.readRenderTargetPixels(hm, u, v, 1, 1, px); const f = 255 / 256, d = px[0] / 255 * f / 16777216 + px[1] / 255 * f / 65536 + px[2] / 255 * f / 256 + px[3] / 255 * f; const d2 = px[0] / 255 * f + px[1] / 255 * f / 256 + px[2] / 255 * f / 65536; return a.join(',') + ' raw ' + [...px].join(',') + ' h ' + (250 - d * 300).toFixed(2) + ' alt ' + (250 - d2 * 300).toFixed(2); }; for (const [x, z] of [[5.5, -28], [0, 30], [-3.6, 28.2], [0, 20], [-118, 0]]) console.log('BKDBG', x, z, rd(x, z)); }
  if (!location.search.includes('bkdbg')) hm.dispose(); mat.dispose();
  return Math.round(performance.now() - t0);
}
export function bakeOn(on) { U.bkOn.value = on ? 1 : 0; }
