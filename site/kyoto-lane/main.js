import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const T0 = performance.now();
const SHOT = location.search.includes('shot');
const $ = id => document.getElementById(id);
const isPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);
const NATIVE = window.devicePixelRatio || 1;
const resLevels = [1, Math.min(NATIVE, 1.5), Math.min(NATIVE, 2), NATIVE];
let resIdx = isPhone ? 1 : 2;
let seed = 1225;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const pick = a => a[Math.floor(rnd() * a.length)];
const chance = p => rnd() < p;
const rr = (a, b) => a + rnd() * (b - a);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(resLevels[resIdx]);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0x8d7f8a);
scene.fog = new THREE.Fog(FOG, 35, 230);
scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';

// ---------- layout ----------
const LANE = 1.9;        // half lane width
const L = 150;           // lane length
const UP = new THREE.Vector3(0, 1, 0);

// ---------- textures / materials ----------
const texLoader = new THREE.TextureLoader();
// first look uses small textures; the full ones replace them a few at a time after you can walk in
const hiQueue = []; let hiDone = 0, hiTotal = 0;
function upgradeTextures() {
  return new Promise(res => {
    const il = new THREE.ImageLoader(); let active = 0;
    const next = () => {
      if (!hiQueue.length) { if (!active) res(); return; }
      const it = hiQueue.shift(); active++;
      il.load(it.url, img => { it.t.image = img; it.t.needsUpdate = true; hiDone++; active--; next(); }, undefined, () => { hiDone++; active--; next(); });
    };
    for (let k = 0; k < 4; k++) next();
  });
}
const texCache = {};
function tex(name, s, srgb) {
  const k = name + s; if (texCache[k]) return texCache[k];
  const t = texLoader.load(`./tex/lo/${name}_${s}.jpg`); hiQueue.push({ t, url: `./tex/${name}_${s}.jpg` }); hiTotal++; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return texCache[k] = t;
}
function pbr(name, color, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ map: tex(name, 'diff', true), normalMap: tex(name, 'nor'), roughnessMap: tex(name, 'rough'), aoMap: tex(name, 'ao'), color: color || 0xffffff, roughness: 1 }, extra || {}));
}
const MAT = {};
function initMats() {
  MAT.stone = pbr('japanese_stone_wall', 0xb8b4ae);
  MAT.burnt = pbr('japanese_wooden_wall', 0xffffff);            // 焼杉 black boards
  MAT.darkwood = pbr('japanese_cedar_planks', 0x5a3b26);       // dark stained cedar
  MAT.wood = pbr('hinoki_planks', 0xb39a7e);                   // pale hinoki
  MAT.redwood = pbr('japanese_cedar_planks', 0x8a4a2a);
  MAT.plaster = pbr('white_stucco', 0xf0ebe0);
  MAT.plaster2 = pbr('plastered_wall', 0xd8cbb4);
  MAT.bamboo = pbr('bamboo_wall', 0xc8b48a, { side: THREE.DoubleSide });
  MAT.roofbase = pbr('grey_roof_01', 0x7b7f86);
  MAT.tile = new THREE.MeshStandardMaterial({ color: 0x5d6269, roughness: 0.45, metalness: 0.15, normalMap: tex('grey_roof_01', 'nor'), roughnessMap: tex('grey_roof_01', 'rough') });
  MAT.lane = pbr('japanese_stone_wall', 0xa9a6a2);
  MAT.cobble = pbr('cobblestone_floor_03', 0x9b9894);
  MAT.concrete = pbr('concrete_tiles', 0x77726b);
  MAT.paper = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, emissive: 0xffc77a, emissiveIntensity: 0.55, roughness: 0.9 });
  MAT.paperDim = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, emissive: 0xffb860, emissiveIntensity: 0.18, roughness: 0.9 });
  MAT.glass = new THREE.MeshStandardMaterial({ color: 0x20262b, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55 });
  MAT.dark = new THREE.MeshBasicMaterial({ color: 0x15110f });
  MAT.wire = new THREE.MeshBasicMaterial({ color: 0x111111 });
  MAT.metal = new THREE.MeshStandardMaterial({ color: 0x6a6e70, roughness: 0.5, metalness: 0.6 });
}

// ---------- geometry builder (world-scaled uvs, merged per material) ----------
// Faces you can never see are left out when the meshes are built: a face is dropped if no spot you can
// walk or fly to is in front of it, or if the space right in front of it is filled by another solid block.
const NON_SOLID = new Set(['glass', 'shopglass', 'dark', 'cloth', 'iron', 'ironW', 'ironG', 'tube', 'pvc', 'wire', 'paintR', 'paintW', 'paintY', 'tabletop', 'water', 'sign', 'alu', 'lampW', 'lampR', 'paper', 'paperDim', 'noren', 'metal', 'metalbox', 'bronze', 'metalgold', 'lantern']);
const SOLIDS = [], SGRID = new Map(), SCELL = 4;
const CULL = { faces: 0, cut: 0, ms: 0 };
let REGION = null;
const _q = new THREE.Vector3(), _l = new THREE.Vector3();
function addSolid(b) {
  const inv = b.M.clone().invert(), hx = b.sx / 2, hy = b.sy / 2, hz = b.sz / 2;
  const mn = new THREE.Vector3(1e9, 1e9, 1e9), mx = new THREE.Vector3(-1e9, -1e9, -1e9);
  for (const a of [-1, 1]) for (const c of [-1, 1]) for (const d of [-1, 1]) { _q.set(a * hx, c * hy, d * hz).applyMatrix4(b.M); mn.min(_q); mx.max(_q); }
  const s = { inv, hx: hx - 1e-4, hy: hy - 1e-4, hz: hz - 1e-4, mn, mx }, id = SOLIDS.push(s) - 1;
  for (let i = Math.floor(mn.x / SCELL); i <= Math.floor(mx.x / SCELL); i++) for (let k = Math.floor(mn.z / SCELL); k <= Math.floor(mx.z / SCELL); k++) {
    const key = i * 100003 + k; let c = SGRID.get(key); if (!c) SGRID.set(key, c = []); c.push(id);
  }
}
function inSolid(p) {
  const c = SGRID.get(Math.floor(p.x / SCELL) * 100003 + Math.floor(p.z / SCELL)); if (!c) return false;
  for (const id of c) {
    const s = SOLIDS[id];
    if (p.x < s.mn.x || p.x > s.mx.x || p.y < s.mn.y || p.y > s.mx.y || p.z < s.mn.z || p.z > s.mx.z) continue;
    _l.copy(p).applyMatrix4(s.inv);
    if (Math.abs(_l.x) < s.hx && Math.abs(_l.y) < s.hy && Math.abs(_l.z) < s.hz) return true;
  }
  return false;
}
function faceSeen(c, n, corners) {
  const d0 = n.x * c.x + n.y * c.y + n.z * c.z + 0.01;
  let ok = false;
  for (const R of REGION) { if ((n.x > 0 ? R[1] : R[0]) * n.x + (n.y > 0 ? R[3] : R[2]) * n.y + (n.z > 0 ? R[5] : R[4]) * n.z > d0) { ok = true; break; } }
  if (!ok) return false;
  _q.copy(c).addScaledVector(n, 0.03); if (!inSolid(_q)) return true;
  for (const p of corners) { _q.copy(p).lerp(c, 0.12).addScaledVector(n, 0.03); if (!inSolid(_q)) return true; }
  return false;
}
class Geo {
  constructor(k) { this.key = (k || '').split('|')[0]; this.p = []; this.n = []; this.u = []; this.i = []; this.boxes = []; }
  box(M, sx, sy, sz, tile = 1, skip = 0) {
    const b = { M: M.clone(), sx, sy, sz, tile, skip, uo: this.uo, vo: this.vo };
    this.boxes.push(b);
    if (!NON_SOLID.has(this.key) && Math.min(sx, sy, sz) >= 0.06) addSolid(b);
  }
  emit() {
    const t0 = performance.now();
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3(), cw = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const b of this.boxes) {
      const { M, sx, sy, sz, tile, skip } = b, hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const F = [
        [[1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]], sz, sy],
        [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]], sz, sy],
        [[0, 1, 0], [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]], sx, sz],
        [[0, -1, 0], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]], sx, sz],
        [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], sx, sy],
        [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]], sx, sy],
      ];
      const nm = new THREE.Matrix3().getNormalMatrix(M);
      for (let k = 0; k < 6; k++) {
        if (skip & (1 << k)) continue;
        const f = F[k]; CULL.faces++;
        n.set(...f[0]).applyMatrix3(nm).normalize();
        c.set(0, 0, 0); f[1].forEach((q, j) => { cw[j].set(...q).applyMatrix4(M); c.add(cw[j]); }); c.multiplyScalar(0.25);
        if (!faceKeep(c, n, cw)) { CULL.cut++; continue; }
        const o = this.p.length / 3, uw = f[2] / tile, vh = f[3] / tile;
        const uvs = [[0, 0], [uw, 0], [uw, vh], [0, vh]];
        for (let j = 0; j < 4; j++) { this.p.push(cw[j].x, cw[j].y, cw[j].z); this.n.push(n.x, n.y, n.z); this.u.push(uvs[j][0] + b.uo, uvs[j][1] + b.vo); }
        this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    this.boxes = [];
    CULL.ms += performance.now() - t0;
  }
  quad(a, b, c, d, uvs) {
    const o = this.p.length / 3; const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    for (const q of [a, b, c, d]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); }
    this.u.push(...uvs); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  mesh(mat) {
    this.emit();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); scene.add(m); return m;
  }
}
// where you can be: walking area (and flying above it) plus every viewpoint button
function setRegion(boxes) {
  const top = 2.3; WALK_BOXES = boxes;
  REGION = boxes.map(b => [b[0], b[1], 0.3, top, b[2], b[3]]);
  for (const s of spots) REGION.push([s.p[0] - 0.5, s.p[0] + 0.5, s.p[1] - 0.5, s.p[1] + 0.5, s.p[2] - 0.5, s.p[2] + 0.5]);
  FLY_TOP = top;
}
let FLY_TOP = 2.3, WALK_BOXES = [], TILES_SHOWN = null, TILE_KEPT = 0;
function flyOK(p) { return (walkable(p.x, p.z) && p.y <= FLY_TOP) || spots.some(s => s.fly && Math.hypot(p.x - s.p[0], p.y - s.p[1], p.z - s.p[2]) < 4); }
// ---------- what you can see from where you walk (worked out offline, saved in vis.bin) ----------
const BAKEVIS = location.search.includes('bakevis');
const VIS = { F: 0, T: 0, fb: null, tb: null };
let FACE_I = 0, TILE_I = 0;
const BAKE = { faces: [], tiles: [], keepT: [] };
async function loadVis() {
  if (BAKEVIS) return;
  try { const r = await fetch('./vis.bin'); if (!r.ok) return; const buf = await r.arrayBuffer(); const h = new Uint32Array(buf, 0, 2); VIS.F = h[0]; VIS.T = h[1]; VIS.fb = new Uint8Array(buf, 8, Math.ceil(VIS.F / 8)); VIS.tb = new Uint8Array(buf, 8 + Math.ceil(VIS.F / 8), Math.ceil(VIS.T / 8)); } catch (e) { }
}
const bit = (b, i) => (b[i >> 3] >> (i & 7)) & 1;
function quickSeen(c, n, corners) {
  const d0 = n.x * c.x + n.y * c.y + n.z * c.z + 0.01;
  let ok = false;
  for (const R of REGION) { if ((n.x > 0 ? R[1] : R[0]) * n.x + (n.y > 0 ? R[3] : R[2]) * n.y + (n.z > 0 ? R[5] : R[4]) * n.z > d0) { ok = true; break; } }
  if (!ok || !corners) return ok;
  _q.copy(c).addScaledVector(n, 0.03); if (!inSolid(_q)) return true;
  for (const p of corners) { _q.copy(p).lerp(c, 0.12).addScaledVector(n, 0.03); if (!inSolid(_q)) return true; }
  return false;
}
function faceKeep(c, n, corners) {
  const i = FACE_I++;
  if (VIS.fb) return !bit(VIS.fb, i);
  if (!REGION) return true;
  const ok = quickSeen(c, n, corners);
  if (ok && BAKEVIS) BAKE.faces.push({ i, c: c.clone(), n: n.clone() });
  return ok;
}
function tilesKeep(list) {
  return list.filter(m => {
    const i = TILE_I++;
    if (VIS.tb) return !bit(VIS.tb, i);
    if (m.eave) { if (BAKEVIS) BAKE.keepT.push(i); return true; }
    if (!REGION) return true;
    const c = new THREE.Vector3().setFromMatrixPosition(m), n = new THREE.Vector3(m.elements[4], m.elements[5], m.elements[6]).normalize();
    const ok = quickSeen(c, n, null);
    if (ok && BAKEVIS) BAKE.tiles.push({ i, c, n });
    return ok;
  });
}
let _stamp = 0;
const _la = new THREE.Vector3(), _lb = new THREE.Vector3();
function segHits(a, b, s) {
  if (Math.max(a.x, b.x) < s.mn.x || Math.min(a.x, b.x) > s.mx.x || Math.max(a.y, b.y) < s.mn.y || Math.min(a.y, b.y) > s.mx.y || Math.max(a.z, b.z) < s.mn.z || Math.min(a.z, b.z) > s.mx.z) return false;
  _la.copy(a).applyMatrix4(s.inv); _lb.copy(b).applyMatrix4(s.inv);
  let t0 = 0, t1 = 1; const h = [s.hx, s.hy, s.hz], A = [_la.x, _la.y, _la.z], D = [_lb.x - _la.x, _lb.y - _la.y, _lb.z - _la.z];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(D[k]) < 1e-9) { if (A[k] < -h[k] || A[k] > h[k]) return false; continue; }
    let u = (-h[k] - A[k]) / D[k], v = (h[k] - A[k]) / D[k]; if (u > v) { const w = u; u = v; v = w; }
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
function segFree(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.0)); _stamp++;
  for (let s = 0; s <= steps; s++) {
    const x = a.x + dx * s / steps, z = a.z + dz * s / steps;
    const cell = SGRID.get(Math.floor(x / SCELL) * 100003 + Math.floor(z / SCELL)); if (!cell) continue;
    for (const id of cell) { const S = SOLIDS[id]; if (S.st === _stamp) continue; S.st = _stamp; if (segHits(a, b, S)) return false; }
  }
  return true;
}
function bakeVis(walkBoxes) {
  const t0 = performance.now();
  const VP = [];
  for (const [x0, x1, z0, z1] of walkBoxes) for (let x = x0 + 0.5; x <= x1 - 0.5; x += 2) for (const fz of [0.08, 0.5, 0.92]) for (const y of [1.1, 2.1]) VP.push(new THREE.Vector3(x, y, z0 + (z1 - z0) * fz));
  for (const s of spots) VP.push(new THREE.Vector3(...s.p));
  VP.sort((a, b) => a.x - b.x);
  const xs = VP.map(v => v.x);
  const lower = x => { let lo = 0, hi = xs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m + 1; else hi = m; } return lo; };
  const a = new THREE.Vector3();
  const seen = (c, n, off) => {
    a.copy(c).addScaledVector(n, off);
    const front = v => n.x * (v.x - c.x) + n.y * (v.y - c.y) + n.z * (v.z - c.z) > 0;
    let i = lower(c.x), j = i - 1, tested = 0;
    while ((i < VP.length || j >= 0) && tested < 28) {
      for (const k of [i, j]) { if (k < 0 || k >= VP.length) continue; const v = VP[k]; if (!front(v)) continue; tested++; if (segFree(a, v)) return true; }
      i++; j--;
    }
    for (let r = 0; r < 14; r++) { const v = VP[(r * 7919 + Math.floor(c.x * 13) + 1e6) % VP.length]; if (front(v) && segFree(a, v)) return true; }
    return false;
  };
  const fb = new Uint8Array(Math.ceil(FACE_I / 8)).fill(255), tb = new Uint8Array(Math.ceil(TILE_I / 8)).fill(255);
  const clr = (b, i) => { b[i >> 3] &= ~(1 << (i & 7)); };
  let vf = 0, vt = 0;
  for (const f of BAKE.faces) if (seen(f.c, f.n, 0.03)) { clr(fb, f.i); vf++; }
  for (const t of BAKE.tiles) if (seen(t.c, t.n, 0.15)) { clr(tb, t.i); vt++; }
  for (const i of BAKE.keepT) clr(tb, i);
  const out = new Uint8Array(8 + fb.length + tb.length); new Uint32Array(out.buffer, 0, 2).set([FACE_I, TILE_I]); out.set(fb, 8); out.set(tb, 8 + fb.length);
  window.__visStats = { faces: FACE_I, faceCand: BAKE.faces.length, faceSeen: vf, tiles: TILE_I, tileCand: BAKE.tiles.length, tileSeen: vt, vp: VP.length, ms: Math.round(performance.now() - t0) };
  let s = ''; for (let k = 0; k < out.length; k++) s += String.fromCharCode(out[k]); window.__vis = btoa(s);
}

Geo.prototype.uo = 0; Geo.prototype.vo = 0;
const G = {}; const geo = k => G[k] || (G[k] = new Geo(k));
const tris = () => Object.values(G).reduce((a, g) => a + g.i.length / 3, 0);

// ---------- instanced pieces ----------
const INST = {}; // key -> {geom, mat, list:[]}
function inst(key, geom, mat) { return INST[key] || (INST[key] = { geom, mat, list: [] }); }
function roundTileGeom() {
  // 丸瓦: half cylinder, axis along local z (down-slope), radius 0.075, length 0.3
  const g = new THREE.CylinderGeometry(0.075, 0.075, 0.31, 12, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  return g;
}
function lanternGeom() {
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(0.16 * Math.sin(Math.PI * (0.12 + 0.76 * t)) + 0.02, -0.22 + 0.44 * t)); }
  return new THREE.LatheGeometry(pts, 24);
}

// ---------- house builder ----------
// local frame: origin at house start on facade line, x along facade, y up, z towards lane
function frameOf(S, d, nrm) { const m = new THREE.Matrix4().makeBasis(d, UP, nrm); m.setPosition(S); return m; }
const tmp = new THREE.Matrix4();
function B(H, key, x, y, z, sx, sy, sz, tile, rot) {
  const m = H.M.clone().multiply(tmp.makeTranslation(x, y, z));
  if (rot) m.multiply(new THREE.Matrix4().makeRotationFromEuler(rot));
  geo(key).box(m, sx, sy, sz, tile || 1);
}
const signTexts = ['茶', '甘味処', '京焼', '蕎麦', '酒', '宿', '和菓子', '漬物', '扇子', '豆腐', '湯葉', '茶屋', '香', '箸'];
const signTex = {};
function norenTexture(t, bg) {
  const k = 'n' + t + bg; if (signTex[k]) return signTex[k];
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  g.fillStyle = bg === '#e9e1cf' ? '#1c2a3f' : '#f1e8d6';
  const chars = [...t]; const fs = Math.min(230, 440 / chars.length);
  g.font = `bold ${fs}px "Noto Serif TC","Noto Sans TC",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  chars.forEach((ch, i) => g.fillText(ch, 256 + (i - (chars.length - 1) / 2) * fs * 1.05, 300));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return signTex[k] = tx;
}
function signTexture(t, bg) {
  const k = t + bg; if (signTex[k]) return signTex[k];
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 128, 512);
  g.fillStyle = bg === '#1c2a3f' || bg === '#3a1f1a' ? '#f1e8d6' : '#2a1d16';
  g.font = 'bold 96px "Noto Serif TC","Noto Sans TC",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = [...t]; const step = 440 / Math.max(chars.length, 1);
  chars.forEach((ch, i) => g.fillText(ch, 64, 40 + step * (i + 0.5)));
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return signTex[k] = tx;
}
const signs = []; // {M, w, h, tex}
const norens = [];
const lanterns = [];
const propSpots = [];
function house(S, d, nrm, w, kind) {
  const H = { M: frameOf(S, d, nrm), w };
  const h1 = 2.75, h2 = 2.35, base = 0.28;
  const y1 = base + h1;           // top of ground floor
  const y2 = y1 + 0.35 + h2;      // top of upper floor
  const deep = 9;
  // stone plinth
  B(H, 'stone', w / 2, base / 2, 0.05, w, base, 0.3, 0.9);
  // back mass (so roofs and gaps are closed)
  B(H, 'plaster2', w / 2, (y2 - 0.1) / 2, -deep / 2 - 0.2, w - 0.02, y2 - 0.1, deep, 2.5);
  // posts every ~1.8 m on ground floor
  const nb = Math.max(2, Math.round(w / 1.8)); const bay = w / nb;
  for (let i = 0; i <= nb; i++) B(H, 'darkwood', i * bay, base + h1 / 2, 0.06, 0.13, h1, 0.13, 0.6);
  // head beam (差鴨居) and sill
  B(H, 'darkwood', w / 2, y1 - 0.12, 0.07, w, 0.22, 0.16, 1);
  B(H, 'darkwood', w / 2, base + 0.04, 0.07, w, 0.08, 0.14, 1);
  const entrance = Math.floor(rnd() * nb);
  for (let i = 0; i < nb; i++) {
    const x0 = i * bay + 0.065, x1 = (i + 1) * bay - 0.065, bw = x1 - x0, cx = (x0 + x1) / 2;
    const ph = h1 - 0.3;
    if (i === entrance) {
      // sliding glass door behind a noren curtain
      B(H, 'dark', cx, base + ph / 2 + 0.06, -0.35, bw, ph, 0.02);
      for (let k = 0; k < 2; k++) { B(H, 'darkwood', x0 + bw * (k + 0.5) / 2, base + ph / 2 + 0.06, -0.25, bw / 2 - 0.02, ph, 0.04, 0.5); B(H, 'paper', x0 + bw * (k + 0.5) / 2, base + ph * 0.62, -0.22, bw / 2 - 0.16, ph * 0.55, 0.01); }
      norens.push({ M: H.M.clone().multiply(tmp.makeTranslation(cx, y1 - 0.25, 0.22)), w: bw * 0.92, h: 1.0, t: pick(signTexts), bg: pick(['#1c2a3f', '#3a1f1a', '#e9e1cf', '#5b6b4a']) });
      lanterns.push(H.M.clone().multiply(tmp.makeTranslation(i === 0 ? x1 + 0.05 : x0 - 0.05, y1 - 0.55, 0.45)));
      propSpots.push({ M: H.M.clone(), x: i === 0 ? x1 + 0.6 : x0 - 0.6, shop: true });
    } else if (kind === 'lattice' || (kind === 'mix' && i % 2 === 0)) {
      // 千本格子: paper glow behind dense vertical slats
      B(H, 'paperDim', cx, base + 0.1 + ph / 2, -0.12, bw, ph, 0.02);
      B(H, 'darkwood', cx, base + 0.12, 0.02, bw, 0.06, 0.08, 0.5);
      B(H, 'darkwood', cx, base + 0.1 + ph, 0.02, bw, 0.06, 0.08, 0.5);
      const ns = Math.floor(bw / 0.052);
      for (let s = 0; s < ns; s++) {
        const sx = x0 + (s + 0.5) * bw / ns;
        const shortSlat = s % 4 !== 0; // 子持ち格子: short slats between long ones
        const top = base + 0.1 + ph, bot = base + 0.15 + (shortSlat ? ph * 0.18 : 0);
        B(H, 'darkwood', sx, (top + bot) / 2, 0.02, 0.022, top - bot, 0.035, 0.4);
      }
      B(H, 'darkwood', cx, base + 0.15 + ph * 0.18, 0.02, bw, 0.035, 0.05, 0.5);
    } else {
      // plaster with black board wainscot and inuyarai bamboo guard
      B(H, 'plaster', cx, base + (h1 - 0.2) / 2 + 0.05, -0.02, bw, h1 - 0.2, 0.04, 2);
      B(H, 'burnt', cx, base + 0.5, 0.0, bw, 0.95, 0.05, 1.2);
      inuyarai(H, x0, x1, base);
      if (chance(0.5)) { // small barred window
        const ww = Math.min(1.0, bw * 0.6), wy = base + 1.75;
        B(H, 'dark', cx, wy, 0.0, ww, 0.6, 0.03);
        for (let s = 0; s < 9; s++) B(H, 'darkwood', cx - ww / 2 + (s + 0.5) * ww / 9, wy, 0.04, 0.025, 0.62, 0.03, 0.4);
        B(H, 'darkwood', cx, wy + 0.32, 0.04, ww + 0.08, 0.05, 0.05); B(H, 'darkwood', cx, wy - 0.32, 0.04, ww + 0.08, 0.05, 0.05);
      }
    }
  }
  // hisashi (庇) between floors
  roofStrip(H, 0, w, y1 + 0.05, 0.95, 0.42, false);
  // upper floor
  const upKind = pick(['mushiko', 'mushiko', 'lattice2', 'wood']);
  const yu = y1 + 0.35;
  if (upKind === 'wood') B(H, 'darkwood', w / 2, yu + h2 / 2, -0.6, w, h2, 0.06, 1);
  else B(H, 'plaster', w / 2, yu + h2 / 2, -0.6, w, h2, 0.06, 2);
  B(H, 'darkwood', 0.07, yu + h2 / 2, -0.55, 0.14, h2, 0.14); B(H, 'darkwood', w - 0.07, yu + h2 / 2, -0.55, 0.14, h2, 0.14);
  const nwin = Math.max(1, Math.round(w / 2.6));
  for (let k = 0; k < nwin; k++) {
    const cx = (k + 0.5) * w / nwin;
    if (upKind === 'mushiko') { // 虫籠窓: slits in plaster
      const ww = Math.min(1.6, w / nwin - 0.6), wh = 0.75, wy = yu + h2 * 0.5;
      B(H, 'dark', cx, wy, -0.62, ww, wh, 0.02);
      const nbar = Math.round(ww / 0.12);
      for (let s = 0; s <= nbar; s++) B(H, 'plaster', cx - ww / 2 + s * ww / nbar, wy, -0.55, 0.06, wh, 0.07, 0.5);
      B(H, 'plaster', cx, wy + wh / 2 + 0.03, -0.55, ww + 0.1, 0.06, 0.08, 0.5); B(H, 'plaster', cx, wy - wh / 2 - 0.03, -0.55, ww + 0.1, 0.06, 0.08, 0.5);
    } else { // wooden lattice window / glass
      const ww = w / nwin - 0.5, wh = 1.25, wy = yu + h2 * 0.52;
      B(H, upKind === 'wood' ? 'glass' : 'paperDim', cx, wy, -0.58, ww, wh, 0.02);
      const ns = Math.floor(ww / 0.09);
      for (let s = 0; s <= ns; s++) B(H, 'darkwood', cx - ww / 2 + s * ww / ns, wy, -0.53, 0.025, wh, 0.03, 0.4);
      B(H, 'darkwood', cx, wy + wh / 2, -0.53, ww + 0.06, 0.05, 0.05); B(H, 'darkwood', cx, wy - wh / 2, -0.53, ww + 0.06, 0.05, 0.05);
      if (chance(0.5)) B(H, 'darkwood', cx, wy - wh / 2 - 0.25, -0.2, ww + 0.2, 0.05, 0.75); // little balcony rail base
    }
  }
  // main gable roof over the whole house: front slope down to the lane, back slope, ridge, gable ends
  fullRoof(H, w, yu + h2, deep);
  // hanging sign board on some shops
  if (chance(0.45)) signs.push({ M: H.M.clone().multiply(tmp.makeTranslation(chance(0.5) ? 0.35 : w - 0.35, y1 + 0.95, 0.5)), t: pick(signTexts), bg: pick(['#e9e1cf', '#2b1f17', '#c9b48e']) });
  return H;
}
function inuyarai(H, x0, x1, base) {
  // curved bamboo fence: 8 profile points from wall (height 0.9) out to ground (0.45 out)
  const prof = []; for (let k = 0; k <= 8; k++) { const t = k / 8; prof.push([0.04 + 0.42 * (1 - Math.cos(t * Math.PI / 2)), base + 0.9 * (1 - t) + 0.02]); }
  const g = geo('bamboo');
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  let vlen = 0;
  for (let k = 0; k < 8; k++) {
    const [z0, y0] = prof[k], [z1, y1] = prof[k + 1];
    const seg = Math.hypot(z1 - z0, y1 - y0);
    a.set(x0 + 0.03, y0, z0).applyMatrix4(H.M); b.set(x1 - 0.03, y0, z0).applyMatrix4(H.M); c.set(x1 - 0.03, y1, z1).applyMatrix4(H.M); d.set(x0 + 0.03, y1, z1).applyMatrix4(H.M);
    const U = (x1 - x0) / 0.5;
    g.quad(d, c, b, a, [0, (vlen + seg) / 0.5, U, (vlen + seg) / 0.5, U, vlen / 0.5, 0, vlen / 0.5]);
    vlen += seg;
  }
  // top rail
  const m = H.M.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, base + 0.93, 0.05));
  geo('darkwood').box(m, x1 - x0 - 0.06, 0.04, 0.05, 0.5);
}
const tileMatrices = [];
function roofStrip(H, x0, x1, yEdgeTop, depth, rise, ridge) {
  // sloped plane from wall (higher) out to the eave edge (lower), with real round tiles, rafters and fascia
  const ang = Math.atan2(rise, depth); const len = Math.hypot(depth, rise);
  const zWall = ridge ? -0.6 : 0.0; const zEdge = zWall + depth;
  const yWall = yEdgeTop + rise, yEdge = yEdgeTop;
  // base slab with flat tile texture
  const mid = H.M.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, (yWall + yEdge) / 2, (zWall + zEdge) / 2)).multiply(new THREE.Matrix4().makeRotationX(ang));
  geo('roofbase').box(mid, x1 - x0, 0.06, len, 0.9);
  // round tiles rows
  const pitch = 0.27, rows = Math.floor(len / 0.29);
  const rot = new THREE.Matrix4().makeRotationX(ang);
  for (let x = x0 + 0.13; x < x1 - 0.05; x += pitch) {
    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      const z = zWall + depth * t, y = yWall - rise * t + 0.05;
      { const mm = H.M.clone().multiply(tmp.makeTranslation(x, y, z)).multiply(rot); mm.eave = r >= rows - 2; tileMatrices.push(mm); }
    }
  }
  // eave fascia + end tiles row (軒瓦)
  geo('darkwood').box(H.M.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, yEdge - 0.06, zEdge)), x1 - x0, 0.12, 0.06, 1);
  // rafters (垂木) under the eave
  for (let x = x0 + 0.15; x < x1; x += 0.3) {
    const m = H.M.clone().multiply(tmp.makeTranslation(x, (yWall + yEdge) / 2 - 0.1, (zWall + zEdge) / 2 - 0.02)).multiply(new THREE.Matrix4().makeRotationX(ang));
    geo('darkwood').box(m, 0.06, 0.08, len, 0.5);
  }
  if (ridge) {
    // back slope + ridge
    const back = H.M.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, yWall + 0.55, zWall - 1.6)).multiply(new THREE.Matrix4().makeRotationX(-0.42));
    geo('roofbase').box(back, x1 - x0, 0.06, 3.8, 0.9);
    const rm = H.M.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, yWall + 0.9, zWall - 2.3));
    geo('tileRidge').box(rm, x1 - x0, 0.3, 0.32, 0.5);
    // gable end boards
    for (const gx of [x0 + 0.02, x1 - 0.02]) {
      const gm = H.M.clone().multiply(tmp.makeTranslation(gx, yWall + 0.2, zWall - 1.2));
      geo('plaster2').box(gm, 0.05, 1.3, 3.6, 2);
    }
  }
}

function slope(Hm, x0, x1, zTop, yTop, zBot, yBot, rafters) {
  const run = zBot - zTop, rise = yTop - yBot, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  const rot = new THREE.Matrix4().makeRotationX(ang);
  const mid = Hm.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, (yTop + yBot) / 2, (zTop + zBot) / 2)).multiply(rot);
  geo('roofbase').box(mid, x1 - x0, 0.06, len, 0.9);
  const rows = Math.floor(len / 0.29);
  for (let x = x0 + 0.13; x < x1 - 0.05; x += 0.27) for (let r = 0; r < rows; r++) { const t = (r + 0.5) / rows; { const mm = Hm.clone().multiply(tmp.makeTranslation(x, yTop - rise * t + 0.05, zTop + run * t)).multiply(rot); mm.eave = r >= rows - 2; tileMatrices.push(mm); } }
  geo('darkwood').box(Hm.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, yBot - 0.06, zBot)), x1 - x0, 0.12, 0.06, 1);
  if (rafters) for (let x = x0 + 0.15; x < x1; x += 0.3) { const z0 = zBot - 1.3; const m = Hm.clone().multiply(tmp.makeTranslation(x, yBot + rise * (1.3 / run) / 2 - 0.1, (z0 + zBot) / 2)).multiply(rot); geo('darkwood').box(m, 0.06, 0.08, 1.3 / Math.cos(ang), 0.5); }
}
function fullRoof(H, w, yTop, deep) {
  const zR = -deep / 2 - 0.2, rise = 2.3, yR = yTop + rise;
  const zF = 0.75, yF = yTop + rise * (1 - (zF - zR) / (zF - zR)) - 0.05; // eave edge
  // front slope (eave over the lane)
  slope(H.M, -0.25, w + 0.25, zR, yR, zF, yTop - 0.35, true);
  // back slope (mirror)
  const back = H.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 2 * zR)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  slope(back, -(w + 0.25), 0.25, zR, yR, zF, yTop - 0.35, false);
  // ridge with end ornaments
  geo('tileRidge').box(H.M.clone().multiply(tmp.makeTranslation(w / 2, yR + 0.16, zR)), w + 0.5, 0.34, 0.34, 0.5);
  for (const gx of [-0.25, w + 0.25]) geo('tileRidge').box(H.M.clone().multiply(tmp.makeTranslation(gx, yR + 0.3, zR)), 0.22, 0.6, 0.5, 0.5);
  // gable triangles
  const g = geo('plaster2'); const v = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(H.M);
  for (const gx of [0.01, w - 0.01]) { const a = v(gx, yTop - 0.1, zF - 0.75), b = v(gx, yTop - 0.1, 2 * zR - (zF - 0.75)), c = v(gx, yR - 0.05, zR); g.quad(a, b, c, c, [0, 0, deep / 2.5, 0, deep / 5, rise / 2.5, deep / 5, rise / 2.5]); g.quad(b, a, c, c, [0, 0, deep / 2.5, 0, deep / 5, rise / 2.5, deep / 5, rise / 2.5]); }
}
// ---------- pagoda (五重塔) at the end of the lane ----------
function pagoda(P) {
  const H = { M: P, w: 0 };
  let y = 0; let s = 7.2;
  B(H, 'stone', 0, 0.8, 0, s + 2.4, 1.6, s + 2.4, 1.2);
  y = 1.6;
  for (let f = 0; f < 5; f++) {
    const bh = f === 0 ? 4.2 : 3.0;
    B(H, 'redwood', 0, y + bh / 2, 0, s, bh, s, 1.2);
    // balcony / bracket band
    B(H, 'darkwood', 0, y + bh + 0.25, 0, s + 0.9, 0.5, s + 0.9, 1);
    // roof: 4 sloped skirts with tiles
    const ry = y + bh + 0.5, over = 2.6 - f * 0.18, rise = 1.35;
    for (let q = 0; q < 4; q++) {
      const R = P.clone().multiply(new THREE.Matrix4().makeRotationY(q * Math.PI / 2));
      const HH = { M: R.clone().multiply(tmp.makeTranslation(-(s / 2 + over), 0, s / 2)), w: s + 2 * over };
      roofStrip(HH, 0, s + 2 * over, ry, over + 0.3, rise, false);
    }
    y = ry + rise + 0.2; s = s * 0.86;
  }
  // top roof cap + sorin spire
  B(H, 'tileRidge', 0, y + 0.4, 0, s * 0.8, 0.8, s * 0.8, 0.6);
  for (let k = 0; k < 9; k++) { const r = 0.55 - k * 0.025; const m = P.clone().multiply(tmp.makeTranslation(0, y + 1.2 + k * 0.85, 0)); geo('metalgold').box(m, r * 2, 0.18, r * 2, 0.5); }
  B(H, 'metalgold', 0, y + 5.0, 0, 0.18, 8.5, 0.18, 0.5);
}

// ---------- props / poles / wires ----------
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const LIB = {}, META = {};
async function loadKit(path) {
  const meta = await (await fetch(path.replace('.glb', '.json'))).json();
  const g = await new Promise((res, rej) => loader.load(path, res, undefined, rej));
  g.scene.updateMatrixWorld(true);
  const lib = {};
  for (const c of g.scene.children) { const parts = []; c.traverse(m => { if (m.isMesh) parts.push({ geom: m.geometry, mat: m.material, local: m.matrixWorld.clone() }); }); lib[c.name] = parts; }
  LIB[path] = lib; META[path] = meta; return lib;
}
const metaCache = new Map();
function metaM(file, name) { const k = file + '|' + name; let m = metaCache.get(k); if (!m) { const d = META[file][name]; m = new THREE.Matrix4().compose(new THREE.Vector3(...d.t), new THREE.Quaternion(...d.r), new THREE.Vector3(...d.s)); metaCache.set(k, m); } return m; }
let totalInstances = 0;
const EXPECT = { potted_plant_01: 1.1, potted_plant_02: 0.8, potted_plant_04: 0.5, ceramic_pot: 0.4, ceramic_vase_01: 0.35, ceramic_vase_03: 0.45, wooden_bucket_01: 0.35, wooden_bucket_02: 0.4, wooden_barrels_01: 1.1, wooden_broom: 1.3, folding_wooden_stool: 0.45, wooden_stool_01: 0.45, plastic_crate_01: 0.3, planter_box_01: 0.5, watering_can_metal_01: 0.35, korean_public_payphone_01: 2.1, wooden_crate_01: 0.45 };
function placeProp(file, names, pos, yaw, scale = 1) {
  const meta = META[file]; if (!meta) return;
  names = (names || Object.keys(meta)).filter(n => meta[n] && LIB[file][n]);
  if (!names.length) return;
  const ref = names[0];
  const inv = new THREE.Matrix4().copy(metaM(file, ref)).invert();
  const box = new THREE.Box3();
  for (const nm of names) { const m = inv.clone().multiply(metaM(file, nm)); for (const pt of LIB[file][nm]) { pt.geom.computeBoundingBox(); box.union(pt.geom.boundingBox.clone().applyMatrix4(m.clone().multiply(pt.local))); } }
  const c = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
  const hgt = box.max.y - box.min.y, key = file.split('/').pop().replace('.glb', '');
  const want = EXPECT[key];
  if (want && (hgt > want * 1.8 || hgt < want * 0.45)) scale *= want / hgt;
  const P = new THREE.Matrix4().makeRotationY(yaw).setPosition(pos).multiply(new THREE.Matrix4().makeScale(scale, scale, scale)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  for (const nm of names) {
    const m = P.clone().multiply(inv).multiply(metaM(file, nm));
    for (const pt of LIB[file][nm]) inst('p:' + pt.geom.uuid, pt.geom, pt.mat).list.push(m.clone().multiply(pt.local));
  }
}
function buildInstances() {
  for (const k in INST) {
    const it = INST[k]; if (!it.list.length || it.built) continue;
    const im = new THREE.InstancedMesh(it.geom, it.mat, it.list.length);
    it.list.forEach((m, i) => im.setMatrixAt(i, m));
    im.computeBoundingSphere(); scene.add(im); it.built = true; totalInstances += it.list.length;
  }
}
function wire(a, b, sag) {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 4, false);
  const m = new THREE.Mesh(g, MAT.wire); scene.add(m);
}
function pole(x, z) {
  const P = new THREE.Matrix4().makeTranslation(x, 0, z);
  const H = { M: P };
  const cyl = new THREE.CylinderGeometry(0.13, 0.17, 10, 14); const m = new THREE.Mesh(cyl, MAT.concrete); m.position.set(x, 5, z); scene.add(m);
  B(H, 'metalbox', 0, 8.6, 0, 1.6, 0.1, 0.1, 0.5);
  B(H, 'metalbox', 0, 7.9, 0, 1.2, 0.08, 0.08, 0.5);
  if (chance(0.5)) { const t = new THREE.CylinderGeometry(0.28, 0.28, 0.8, 14); const tm = new THREE.Mesh(t, MAT.metal); tm.position.set(x + 0.42, 6.9, z); scene.add(tm); }
  for (let k = 0; k < 6; k++) B(H, 'metalbox', -0.7 + k * 0.28, 8.72, 0, 0.05, 0.12, 0.05, 0.5);
  return new THREE.Vector3(x, 8.7, z);
}

// ---------- city plan ----------
const houses = [];
function buildLane() {
  for (const side of [1, -1]) {
    let x = -6;
    while (x < L) {
      const w = rr(4.6, 8.2);
      const kind = pick(['lattice', 'lattice', 'mix', 'plaster']);
      if (side > 0) houses.push(house(new THREE.Vector3(x, 0, -LANE), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), w, kind));
      else houses.push(house(new THREE.Vector3(x + w, 0, LANE), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), w, kind));
      x += w + (chance(0.08) ? 1.2 : 0);
    }
  }
  // background town: rows of roofs behind both sides
  for (const side of [1, -1]) for (let row = 1; row <= 3; row++) {
    let x = -10 + rr(0, 4);
    while (x < L + 20) {
      const w = rr(5, 9), yTop = rr(4.6, 6.6), deep = 9;
      const z0 = side > 0 ? -LANE - row * 10.2 : LANE + row * 10.2;
      const H = { M: frameOf(new THREE.Vector3(side > 0 ? x : x + w, 0, z0), new THREE.Vector3(side, 0, 0), new THREE.Vector3(0, 0, side)), w };
      B(H, 'plaster2', w / 2, yTop / 2, -deep / 2 - 0.2, w - 0.02, yTop, deep, 2.5);
      fullRoof(H, w, yTop, deep);
      x += w + (chance(0.15) ? rr(1, 3) : 0);
    }
  }
  // closing houses behind the start
  houses.push(house(new THREE.Vector3(-8, 0, LANE + 3), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), 2 * LANE + 6, 'plaster'));
  // ground: stone lane, cobble gutters
  const gl = geo('lane');
  gl.box(new THREE.Matrix4().makeTranslation(L / 2, -0.05, 0), L + 40, 0.1, 2 * LANE - 0.5, 1.6);
  for (const s of [1, -1]) geo('cobble').box(new THREE.Matrix4().makeTranslation(L / 2, -0.06, s * (LANE - 0.12)), L + 40, 0.1, 0.5, 0.6);
  geo('lane').box(new THREE.Matrix4().makeTranslation(L + 45, -0.06, 0), 70, 0.1, 60, 2.2);
  geo('cobble').box(new THREE.Matrix4().makeTranslation(L / 2, -0.12, 0), L + 260, 0.1, 260, 3);
  // stone steps up toward the pagoda
  for (let k = 0; k < 8; k++) geo('stone').box(new THREE.Matrix4().makeTranslation(L + 8 + k * 0.45, 0.08 + k * 0.16, 0), 0.6, 0.16 + k * 0.32, 2 * LANE + 2, 1);
  // pagoda at the end
  pagoda(new THREE.Matrix4().makeTranslation(L + 38, 1.3, 0).multiply(new THREE.Matrix4().makeRotationY(0.05)));
  // utility poles + wires zig-zagging across the lane
  let prev = null;
  for (let x = 4; x < L; x += 17) {
    const z = (Math.floor(x / 17) % 2 ? 1 : -1) * (LANE - 0.35);
    const top = pole(x, z);
    if (prev) { for (let k = -2; k <= 2; k++) wire(new THREE.Vector3(prev.x, prev.y + 0.02, prev.z + k * 0.0), new THREE.Vector3(top.x, top.y + 0.02, top.z), 0.35 + k * 0.04); wire(prev.clone().add(new THREE.Vector3(0, -0.75, 0)), top.clone().add(new THREE.Vector3(0, -0.75, 0)), 0.5); }
    // drop wires to houses
    wire(top.clone().add(new THREE.Vector3(0.5, -0.75, 0)), new THREE.Vector3(x + 3, 5.4, -Math.sign(z) * (LANE + 0.1) * -1), 0.3);
    prev = top;
  }
}
function buildMaterialsMeshes() {
  setRegion([[-5, L + 8, -(LANE - 0.5), LANE - 0.5], [L + 8, L + 30, -14, 14]]);
  MAT.tileRidge = MAT.tile; MAT.metalgold = new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.35, metalness: 0.9 }); MAT.metalbox = MAT.metal;
  for (const k in G) G[k].mesh(MAT[k] || MAT.wood);
  // tiles (instanced)
  // tiles: split into 15 m chunks so off-screen chunks are skipped; far rows use a lighter tile
  const tg = roundTileGeom(), tgLow = new THREE.CylinderGeometry(0.075, 0.075, 0.31, 5, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  const buckets = new Map(); const v = new THREE.Vector3();
  (TILES_SHOWN = tilesKeep(tileMatrices), TILE_KEPT = TILES_SHOWN.length, TILES_SHOWN).forEach((m, i) => { v.setFromMatrixPosition(m); const far = Math.abs(v.z) > LANE + 9 ? 1 : 0; const k = Math.floor(v.x / 30) + ':' + Math.floor(v.z / 22) + ':' + far; if (!buckets.has(k)) buckets.set(k, { far, list: [] }); buckets.get(k).list.push(m); });
  for (const b of buckets.values()) { const im = new THREE.InstancedMesh(b.far ? tgLow : tg, MAT.tile, b.list.length); b.list.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); scene.add(im); }
  totalInstances += TILE_KEPT;
  // noren curtains (two panels each) and sign boards
  for (const n of norens) {
    const mat = new THREE.MeshStandardMaterial({ map: norenTexture(n.t, n.bg), side: THREE.DoubleSide, roughness: 0.95 });
    mat.map.rotation = 0;
    const g = new THREE.PlaneGeometry(n.w / 2 - 0.02, n.h, 6, 6);
    const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 9) * 0.012);
    g.computeVertexNormals();
    for (const s of [-1, 1]) {
      const g2 = g.clone(); const uv = g2.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, s < 0 ? u * 0.5 : 0.5 + u * 0.5, v); }
      const m = new THREE.Mesh(g2, mat); m.applyMatrix4(n.M.clone().multiply(new THREE.Matrix4().makeTranslation(s * n.w / 4, -n.h / 2, 0))); scene.add(m);
    }
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, n.w + 0.2, 6), MAT.darkwood); rod.applyMatrix4(n.M.clone().multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); scene.add(rod);
  }
  for (const s of signs) {
    const mat = [MAT.darkwood, MAT.darkwood, MAT.darkwood, MAT.darkwood, new THREE.MeshStandardMaterial({ map: signTexture(s.t, s.bg), roughness: 0.8 }), new THREE.MeshStandardMaterial({ map: signTexture(s.t, s.bg), roughness: 0.8 })];
    const g = new THREE.BoxGeometry(0.34, 1.25, 0.05);
    const m = new THREE.Mesh(g, mat); m.applyMatrix4(s.M.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))); scene.add(m);
  }
  // paper lanterns (提灯)
  const lg = lanternGeom();
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 128; const cg = lc.getContext('2d');
  cg.fillStyle = '#f4e9d2'; cg.fillRect(0, 0, 256, 128); cg.fillStyle = '#b3261e'; cg.font = 'bold 70px serif'; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillText('祭', 64, 64); cg.fillText('灯', 192, 64);
  cg.fillStyle = '#3a2a1f'; cg.fillRect(0, 0, 256, 8); cg.fillRect(0, 120, 256, 8);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const lmat = new THREE.MeshStandardMaterial({ map: lt, emissive: 0xffa040, emissiveMap: lt, emissiveIntensity: 1.1, roughness: 0.9, side: THREE.DoubleSide });
  const lim = new THREE.InstancedMesh(lg, lmat, lanterns.length);
  lanterns.forEach((m, i) => lim.setMatrixAt(i, m)); scene.add(lim);
}
function buildProps() {
  const F = n => './props/' + n + '.glb';
  const wallZ = s => s * (LANE - 0.45);
  for (const sp of propSpots) {
    const base = new THREE.Vector3(sp.x, 0, 0.35).applyMatrix4(sp.M);
    const yaw = Math.atan2(sp.M.elements[8], sp.M.elements[10]);
    const r = rnd();
    if (r < 0.3) placeProp(F(pick(['potted_plant_01', 'potted_plant_02', 'potted_plant_04'])), null, base, yaw + rr(-0.5, 0.5));
    else if (r < 0.45) { placeProp(F('wooden_barrels_01'), null, base, yaw); }
    else if (r < 0.6) { placeProp(F('folding_wooden_stool'), null, base, yaw + rr(-1, 1)); placeProp(F('wooden_bucket_01'), null, base.clone().add(new THREE.Vector3(0.5, 0, 0)), rr(0, 6)); }
    else if (r < 0.72) placeProp(F('planter_box_01'), null, base, yaw);
    else if (r < 0.84) { placeProp(F('ceramic_pot'), null, base, rr(0, 6)); placeProp(F('ceramic_vase_03'), null, base.clone().add(new THREE.Vector3(0.4, 0, 0.1)), rr(0, 6)); }
    else placeProp(F('wooden_crate_01'), null, base, yaw);
  }
  // scattered along walls
  for (let x = 2; x < L; x += 2.6) {
    for (const s of [1, -1]) {
      if (!chance(0.33)) continue;
      const p = new THREE.Vector3(x + rr(-0.6, 0.6), 0, -s * (LANE - 0.42));
      const t = rnd();
      if (t < 0.4) placeProp(F(pick(['potted_plant_04', 'potted_plant_02', 'ceramic_pot', 'ceramic_vase_01'])), null, p, rr(0, 6));
      else if (t < 0.55) placeProp(F('wooden_bucket_02'), null, p, rr(0, 6));
      else if (t < 0.65) placeProp(F('watering_can_metal_01'), null, p, rr(0, 6));
      else if (t < 0.75) placeProp(F('wooden_stool_01'), null, p, rr(0, 6));
      else if (t < 0.83) placeProp(F('plastic_crate_01'), null, p, rr(0, 6));
      else if (t < 0.9) placeProp(F('wooden_broom'), null, p, s > 0 ? 0 : Math.PI);
    }
  }
  placeProp(F('korean_public_payphone_01'), null, new THREE.Vector3(38, 0, LANE - 0.5), Math.PI);
  buildInstances();
}

// ---------- environment ----------
const pmrem = new THREE.PMREMGenerator(renderer);
function loadHDR(p) { return new Promise((res, rej) => new RGBELoader().load(p, res, undefined, rej)); }

// ---------- controls ----------
const pos = new THREE.Vector3(-3, 1.6, 0.3);
let yaw = -Math.PI / 2, pitch = 0.1, fly = false;
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; }); addEventListener('keyup', e => { keys[e.code] = false; });
let joy = { x: 0, y: 0, id: null };
const joyEl = $('joy'), joyKnob = joyEl.firstChild;
joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); hideHint(); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; } };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) { const r = joyEl.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; joyKnob.style.transform = `translate(${dx * 35}px,${dy * 35}px)`; }
let look = null;
renderer.domElement.addEventListener('pointerdown', e => { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); hideHint(); flyTo = null; });
renderer.domElement.addEventListener('pointermove', e => { if (!look || e.pointerId !== look.id) return; const k = 0.0042; yaw -= (e.clientX - look.x) * k; pitch -= (e.clientY - look.y) * k; pitch = Math.max(-1.45, Math.min(1.45, pitch)); look.x = e.clientX; look.y = e.clientY; });
renderer.domElement.addEventListener('pointerup', () => { look = null; });
let hintOn = true; function hideHint() { if (hintOn) { hintOn = false; $('hint').style.opacity = 0; } }
function walkable(x, z) { return x > -5 && x < L + 30 && Math.abs(z) < (x > L + 8 ? 14 : LANE - 0.5); }
function groundAt(x) { return x < L + 8 ? 0 : Math.min(1.3, (x - L - 8) * 0.36); }

// ---------- spots ----------
const spots = [
  { n: '巷口', p: [-3, 1.6, 0.3], yaw: -Math.PI / 2, pitch: 0.12 },
  { n: '千本格子', p: [20, 1.4, 0.7], yaw: -0.55, pitch: 0.02 },
  { n: '抬頭看屋簷', p: [47, 1.5, -0.6], yaw: -0.4, pitch: 0.85 },
  { n: '暖簾和燈籠', p: [64, 1.6, -0.9], yaw: Math.PI + 0.55, pitch: 0.08 },
  { n: '巷子中段', p: [L / 2, 1.6, 0], yaw: -Math.PI / 2, pitch: 0.06 },
  { n: '看五重塔', p: [L - 14, 1.6, 0.2], yaw: -Math.PI / 2, pitch: 0.28 },
  { n: '屋頂高度', p: [30, 8.5, 0], yaw: -Math.PI / 2, pitch: -0.08, fly: true },
  { n: '高處俯瞰', p: [-15, 32, 0], yaw: -Math.PI / 2, pitch: -0.5, fly: true },
];
let flyTo = null;
for (const s of spots) {
  const b = document.createElement('button'); b.textContent = s.n;
  b.onclick = () => { if (s.fly !== fly) toggleFly(); flyTo = { t: 0, p0: pos.clone(), p1: new THREE.Vector3(...s.p), y0: yaw, y1: s.yaw, q0: pitch, q1: s.pitch }; newSeg('景點 ' + s.n); hideHint(); };
  $('spots').appendChild(b);
}
function toggleFly() { fly = !fly; $('bFly').textContent = fly ? '飛行' : '走路'; $('bFly').classList.toggle('on', fly); if (!fly) { if (!walkable(pos.x, pos.z)) pos.set(-3, 1.6, 0.3); pos.y = groundAt(pos.x) + 1.6; } }
$('bFly').onclick = toggleFly;
// ---------- fly speed + auto tour ----------
let FLYSPD = 1, tour = null;
const mkBtn = (id, txt) => { const b = document.createElement('button'); b.id = id; b.textContent = txt; $('ui').appendChild(b); return b; };
const SPDS = [1, 2, 4, 8];
const bSpd = mkBtn('bSpd', '飛行速度 ×1');
bSpd.onclick = () => { FLYSPD = SPDS[(SPDS.indexOf(FLYSPD) + 1) % SPDS.length]; bSpd.textContent = '飛行速度 ×' + FLYSPD; };
const bTour = mkBtn('bTour', '自動導覽');
function tourStop() { if (!tour) return; clearTimeout(tour.timer); tour = null; bTour.textContent = '自動導覽'; bTour.classList.remove('on'); }
function tourStep() { if (!tour) return; const btns = [...$('spots').children]; if (!btns.length) return tourStop(); btns[tour.i % btns.length].click(); tour.i++; tour.timer = setTimeout(tourStep, 4500); }
bTour.onclick = () => { if (tour) return tourStop(); tour = { i: 0, timer: 0 }; bTour.textContent = '停止導覽'; bTour.classList.add('on'); tourStep(); };
renderer.domElement.addEventListener('pointerdown', tourStop);
addEventListener('keydown', e => { if (!/^F\d/.test(e.code)) tourStop(); });


// ---------- UI + stats ----------
function resLabel() { $('bRes').textContent = '解析度 ' + resLevels[resIdx].toFixed(2) + 'x'; }
$('bRes').onclick = () => { resIdx = (resIdx + 1) % resLevels.length; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); newSeg('換解析度'); };
resLabel();
let showStats = true;
$('bStat').onclick = e => { showStats = !showStats; $('stats').style.display = showStats ? '' : 'none'; e.target.classList.toggle('on', showStats); };
const credits = `建築是依京都町家的做法一根一根搭出來的：千本格子、虫籠窓、犬矢来竹籬、庇和主屋頂上一片片的圓瓦、屋簷下的垂木。表面全部是 Poly Haven 的真實照片材質（CC0），沒有光線追蹤。

照片材質：Japanese Wooden Wall（燒杉板）、Japanese Cedar Planks、Hinoki Planks、Japanese Stone Wall（石疊路）、White Stucco、Plastered Wall、Bamboo Wall、Grey Roof 01、Cobblestone Floor 03、Concrete Tiles
照片掃描小物（Poly Haven，CC0）：Potted Plant 01、02、04、Ceramic Pot、Ceramic Vase 01、03、Wooden Bucket 01、02、Wooden Barrels 01、Wooden Broom、Folding Wooden Stool、Wooden Stool 01、Plastic Crate 01、Planter Box 01、Watering Can Metal 01、Korean Public Payphone 01、Wooden Crate 01
天空：Qwantani Dusk 2（Pure Sky）`;
$('bCred').onclick = () => { const p = $('panel'); if (p.style.display === 'block') { p.style.display = 'none'; return; } p.innerHTML = '<b>素材來源</b><pre>' + credits + '</pre>'; p.style.display = 'block'; };
$('panel').onclick = () => { $('panel').style.display = 'none'; };
const frames = []; const segs = []; let seg = null;
let gpu = ''; try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { }
function newSeg(why) { if (seg && seg.f.length) segs.push(seg); seg = { label: `${resLevels[resIdx].toFixed(2)}x${fly ? '／飛行' : ''}`, why, f: [], tris: 0, calls: 0 }; }
function segStats(sg) { const s = [...sg.f].sort((a, b) => a - b); const n = s.length; if (!n) return null; const sum = s.reduce((a, b) => a + b, 0); return { n, dur: sum / 1000, fps: n / (sum / 1000), p90: s[Math.floor(n * 0.9)], low: 1000 / s[Math.min(n - 1, Math.floor(n * 0.99))], tris: sg.tris / n, calls: sg.calls / n }; }
const loadInfo = {};
let totalTris = 0;
function report() {
  const all = [...segs, seg].filter(x => x && x.f.length);
  const lines = all.map((sg, k) => { const st = segStats(sg); if (!st || st.dur < 1.5) return null; return `${k + 1}. ${sg.label}（${sg.why}）${st.dur.toFixed(0)} 秒：平均 ${st.fps.toFixed(1)} fps，p90 ${st.p90.toFixed(1)} ms，最差 1% ${st.low.toFixed(1)} fps，畫面中 ${(st.tris / 1e6).toFixed(2)}M 面，${st.calls.toFixed(0)} calls`; }).filter(Boolean);
  const tot = all.reduce((a, sg) => { a.n += sg.f.length; a.ms += sg.f.reduce((x, y) => x + y, 0); return a; }, { n: 0, ms: 0 });
  const i = renderer.info;
  return `京都石疊小巷 v1 實測
GPU：${gpu}
畫面：${innerWidth}x${innerHeight} DPR ${NATIVE.toFixed(2)}，現在渲染 ${resLevels[resIdx].toFixed(2)}x
場景：巷長 ${L} 公尺，${houses.length} 間町家，${TILE_KEPT.toLocaleString()} / ${tileMatrices.length.toLocaleString()} 片屋瓦，${totalInstances.toLocaleString()} 個重複物件，總共 ${(totalTris / 1e6).toFixed(1)}M 面
整段：${(tot.ms / 1000).toFixed(0)} 秒，平均 ${tot.ms ? (tot.n / (tot.ms / 1000)).toFixed(1) : '-'} fps
分段（每換一次設定或景點就開新的一段）：
${lines.join('\n') || '（還不到 2 秒）'}
現在：畫面中 ${(i.render.triangles / 1e6).toFixed(2)}M 面，${i.render.calls} calls
看不到而省掉的面：${CULL.cut.toLocaleString()} / ${CULL.faces.toLocaleString()} 個方塊面（檢查花 ${Math.round(CULL.ms)} ms）
載入：可以走 ${loadInfo.first || '-'} ms，天空 ${loadInfo.sky || '-'} ms，全部高畫質 ${loadInfo.hi || '-'} ms，小物 ${loadInfo.props || '-'} ms
UA：${navigator.userAgent}`;
}
$('bCopy').onclick = async () => { const txt = report(); try { await navigator.clipboard.writeText(txt); $('bCopy').textContent = '已複製'; } catch (e) { const p = $('panel'); p.innerHTML = '<b>長按選取複製</b><pre>' + txt + '</pre>'; p.style.display = 'block'; } setTimeout(() => $('bCopy').textContent = '複製報告', 1500); };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------- boot ----------
let ready = false;
const stream = t => { $('stream').textContent = t; $('stream').style.display = t ? '' : 'none'; };
const propFiles = ['potted_plant_01', 'potted_plant_02', 'potted_plant_04', 'ceramic_pot', 'ceramic_vase_01', 'ceramic_vase_03', 'wooden_bucket_01', 'wooden_bucket_02', 'wooden_barrels_01', 'wooden_broom', 'folding_wooden_stool', 'wooden_stool_01', 'plastic_crate_01', 'planter_box_01', 'watering_can_metal_01', 'korean_public_payphone_01', 'wooden_crate_01'];
(async () => {
  try {
    const envP = Promise.all([loadHDR('./env/qwantani_dusk_2_1k.hdr'), loadHDR('./env/qwantani_dusk_2_puresky_2k.hdr')]);
    $('lt').textContent = '搭建町家中…';
    await new Promise(r => setTimeout(r, 30));
    initMats();
    await loadVis();
    buildLane();
    buildMaterialsMeshes();
    if (BAKEVIS) { bakeVis(WALK_BOXES); return; }
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; scene.background = new THREE.Color(0xb9c8d6);
    envP.then(([envT, skyT]) => {
      envT.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pmrem.fromEquirectangular(envT).texture; scene.environmentIntensity = 0.8; envT.dispose();
      skyT.mapping = THREE.EquirectangularReflectionMapping; scene.background = skyT; scene.backgroundIntensity = 0.9;
      loadInfo.sky = Math.round(performance.now() - T0);
    });
    ready = true; loadInfo.first = Math.round(performance.now() - T0);
    $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
    const hiP = upgradeTextures().then(() => { loadInfo.hi = Math.round(performance.now() - T0); });
    stream('載入小物…');
    let done = 0;
    await Promise.all(propFiles.map(f => loadKit('./props/' + f + '.glb').then(() => { done++; stream(`載入小物… ${done}/${propFiles.length}`); })));
    buildProps(); loadInfo.props = Math.round(performance.now() - T0);
    scene.traverse(o => { if (o.isInstancedMesh) totalTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * o.count; else if (o.isMesh) totalTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    stream('');
    if (SHOT) { await hiP; await envP; await new Promise(r => setTimeout(r, 500)); }
    window.__ready = true;
  } catch (e) { console.error(e); if ($('lt')) $('lt').textContent = '載入失敗：' + (e && e.message || e); stream('載入失敗：' + (e && e.message || e)); }
})();

// ---------- loop ----------
let last = performance.now(), statT = 0;
const fwd = new THREE.Vector3(), rgt = new THREE.Vector3();
function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
renderer.setAnimationLoop(SHOT ? null : () => {
  const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); const rawDt = now - last; last = now;
  if (!ready) return;
  if (flyTo) {
    flyTo.t = Math.min(1, flyTo.t + dt / 1.6); const k = ease(flyTo.t);
    pos.lerpVectors(flyTo.p0, flyTo.p1, k);
    let dy = flyTo.y1 - flyTo.y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    yaw = flyTo.y0 + dy * k; pitch = flyTo.q0 + (flyTo.q1 - flyTo.q0) * k; if (flyTo.t >= 1) flyTo = null;
  } else {
    let mx = joy.x, mz = joy.y;
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 9 : 3.4) * (fly ? 2.2 * FLYSPD : 1);
    if (mx || mz) {
      if (fly) fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); else fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      rgt.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const step = new THREE.Vector3().addScaledVector(fwd, -mz * sp * dt).addScaledVector(rgt, mx * sp * dt);
      if (fly) { pos.add(step); pos.y = Math.max(0.5, pos.y); }
      else {
        if (walkable(pos.x + step.x, pos.z + step.z)) { pos.x += step.x; pos.z += step.z; } else if (walkable(pos.x + step.x, pos.z)) pos.x += step.x; else if (walkable(pos.x, pos.z + step.z)) pos.z += step.z;
        pos.y += (groundAt(pos.x) + 1.6 - pos.y) * Math.min(1, dt * 12);
      }
    }
  }
  camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0);
  renderer.render(scene, camera);
  frames.push(rawDt); if (frames.length > 300) frames.shift();
  if (!seg) newSeg('開始');
  if (rawDt < 1000) { seg.f.push(rawDt); seg.tris += renderer.info.render.triangles; seg.calls += renderer.info.render.calls; }
  statT += rawDt;
  if (showStats && statT > 500) { statT = 0; const s = frames.slice(-60); const a = s.reduce((x, y) => x + y, 0) / s.length; $('stats').textContent = `${(1000 / a).toFixed(0)} fps\n${(renderer.info.render.triangles / 1e6).toFixed(2)} M 面\n${renderer.info.render.calls} calls`; }
});
window.__app = { scene, camera, renderer, report, spots, setView(p, y, q) { flyTo = null; pos.set(...p); yaw = y; pitch = q; camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0); } };
