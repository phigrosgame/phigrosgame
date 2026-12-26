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
let seed = 7741;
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
const FOG = new THREE.Color(0xc9d4de);
scene.fog = new THREE.Fog(FOG, 50, 260);
scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';

// ---------- layout ----------
const LANE = 2.6;        // half street width
const L = 160;           // street length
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
const WALLS = [['yellow_plaster', 0xffffff], ['yellow_plaster', 0xffd9a8], ['red_plaster_weathered', 0xffffff], ['red_plaster_weathered', 0xffc8a8], ['blue_plaster_weathered', 0xe8f0e8], ['painted_plaster_wall', 0xfff1dc], ['painted_plaster_wall', 0xf6d2b0], ['white_stucco', 0xffe8c8]];
function initMats() {
  WALLS.forEach(([n, c], i) => { MAT['wall' + i] = pbr(n, c); });
  MAT.stone = pbr('white_sandstone_bricks', 0xe8dcc8);
  MAT.rubble = pbr('plaster_stone_wall_01', 0xe0d2bc);
  MAT.trim = pbr('white_stucco', 0xf4eee2);
  MAT.door = pbr('wood_shutter', 0x8a5a3a);
  MAT.shutterG = pbr('wood_shutter', 0x5f7f55);
  MAT.shutterB = pbr('wood_shutter', 0x5f748a);
  MAT.shutterBr = pbr('wood_shutter', 0x9a6a46);
  MAT.wood = pbr('wood_shutter', 0x6a4a32);
  MAT.roofbase = pbr('clay_roof_tiles', 0xc07a55);
  MAT.tile = new THREE.MeshStandardMaterial({ color: 0xb4603a, roughness: 0.7, normalMap: tex('clay_roof_tiles', 'nor'), roughnessMap: tex('clay_roof_tiles', 'rough') });
  MAT.lane = pbr('cobblestone_floor_01', 0xd0c4b4);
  MAT.slab = pbr('white_sandstone_bricks', 0xc9bba6);
  MAT.glass = new THREE.MeshStandardMaterial({ color: 0x1d2328, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.7 });
  MAT.dark = new THREE.MeshBasicMaterial({ color: 0x17120f });
  MAT.iron = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.55, metalness: 0.7 });
  MAT.wire = new THREE.MeshBasicMaterial({ color: 0x2a2622 });
  MAT.tileRidge = MAT.tile; MAT.metalgold = new THREE.MeshStandardMaterial({ color: 0x9a7b45, roughness: 0.4, metalness: 0.8 });
  MAT.bronze = new THREE.MeshStandardMaterial({ color: 0x6d5a3c, roughness: 0.35, metalness: 0.85 });
  MAT.water = new THREE.MeshStandardMaterial({ color: 0x3e5a60, roughness: 0.05, metalness: 0.3 });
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
function frameOf(S, d, nrm) { const m = new THREE.Matrix4().makeBasis(d, UP, nrm); m.setPosition(S); return m; }
const tmp = new THREE.Matrix4();
function B(H, key, x, y, z, sx, sy, sz, tile, rot) {
  const m = H.M.clone().multiply(tmp.makeTranslation(x, y, z));
  if (rot) m.multiply(new THREE.Matrix4().makeRotationFromEuler(rot));
  geo(key).box(m, sx, sy, sz, tile || 1);
}
const awnings = [], laundrySpots = [], lanternSpots = [], cafeSpots = [], potSpots = [];
const tileMatrices = [];
function slope(Hm, x0, x1, zTop, yTop, zBot, yBot, rafters) {
  const run = zBot - zTop, rise = yTop - yBot, len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
  const rot = new THREE.Matrix4().makeRotationX(ang);
  const mid = Hm.clone().multiply(tmp.makeTranslation((x0 + x1) / 2, (yTop + yBot) / 2, (zTop + zBot) / 2)).multiply(rot);
  geo('roofbase').box(mid, x1 - x0, 0.06, len, 0.8);
  const rows = Math.floor(len / 0.36);
  for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.24) for (let r = 0; r < rows; r++) { const t = (r + 0.5) / rows; { const mm = Hm.clone().multiply(tmp.makeTranslation(x + (r % 2) * 0.01, yTop - rise * t + 0.05, zTop + run * t)).multiply(rot); mm.eave = r >= rows - 2; tileMatrices.push(mm); } }
  if (rafters) for (let x = x0 + 0.2; x < x1; x += 0.55) { const m = Hm.clone().multiply(tmp.makeTranslation(x, yBot + 0.05, zBot - 0.35)).multiply(rot); geo('wood').box(m, 0.09, 0.12, 0.8, 0.5); }
}
function roof(H, w, yTop, deep, over) {
  const zR = -deep / 2, rise = deep / 2 * 0.42, yR = yTop + rise;
  slope(H.M, -0.05, w + 0.05, zR, yR, over, yTop - over * 0.42, true);
  const back = H.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 2 * zR)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  slope(back, -(w + 0.05), 0.05, zR, yR, over, yTop - over * 0.42, false);
  geo('tileRidge').box(H.M.clone().multiply(tmp.makeTranslation(w / 2, yR + 0.1, zR)), w + 0.1, 0.22, 0.3, 0.5);
}
function window1(H, mk, cx, y, ww, wh, shut, balcony) {
  // recess + glass + stone surround + sill + shutters (+ balcony)
  B(H, 'dark', cx, y, -0.22, ww, wh, 0.02);
  B(H, 'glass', cx, y, -0.16, ww - 0.04, wh - 0.04, 0.02);
  for (const s of [-1, 1]) B(H, 'wood', cx + s * (ww / 2 - 0.03), y, -0.12, 0.06, wh, 0.07, 0.5); // frame
  B(H, 'wood', cx, y, -0.12, 0.05, wh, 0.05, 0.5); B(H, 'wood', cx, y + wh * 0.18, -0.12, ww, 0.04, 0.05, 0.5);
  // surround
  B(H, 'trim', cx, y + wh / 2 + 0.1, 0.03, ww + 0.36, 0.2, 0.1, 0.6);
  B(H, 'trim', cx, y - wh / 2 - 0.05, 0.05, ww + 0.36, 0.1, 0.18, 0.6);
  for (const s of [-1, 1]) B(H, 'trim', cx + s * (ww / 2 + 0.09), y, 0.02, 0.18, wh, 0.08, 0.6);
  if (mk === 'pediment') B(H, 'trim', cx, y + wh / 2 + 0.3, 0.05, ww + 0.5, 0.12, 0.16, 0.6);
  // shutters, open against the wall
  if (shut) for (const s of [-1, 1]) {
    const ang = s * (Math.PI / 2 + rr(-0.15, 0.25));
    const m = H.M.clone().multiply(tmp.makeTranslation(cx + s * (ww / 2 + 0.2), y, 0.08)).multiply(new THREE.Matrix4().makeRotationY(ang)).multiply(new THREE.Matrix4().makeTranslation(s * 0, 0, s * ww / 4));
    geo(shut).box(m, 0.04, wh, ww / 2, 0.7);
    // louver slats
    for (let k = 0; k < 9; k++) { const mm = m.clone().multiply(tmp.makeTranslation(0.025, -wh / 2 + (k + 0.5) * wh / 9, 0)); geo(shut).box(mm, 0.02, 0.05, ww / 2 - 0.06, 0.5); }
  }
  if (balcony) {
    const bw = ww + 0.9;
    B(H, 'trim', cx, y - wh / 2 - 0.12, 0.38, bw, 0.12, 0.8, 0.7);
    B(H, 'iron', cx, y - wh / 2 + 0.85, 0.76, bw, 0.035, 0.035);
    for (let k = 0; k <= Math.round(bw / 0.12); k++) B(H, 'iron', cx - bw / 2 + k * bw / Math.round(bw / 0.12), y - wh / 2 + 0.42, 0.76, 0.018, 0.86, 0.018);
    for (const s of [-1, 1]) for (let k = 0; k <= 5; k++) B(H, 'iron', cx + s * bw / 2, y - wh / 2 + 0.42, 0.0 + k * 0.15, 0.018, 0.86, 0.018);
    for (const s of [-1, 1]) B(H, 'iron', cx + s * bw / 2, y - wh / 2 + 0.85, 0.38, 0.03, 0.03, 0.76);
    potSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(cx + rr(-bw / 3, bw / 3), y - wh / 2 - 0.06, 0.55)) });
  } else if (chance(0.4)) potSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(cx, y - wh / 2 - 0.0, 0.1)), box: true });
}
function wallHoles(H, key, w, y0, y1, holes, tile, z = -0.08, t = 0.24) {
  holes = holes.slice().sort((a, b) => a.x0 - b.x0);
  let x = 0;
  const seg = (xa, xb, ya, yb) => { if (xb - xa > 0.005 && yb - ya > 0.005) B(H, key, (xa + xb) / 2, (ya + yb) / 2, z, xb - xa, yb - ya, t, tile); };
  for (const h of holes) { seg(x, h.x0, y0, y1); seg(h.x0, h.x1, y0, h.yb); seg(h.x0, h.x1, h.yt, y1); x = h.x1; }
  seg(x, w, y0, y1);
}
function house(S, d, nrm, w, floors) {
  const H = { M: frameOf(S, d, nrm), w };
  const fh = 3.2, gh = 3.6, deep = 10;
  const wallKey = 'wall' + Math.floor(rnd() * WALLS.length);
  const top = gh + (floors - 1) * fh;
  const shut = pick(['shutterG', 'shutterG', 'shutterB', 'shutterBr']);
  // mass + facade plaster
  B(H, 'rubble', w / 2, top / 2, -deep / 2 - 0.25, w - 0.02, top, deep, 2.5);
  const stoneKind = chance(0.5) ? 'stone' : 'rubble';
  const gHoles = [], uHoles = {};
  B(H, 'trim', w / 2, gh + 0.06, 0.06, w, 0.14, 0.22, 0.6);       // string course
  // corner quoins
  for (const qx of [0.18, w - 0.18]) for (let y = gh; y < top - 0.2; y += 0.45) B(H, 'stone', qx, y + 0.18, 0.04, (Math.floor(y / 0.45) % 2 ? 0.36 : 0.5), 0.36, 0.08, 0.6);
  // ground floor openings
  const nb = Math.max(1, Math.round(w / 2.8)); const bay = w / nb;
  const doorAt = Math.floor(rnd() * nb);
  for (let i = 0; i < nb; i++) {
    const cx = (i + 0.5) * bay;
    if (i === doorAt) {
      const dw = 1.3, dh = 2.6; gHoles.push({ x0: cx - dw / 2, x1: cx + dw / 2, yb: -1, yt: dh });
      B(H, 'dark', cx, dh / 2, -0.25, dw, dh, 0.02);
      for (const s of [-1, 1]) B(H, 'door', cx + s * dw / 4, dh / 2, -0.18, dw / 2 - 0.02, dh, 0.06, 0.9);
      B(H, 'metalgold', cx + 0.12, 1.1, -0.13, 0.04, 0.12, 0.04);
      for (const s of [-1, 1]) B(H, 'trim', cx + s * (dw / 2 + 0.12), dh / 2, 0.06, 0.24, dh, 0.14, 0.6);
      B(H, 'trim', cx, dh + 0.15, 0.06, dw + 0.48, 0.3, 0.16, 0.6);
      B(H, 'trim', cx, dh + 0.18, 0.12, 0.24, 0.36, 0.1, 0.6); // keystone
      if (chance(0.6)) lanternSpots.push(H.M.clone().multiply(tmp.makeTranslation(cx + dw / 2 + 0.55, dh + 0.5, 0.25)));
    } else {
      // shop window with awning
      const sw = bay - 0.7, sh = 2.4; gHoles.push({ x0: cx - sw / 2, x1: cx + sw / 2, yb: 0.35, yt: 0.35 + sh });
      B(H, 'dark', cx, 0.35 + sh / 2, -0.25, sw, sh, 0.02);
      B(H, 'glass', cx, 0.35 + sh / 2, -0.2, sw, sh, 0.02);
      for (let k = 0; k <= 3; k++) B(H, 'wood', cx - sw / 2 + k * sw / 3, 0.35 + sh / 2, -0.15, 0.06, sh, 0.06, 0.5);
      B(H, 'wood', cx, 0.35 + sh, -0.15, sw + 0.1, 0.1, 0.1, 0.5); B(H, 'wood', cx, 0.38, -0.12, sw + 0.1, 0.12, 0.14, 0.5);
      if (chance(0.65)) { awnings.push({ M: H.M.clone().multiply(tmp.makeTranslation(cx, 0.35 + sh + 0.3, 0.1)), w: sw + 0.4 }); cafeSpots.push(H.M.clone().multiply(tmp.makeTranslation(cx, 0, 1.0))); }
    }
  }
  // upper floors
  const nw = Math.max(1, Math.round(w / 2.3));
  const balconyFloor = 1 + Math.floor(rnd() * (floors - 1));
  for (let f = 1; f < floors; f++) {
    const y = gh + (f - 1) * fh + fh * 0.5;
    for (let k = 0; k < nw; k++) {
      const cx = (k + 0.5) * w / nw;
      const bal = f === balconyFloor && chance(0.55);
      const wy = y + (bal ? 0.2 : 0), wh = bal ? 2.1 : 1.55;
      (uHoles[f] = uHoles[f] || []).push({ x0: cx - 0.5, x1: cx + 0.5, yb: wy - wh / 2, yt: wy + wh / 2 });
      window1(H, f === 1 && chance(0.4) ? 'pediment' : '', cx, wy, 1.0, wh, chance(0.85) ? shut : null, bal);
      if (f === floors - 1 && k === 0) laundrySpots.push(H.M.clone().multiply(tmp.makeTranslation(cx + 0.9, y + 0.7, 0.1)));
    }
  }
  // facade walls around the openings
  wallHoles(H, stoneKind, w, 0, gh, gHoles, 1.6);
  for (let f = 1; f < floors; f++) wallHoles(H, wallKey, w, gh + (f - 1) * fh, gh + f * fh, uHoles[f] || [], 2.2, -0.1, 0.2);
  // cornice + eaves + roof
  B(H, 'trim', w / 2, top + 0.1, 0.12, w, 0.2, 0.34, 0.6);
  B(H, 'trim', w / 2, top - 0.08, 0.05, w, 0.16, 0.2, 0.6);
  roof(H, w, top + 0.2, deep, 0.75);
  return H;
}
// ---------- bell tower (campanile) ----------
function campanile(P) {
  const H = { M: P, w: 0 };
  const s = 6.2, h = 30;
  B(H, 'stone', 0, h / 2, 0, s, h, s, 1.4);
  for (let y = 4; y < h; y += 6.5) B(H, 'trim', 0, y, 0, s + 0.3, 0.3, s + 0.3, 0.6);
  // belfry with arched openings (dark recess + columns)
  const by = h + 3;
  B(H, 'stone', 0, by - 0.1, 0, s + 0.4, 0.4, s + 0.4, 1);
  for (let q = 0; q < 4; q++) {
    const R = P.clone().multiply(new THREE.Matrix4().makeRotationY(q * Math.PI / 2));
    const HH = { M: R };
    for (const ox of [-1.4, 1.4]) { B(HH, 'dark', ox, by + 1.8, s / 2 - 0.4, 1.6, 3.4, 0.1); }
    for (const ox of [-2.8, 0, 2.8]) B(HH, 'stone', ox, by + 1.8, s / 2 - 0.25, 0.5, 3.6, 0.5, 1);
    B(HH, 'stone', 0, by + 3.9, s / 2 - 0.25, s, 0.8, 0.5, 1);
    B(HH, 'bronze', 0, by + 1.6, 0.6, 1.0, 1.2, 1.0, 0.5);
  }
  B(H, 'trim', 0, by + 4.5, 0, s + 0.6, 0.4, s + 0.6, 0.6);
  // pyramid roof with tiles on 4 faces
  for (let q = 0; q < 4; q++) {
    const R = P.clone().multiply(new THREE.Matrix4().makeRotationY(q * Math.PI / 2)).multiply(tmp.makeTranslation(-s / 2 - 0.3, 0, 0));
    slope(R, 0.6, s, -0.1, by + 7.4, s / 2 + 0.3, by + 4.7, false);
  }
  B(H, 'metalgold', 0, by + 8.4, 0, 0.12, 2.2, 0.12, 0.5);
  B(H, 'metalgold', 0, by + 8.9, 0, 0.9, 0.1, 0.1, 0.5);
}
function fountain(P) {
  const H = { M: P };
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.7, 40, 1, true), MAT.stone); ring.applyMatrix4(P.clone().multiply(tmp.makeTranslation(0, 0.35, 0))); scene.add(ring);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.18, 10, 48), MAT.trim); rim.applyMatrix4(P.clone().multiply(tmp.makeTranslation(0, 0.72, 0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); scene.add(rim);
  const water = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40), MAT.water); water.applyMatrix4(P.clone().multiply(tmp.makeTranslation(0, 0.55, 0)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); scene.add(water);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 20), MAT.stone); col.applyMatrix4(P.clone().multiply(tmp.makeTranslation(0, 1.1, 0))); scene.add(col);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.4, 0.45, 32), MAT.trim); bowl.applyMatrix4(P.clone().multiply(tmp.makeTranslation(0, 2.3, 0))); scene.add(bowl);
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
const EXPECT = { gallinera_chair: 0.9, gallinera_table: 0.75, Lantern_01: 0.6, wine_barrel_01: 0.95, planter_box_02: 0.35, antique_ceramic_vase_01: 0.5, brass_pot_01: 0.4, concrete_cat_statue: 0.45,  potted_plant_01: 1.1, potted_plant_02: 0.8, potted_plant_04: 0.5, ceramic_pot: 0.4, ceramic_vase_01: 0.35, ceramic_vase_03: 0.45, wooden_bucket_01: 0.35, wooden_bucket_02: 0.4, wooden_barrels_01: 1.1, wooden_broom: 1.3, folding_wooden_stool: 0.45, wooden_stool_01: 0.45, plastic_crate_01: 0.3, planter_box_01: 0.5, watering_can_metal_01: 0.35, korean_public_payphone_01: 2.1, wooden_crate_01: 0.45 };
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
const PZ = 18, PX0 = L, PX1 = L + 40; // piazza
function row(S, d, nrm, len, fl) {
  let m = 0;
  while (m < len - 0.5) { const w = Math.min(len - m, rr(5.2, 8.8)); const S2 = S.clone().addScaledVector(d, m); houses.push(house(S2, d.clone(), nrm.clone(), w, fl ? fl() : 3 + Math.floor(rnd() * 2))); m += w; }
}
function buildLane() {
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  row(new THREE.Vector3(-8, 0, -LANE), X, Z, L + 8);
  row(new THREE.Vector3(L, 0, LANE), X.clone().negate(), Z.clone().negate(), L + 8);
  // piazza: side rows and the far row
  row(new THREE.Vector3(PX0, 0, -PZ), X, Z, PX1 - PX0, () => 4);
  row(new THREE.Vector3(PX1, 0, PZ), X.clone().negate(), Z.clone().negate(), PX1 - PX0, () => 4);
  row(new THREE.Vector3(PX1, 0, -PZ), Z, X.clone().negate(), 2 * PZ, () => 4);
  // piazza corners: short facades closing the gaps between lane and piazza
  row(new THREE.Vector3(PX0, 0, -LANE), Z.clone().negate(), X, PZ - LANE, () => 4);
  row(new THREE.Vector3(PX0, 0, PZ), Z.clone().negate(), X, PZ - LANE, () => 4);
  // closing behind the start
  row(new THREE.Vector3(-8, 0, LANE + 2), Z.clone().negate(), X, 2 * LANE + 4, () => 4);
  // ground
  geo('lane').box(new THREE.Matrix4().makeTranslation(L / 2 - 4, -0.05, 0), L + 10, 0.1, 2 * LANE, 1.8);
  geo('slab').box(new THREE.Matrix4().makeTranslation(L / 2 - 4, -0.04, 0), L + 10, 0.1, 0.5, 1);
  geo('lane').box(new THREE.Matrix4().makeTranslation((PX0 + PX1) / 2, -0.05, 0), PX1 - PX0, 0.1, 2 * PZ, 1.8);
  geo('rubble').box(new THREE.Matrix4().makeTranslation(L / 2, -0.12, 0), L + 260, 0.1, 260, 3);
  // background roofs around (town)
  for (const side of [1, -1]) for (let r = 1; r <= 2; r++) {
    let x = -12 + rr(0, 3);
    while (x < L + 50) {
      const w = rr(6, 10), tp = rr(9, 13), z0 = side > 0 ? -LANE - r * 11 - (x > PX0 - 4 ? PZ : 0) : LANE + r * 11 + (x > PX0 - 4 ? PZ : 0);
      const H = { M: frameOf(new THREE.Vector3(side > 0 ? x : x + w, 0, z0), new THREE.Vector3(side, 0, 0), new THREE.Vector3(0, 0, side)), w };
      B(H, 'wall' + Math.floor(rnd() * WALLS.length), w / 2, tp / 2, -5.2, w - 0.02, tp, 10, 2.5);
      roof(H, w, tp, 10, 0.5);
      x += w;
    }
  }
  campanile(new THREE.Matrix4().makeTranslation(PX1 - 8, 0, -PZ + 5));
  fountain(new THREE.Matrix4().makeTranslation(PX0 + 16, 0, 3));
  // laundry lines across the street
  for (const M of laundrySpots) {
    const a = new THREE.Vector3().setFromMatrixPosition(M);
    if (Math.abs(a.z) > LANE + 0.5 || !chance(0.7)) continue;
    const b = new THREE.Vector3(a.x + rr(-2, 2), a.y + rr(-0.6, 0.3), -Math.sign(a.z) * (LANE + 0.05));
    wire(a, b, 0.25);
    const n = 3 + Math.floor(rnd() * 5);
    for (let k = 1; k <= n; k++) { const t = k / (n + 1); const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= 0.25 * 4 * t * (1 - t); clothes.push({ p, dir: new THREE.Vector3().subVectors(b, a).normalize() }); }
  }
}
const clothes = [];
function buildMaterialsMeshes() {
  setRegion([[-6, L + 1, -(LANE - 0.4), LANE - 0.4], [PX0, PX1 - 1, -(PZ - 1), PZ - 1]]);
  for (const k in G) G[k].mesh(MAT[k] || MAT.trim);
  // terracotta coppi (instanced, chunked)
  const tg = new THREE.CylinderGeometry(0.085, 0.07, 0.4, 10, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);
  const buckets = new Map(); const v = new THREE.Vector3();
  (TILES_SHOWN = tilesKeep(tileMatrices), TILE_KEPT = TILES_SHOWN.length, TILES_SHOWN).forEach(m => { v.setFromMatrixPosition(m); const k = Math.floor(v.x / 30) + ':' + Math.floor(v.z / 22); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(m); });
  for (const list of buckets.values()) { const im = new THREE.InstancedMesh(tg, MAT.tile, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); scene.add(im); }
  totalInstances += TILE_KEPT;
  // awnings: striped cloth sloping out
  const cols = [['#2f6b4f', '#efe6d2'], ['#8c2f2a', '#efe6d2'], ['#2b4b7a', '#f0e8d8'], ['#b9772d', '#f1e8d2']];
  for (const a of awnings) {
    const [c1, c2] = pick(cols); const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * 32, 0, 32, 64); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95, side: THREE.DoubleSide });
    const geo2 = new THREE.PlaneGeometry(a.w, 1.3, 8, 4); const pa = geo2.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getY(i) * 2.5 + 1) * 0.03);
    geo2.computeVertexNormals();
    const m = new THREE.Mesh(geo2, mat); m.applyMatrix4(a.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.35, 0.55)).multiply(new THREE.Matrix4().makeRotationX(-1.0))); scene.add(m);
    const val = new THREE.Mesh(new THREE.PlaneGeometry(a.w, 0.25), mat); val.applyMatrix4(a.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.85, 1.12))); scene.add(val);
  }
  // clothes on the lines
  const ccols = [0xf2efe8, 0x7aa0c8, 0xd96a5a, 0xe8c85a, 0x5a8a6a, 0xf0b8c8, 0x404858];
  for (const c of clothes) {
    const w = rr(0.35, 0.7), h = rr(0.45, 0.85);
    const g = new THREE.PlaneGeometry(w, h, 3, 3); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 7 + pa.getY(i) * 3) * 0.03); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: pick(ccols), roughness: 1, side: THREE.DoubleSide }));
    m.position.copy(c.p).add(new THREE.Vector3(0, -h / 2, 0)); m.lookAt(m.position.clone().add(new THREE.Vector3(c.dir.z, 0, -c.dir.x))); scene.add(m);
  }
}
function buildProps() {
  const F = n => './props/' + n + '.glb';
  for (const M of cafeSpots) {
    const p = new THREE.Vector3().setFromMatrixPosition(M);
    if (Math.abs(p.z) < LANE + 1 && Math.abs(p.z) > LANE - 1.4) { /* street side ok */ }
    placeProp(F('gallinera_table'), null, p, rr(0, 6));
    for (let k = 0; k < 2 + Math.floor(rnd() * 2); k++) { const a = k * 2.2 + rr(-0.3, 0.3); placeProp(F('gallinera_chair'), null, p.clone().add(new THREE.Vector3(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62)), -a - Math.PI / 2); }
  }
  for (const s of potSpots) {
    const p = new THREE.Vector3().setFromMatrixPosition(s.M);
    if (s.box) placeProp(F('planter_box_02'), null, p, Math.atan2(s.M.elements[8], s.M.elements[10]));
    else placeProp(F(pick(['potted_plant_04', 'potted_plant_02', 'brass_pot_01', 'antique_ceramic_vase_01'])), null, p, rr(0, 6));
  }
  for (const M of lanternSpots) { const p = new THREE.Vector3().setFromMatrixPosition(M); placeProp(F('Lantern_01'), null, p, Math.atan2(M.elements[8], M.elements[10])); }
  for (let x = 1; x < L; x += 3.1) for (const s of [1, -1]) {
    if (!chance(0.18)) continue;
    const p = new THREE.Vector3(x + rr(-0.5, 0.5), 0, -s * (LANE - 0.4)); const t = rnd();
    if (t < 0.35) placeProp(F(pick(['potted_plant_01', 'potted_plant_02', 'ceramic_vase_03'])), null, p, rr(0, 6));
    else if (t < 0.55) placeProp(F('wine_barrel_01'), null, p, rr(0, 6));
    else if (t < 0.7) placeProp(F('planter_box_01'), null, p, s > 0 ? 0 : Math.PI);
    else if (t < 0.85) placeProp(F('wooden_crate_01'), null, p, rr(0, 6));
  }
  placeProp(F('concrete_cat_statue'), null, new THREE.Vector3(PX0 + 16, 0.72, 6.3), 2.5);
  for (let k = 0; k < 6; k++) { const p = new THREE.Vector3(PX0 + rr(4, 30), 0, rr(-14, 14)); if (p.distanceTo(new THREE.Vector3(PX0 + 16, 0, 3)) < 5) continue; placeProp(F('gallinera_table'), null, p, rr(0, 6)); for (let c = 0; c < 3; c++) { const a = c * 2.1; placeProp(F('gallinera_chair'), null, p.clone().add(new THREE.Vector3(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62)), -a - Math.PI / 2); } }
  buildInstances();
}

// ---------- environment ----------
const pmrem = new THREE.PMREMGenerator(renderer);
function loadHDR(p) { return new Promise((res, rej) => new RGBELoader().load(p, res, undefined, rej)); }

// ---------- controls ----------
const pos = new THREE.Vector3(-4, 1.65, 0.3);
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
function walkable(x, z) { return (x > -6 && x < L + 1 && Math.abs(z) < LANE - 0.4) || (x >= PX0 && x < PX1 - 1 && Math.abs(z) < PZ - 1); }
function groundAt(x) { return 0; }

// ---------- spots ----------
const spots = [
  { n: '街口', p: [-4, 1.65, 0.3], yaw: -Math.PI / 2, pitch: 0.1 },
  { n: '咖啡座', p: [24, 1.5, 1.2], yaw: -Math.PI / 2 + 0.7, pitch: -0.05 },
  { n: '抬頭看陽台', p: [46, 1.6, -1.2], yaw: -0.5, pitch: 0.8 },
  { n: '曬衣繩', p: [70, 1.6, 0], yaw: -Math.PI / 2 - 0.1, pitch: 0.55 },
  { n: '街道中段', p: [L / 2, 1.65, 0], yaw: -Math.PI / 2, pitch: 0.05 },
  { n: '廣場和鐘樓', p: [L + 2, 1.7, 8], yaw: -1.0, pitch: 0.3 },
  { n: '屋頂高度', p: [40, 14, 0], yaw: -Math.PI / 2, pitch: -0.12, fly: true },
  { n: '高處俯瞰', p: [-20, 40, 0], yaw: -Math.PI / 2, pitch: -0.55, fly: true },
];
let flyTo = null;
for (const s of spots) {
  const b = document.createElement('button'); b.textContent = s.n;
  b.onclick = () => { if (s.fly !== fly) toggleFly(); flyTo = { t: 0, p0: pos.clone(), p1: new THREE.Vector3(...s.p), y0: yaw, y1: s.yaw, q0: pitch, q1: s.pitch }; newSeg('景點 ' + s.n); hideHint(); };
  $('spots').appendChild(b);
}
function toggleFly() { fly = !fly; $('bFly').textContent = fly ? '飛行' : '走路'; $('bFly').classList.toggle('on', fly); if (!fly) { if (!walkable(pos.x, pos.z)) pos.set(-4, 1.65, 0.3); pos.y = groundAt(pos.x) + 1.6; } }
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
const credits = `房子是照托斯卡尼老城的做法一棟棟蓋出來的：灰泥外牆、砂岩一樓、石雕窗框、可以看到一片片葉片的木百葉窗、鍛鐵陽台、條紋遮陽棚、屋頂一片片立體的陶土筒瓦、跨街的曬衣繩，盡頭是廣場、噴泉和鐘樓。表面全部是 Poly Haven 的真實照片材質（CC0），沒有光線追蹤。

照片材質：Yellow Plaster、Red Plaster Weathered、Blue Plaster Weathered、Painted Plaster Wall、White Stucco、Wood Shutter、Clay Roof Tiles、White Sandstone Bricks、Plaster Stone Wall 01、Cobblestone Floor 01
照片掃描小物（Poly Haven，CC0）：Gallinera Chair、Gallinera Table、Lantern 01、Wine Barrel 01、Planter Box 01、02、Antique Ceramic Vase 01、Brass Pot 01、Concrete Cat Statue、Potted Plant 01、02、04、Wooden Crate 01、Ceramic Vase 03
天空：Kloofendal 43d Clear（Pure Sky）`;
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
  return `托斯卡尼石板街 v1 實測
GPU：${gpu}
畫面：${innerWidth}x${innerHeight} DPR ${NATIVE.toFixed(2)}，現在渲染 ${resLevels[resIdx].toFixed(2)}x
場景：街長 ${L} 公尺加一座廣場，${houses.length} 棟房子，${TILE_KEPT.toLocaleString()} / ${tileMatrices.length.toLocaleString()} 片陶土瓦，${totalInstances.toLocaleString()} 個重複物件，總共 ${(totalTris / 1e6).toFixed(1)}M 面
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
const propFiles = ['gallinera_chair', 'gallinera_table', 'Lantern_01', 'wine_barrel_01', 'planter_box_02', 'antique_ceramic_vase_01', 'brass_pot_01', 'concrete_cat_statue', 'potted_plant_01', 'potted_plant_02', 'potted_plant_04', 'planter_box_01', 'wooden_crate_01', 'ceramic_vase_03'];
(async () => {
  try {
    const envP = Promise.all([loadHDR('./env/kloofendal_43d_clear_1k.hdr'), loadHDR('./env/kloofendal_43d_clear_puresky_2k.hdr')]);
    $('lt').textContent = '蓋房子中…';
    await new Promise(r => setTimeout(r, 30));
    initMats();
    await loadVis();
    buildLane();
    buildMaterialsMeshes();
    if (BAKEVIS) { bakeVis(WALK_BOXES); return; }
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; scene.background = new THREE.Color(0xb9c8d6);
    envP.then(([envT, skyT]) => {
      envT.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pmrem.fromEquirectangular(envT).texture; scene.environmentIntensity = 1.0; envT.dispose();
      skyT.mapping = THREE.EquirectangularReflectionMapping; scene.background = skyT; scene.backgroundIntensity = 1.0;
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
