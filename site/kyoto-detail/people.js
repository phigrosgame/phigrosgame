// people: Quaternius "Universal Animation Library" mannequin + clips (CC0), recoloured per person by body region
// (skin, shirt, trousers, shoes, hair, apron) from its skin weights. One draw call per person; only people near the
// camera are animated and drawn.
import { THREE } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

let base = null, geo = null; const clips = {};
const REG = { skin: 0, shirt: 1, trousers: 2, shoes: 3, hair: 4, apron: 5 };
export async function loadPeople() {
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  // the models ship as base64 inside .json, because the page host doesn't serve .glb files to visitors of a public link
  const buf = async u => { const j = await (await fetch(u)).json(); const s = atob(j.b64); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };
  const [a, b] = await Promise.all(['./people/ual1.json', './people/ual2.json'].map(async u => ld.parseAsync(await buf(u), './people/')));
  for (const c of [...a.animations, ...b.animations]) clips[c.name] = c;
  base = a.scene;
  // merge the two primitives (body + joint rings) into one geometry with a region attribute
  const parts = []; base.traverse(o => { if (o.isSkinnedMesh) parts.push(o); });
  const skel = parts[0].skeleton; const boneName = i => skel.bones[i].name;
  const geos = parts.map(p => p.geometry);
  const g = new THREE.BufferGeometry();
  const total = geos.reduce((s, q) => s + q.attributes.position.count, 0);
  const P = new Float32Array(total * 3), Nn = new Float32Array(total * 3), J = new Uint16Array(total * 4), W = new Float32Array(total * 4), R = new Float32Array(total), headJ = new Uint8Array(total);
  const idx = []; let off = 0; const v = new THREE.Vector3(), n = new THREE.Vector3(); const jointStart = geos[0].attributes.position.count;
  for (const q of geos) {
    const pa = q.attributes.position, na = q.attributes.normal, ja = q.attributes.skinIndex, wa = q.attributes.skinWeight;
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i); n.fromBufferAttribute(na, i).normalize();
      P.set([v.x, v.y, v.z], (off + i) * 3); Nn.set([n.x, n.y, n.z], (off + i) * 3);
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { J[(off + i) * 4 + k] = ja.getComponent(i, k); W[(off + i) * 4 + k] = wa.getComponent(i, k); if (wa.getComponent(i, k) > bw) { bw = wa.getComponent(i, k); best = ja.getComponent(i, k); } }
      R[off + i] = regionOf(boneName(best)); if (boneName(best) === 'Head' || boneName(best) === 'neck_01') headJ[off + i] = 1;
    }
    const ia = q.index; for (let i = 0; i < ia.count; i++) idx.push(off + ia.getX(i));
    off += pa.count;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  g.setAttribute('region', new THREE.BufferAttribute(R, 1)); g.setIndex(idx);
  // hair: head vertices on the top/back of the skull (bind pose: y up, face toward +z)
  let y0 = 1e9, y1 = -1e9; for (let i = 0; i < total; i++) if (R[i] === 0.5) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
  for (let i = 0; i < total; i++) if (R[i] === 0.5) { const t = (P[i * 3 + 1] - y0) / (y1 - y0), front = Nn[i * 3 + 2]; R[i] = (t > 0.62 || (t > 0.3 && front < -0.25)) ? REG.hair : REG.skin; }
  for (let i = jointStart; i < total; i++) if (headJ[i]) R[i] = REG.hair; // the ring where the head meets the face reads as a hairline
  geo = g; geo.computeBoundingSphere();
  parts[0].geometry = geo; for (const p of parts.slice(1)) p.parent && p.parent.remove(p); // one mesh per person: the merged body
}
function regionOf(b) {
  if (b === 'Head') return 0.5; // decided later (face or hair)
  if (b === 'neck_01') return REG.skin;
  if (/hand|index|middle|pinky|ring|thumb/.test(b)) return REG.skin;
  if (/lowerarm/.test(b)) return REG.skin;
  if (/upperarm|clavicle|spine/.test(b)) return REG.shirt;
  if (/foot|ball/.test(b)) return REG.shoes;
  if (/thigh|calf|pelvis|root/.test(b)) return REG.trousers;
  return REG.shirt;
}
export const hasPeople = () => !!geo;

function personMaterial(cols) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const u = { pal: { value: cols.map(c => new THREE.Color(c)) } };
  m.onBeforeCompile = sh => {
    sh.uniforms.pal = u.pal;
    sh.vertexShader = 'attribute float region;\nvarying float vReg;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = region;');
    sh.fragmentShader = 'uniform vec3 pal[6];\nvarying float vReg;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'int ri = int(vReg + 0.5); vec3 pc = pal[0]; for (int k = 1; k < 6; k++) if (k == ri) pc = pal[k];\n  vec4 diffuseColor = vec4( pc, opacity );');
  };
  m.customProgramCacheKey = () => 'person';
  return m;
}
const SKIN = ['#e2b896', '#d6a882', '#c99673', '#f0caa8'], HAIR = ['#1b1512', '#2a1f19', '#3b2a20', '#6b6460', '#c9c4bd'];
const OUTFIT = {
  cook: () => ['#f4f2ec', '#f4f2ec', '#2b2b2e', '#1d1d1d', '#f4f2ec', '#1f2a44'],
  shop: () => [null, pick2(['#2f3e55', '#5a3b2e', '#3f4b3a', '#7a2f2a']), '#2e2e30', '#1d1d1d', null, '#2a3550'],
  kimono: () => [null, pick2(['#7d3b4e', '#3d5470', '#5d6b52', '#8a6a3e', '#c7a6a0']), pick2(['#7d3b4e', '#3d5470', '#5d6b52']), '#e9e4da', null, '#d9c27a'],
  casual: () => [null, pick2(['#d9d4c8', '#3f6e9e', '#9e3f3f', '#556b2f', '#f1e3b5', '#2f2f35', '#8fa3b8']), pick2(['#33415c', '#2b2b2b', '#6b5a45', '#c8c0b0']), pick2(['#1d1d1d', '#f0f0f0', '#6b4a32']), null, '#888888'],
};
let rs = 99; const r1 = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }; const pick2 = a => a[Math.floor(r1() * a.length)];

// a person: { obj, mixer, update(dt) }. opts: clip, outfit, pos (Vector3), yaw, scale, path (array of Vector3 to walk back and forth)
export function makePerson(opts) {
  if (!geo) return null;
  rs = (opts.seed || 1) * 7919 + 17;
  const cols = OUTFIT[opts.outfit || 'casual']();
  cols[0] = pick2(SKIN); if (!cols[4]) cols[4] = pick2(HAIR);
  for (let k = 0; k < 6; k++) if (!cols[k]) cols[k] = '#888888';
  const obj = SkeletonUtils.clone(base);
  const mat = personMaterial(cols);
  obj.traverse(o => { if (o.isSkinnedMesh) { o.material = mat; o.frustumCulled = false; } });
  const s = (opts.scale || 1) * (0.92 + r1() * 0.1);
  obj.scale.setScalar(s);
  obj.position.copy(opts.pos); obj.rotation.y = opts.yaw || 0;
  const mixer = new THREE.AnimationMixer(obj);
  const clip = clips[opts.clip] || clips.Idle_Loop;
  const act = mixer.clipAction(clip); act.play(); act.time = r1() * clip.duration; act.timeScale = 0.9 + r1() * 0.2;
  const P = { obj, mixer, mat, path: opts.path, t: r1(), speed: opts.speed || 1.1 };
  P.update = dt => {
    mixer.update(dt);
    if (P.path) { // walk back and forth along the path at walking speed, facing the way it goes
      const L = P.len || (P.len = P.path.reduce((s2, q, i) => i ? s2 + q.distanceTo(P.path[i - 1]) : 0, 0));
      P.t += dt * P.speed / L; const u = P.t % 2, f = u < 1 ? u : 2 - u; let d = f * L;
      for (let i = 1; i < P.path.length; i++) { const sl = P.path[i].distanceTo(P.path[i - 1]); if (d <= sl || i === P.path.length - 1) { const a = P.path[i - 1], b = P.path[i]; const k = Math.min(1, d / sl); obj.position.lerpVectors(a, b, k); let dx = b.x - a.x, dz = b.z - a.z; if (u >= 1) { dx = -dx; dz = -dz; } obj.rotation.y = Math.atan2(dx, dz); if (opts.ground) obj.position.y = opts.ground(obj.position.x, obj.position.z); break; } d -= sl; }
    }
  };
  return P;
}
export function disposePerson(P) { P.mixer.stopAllAction(); P.mat.dispose(); }
