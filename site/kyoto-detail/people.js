// people: one draw call per person; only people near the camera are animated and drawn.
import { THREE } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { makeRetargeter } from './retarget.js';

let geo = null; const clips = {}; const CH = {};
// people: Quaternius "Ultimate Animated Character Pack" characters (CC0: faces, hair, clothes) driven by the
// "Universal Animation Library" clips (CC0), retargeted from the UAL mannequin onto the character rig at load time.
export async function loadPeople() {
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const b64 = s => { const t = atob(s); const a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  // the models ship as base64 inside .json, because the page host doesn't serve .glb files to visitors of a public link
  const [j1, j2, jc] = await Promise.all(['./people/ual1.json', './people/ual2.json', './people/chars.json'].map(u => fetch(u).then(r => r.json())));
  const [a, b] = await Promise.all([ld.parseAsync(b64(j1.b64), './people/'), ld.parseAsync(b64(j2.b64), './people/')]);
  const chars = await Promise.all(Object.entries(jc).map(async ([n, s]) => [n, await ld.parseAsync(b64(s), './people/')]));
  for (const [n, g] of chars) CH[n] = prepChar(g.scene);
  const rt = makeRetargeter(a.scene, CH.Casual_Male.scene);
  for (const c of [...a.animations, ...b.animations]) clips[c.name] = rt(c, a.scene, 20);
  geo = true;
}
// merge the character's primitives (one per material) into one geometry with a region attribute = material slot
function prepChar(scene) {
  const parts = []; scene.traverse(o => { if (o.isSkinnedMesh) parts.push(o); });
  const g = new THREE.BufferGeometry(); const total = parts.reduce((s, p) => s + p.geometry.attributes.position.count, 0);
  const P = new Float32Array(total * 3), Nn = new Float32Array(total * 3), J = new Uint16Array(total * 4), W = new Float32Array(total * 4), R = new Float32Array(total); const idx = []; let off = 0;
  const cols = [], names = [];
  parts.forEach((p, k) => {
    const q = p.geometry, pa = q.attributes.position, na = q.attributes.normal, ja = q.attributes.skinIndex, wa = q.attributes.skinWeight;
    for (let i = 0; i < pa.count; i++) { P.set([pa.getX(i), pa.getY(i), pa.getZ(i)], (off + i) * 3); Nn.set([na.getX(i), na.getY(i), na.getZ(i)], (off + i) * 3); for (let c = 0; c < 4; c++) { J[(off + i) * 4 + c] = ja.getComponent(i, c); W[(off + i) * 4 + c] = wa.getComponent(i, c); } R[off + i] = k; }
    if (q.index) for (let i = 0; i < q.index.count; i++) idx.push(off + q.index.getX(i)); else for (let i = 0; i < pa.count; i++) idx.push(off + i);
    off += pa.count; cols.push('#' + p.material.color.getHexString()); names.push(p.material.name || '');
  });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  g.setAttribute('region', new THREE.BufferAttribute(R, 1)); g.setIndex(idx); g.computeBoundingSphere();
  parts[0].geometry = g; for (const p of parts.slice(1)) p.parent && p.parent.remove(p);
  return { scene, cols, names };
}
export const hasPeople = () => !!geo;

function personMaterial(cols) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const u = { pal: { value: cols.map(c => new THREE.Color(c)) } };
  m.onBeforeCompile = sh => {
    sh.uniforms.pal = u.pal;
    sh.vertexShader = 'attribute float region;\nvarying float vReg;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = region;');
    sh.fragmentShader = 'uniform vec3 pal[8];\nvarying float vReg;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'int ri = int(vReg + 0.5); vec3 pc = pal[0]; for (int k = 1; k < 8; k++) if (k == ri) pc = pal[k];\n  vec4 diffuseColor = vec4( pc, opacity );');
  };
  m.customProgramCacheKey = () => 'person';
  return m;
}
const SKIN = ['#e8c0a0', '#dcae8c', '#cf9f7c', '#f2d2b4', '#c48e6a'], HAIR = ['#1b1512', '#2a1f19', '#3b2a20', '#5a4232', '#6b6460', '#c9c4bd'];
const CAST = {
  cook: ['Chef_Male', 'Chef_Female'],
  shop: ['Worker_Male', 'Worker_Female', 'Casual2_Male', 'Casual3_Female', 'Suit_Female'],
  kimono: ['Kimono_Female', 'Kimono_Male', 'Kimono_Female'],
  casual: ['Casual_Male', 'Casual_Female', 'Casual2_Male', 'Casual2_Female', 'Casual3_Male', 'Casual3_Female', 'Suit_Male', 'Suit_Female', 'OldClassy_Male', 'OldClassy_Female', 'Worker_Male'],
};
let rs = 99; const r1 = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }; const pick2 = a => a[Math.floor(r1() * a.length)];
const tmpC = new THREE.Color(), hsl = {};
export function makePerson(opts) {
  if (!geo) return null;
  rs = (opts.seed || 1) * 7919 + 17;
  const cast = CAST[opts.outfit || 'casual'] || CAST.casual; const ch = CH[pick2(cast)] || CH.Casual_Male;
  // colours: the character's own clothes (shifted a little per person), our skin tones, dark eyes, varied hair
  const skin = pick2(SKIN), hair = pick2(HAIR), hueShift = (r1() - 0.5) * 0.12;
  const cols = ch.cols.map((c, k) => {
    const nm = ch.names[k];
    if (/^skin/i.test(nm)) return skin;
    if (/face|eye/i.test(nm)) return '#1c130e';
    if (/hair|beard|eyebrow/i.test(nm)) return r1() < 0.7 ? hair : c;
    tmpC.set(c).getHSL(hsl); tmpC.setHSL((hsl.h + hueShift + 1) % 1, hsl.s, Math.min(0.92, hsl.l * (0.9 + r1() * 0.25))); return '#' + tmpC.getHexString();
  });
  while (cols.length < 8) cols.push('#888888');
  const obj = SkeletonUtils.clone(ch.scene);
  const mat = personMaterial(cols);
  obj.traverse(o => { if (o.isSkinnedMesh) { o.material = mat; o.frustumCulled = false; } });
  const s = 0.55 * (opts.scale || 1) * (0.94 + r1() * 0.1);
  obj.scale.setScalar(s);
  obj.position.copy(opts.pos); obj.rotation.y = opts.yaw || 0;
  const mixer = new THREE.AnimationMixer(obj);
  const clip = clips[opts.clip] || clips.Idle_Loop;
  const act = mixer.clipAction(clip); act.play(); act.time = r1() * clip.duration; act.timeScale = 0.9 + r1() * 0.2;
  const P = { obj, mixer, mat, path: opts.path, t: r1(), speed: opts.speed || 1.1, role: opts.role || opts.outfit || 'casual', act, clipName: opts.clip, hide: opts.hide };
  // walkers: walk along the path, stop at each end for a while (doing their idle clip), then walk back
  const pauseAt = opts.pause || 0, idleClip = clips[opts.idle || 'Idle_Loop'] || clips.Idle_Loop;
  let walkA = null, idleA = null, state = 'walk', wait = 0, dir = 1, along = r1();
  if (P.path && pauseAt) { walkA = act; idleA = mixer.clipAction(idleClip); idleA.play(); idleA.setEffectiveWeight(0); }
  const L = () => P.len || (P.len = P.path.reduce((s2, q, i) => i ? s2 + q.distanceTo(P.path[i - 1]) : 0, 0));
  function place(d, back) {
    for (let i = 1; i < P.path.length; i++) { const sl = P.path[i].distanceTo(P.path[i - 1]); if (d <= sl || i === P.path.length - 1) { const a = P.path[i - 1], b = P.path[i]; const k = Math.min(1, d / Math.max(1e-6, sl)); obj.position.lerpVectors(a, b, k); let dx = b.x - a.x, dz = b.z - a.z; if (back) { dx = -dx; dz = -dz; } const want = Math.atan2(dx, dz); let dd = want - obj.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); obj.rotation.y += dd * 0.25; if (opts.ground) obj.position.y = opts.ground(obj.position.x, obj.position.z); return; } d -= sl; }
  }
  P.update = dt => {
    if (P.talk > 0) { P.talk -= dt; mixer.update(dt); return; } // stands still facing you while talking
    mixer.update(dt);
    if (!P.path) return;
    if (!pauseAt) { // plain back and forth
      P.t += dt * P.speed / L(); const u = P.t % 2, f = u < 1 ? u : 2 - u; place(f * L(), u >= 1); return;
    }
    if (state === 'wait') { wait -= dt; if (wait <= 0) { state = 'walk'; walkA.reset().play(); walkA.crossFadeFrom(idleA, 0.35, false); idleA.setEffectiveWeight(0); } return; }
    along += dir * dt * P.speed / L();
    if (along >= 1 || along <= 0) { along = Math.min(1, Math.max(0, along)); dir = -dir; state = 'wait'; wait = pauseAt * (0.6 + r1() * 0.8); idleA.reset().play(); idleA.crossFadeFrom(walkA, 0.35, false); }
    place(along * L(), dir < 0);
  };
  P.faceTo = (x, z) => { obj.rotation.y = Math.atan2(x - obj.position.x, z - obj.position.z); };
  return P;
}
export function disposePerson(P) { P.mixer.stopAllAction(); P.mat.dispose(); }
