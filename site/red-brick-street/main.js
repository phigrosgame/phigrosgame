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

// ---------- seeded random ----------
let seed = 20261225;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const pick = a => a[Math.floor(rnd() * a.length)];
const chance = p => rnd() < p;

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(resLevels[resIdx]);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xbfcad6);
scene.fog = new THREE.Fog(FOG, 60, 210);
scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 400);
camera.rotation.order = 'YXZ';

// ---------- layout constants ----------
const MOD = 3;               // facade module width (m)
const FLOOR = 3;             // floor height (m)
const ROAD = 4.6;            // half road width
const WALK = 8;              // building line (half street width)
const CURB_H = 0.15;
const BLOCK_MODS = 18;       // modules per block
const BLOCK_LEN = BLOCK_MODS * MOD;
const CROSS = 14;            // cross street width
const NBLOCK = 4;
const L = NBLOCK * BLOCK_LEN + (NBLOCK - 1) * CROSS;
const SIDE_DEPTH = 5;        // modules of side facade along cross streets
const CROSS_END = WALK + SIDE_DEPTH * MOD + 12;
const blockStart = b => b * (BLOCK_LEN + CROSS);

// ---------- loading ----------
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const LIB = {}, META = {};
const SIZES = {};
const prog = {};
function setProgress() {
  let l = 0, t = 0; for (const k in prog) { l += prog[k][0]; t += prog[k][1]; }
  if ($('bar')) { $('bar').firstChild.style.width = (t ? l / t * 100 : 0).toFixed(1) + '%'; $('lt').textContent = '載入中… ' + (l / 1048576).toFixed(1) + ' / ' + (t / 1048576).toFixed(1) + ' MB'; }
}
function track(key, total) { prog[key] = [0, total || 1]; }
async function loadKit(path) {
  const meta = await (await fetch(path.replace('.glb', '.json'))).json();
  const g = await new Promise((res, rej) => loader.load(path, res, e => { if (prog[path]) { prog[path][0] = Math.min(e.loaded, prog[path][1]); setProgress(); } }, rej));
  if (prog[path]) prog[path][0] = prog[path][1];
  g.scene.updateMatrixWorld(true);
  const lib = {};
  for (const c of g.scene.children) {
    const parts = [];
    c.traverse(m => { if (m.isMesh) parts.push({ geom: m.geometry, mat: m.material, local: m.matrixWorld.clone() }); });
    lib[c.name] = parts;
  }
  LIB[path] = lib; META[path] = meta;
  g.scene.traverse(m => { if (m.isMesh && /glass/i.test(m.material.name)) { const mt = m.material; mt.transparent = true; mt.opacity = Math.min(mt.opacity, 0.42); mt.depthWrite = false; if (mt.map) mt.alphaMap = null; mt.alphaTest = 0; mt.envMapIntensity = 1.4; mt.roughness = Math.min(mt.roughness, 0.08); mt.metalness = 0; } });
  return lib;
}
const metaCache = new Map();
function metaM(file, name) {
  const k = file + '|' + name; let m = metaCache.get(k);
  if (!m) { const d = META[file][name]; m = new THREE.Matrix4().compose(new THREE.Vector3(...d.t), new THREE.Quaternion(...d.r), new THREE.Vector3(...d.s)); metaCache.set(k, m); }
  return m;
}

// ---------- batching (one draw call per material, per-instance culling) ----------
const normCache = new Map();
function normGeom(g, withColor) {
  const key = g.uuid + (withColor ? 'c' : '');
  if (normCache.has(key)) return normCache.get(key);
  const n = new THREE.BufferGeometry();
  const pos = g.attributes.position, cnt = pos.count;
  const f3 = (a) => { const out = new Float32Array(cnt * 3); for (let i = 0; i < cnt; i++) { out[i * 3] = a.getX(i); out[i * 3 + 1] = a.getY(i); out[i * 3 + 2] = a.getZ(i); } return out; };
  n.setAttribute('position', new THREE.BufferAttribute(f3(pos), 3));
  if (g.attributes.normal) n.setAttribute('normal', new THREE.BufferAttribute(f3(g.attributes.normal), 3));
  const uv = new Float32Array(cnt * 2);
  if (g.attributes.uv) { const a = g.attributes.uv; for (let i = 0; i < cnt; i++) { uv[i * 2] = a.getX(i); uv[i * 2 + 1] = a.getY(i); } }
  n.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (withColor) {
    const c = new Float32Array(cnt * 3).fill(1);
    if (g.attributes.color) { const a = g.attributes.color; for (let i = 0; i < cnt; i++) { c[i * 3] = a.getX(i); c[i * 3 + 1] = a.getY(i); c[i * 3 + 2] = a.getZ(i); } }
    n.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  let idx;
  if (g.index) { idx = new Uint32Array(g.index.count); for (let i = 0; i < idx.length; i++) idx[i] = g.index.getX(i); }
  else { idx = new Uint32Array(cnt); for (let i = 0; i < cnt; i++) idx[i] = i; }
  n.setIndex(new THREE.BufferAttribute(idx, 1));
  if (!g.attributes.normal) n.computeVertexNormals();
  n.computeBoundingBox(); n.computeBoundingSphere();
  normCache.set(key, n);
  return n;
}
const lodEntries = [];   // {bm, id, x, z, r2}
const allBatches = [];
let totalInstances = 0, totalTrisPlaced = 0;
class Batcher {
  constructor(name) { this.name = name; this.items = []; }
  add(geom, mat, matrix, lod) { this.items.push({ geom, mat, matrix, lod }); }
  build() {
    const byMat = new Map();
    for (const it of this.items) { if (!byMat.has(it.mat)) byMat.set(it.mat, []); byMat.get(it.mat).push(it); }
    for (const [mat, list] of byMat) {
      const withColor = !!mat.vertexColors;
      const geoms = new Map();
      let nv = 0, ni = 0;
      for (const it of list) if (!geoms.has(it.geom)) { const g = normGeom(it.geom, withColor); geoms.set(it.geom, { g, id: -1 }); nv += g.attributes.position.count; ni += g.index.count; }
      const bm = new THREE.BatchedMesh(list.length, nv, ni, mat);
      bm.name = this.name + ':' + (mat.name || 'm');
      for (const v of geoms.values()) v.id = bm.addGeometry(v.g);
      const p = new THREE.Vector3();
      for (const it of list) {
        const ge = geoms.get(it.geom);
        const id = bm.addInstance(ge.id);
        bm.setMatrixAt(id, it.matrix);
        totalTrisPlaced += ge.g.index.count / 3;
        if (it.lod) { p.setFromMatrixPosition(it.matrix); lodEntries.push({ bm, id, x: p.x, z: p.z, r2: it.lod * it.lod, vis: true }); }
      }
      totalInstances += list.length;
      bm.frustumCulled = false;
      scene.add(bm); allBatches.push(bm);
    }
    this.items.length = 0;
  }
}
const tmpM = new THREE.Matrix4(), tmpM2 = new THREE.Matrix4();
function put(B, file, name, P, ref, lod) {
  const parts = LIB[file] && LIB[file][name];
  if (!parts) return false;
  let base = P;
  if (ref && ref !== name) { base = P.clone().multiply(tmpM2.copy(metaM(file, ref)).invert()).multiply(metaM(file, name)); }
  for (const pt of parts) B.add(pt.geom, pt.mat, base.clone().multiply(pt.local), lod);
  return true;
}
function putGroup(B, file, names, refName, P, lod, center) {
  // place a group of nodes keeping their original relative layout; ref node origin -> P
  const inv = new THREE.Matrix4().copy(metaM(file, refName)).invert();
  if (center) inv.premultiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z));
  for (const nm of names) {
    const parts = LIB[file][nm]; if (!parts) continue;
    const m = P.clone().multiply(inv).multiply(metaM(file, nm));
    for (const pt of parts) B.add(pt.geom, pt.mat, m.clone().multiply(pt.local), lod);
  }
}

// ---------- basis helpers ----------
const UP = new THREE.Vector3(0, 1, 0);
function frame(pos, n) { // local +z faces n, local +x = up x n
  const r = new THREE.Vector3().crossVectors(UP, n).normalize();
  const m = new THREE.Matrix4().makeBasis(r, UP, n.clone().normalize());
  m.setPosition(pos); return m;
}

// ---------- facade kits ----------
const APT = './kit/modular_urban_apartments_facade.glb';
const FAC = './kit/modular_factory_facade.glb';
function analyseKit(file) {
  const meta = META[file], lib = LIB[file];
  const near = (a, b) => Math.abs(a - b) < 0.05;
  const rows = {};
  const inserts = {}, dado = {};
  const width = {};
  for (const [n, v] of Object.entries(meta)) {
    if (!n.startsWith('wall_') || /angled|corner|pier/.test(n)) continue;
    const y = Math.round(v.t[1]);
    (rows[y] = rows[y] || []).push(n);
    const b = new THREE.Box3();
    for (const pt of lib[n] || []) { pt.geom.computeBoundingBox(); b.union(pt.geom.boundingBox.clone().applyMatrix4(pt.local)); }
    width[n] = Math.max(1, Math.round((b.max.x - b.min.x) / MOD));
    inserts[n] = Object.entries(meta).filter(([m, w]) => m !== n && !m.startsWith('wall_') && !/^(dado|base|cornice|crown)/.test(m) && near(w.t[0], v.t[0]) && near(w.t[1], v.t[1]) && near(w.t[2], v.t[2])).map(([m]) => m);
    const d = Object.entries(meta).find(([m, w]) => m.startsWith('dado_') && !/angled|corner|pier|end/.test(m) && near(w.t[0], v.t[0]) && near(w.t[2], v.t[2]));
    dado[n] = d ? d[0] : null;
  }
  const typeKey = n => n.replace(/_0*\d+$/, '');
  const rowYs = Object.keys(rows).map(Number).sort((a, b) => a - b);
  const upper = rowYs.filter(y => y > 0).map(y => rows[y].filter(n => width[n] === 1 && (inserts[n].length > 0 || /standard/.test(n)))).filter(r => r.filter(n => inserts[n].length).length >= 3);
  const ground = (rows[0] || []).filter(n => inserts[n].length > 0 || /standard/.test(n));
  const find = (prefix) => Object.keys(meta).find(n => n.startsWith(prefix));
  return {
    file, rows, upper, ground, inserts, dado, width, typeKey,
    dadoStd: find('dado_standard_standard'),
    cornices: Object.keys(meta).filter(n => /^cornice\d*_standard_standard/.test(n)),
    crown: find('crown_standard_standard'),
    pier: find('wall_pier_standard'), pierCorner: find('wall_pier_corner_01'),
    dadoPier: find('dado_pier_pedestal'), crownPier: find('crown_pier_pedestal'), cornicePier: Object.keys(meta).find(n => /^cornice\d*_pier_standard/.test(n)),
    std: 'wall_standard_standard_01',
  };
}

// ---------- city plan (decided up front, built as kits stream in) ----------
const buildings = []; // {kit, S, d, n, nmods, floors, style, cols, ground[]}
function planBlockSide(xs, side) {
  let m = 0;
  while (m < BLOCK_MODS) {
    let w = Math.min(BLOCK_MODS - m, 3 + Math.floor(rnd() * 4));
    if (BLOCK_MODS - m - w > 0 && BLOCK_MODS - m - w < 3) w = BLOCK_MODS - m;
    const kit = chance(0.32) ? FAC : APT;
    const floors = kit === FAC ? 3 + Math.floor(rnd() * 4) : 3 + Math.floor(rnd() * 3);
    const x0 = xs + m * MOD;
    if (side > 0) buildings.push({ kit, S: new THREE.Vector3(x0, 0, -WALK), d: new THREE.Vector3(1, 0, 0), nrm: new THREE.Vector3(0, 0, 1), n: w, floors });
    else buildings.push({ kit, S: new THREE.Vector3(x0 + w * MOD, 0, WALK), d: new THREE.Vector3(-1, 0, 0), nrm: new THREE.Vector3(0, 0, -1), n: w, floors });
    m += w;
  }
}
for (let b = 0; b < NBLOCK; b++) { planBlockSide(blockStart(b), 1); planBlockSide(blockStart(b), -1); }
// side facades along cross streets + street ends
for (let b = 0; b < NBLOCK; b++) {
  const xs = blockStart(b), xe = xs + BLOCK_LEN;
  for (const sz of [1, -1]) { // sz=1 -> north side (z<0)
    const zIn = -sz * WALK, dz = -sz; // going away from street
    if (b > 0) buildings.push({ kit: chance(0.5) ? FAC : APT, S: new THREE.Vector3(xs, 0, zIn + dz * SIDE_DEPTH * MOD), d: new THREE.Vector3(0, 0, -dz), nrm: new THREE.Vector3(-1, 0, 0), n: SIDE_DEPTH, floors: 3 + Math.floor(rnd() * 3), side: true });
    if (b < NBLOCK - 1) buildings.push({ kit: chance(0.5) ? FAC : APT, S: new THREE.Vector3(xe, 0, zIn), d: new THREE.Vector3(0, 0, dz), nrm: new THREE.Vector3(1, 0, 0), n: SIDE_DEPTH, floors: 3 + Math.floor(rnd() * 3), side: true });
  }
}
// fix orientation of side facades: d must equal up x nrm
for (const bd of buildings) { const r = new THREE.Vector3().crossVectors(UP, bd.nrm); if (r.dot(bd.d) < 0) { bd.S.addScaledVector(bd.d, bd.n * MOD); bd.d.negate(); } }
// closing facades: both street ends, and far ends of cross streets
function closing(S, d, nrm, mods) { let m = 0; while (m < mods) { const w = Math.min(mods - m, 4 + Math.floor(rnd() * 3)); buildings.push({ kit: chance(0.5) ? FAC : APT, S: S.clone().addScaledVector(d, m * MOD), d: d.clone(), nrm: nrm.clone(), n: w, floors: 4 + Math.floor(rnd() * 3), far: true }); m += w; } }
{
  const span = Math.ceil((2 * WALK + 12) / MOD);
  closing(new THREE.Vector3(-16, 0, span * MOD / 2), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), span);
  closing(new THREE.Vector3(L + 16, 0, -span * MOD / 2), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), span);
  for (let b = 0; b < NBLOCK - 1; b++) {
    const xc = blockStart(b) + BLOCK_LEN + CROSS / 2; const cm = Math.ceil((CROSS + 10) / MOD);
    closing(new THREE.Vector3(xc - cm * MOD / 2, 0, -CROSS_END), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), cm);
    closing(new THREE.Vector3(xc + cm * MOD / 2, 0, CROSS_END), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), cm);
  }
}

const interiorRects = []; // dark backdrops behind windows
function buildFacade(B, K, bd) {
  const yb = CURB_H;
  // column types for upper floors (aligned across floors)
  const types = [...new Set(K.upper[0].map(K.typeKey))];
  const colTypes = [];
  const a = pick(types), b = pick(types);
  for (let i = 0; i < bd.n; i++) colTypes.push((i === 0 || i === bd.n - 1) && chance(0.6) ? b : a);
  const styleRow = 0 + Math.floor(rnd() * K.upper.length);
  const topRow = chance(0.5) ? K.upper.length - 1 : styleRow;
  // ground floor
  let i = 0;
  const doorMod = Math.floor(rnd() * bd.n);
  while (i < bd.n) {
    let wname;
    const cands = K.ground.filter(n => K.width[n] <= bd.n - i);
    if (i === doorMod || chance(0.45)) wname = pick(cands.filter(n => n !== K.std)) || K.std; else wname = K.std;
    if (bd.far && chance(0.6)) wname = K.std;
    const w = K.width[wname] || 1;
    const P = frame(bd.S.clone().addScaledVector(bd.d, (i + w) * MOD).setY(yb), bd.nrm);
    put(B, K.file, wname, P, null, 0);
    for (const ins of K.inserts[wname]) put(B, K.file, ins, P, wname, bd.far ? 0 : 95);
    for (let k = 0; k < w; k++) cells.push({ P: P.clone().multiply(new THREE.Matrix4().makeTranslation(-k * MOD, 0, 0)), g: true });
    const dn = K.dado[wname] || K.dadoStd;
    if (dn) put(B, K.file, dn, P, null, 0);
    i += w;
  }
  // upper floors
  for (let f = 1; f < bd.floors; f++) {
    const row = K.upper[f === bd.floors - 1 ? topRow : styleRow];
    for (let c = 0; c < bd.n; c++) {
      let wname = row.find(n => K.typeKey(n) === colTypes[c]) || row.find(n => K.typeKey(n).startsWith(colTypes[c].split('_').slice(0, 2).join('_'))) || pick(row);
      const P = frame(bd.S.clone().addScaledVector(bd.d, (c + 1) * MOD).setY(yb + f * FLOOR), bd.nrm);
      put(B, K.file, wname, P, null, 0);
      for (const ins of K.inserts[wname]) put(B, K.file, ins, P, wname, bd.far ? 0 : 95);
      cells.push({ P: P.clone(), g: false });
      if (!bd.far && !bd.side && K.file === APT && chance(0.12)) acSpots.push({ P: P.clone(), f });
    }
  }
  // bands: cornice above ground floor, crown on top
  const cor = K.cornices[0];
  for (let c = 0; c < bd.n; c++) {
    const at = (y) => frame(bd.S.clone().addScaledVector(bd.d, (c + 1) * MOD).setY(y), bd.nrm);
    if (cor) put(B, K.file, cor, at(yb + FLOOR), null, 0);
    if (K.crown) put(B, K.file, K.crown, at(yb + bd.floors * FLOOR), null, 0);
  }
  // piers at both edges
  for (const e of [0, bd.n]) {
    const base = bd.S.clone().addScaledVector(bd.d, e * MOD);
    for (let f = 0; f < bd.floors; f++) put(B, K.file, K.pier, frame(base.clone().setY(yb + f * FLOOR), bd.nrm), null, 0);
    if (K.dadoPier) put(B, K.file, K.dadoPier, frame(base.clone().setY(yb), bd.nrm), null, 0);
    if (K.cornicePier) put(B, K.file, K.cornicePier, frame(base.clone().setY(yb + FLOOR), bd.nrm), null, 0);
    if (K.crownPier) put(B, K.file, K.crownPier, frame(base.clone().setY(yb + bd.floors * FLOOR), bd.nrm), null, 0);
  }
  if (!bd.far && !bd.side && K.file === APT && bd.n >= 2 && bd.floors >= 3 && chance(0.45)) fireSpots.push({ bd, c: 1 + Math.floor(rnd() * (bd.n - 1)) });
  if (!bd.far && chance(0.5)) gutterSpots.push({ bd, e: chance(0.5) ? 0 : 1 });
  interiorRects.push({ c: bd.S.clone().addScaledVector(bd.d, bd.n * MOD / 2).addScaledVector(bd.nrm, -0.9).setY(yb + bd.floors * FLOOR / 2), nrm: bd.nrm.clone(), w: bd.n * MOD, h: bd.floors * FLOOR });
}
const acSpots = [], cells = [], fireSpots = [], gutterSpots = [];
function interiorAtlas() {
  const S = 1024, N = 4, T = S / N; const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const walls = ['#d8cfc0', '#c9b8a0', '#b9c2c4', '#e2d6c2', '#a99a86', '#cbbfa9', '#9aa3a0', '#e6e0d4'];
  for (let i = 0; i < N * N; i++) {
    const x = (i % N) * T, y = Math.floor(i / N) * T;
    const lit = rnd() < 0.35, dark = !lit && rnd() < 0.35;
    const wc = pick(walls);
    // back wall with ceiling shadow and floor
    const gr = g.createLinearGradient(0, y, 0, y + T); gr.addColorStop(0, '#2a2522'); gr.addColorStop(0.18, wc); gr.addColorStop(0.72, wc); gr.addColorStop(0.74, '#5a4636'); gr.addColorStop(1, '#2d241d');
    g.fillStyle = gr; g.fillRect(x, y, T, T);
    // furniture silhouettes
    g.fillStyle = 'rgba(40,30,25,0.75)';
    if (rnd() < 0.6) g.fillRect(x + T * (0.1 + rnd() * 0.4), y + T * 0.5, T * (0.2 + rnd() * 0.25), T * 0.24);
    if (rnd() < 0.5) g.fillRect(x + T * (0.55 + rnd() * 0.2), y + T * 0.25, T * 0.12, T * 0.5);
    if (rnd() < 0.5) { g.fillStyle = `hsl(${rnd() * 360},25%,45%)`; g.fillRect(x + T * (0.2 + rnd() * 0.5), y + T * 0.28, T * 0.16, T * 0.12); }
    // ceiling lamp
    if (lit) { const lg = g.createRadialGradient(x + T / 2, y + T * 0.2, 2, x + T / 2, y + T * 0.2, T * 0.6); lg.addColorStop(0, 'rgba(255,230,180,0.9)'); lg.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = lg; g.fillRect(x, y, T, T); }
    // curtains or blinds
    const k = rnd();
    if (k < 0.45) { const cc = `hsl(${rnd() * 60 + 10},${20 + rnd() * 30}%,${35 + rnd() * 30}%)`; for (const side of [0, 1]) { const cw = T * (0.15 + rnd() * 0.2); const cx = side ? x + T - cw : x; for (let f = 0; f < cw; f += 6) { g.fillStyle = cc; g.globalAlpha = 0.75 + 0.25 * Math.sin(f * 0.7); g.fillRect(cx + f, y, 6, T * 0.95); } } g.globalAlpha = 1; }
    else if (k < 0.7) { const drop = T * (0.3 + rnd() * 0.6); g.fillStyle = 'rgba(225,220,205,0.92)'; for (let yy = 0; yy < drop; yy += 7) g.fillRect(x, y + yy, T, 5); }
    if (dark) { g.fillStyle = 'rgba(10,8,8,0.72)'; g.fillRect(x, y, T, T); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buildInteriors() {
  // window interiors: one quad per facade cell, 2.4 m behind the wall, random room from an atlas
  const N = 4, pos = [], uv = [], idx = [];
  const v = new THREE.Vector3();
  for (const c of cells) {
    const t = Math.floor(rnd() * N * N), u0 = (t % N) / N, v0 = 1 - (Math.floor(t / N) + 1) / N;
    const base = pos.length / 3;
    const corners = [[-3, 0], [0, 0], [0, 3], [-3, 3]];
    for (const [x, y] of corners) { v.set(x, y, -2.4).applyMatrix4(c.P); pos.push(v.x, v.y, v.z); }
    uv.push(u0, v0, u0 + 1 / N, v0, u0 + 1 / N, v0 + 1 / N, u0, v0 + 1 / N);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: interiorAtlas(), color: 0xb8b0a8 })));
  // building mass behind the facades: brick side walls + bitumen roof (no front face)
  const sides = { p: [], u: [], i: [] }, tops = { p: [], u: [], i: [] };
  const quad = (B, a, b, c2, d, uvs) => { const o = B.p.length / 3; for (const q of [a, b, c2, d]) B.p.push(q.x, q.y, q.z); B.u.push(...uvs); B.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const r of interiorRects) {
    const n = r.nrm, rt = new THREE.Vector3().crossVectors(UP, n);
    const y0 = r.c.y - r.h / 2 - 0.2, y1 = r.c.y + r.h / 2 + 0.15;
    const front = r.c.clone().addScaledVector(n, 0.9 - 0.2), back = r.c.clone().addScaledVector(n, 0.9 - 11);
    const P = (base, s, y) => base.clone().addScaledVector(rt, s * r.w / 2).setY(y);
    const fl = P(front, -1, y1), fr = P(front, 1, y1), bl = P(back, -1, y1), br = P(back, 1, y1);
    // roof top and back wall can't be seen from the street: not built
    const D = 10.8, H = y1 - y0;
    quad(sides, P(front, -1, y0), P(back, -1, y0), P(back, -1, y1), P(front, -1, y1), [0, y0 / 2.5, D / 2.5, y0 / 2.5, D / 2.5, y1 / 2.5, 0, y1 / 2.5]);
    quad(sides, P(back, 1, y0), P(front, 1, y0), P(front, 1, y1), P(back, 1, y1), [0, y0 / 2.5, D / 2.5, y0 / 2.5, D / 2.5, y1 / 2.5, 0, y1 / 2.5]);
    roofs.push({ c: r.c.clone().addScaledVector(n, 0.9 - 5.6).setY(y1), n: n.clone(), w: r.w - 1.5, d: 8.5 });
  }
  const mk = (B, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setIndex(B.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); scene.add(m); };
  const sm = pbr('factory_brick', 1, 0xc8b8b0), tm = pbr('bitumen', 1); sm.side = THREE.DoubleSide; tm.side = THREE.DoubleSide; mk(sides, sm);
}
const roofs = [];
const ROOF_CLUTTER = false; // rooftops can't be seen from where you walk

// ---------- ground ----------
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
function pbr(name, rep, color) {
  const ld = (s, srgb) => { const t = texLoader.load(`./tex/lo/${name}_${s}.jpg`); hiQueue.push({ t, url: `./tex/${name}_${s}.jpg` }); hiTotal++; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: ld('diff', true), normalMap: ld('nor'), roughnessMap: ld('rough'), aoMap: ld('ao'), color: color || 0xffffff, roughness: 1 });
}
function uvBox(w, h, d, tile) { // box with world-scaled uvs
  const g = new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay > 0.5) uv.setXY(i, x / tile, z / tile); else if (ax > 0.5) uv.setXY(i, z / tile, y / tile); else uv.setXY(i, x / tile, y / tile);
  }
  g.setAttribute('uv1', uv.clone());
  return g;
}
function buildGround() {
  const road = pbr('asphalt_02', 1), walk = pbr('concrete_pavers', 1), curb = pbr('concrete_tiles', 1, 0xd8d4cc);
  const grp = new THREE.Group(); scene.add(grp);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); grp.add(m); };
  const x0 = -20, x1 = L + 20;
  // main road
  add(uvBox(x1 - x0, 0.1, ROAD * 2, 5), road, (x0 + x1) / 2, -0.05, 0);
  // cross streets roads
  for (let b = 0; b < NBLOCK - 1; b++) {
    const xc = blockStart(b) + BLOCK_LEN + CROSS / 2;
    for (const s of [1, -1]) add(uvBox(CROSS - 2 * (WALK - ROAD), 0.1, CROSS_END - ROAD + 2, 5), road, xc, -0.05, s * (ROAD + (CROSS_END - ROAD + 2) / 2));
  }
  // sidewalks per block + along cross streets
  const SW = WALK - ROAD;
  for (let b = 0; b < NBLOCK; b++) {
    const xs = blockStart(b), xe = xs + BLOCK_LEN;
    const ext0 = b === 0 ? 20 : SW, ext1 = b === NBLOCK - 1 ? 20 : SW;
    for (const s of [1, -1]) {
      add(uvBox(xe - xs + ext0 + ext1, CURB_H, SW, 2), walk, (xs - ext0 + xe + ext1) / 2, CURB_H / 2, s * (ROAD + SW / 2));
      add(uvBox(xe - xs + ext0 + ext1, CURB_H + 0.02, 0.28, 1), curb, (xs - ext0 + xe + ext1) / 2, CURB_H / 2, s * (ROAD + 0.14));
      // sidewalks running along the cross streets
      const len = CROSS_END - WALK;
      if (b > 0) add(uvBox(SW, CURB_H, len, 2), walk, xs - SW / 2, CURB_H / 2, s * (WALK + len / 2));
      if (b < NBLOCK - 1) add(uvBox(SW, CURB_H, len, 2), walk, xe + SW / 2, CURB_H / 2, s * (WALK + len / 2));
    }
  }
  // big base ground so nothing floats when seen from above
  { const bm = pbr('asphalt_02', 1, 0x8a8a8a); add(uvBox(L + 240, 0.1, 240, 6), bm, L / 2, -0.09, 0); }
  // far plaza fill under closing facades
  add(uvBox(30, 0.1, 60, 5), road, -22, -0.06, 0); add(uvBox(30, 0.1, 60, 5), road, L + 22, -0.06, 0);
  // lane marks
  const lm = new THREE.MeshBasicMaterial({ color: 0xd9d2b8, transparent: true, opacity: 0.75 });
  const lg = new THREE.PlaneGeometry(3, 0.14).rotateX(-Math.PI / 2);
  for (let x = x0; x < x1; x += 8) add(lg, lm, x, 0.006, 0);
}

// ---------- props ----------
const PROPS = './props/';
const propFiles = ['street_lamp_01', 'street_lamp_02', 'metal_trash_can', 'fire_hydrant', 'utility_box_01', 'utility_box_02', 'exterior_aircon_unit', 'covered_car', 'water_manhole_cover', 'modular_street_seating', 'concrete_road_barrier', 'old_tyre', 'security_camera_01', 'modular_electricity_poles', 'rollershutter_door', 'large_iron_gate', 'modular_fire_escape', 'modular_metal_gutter', 'modular_airduct_circular_01'];
function namesOf(f, re) { return Object.keys(META[PROPS + f + '.glb']).filter(n => re.test(n)); }
function groupBox(file, names, ref) {
  const inv = new THREE.Matrix4().copy(metaM(file, ref)).invert();
  const b = new THREE.Box3();
  for (const nm of names) { const m = inv.clone().multiply(metaM(file, nm)); for (const pt of LIB[file][nm] || []) { pt.geom.computeBoundingBox(); b.union(pt.geom.boundingBox.clone().applyMatrix4(m.clone().multiply(pt.local))); } }
  return b;
}
function buildProps() {
  const B = new Batcher('props');
  const F = f => PROPS + f + '.glb';
  const placeGroup = (f, names, ref, pos, yaw, lod, ground = true) => {
    const file = F(f); const mk = Object.keys(META[file]);
    names = names.filter(n => META[file][n]); if (!names.length) names = mk.slice(0, 1);
    if (!META[file][ref]) ref = names[0];
    const bx = groupBox(file, names, ref);
    const c = new THREE.Vector3((bx.min.x + bx.max.x) / 2, ground ? bx.min.y : 0, (bx.min.z + bx.max.z) / 2);
    const P = new THREE.Matrix4().makeRotationY(yaw).setPosition(pos);
    putGroup(B, file, names, ref, P, lod, c);
  };
  const SWm = (ROAD + WALK) / 2;
  // street lamps along both curbs
  for (let x = 6; x < L; x += 22) {
    for (const s of [1, -1]) {
      if (inCross(x)) continue;
      placeGroup(x % 44 < 22 ? 'street_lamp_01' : 'street_lamp_02', [x % 44 < 22 ? 'street_lamp_01' : 'street_lamp_02'], x % 44 < 22 ? 'street_lamp_01' : 'street_lamp_02', new THREE.Vector3(x, CURB_H, s * (ROAD + 0.55)), s > 0 ? Math.PI : 0, 0);
    }
  }
  // electricity poles (preset assemblies) on north sidewalk
  const presets = {};
  for (const n of Object.keys(META[F('modular_electricity_poles')])) { const m = n.match(/^(preset_\d+)_/); if (m) (presets[m[1]] = presets[m[1]] || []).push(n); }
  const pk = Object.keys(presets);
  if (pk.length) {
    let k = 0;
    for (let x = 17; x < L; x += 33) {
      if (inCross(x)) continue;
      const pr = presets[pk[k++ % pk.length]]; const ref = pr.find(n => /_pole$/.test(n)) || pr[0];
      placeGroup('modular_electricity_poles', pr, ref, new THREE.Vector3(x, CURB_H, -(ROAD + 0.9)), 0, 0);
    }
  }
  const trash = namesOf('metal_trash_can', /rust/); const trashNew = namesOf('metal_trash_can', /^metal_trash_can(?!_rust)/);
  const hyd = namesOf('fire_hydrant', /aged/);
  const car = namesOf('covered_car', /.*/);
  const man = namesOf('water_manhole_cover', /.*/);
  for (let x = 3; x < L; x += 4.5) {
    if (inCross(x) || inCross(x + 3)) continue;
    for (const s of [1, -1]) {
      const r = rnd();
      const wallZ = s * (WALK - 0.55), curbZ = s * (ROAD + 0.6);
      if (r < 0.13) { { const rs = chance(0.6); placeGroup('metal_trash_can', rs ? trash : trashNew, rs ? 'metal_trash_can_rust' : 'metal_trash_can', new THREE.Vector3(x + rnd(), CURB_H, wallZ), rnd() * 6.28, 60); } if (chance(0.5)) placeGroup('metal_trash_can', trash, 'metal_trash_can_rust', new THREE.Vector3(x + 0.75, CURB_H, wallZ), rnd() * 6.28, 60); }
      else if (r < 0.19) { const ub = chance(0.5) ? 'utility_box_01' : 'utility_box_02'; placeGroup(ub, [ub], ub, new THREE.Vector3(x, CURB_H, s * (WALK - 0.3)), s > 0 ? Math.PI : 0, 70); }
      else if (r < 0.23) placeGroup('fire_hydrant', hyd, 'fire_hydrant_aged', new THREE.Vector3(x, CURB_H, curbZ), rnd() * 6.28, 60);
      else if (r < 0.27) placeGroup('modular_street_seating', ['seat_bench'], 'seat_bench', new THREE.Vector3(x, CURB_H, s * (WALK - 1.0)), s > 0 ? Math.PI : 0, 60);
      else if (r < 0.29) placeGroup('old_tyre', ['old_tyre'], 'old_tyre', new THREE.Vector3(x, CURB_H, wallZ), rnd() * 6.28, 50);
    }
    if (chance(0.24)) { const s = chance(0.5) ? 1 : -1; placeGroup('covered_car', car, 'covered_car', new THREE.Vector3(x + 1.5, 0, s * (ROAD - 1.25)), s > 0 ? Math.PI / 2 : -Math.PI / 2, 0); x += 3; }
    if (chance(0.08)) placeGroup('water_manhole_cover', man, 'water_manhole_cover_frame', new THREE.Vector3(x, 0.004, (rnd() - 0.5) * 4), rnd() * 6.28, 60);
  }
  // barriers at one cross street
  const xc = blockStart(1) + BLOCK_LEN + CROSS / 2;
  for (let i = -1; i <= 1; i++) placeGroup('concrete_road_barrier', ['concrete_road_barrier'], 'concrete_road_barrier', new THREE.Vector3(xc + i * 2.6, 0, -ROAD - 6), 0, 0);
  // aircon units under some apartment windows
  const ac = ['exterior_aircon_unit'];
  const acFile = F('exterior_aircon_unit'); const acBox = groupBox(acFile, ac, 'exterior_aircon_unit');
  for (const s of acSpots) {
    const P = s.P.clone().multiply(new THREE.Matrix4().makeTranslation(-1.5, 0.05, (acBox.max.z - acBox.min.z) / 2 + 0.02));
    putGroup(B, acFile, ac, 'exterior_aircon_unit', P, 70, new THREE.Vector3((acBox.min.x + acBox.max.x) / 2, acBox.min.y, (acBox.min.z + acBox.max.z) / 2));
  }
  // fire escapes on apartment fronts
  const FE = F('modular_fire_escape');
  const yb = CURB_H;
  for (const fs of fireSpots) {
    const bd = fs.bd;
    const at = (y) => frame(bd.S.clone().addScaledVector(bd.d, fs.c * MOD).setY(y), bd.nrm);
    for (let f = 1; f < bd.floors; f++) {
      const Pp = at(yb + f * FLOOR - 0.05).multiply(new THREE.Matrix4().makeTranslation(0.08, -0.07, 0.9));
      put(B, FE, 'modular_fire_escape_platform_middle', Pp, null, 80);
      put(B, FE, 'modular_fire_escape_railing_middle', Pp.clone().multiply(new THREE.Matrix4().makeTranslation(0.07, 0.07 + 0.64, 0.25)), null, 80);
      if (f < bd.floors - 1) put(B, FE, 'modular_fire_escape_stairs', Pp.clone().multiply(new THREE.Matrix4().makeTranslation(0.1, 0.07 + 2.4 * 0.75, 0.3)).multiply(new THREE.Matrix4().makeScale(1, 0.75, 1)), null, 80);
      if (f === 1) put(B, FE, 'modular_fire_escape_ladder_bottom', Pp.clone().multiply(new THREE.Matrix4().makeTranslation(1.95, 0.07 - 2.9 * 0.42, 0.42)).multiply(new THREE.Matrix4().makeScale(1, 0.42, 1)), null, 80);
    }
  }
  // downpipes at building edges
  const GU = F('modular_metal_gutter');
  for (const gs of gutterSpots) {
    const bd = gs.bd; const h = bd.floors * FLOOR;
    const x = gs.e ? bd.n * MOD - 0.45 : 0.45;
    const at = (y) => frame(bd.S.clone().addScaledVector(bd.d, x).setY(y), bd.nrm).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.16));
    for (let y = 0.3; y < h - 0.6; y += 1) put(B, GU, 'modular_metal_gutter_section', at(yb + y), null, 70);
    put(B, GU, 'modular_metal_gutter_funnel', at(yb + h - 0.6), null, 70);
    put(B, GU, 'modular_metal_gutter_outlet', at(yb + 0.3), null, 70);
  }
  // rooftop clutter: aircon units, ducts, utility boxes
  const duct = Object.keys(META[F('modular_airduct_circular_01')]);
  for (const r of (ROOF_CLUTTER ? roofs : [])) {
    const rt = new THREE.Vector3().crossVectors(UP, r.n);
    const nItems = 1 + Math.floor(rnd() * 3);
    for (let k = 0; k < nItems; k++) {
      const p = r.c.clone().addScaledVector(rt, (rnd() - 0.5) * r.w).addScaledVector(r.n, (rnd() - 0.5) * r.d * 0.8);
      const t = rnd();
      if (t < 0.5) placeGroup('exterior_aircon_unit', ['exterior_aircon_unit_rusted'], 'exterior_aircon_unit_rusted', p, rnd() * 6.28, 90);
      else if (t < 0.75) { const ub = chance(0.5) ? 'utility_box_01' : 'utility_box_02'; placeGroup(ub, [ub], ub, p, rnd() * 6.28, 90); }
      else { const dn = pick(['modular_airduct_rectangular_vent_fan', 'modular_airduct_circular_fan']); placeGroup('modular_airduct_circular_01', [dn], dn, p, rnd() * 6.28, 90); }
    }
  }
  B.build();
}
function inCross(x) { for (let b = 0; b < NBLOCK - 1; b++) { const a = blockStart(b) + BLOCK_LEN - 1, c = a + CROSS + 2; if (x > a && x < c) return true; } return false; }

// ---------- environment ----------
const pmrem = new THREE.PMREMGenerator(renderer);
function loadHDR(p) { return new Promise((res, rej) => new RGBELoader().load(p, res, undefined, rej)); }

// ---------- camera controls (first person) ----------
const pos = new THREE.Vector3(2, 1.65, 2.5);
let yaw = -Math.PI / 2 + 0.25, pitch = 0.08;
let fly = false;
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; });
let joy = { x: 0, y: 0, id: null };
const joyEl = $('joy'), joyKnob = joyEl.firstChild;
joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); hideHint(); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; } };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) {
  const r = joyEl.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  joy.x = dx; joy.y = dy; joyKnob.style.transform = `translate(${dx * 35}px,${dy * 35}px)`;
}
let look = null;
renderer.domElement.addEventListener('pointerdown', e => { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); hideHint(); flyTo = null; });
renderer.domElement.addEventListener('pointermove', e => {
  if (!look || e.pointerId !== look.id) return;
  const k = 0.0042; yaw -= (e.clientX - look.x) * k; pitch -= (e.clientY - look.y) * k; pitch = Math.max(-1.45, Math.min(1.45, pitch));
  look.x = e.clientX; look.y = e.clientY;
});
renderer.domElement.addEventListener('pointerup', () => { look = null; });
renderer.domElement.addEventListener('wheel', e => { pos.addScaledVector(new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), -e.deltaY * 0.01); });
let hintOn = true; function hideHint() { if (hintOn) { hintOn = false; $('hint').style.opacity = 0; } }
const walkRects = [];
function setupWalk() {
  walkRects.push([-14, -(WALK - 0.4), L + 14, WALK - 0.4]);
  for (let b = 0; b < NBLOCK - 1; b++) { const a = blockStart(b) + BLOCK_LEN; walkRects.push([a + 0.4, -(CROSS_END - 0.6), a + CROSS - 0.4, CROSS_END - 0.6]); }
}
function walkable(x, z) { for (const r of walkRects) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return true; return false; }
function groundAt(x, z) { return Math.abs(z) > ROAD && Math.abs(z) < WALK + 0.1 || (Math.abs(z) > WALK) ? CURB_H : 0; }

// ---------- spots ----------
const spots = [
  { n: '街口', p: [-6, 1.65, 1.5], yaw: -Math.PI / 2 + 0.12, pitch: 0.06 },
  { n: '人行道', p: [30, 1.8, 6.4], yaw: -Math.PI / 2 - 0.35, pitch: 0.12 },
  { n: '抬頭看倉庫', p: [48, 1.8, -5.6], yaw: 0.35, pitch: 0.75 },
  { n: '十字路口', p: [blockStart(1) - CROSS / 2, 1.7, 0.5], yaw: 0.6, pitch: 0.05 },
  { n: '公寓大門', p: [100, 1.8, 6.2], yaw: Math.PI - 0.5, pitch: 0.1 },
  { n: '街道中段', p: [L / 2, 1.65, -2], yaw: -Math.PI / 2 - 0.05, pitch: 0.02 },
  { n: '二樓高度', p: [70, 6.5, 0], yaw: -Math.PI / 2 + 0.2, pitch: -0.05, fly: true },
  { n: '高處俯瞰', p: [-12, 34, 0], yaw: -Math.PI / 2, pitch: -0.42, fly: true },
];
let flyTo = null;
for (const s of spots) {
  const b = document.createElement('button'); b.textContent = s.n;
  b.onclick = () => { if (s.fly && !fly) toggleFly(); if (!s.fly && fly) toggleFly(); flyTo = { t: 0, p0: pos.clone(), p1: new THREE.Vector3(...s.p), y0: yaw, y1: s.yaw, q0: pitch, q1: s.pitch }; newSeg('景點 ' + s.n); hideHint(); };
  $('spots').appendChild(b);
}
function toggleFly() { fly = !fly; $('bFly').textContent = fly ? '飛行' : '走路'; $('bFly').classList.toggle('on', fly); if (!fly) { pos.y = groundAt(pos.x, pos.z) + 1.65; if (!walkable(pos.x, pos.z)) pos.set(2, 1.65, 2.5); } }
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


// ---------- UI ----------
function resLabel() { $('bRes').textContent = '解析度 ' + resLevels[resIdx].toFixed(2) + 'x'; }
$('bRes').onclick = () => { resIdx = (resIdx + 1) % resLevels.length; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); newSeg('換解析度'); };
resLabel();
let showStats = true;
$('bStat').onclick = e => { showStats = !showStats; $('stats').style.display = showStats ? '' : 'none'; e.target.classList.toggle('on', showStats); };
const credits = `全部素材都是 Poly Haven 的公開素材（CC0），由真實物件照片掃描或照片級製作，沒有光線追蹤。

建築組件：Modular Urban Apartments Facade、Modular Factory Facade
街道小物：Street Lamp 01、02、Modular Electricity Poles、Metal Trash Can、Fire Hydrant、Utility Box 01、02、Exterior Aircon Unit、Covered Car、Water Manhole Cover、Modular Street Seating、Concrete Road Barrier、Old Tyre
地面材質：Asphalt 02、Concrete Pavers、Concrete Tiles
天空與環境：Kloofendal 48d Partly Cloudy (Pure Sky)、Urban Street 01

場景用了「同一種東西只畫一次」的合併繪製，看不到的物件不畫，遠處的小物自動隱藏。`;
$('bCred').onclick = () => { const p = $('panel'); if (p.style.display === 'block') { p.style.display = 'none'; return; } p.innerHTML = '<b>素材來源</b><pre>' + credits + '</pre>'; p.style.display = 'block'; };
$('panel').onclick = () => { $('panel').style.display = 'none'; };

// ---------- stats ----------
const frames = []; const segs = []; let seg = null;
let gpu = ''; try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { }
const multiDraw = !!renderer.getContext().getExtension('WEBGL_multi_draw');
function newSeg(why) { if (seg && seg.f.length) segs.push(seg); seg = { label: `${resLevels[resIdx].toFixed(2)}x${fly ? '／飛行' : ''}`, why, f: [], tris: 0, calls: 0 }; }
function segStats(sg) { const s = [...sg.f].sort((a, b) => a - b); const n = s.length; if (!n) return null; const sum = s.reduce((a, b) => a + b, 0); return { n, dur: sum / 1000, fps: n / (sum / 1000), p90: s[Math.floor(n * 0.9)], low: 1000 / s[Math.min(n - 1, Math.floor(n * 0.99))], tris: sg.tris / n, calls: sg.calls / n }; }
const loadInfo = {};
function report() {
  const all = [...segs, seg].filter(x => x && x.f.length);
  const lines = all.map((sg, k) => { const st = segStats(sg); if (!st || st.dur < 1.5) return null; return `${k + 1}. ${sg.label}（${sg.why}）${st.dur.toFixed(0)} 秒：平均 ${st.fps.toFixed(1)} fps，p90 ${st.p90.toFixed(1)} ms，最差 1% ${st.low.toFixed(1)} fps，畫面中 ${(st.tris / 1e6).toFixed(2)}M 面，${st.calls.toFixed(0)} calls`; }).filter(Boolean);
  const tot = all.reduce((a, sg) => { a.n += sg.f.length; a.ms += sg.f.reduce((x, y) => x + y, 0); return a; }, { n: 0, ms: 0 });
  const i = renderer.info;
  return `紅磚老街 v2 實測
GPU：${gpu}（多重繪製 ${multiDraw ? '有' : '沒有'}）
畫面：${innerWidth}x${innerHeight} DPR ${NATIVE.toFixed(2)}，現在渲染 ${resLevels[resIdx].toFixed(2)}x
場景：街長 ${Math.round(L)} 公尺，${buildings.length} 棟立面，${totalInstances.toLocaleString()} 個物件，總共 ${(totalTrisPlaced / 1e6).toFixed(1)}M 面
整段：${(tot.ms / 1000).toFixed(0)} 秒，平均 ${tot.ms ? (tot.n / (tot.ms / 1000)).toFixed(1) : '-'} fps
分段（每換一次設定或景點就開新的一段）：
${lines.join('\n') || '（還不到 2 秒）'}
現在：畫面中 ${(i.render.triangles / 1e6).toFixed(2)}M 面，${i.render.calls} calls，貼圖 ${i.memory.textures}
載入：可以走 ${loadInfo.first || '-'} ms，天空 ${loadInfo.sky || '-'} ms，全部高畫質 ${loadInfo.hi || '-'} ms，倉庫 ${loadInfo.fac || '-'} ms，小物 ${loadInfo.props || '-'} ms
UA：${navigator.userAgent}`;
}
$('bCopy').onclick = async () => {
  const txt = report();
  try { await navigator.clipboard.writeText(txt); $('bCopy').textContent = '已複製'; }
  catch (e) { const p = $('panel'); p.innerHTML = '<b>長按選取複製</b><pre>' + txt + '</pre>'; p.style.display = 'block'; }
  setTimeout(() => $('bCopy').textContent = '複製報告', 1500);
};
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------- distance-based detail (game-style LOD) ----------
let lodT = 0;
function updateLOD() {
  const cx = camera.position.x, cz = camera.position.z, hy = camera.position.y;
  const boost = hy > 12 ? 0.35 : 1;
  for (const e of lodEntries) {
    const dx = e.x - cx, dz = e.z - cz;
    const v = dx * dx + dz * dz < e.r2 * boost;
    if (v !== e.vis) { e.vis = v; e.bm.setVisibleAt(e.id, v); }
  }
}

// ---------- boot (streamed) ----------
let ready = false;
const stream = t => { $('stream').textContent = t; $('stream').style.display = t ? '' : 'none'; };
(async () => {
  try {
    const sz = { apt: 6320740, fac: 8643468 };
    track(APT, sz.apt);
    setupWalk();
    const envP = Promise.all([loadHDR('./env/urban_street_01_1k.hdr'), loadHDR('./env/kloofendal_48d_partly_cloudy_puresky_2k.hdr')]);
    buildGround();
    await loadKit(APT);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55; scene.background = new THREE.Color(0xb9c8d6);
    envP.then(([envT, skyT]) => {
      envT.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pmrem.fromEquirectangular(envT).texture; envT.dispose();
      skyT.mapping = THREE.EquirectangularReflectionMapping; scene.background = skyT; scene.backgroundIntensity = 1.0;
      loadInfo.sky = Math.round(performance.now() - T0);
    });
    const KA = analyseKit(APT);
    const BA = new Batcher('apt');
    const sorted = [...buildings].sort((a, b) => a.S.distanceTo(pos) - b.S.distanceTo(pos));
    for (const bd of sorted) if (bd.kit === APT) buildFacade(BA, KA, bd);
    BA.build();
    ready = true; loadInfo.first = Math.round(performance.now() - T0);
    $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
    const hiP = upgradeTextures().then(() => { loadInfo.hi = Math.round(performance.now() - T0); });
    stream('載入倉庫建築…');
    await loadKit(FAC);
    const KF = analyseKit(FAC);
    const BF = new Batcher('fac');
    for (const bd of sorted) if (bd.kit === FAC) buildFacade(BF, KF, bd);
    BF.build(); loadInfo.fac = Math.round(performance.now() - T0);
    buildInteriors();
    stream('載入街道小物…');
    let done = 0;
    await Promise.all(propFiles.map(f => loadKit(PROPS + f + '.glb').then(() => { done++; stream(`載入街道小物… ${done}/${propFiles.length}`); })));
    buildProps(); loadInfo.props = Math.round(performance.now() - T0);
    const fe = fireSpots.find(f => !f.bd.side && f.bd.nrm.z !== 0);
    if (fe) { const c = fe.bd.S.clone().addScaledVector(fe.bd.d, fe.c * MOD); const s = { n: '逃生梯', p: [c.x + 7, 2.2, c.z + fe.bd.nrm.z * 9], yaw: Math.atan2(7, fe.bd.nrm.z * 9), pitch: 0.42 }; spots.splice(3, 0, s); const b = document.createElement('button'); b.textContent = s.n; b.onclick = () => { if (fly) toggleFly(); flyTo = { t: 0, p0: pos.clone(), p1: new THREE.Vector3(...s.p), y0: yaw, y1: s.yaw, q0: pitch, q1: s.pitch }; newSeg('景點 逃生梯'); }; $('spots').insertBefore(b, $('spots').children[3]); }
    updateLOD();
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
    yaw = flyTo.y0 + dy * k; pitch = flyTo.q0 + (flyTo.q1 - flyTo.q0) * k;
    if (flyTo.t >= 1) flyTo = null;
  } else {
    let mx = joy.x, mz = joy.y;
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 11 : 4.2) * (fly ? 2.2 * FLYSPD : 1);
    if (mx || mz) {
      if (fly) { fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); }
      else fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      rgt.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const step = new THREE.Vector3().addScaledVector(fwd, -mz * sp * dt).addScaledVector(rgt, mx * sp * dt);
      if (fly) { pos.add(step); pos.y = Math.max(0.6, pos.y); }
      else {
        if (walkable(pos.x + step.x, pos.z + step.z)) { pos.x += step.x; pos.z += step.z; }
        else if (walkable(pos.x + step.x, pos.z)) pos.x += step.x;
        else if (walkable(pos.x, pos.z + step.z)) pos.z += step.z;
        const gy = groundAt(pos.x, pos.z) + 1.65; pos.y += (gy - pos.y) * Math.min(1, dt * 12);
      }
    }
  }
  camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0);
  lodT += dt; if (lodT > 0.25) { lodT = 0; updateLOD(); }
  renderer.render(scene, camera);
  frames.push(rawDt); if (frames.length > 300) frames.shift();
  if (!seg) newSeg('開始');
  if (rawDt < 1000) { seg.f.push(rawDt); seg.tris += renderer.info.render.triangles; seg.calls += renderer.info.render.calls; }
  statT += rawDt;
  if (showStats && statT > 500) {
    statT = 0; const s = frames.slice(-60); const a = s.reduce((x, y) => x + y, 0) / s.length;
    $('stats').textContent = `${(1000 / a).toFixed(0)} fps\n${(renderer.info.render.triangles / 1e6).toFixed(2)} M 面\n${renderer.info.render.calls} calls`;
  }
});
window.__app = { scene, camera, renderer, report, spots, buildings, setView(p, y, q) { flyTo = null; pos.set(...p); yaw = y; pitch = q; camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0); updateLOD(); }, toggleFly };
