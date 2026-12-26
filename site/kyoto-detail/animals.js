// animals: shiba inu dogs walking with their owners or lying about, cats on doorsteps and walls (the hidden-cat
// hunt), pigeon flocks that peck at the ground and fly off when you come close.
// Dog and cat bodies: Quaternius "Ultimate Animated Animal Pack" (CC0). The cat is the pack's fox, recoloured and
// with the muzzle and ears shortened at load time; the pigeons are small shaped meshes made here.
import { THREE } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const SRC = {};
export const ANIMALS = []; export const CATS = []; export const FLOCKS = [];
export async function loadAnimals() {
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const b64 = s => { const t = atob(s); const a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  const j = await fetch('./people/animals.json').then(r => r.json());
  for (const [n, s] of Object.entries(j)) { const g = await ld.parseAsync(b64(s), './people/'); SRC[n] = g; }
  catify(SRC.Fox.scene);
}
// fox → cat: pull the muzzle back toward the head and make the ears smaller (in the bind pose, before skinning)
function catify(scene) { // pack fox: head toward +z, muzzle tip at the very front, ears the highest points
  const parts = []; scene.traverse(o => { if (o.isSkinnedMesh) parts.push(o); });
  const bb = new THREE.Box3(); for (const o of parts) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox); }
  const zf = bb.max.z, Lz = bb.max.z - bb.min.z, yt = bb.max.y, Ly = bb.max.y - bb.min.y;
  const zs = zf - Lz * 0.09, ye = yt - Ly * 0.14; // muzzle starts 9 % back from the tip; ears are the top 14 %
  for (const o of parts) { const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i), z = p.getZ(i);
      if (z > zs && y > yt - Ly * 0.55) z = zs + (z - zs) * 0.35;
      if (y > ye) y = ye + (y - ye) * 0.5;
      p.setY(i, y); p.setZ(i, z); }
    p.needsUpdate = true; o.geometry.computeVertexNormals(); }
}
const CAT_COATS = [[0xd98b3a, 0xf2e3c9], [0x2b2b2b, 0x4a4a4a], [0x9a9a9a, 0xe8e8e8], [0xf1ece2, 0xffffff], [0x6b4a2e, 0xc9a77c]];
function clone(name, coat) {
  const s = SkeletonUtils.clone(SRC[name].scene); const mats = new Map();
  s.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; const ms = Array.isArray(o.material) ? o.material : [o.material];
    const nm = ms.map(m => { if (!mats.has(m)) { const c = m.clone(); if (coat && /Main$/.test(m.name)) c.color.set(coat[0]); if (coat && /Light/.test(m.name)) c.color.set(coat[1]); if (coat && /Grey/.test(m.name)) c.color.set(coat[1]); mats.set(m, c); } return mats.get(m); });
    o.material = Array.isArray(o.material) ? nm : nm[0]; } });
  const mixer = new THREE.AnimationMixer(s); const clips = {}; for (const c of SRC[name].animations) clips[c.name] = c;
  return { obj: s, mixer, clips, act: null, play(n, fade = 0.3) { if (this.cur === n || !clips[n]) return; const a = mixer.clipAction(clips[n]); a.reset().fadeIn(fade).play(); if (this.act) this.act.fadeOut(fade); this.act = a; this.cur = n; } };
}
// a dog walking a loop of points (optionally beside a person), stopping to sniff now and then; or lying idle
export function addDog(scene, path, H, opts = {}) {
  if (!SRC.ShibaInu) return null; const A = clone('ShibaInu'); A.obj.scale.setScalar(opts.scale || 0.45); scene.add(A.obj);
  const D = Object.assign(A, { kind: 'dog', path: path.map(p => new THREE.Vector3(p[0], 0, p[1])), t: Math.random() * path.length, H, pause: 0, still: !!opts.still, yaw: opts.yaw || 0 });
  D.mixer.setTime(Math.random() * 3); ANIMALS.push(D); return D;
}
export function addCat(scene, x, y, z, yaw, coat, opts = {}) {
  if (!SRC.Fox) return null; const A = clone('Fox', CAT_COATS[coat % CAT_COATS.length]); A.obj.scale.setScalar(opts.scale || 0.32); A.obj.position.set(x, y, z); A.obj.rotation.y = yaw; scene.add(A.obj);
  const C = Object.assign(A, { kind: 'cat', found: false, still: true, home: new THREE.Vector3(x, y, z) }); C.play(opts.clip || 'Idle_2_HeadLow'); C.mixer.setTime(Math.random() * 4);
  ANIMALS.push(C); CATS.push(C); return C;
}
// pigeons: grey body, darker head with a green-violet neck sheen, white beak base, red feet; drawn as one instanced mesh per part
let pigeonGeo = null;
function pigeonParts() {
  if (pigeonGeo) return pigeonGeo;
  const body = new THREE.SphereGeometry(0.09, 10, 8); body.scale(0.8, 0.75, 1.25);
  const head = new THREE.SphereGeometry(0.045, 10, 8); head.translate(0, 0.08, 0.1);
  const neck = new THREE.SphereGeometry(0.055, 8, 6); neck.scale(1, 1, 0.9); neck.translate(0, 0.045, 0.075);
  const beak = new THREE.ConeGeometry(0.012, 0.035, 6); beak.rotateX(Math.PI / 2); beak.translate(0, 0.075, 0.155);
  const tail = new THREE.BoxGeometry(0.07, 0.012, 0.09); tail.translate(0, 0.0, -0.13); tail.rotateX(-0.25);
  const wingL = new THREE.SphereGeometry(0.07, 8, 6); wingL.scale(0.35, 0.5, 1.4); wingL.translate(0.065, 0.01, -0.01);
  const wingR = wingL.clone(); wingR.translate(-0.13, 0, 0);
  const legs = new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4); legs.translate(0.025, -0.08, 0.01); const legs2 = legs.clone(); legs2.translate(-0.05, 0, 0);
  const mats = { grey: new THREE.MeshStandardMaterial({ color: 0x8d929a, roughness: 0.8 }), dark: new THREE.MeshStandardMaterial({ color: 0x4f5560, roughness: 0.7 }), sheen: new THREE.MeshStandardMaterial({ color: 0x4f6f63, roughness: 0.35, metalness: 0.3 }), beak: new THREE.MeshStandardMaterial({ color: 0x2a2a2a }), feet: new THREE.MeshStandardMaterial({ color: 0xb0453a }) };
  pigeonGeo = [[body, mats.grey], [head, mats.dark], [neck, mats.sheen], [beak, mats.beak], [tail, mats.dark], [wingL, mats.grey], [wingR, mats.grey], [legs, mats.feet], [legs2, mats.feet]];
  return pigeonGeo;
}
export function addFlock(scene, cx, cz, H, n = 9, r = 2.2) {
  const parts = pigeonParts(), birds = [];
  const meshes = parts.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, n); im.frustumCulled = false; scene.add(im); return im; });
  for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, d = Math.random() * r; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; birds.push({ x, z, y: H(x, z), yaw: Math.random() * 6.28, peck: Math.random() * 5, vy: 0, fly: 0, wing: 0, home: [x, z] }); }
  const F = { cx, cz, H, birds, meshes, scared: 0 }; FLOCKS.push(F); return F;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
export function updateAnimals(dt, cam, hidePred) {
  for (const A of ANIMALS) {
    const d = A.obj.position.distanceTo(cam); const near = d < 45; A.obj.visible = near && !(hidePred && hidePred(A));
    if (!near) continue; A.mixer.update(dt);
    if (A.kind === 'dog' && !A.still) {
      if (A.pause > 0) { A.pause -= dt; A.play(A.sniff ? 'Eating' : 'Idle'); }
      else {
        const L = A.path.length, i = Math.floor(A.t) % L, j = (i + 1) % L, P0 = A.path[i], P1 = A.path[j], seg = P0.distanceTo(P1) || 1;
        A.t += dt * 1.0 / seg; if (Math.floor(A.t) !== i && Math.random() < 0.5) { A.pause = 2 + Math.random() * 3; A.sniff = Math.random() < 0.6; }
        const w = A.t - Math.floor(A.t); _p.lerpVectors(P0, P1, w); A.obj.position.set(_p.x, A.H(_p.x, _p.z), _p.z);
        const yaw = Math.atan2(P1.x - P0.x, P1.z - P0.z); let dy = yaw - A.obj.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); A.obj.rotation.y += dy * Math.min(1, dt * 5); A.play('Walk');
      }
    } else if (A.kind === 'dog') { A.play('Idle_2_HeadLow'); A.obj.position.set(A.path[0].x, A.H(A.path[0].x, A.path[0].z), A.path[0].z); A.obj.rotation.y = A.yaw; }
  }
  for (const F of FLOCKS) {
    const dc = Math.hypot(cam.x - F.cx, cam.z - F.cz); const vis = dc < 50; for (const m of F.meshes) m.visible = vis; if (!vis) continue;
    if (dc < 3.2 && F.scared <= 0) { F.scared = 7; for (const b of F.birds) { b.fly = 1; b.vy = 2.5 + Math.random(); b.dir = Math.atan2(F.cx - cam.x, F.cz - cam.z) + (Math.random() - 0.5); } if (window.sfx) window.sfx('flap', { x: F.cx, z: F.cz }); }
    F.scared -= dt; let k = 0;
    for (const b of F.birds) {
      const gy = F.H(b.x, b.z);
      if (b.fly > 0) { b.wing += dt * 30; b.x += Math.sin(b.dir) * 5 * dt; b.z += Math.cos(b.dir) * 5 * dt; b.y += b.vy * dt; b.vy -= dt * 0.25; b.yaw = b.dir; if (F.scared <= 0) { b.fly = 0; b.x = b.home[0]; b.z = b.home[1]; b.y = F.H(b.x, b.z); } }
      else { b.peck += dt; b.y = gy; if (Math.random() < dt * 0.4) b.yaw += (Math.random() - 0.5) * 1.5; if (Math.random() < dt * 0.3) { b.x += Math.sin(b.yaw) * 0.15; b.z += Math.cos(b.yaw) * 0.15; } }
      const bob = b.fly ? 0 : Math.max(0, Math.sin(b.peck * 4)) * 0.35;
      F.meshes.forEach((m, pi) => {
        let rx = 0, rz = 0, py = 0.085; if (pi === 1 || pi === 3) { rx = bob; } if (b.fly && (pi === 5 || pi === 6)) rz = (pi === 5 ? 1 : -1) * Math.sin(b.wing) * 0.9; if (b.fly && pi >= 7) py = 1e3;
        _q.setFromEuler(_e.set(rx, b.yaw, rz)); m.setMatrixAt(k, _m.compose(_p.set(b.x, b.y + py, b.z), _q, _s));
      });
      k++;
    }
    for (const m of F.meshes) m.instanceMatrix.needsUpdate = true;
  }
}
