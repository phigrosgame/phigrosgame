// core: renderer, materials with progressive textures, geometry sink
import * as THREE from 'three';
export { THREE };

export const UP = new THREE.Vector3(0, 1, 0);
let seed = 1226;
export function setSeed(s) { seed = s >>> 0; }
export function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
export const pick = a => a[Math.floor(rnd() * a.length)];
export const chance = p => rnd() < p;
export const rr = (a, b) => a + rnd() * (b - a);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- textures: low-res first, high-res streamed in later ----------
// JPEG decoding happens off the main thread (createImageBitmap), so walking doesn't stutter while sharp textures arrive
const loader = new THREE.TextureLoader();
const OLDLOAD = location.search.includes('oldload'); // previous loading path, kept only to measure before/after
const TX = OLDLOAD ? 'jpg' : 'webp';
const bmLoader = !OLDLOAD && typeof createImageBitmap === 'function' && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent) ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' }) : null;
const TEX = {}; // name -> {lo, hiQueued, mats:[]}
function loadTex(url, srgb) {
  const fin = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  if (bmLoader) return new Promise(res => bmLoader.load(url, bm => { const t = new THREE.Texture(bm); t.flipY = false; res(fin(t)); }, undefined, () => res(null)));
  return new Promise(res => loader.load(url, t => res(fin(t)), undefined, () => res(null)));
}
export const MAT = {};
const matDefs = {}; // key -> {tex, color, extra, worldUV, scale}
function defMat(key, tex, color, scale, extra = {}, opts = {}) { matDefs[key] = { tex, color, scale, extra, opts }; }

// scale = meters per texture repeat (geometry uv is in meters)
defMat('stone', 'japanese_stone_wall', 0xb9b5ae, 2.2);
defMat('canal', 'mossy_stone_wall', 0xa9a79d, 2.4);
defMat('slab', 'brushed_concrete', 0xc9c5bd, 1.6, {}, { worldUV: true });
defMat('curb', 'brushed_concrete', 0xb0aba3, 1.2);
defMat('yakisugi', 'japanese_wooden_wall', 0xffffff, 1.8);
defMat('cedar', 'japanese_cedar_planks', 0x685548, 1.6);
defMat('cedarNew', 'japanese_cedar_planks', 0x8a6a50, 1.6);
defMat('hinoki', 'hinoki_planks', 0xc1a888, 1.5);
defMat('dark', 'dark_wood', 0x74604f, 1.2);
defMat('darkGrey', 'dark_wood', 0x857a70, 1.2);
defMat('bengara', 'japanese_cedar_planks', 0xa0482e, 1.6); // 弁柄 red-ochre painted lattice
defMat('clayOchre', 'clay_plaster', 0xc9a26a, 2.0); // 黄土 earthen wall
defMat('plasterGrey', 'plastered_wall', 0xa9a6a0, 2.5);
defMat('stucco', 'white_stucco', 0xf2ede2, 2.5);
defMat('clay', 'clay_plaster', 0xb9b3a8, 2.2);
defMat('plaster', 'plastered_wall', 0xc9c4ba, 2.5);
defMat('painted', 'painted_plaster_wall', 0xd6d6d2, 2.5);
defMat('mortar', 'concrete_tile_facade', 0xbdb6aa, 2.0);
defMat('concrete', 'brushed_concrete', 0x8d877e, 2.0);
defMat('bamboo', 'bamboo_wall', 0xa69772, 0.7, { side: THREE.DoubleSide });
defMat('tin', 'corrugated_iron_02', 0xbfc3c4, 1.4, { metalness: 0.5, side: THREE.DoubleSide });
defMat('rusty', 'rusty_corrugated_iron', 0xffffff, 1.4, { side: THREE.DoubleSide });
defMat('metal', 'metal_plate', 0x9a9c9c, 1.0, { metalness: 0.6 });
defMat('blackMetal', 'metal_plate', 0x3a3a3a, 1.0, { metalness: 0.5 });
defMat('gravel', 'gravel_floor', 0xbab3a6, 1.6);
defMat('ground', 'rock_pitted_mossy', 0x6d7064, 3.0);
defMat('grass', 'leafy_grass', 0xc8d0b0, 2.0);
defMat('lawn', 'leafy_grass', 0x7f9a62, 2.0);
defMat('bark', 'japanese_zelkova_bark', 0x9a8c7c, 1.4);
defMat('tatami', 'tatami_mat', 0xffffff, 1.8);
defMat('roofslab', 'grey_roof_01', 0x7d828a, 1.2);
defMat('roofslabB', 'grey_roof_01', 0x5f6b7c, 1.2);
defMat('roofslabK', 'grey_roof_01', 0x6e5c50, 1.2);
defMat('roofslabD', 'grey_roof_01', 0x4f5357, 1.2);
defMat('tile', 'grey_roof_01', 0x5f646c, 0.6, { roughness: 0.5, metalness: 0.15 }, { noMap: true });
defMat('tileNew', 'grey_roof_01', 0x464c55, 0.6, { roughness: 0.4, metalness: 0.2 }, { noMap: true });

export function makeMaterials() {
  const tasks = [];
  for (const [key, d] of Object.entries(matDefs)) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ color: d.color, roughness: 1 }, d.extra));
    m.userData.scale = d.scale;
    if (d.opts.worldUV) worldUV(m, d.scale);
    MAT[key] = m;
    if (!TEX[d.tex]) TEX[d.tex] = { mats: [], lo: null };
    TEX[d.tex].mats.push({ m, noMap: !!d.opts.noMap, scale: d.scale });
  }
  for (const [name, t] of Object.entries(TEX)) tasks.push(loadTex(`./tex/${name}_diff_lo.${TX}`, true).then(tx => { t.lo = tx; for (const e of t.mats) if (!e.noMap) { e.m.map = scaled(tx, e); e.m.needsUpdate = true; } }));
  // plain materials
  MAT.glass = new THREE.MeshStandardMaterial({ color: 0x1d2328, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.6 });
  MAT.glassClear = new THREE.MeshStandardMaterial({ color: 0x9fb0b8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false });
  MAT.paperGlow = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, emissive: 0xffc77a, emissiveIntensity: 0.6, roughness: 0.9 });
  MAT.paperDim = new THREE.MeshStandardMaterial({ color: 0xe9dcc0, emissive: 0xffb860, emissiveIntensity: 0.16, roughness: 0.9 });
  MAT.void = new THREE.MeshBasicMaterial({ color: 0x15110f });
  MAT.wire = new THREE.MeshBasicMaterial({ color: 0x141414 });
  MAT.gold = new THREE.MeshStandardMaterial({ color: 0xc19a4b, roughness: 0.3, metalness: 0.9 });
  MAT.brass = new THREE.MeshStandardMaterial({ color: 0xa88a52, roughness: 0.4, metalness: 0.8 });
  MAT.steel = new THREE.MeshStandardMaterial({ color: 0x8b9094, roughness: 0.35, metalness: 0.85 });
  MAT.aluminum = new THREE.MeshStandardMaterial({ color: 0xb9bcbd, roughness: 0.35, metalness: 0.7 });
  MAT.white = new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.6 });
  MAT.redLacquer = new THREE.MeshStandardMaterial({ color: 0xb3341f, roughness: 0.45 });
  MAT.blackLacquer = new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.35 });
  MAT.rope = new THREE.MeshStandardMaterial({ color: 0xcdb98d, roughness: 1 });
  MAT.water = new THREE.MeshStandardMaterial({ color: 0x2c4144, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 });
  MAT.plastic = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.55 });
  MAT.vc = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.45, side: THREE.DoubleSide });
  return Promise.all(tasks);
}
function scaled(tx, e) {
  if (e.scale === 1 || e.m.userData.worldUV) return tx;
  const t = tx.clone(); t.repeat.set(1 / e.scale, 1 / e.scale); t.needsUpdate = true; return t;
}
// stream full-res textures; priority list first
export const matHooks = []; // called with a material right after full-res maps replaced its textures (moods re-apply normalScale there)
export async function streamHiTextures(onEach, priority = []) {
  const names = Object.keys(TEX).sort((a, b) => (priority.indexOf(a) + 1 || 99) - (priority.indexOf(b) + 1 || 99));
  let n = 0, next = 0;
  const one = async name => {
    const t = TEX[name];
    const [d, nm, ro] = await Promise.all([loadTex(`./tex/${name}_diff_hi.${TX}`, true), loadTex(`./tex/${name}_nor_hi.${TX}`), loadTex(`./tex/${name}_rough_hi.${TX}`)]);
    for (const e of t.mats) {
      if (d && !e.noMap) e.m.map = scaled(d, e);
      if (nm) { e.m.normalMap = scaled(nm, e); e.m.normalScale = new THREE.Vector2(1, 1); }
      if (ro && !e.noMap) e.m.roughnessMap = scaled(ro, e);
      e.m.needsUpdate = true;
      for (const h of matHooks) h(e.m);
    }
    onEach && onEach(++n, names.length, name);
  };
  // three sets at a time: keeps the connection busy without starving the street of bandwidth
  await Promise.all((OLDLOAD ? [0] : [0, 1, 2]).map(async () => { while (next < names.length) await one(names[next++]); }));
}
export const texCount = () => Object.keys(TEX).length;

// world-space planar uv (for instanced paving etc.)
function worldUV(m, scale) {
  m.userData.worldUV = true;
  m.onBeforeCompile = sh => {
    sh.uniforms.wuvScale = { value: 1 / scale };
    sh.vertexShader = 'uniform float wuvScale;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 wpUV = vec4(position,1.0);
      #ifdef USE_BATCHING
        wpUV = batchingMatrix * wpUV;
      #endif
      #ifdef USE_INSTANCING
        wpUV = instanceMatrix * wpUV;
      #endif
      wpUV = modelMatrix * wpUV;
      vec2 wuv = wpUV.xz * wuvScale + vec2(wpUV.y*0.37);
      #ifdef USE_MAP
        vMapUv = wuv;
      #endif
      #ifdef USE_NORMALMAP
        vNormalMapUv = wuv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = wuv;
      #endif
      #include <project_vertex>`);
  };
}

// ---------- geometry sink ----------
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m3 = new THREE.Matrix3();
export const VCOL = { void: [0x15110f, 0], terracotta: [0xa0583a, 0], soil: [0x3a2a1e, 0], leaf: [0x47622f, 0], leaf2: [0x6b8a3e, 0], blueP: [0x2d5fa8, 0], greenP: [0x3f7a4a, 0], yellowP: [0xd9a441, 0], redP: [0xc23b2a, 0], rubber: [0x1a1a1a, 0], steel: [0x8b9094, 0.85], brass: [0xa88a52, 0.8], blackMetal: [0x2e2e2e, 0.5], aluminum: [0xb9bcbd, 0.7], white: [0xe8e6e0, 0], plastic: [0xd9d6cf, 0], gold: [0xc19a4b, 0.9], blackLacquer: [0x141210, 0.1], redLacquer: [0xb3341f, 0], wire: [0x141414, 0], metal: [0x6f7376, 0.6], rope: [0xcdb98d, 0], cloth0: [0xe8e2d4, 0], cloth1: [0x7a8ba3, 0], cloth2: [0xc9a7a0, 0], cloth3: [0x5d6b52, 0], cloth4: [0x3d4a66, 0], awnR: [0xc2402a, 0], awnB: [0x2f5d8a, 0], awnY: [0xe0b23a, 0], awnG: [0x3f7a4a, 0], awnW: [0xf4efe4, 0], awnP: [0x9a3b6b, 0], skin: [0xd9b08c, 0], hair: [0x1d1714, 0], noodle: [0xe6cf8a, 0], broth: [0x9a6a3a, 0], egg: [0xf2efe4, 0], yolk: [0xe8a23a, 0], nori: [0x1c241c, 0], chashu: [0xb07a55, 0], negi: [0x6aa84f, 0], screen: [0x1a2a3a, 0.2], ceramicB: [0x3d5a7a, 0], ceramicG: [0x6f7f5a, 0], ceramicW: [0xf1ece0, 0], amber: [0x8a4a1a, 0], label: [0xe9dcc0, 0], apple: [0xb8282a, 0], orange: [0xe0861f, 0], persimmon: [0xd96a1e, 0], daikon: [0xefece2, 0], cabbage: [0x9cc06a, 0], stem: [0x4a3a22, 0], wood2: [0x8a6a48, 0], cushion: [0x8a3b3b, 0], purpleF: [0x6a4fa3, 0], pinkF: [0xe08fb0, 0], blueF: [0x4d72d0, 0], hydraB: [0x7b8fd8, 0], hydraP: [0xb08ad0, 0], leafD: [0x2f4a24, 0], chrome: [0xd4d7da, 0.95], tomato: [0xc8261c, 0], eggplant: [0x3a1f44, 0], cucumber: [0x3e6a2a, 0], basket: [0xb8935a, 0], basketD: [0x8a6a3e, 0], takuan: [0xe8c23a, 0], shiba: [0x7a2a52, 0], tofu: [0xf3efe2, 0], kraft: [0xb08a5a, 0], greenTea: [0x5a7a3a, 0], ice: [0xdde8ee, 0.2], fishS: [0x9aa4ac, 0.6], bamboo: [0x9aa64a, 0] };
const _c = new THREE.Color();
export class Geo {
  constructor(vc) { this.p = []; this.n = []; this.u = []; this.i = []; this.vc = !!vc; this.c = []; this.cur = [1, 1, 1]; }
  setColor(hex, metal) { _c.set(hex); this.cur = [_c.r, _c.g, _c.b, metal]; }
  pushC(n) { if (!this.vc) return; for (let k = 0; k < n; k++) this.c.push(this.cur[0], this.cur[1], this.cur[2]); }
  get tris() { return this.i.length / 3; }
  poly(M, pts, nrm, uvs) { // pts: array of Vector3 (local), convex polygon fan
    const o = this.p.length / 3;
    _m3.getNormalMatrix(M); _n.copy(nrm).applyMatrix3(_m3).normalize();
    pts.forEach((q, j) => { _v.copy(q).applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.u.push(uvs[j * 2], uvs[j * 2 + 1]); });
    this.pushC(pts.length);
    for (let k = 1; k < pts.length - 1; k++) this.i.push(o, o + k, o + k + 1);
  }
  box(M, sx, sy, sz, skip = 0) { this.cbox(M, sx, sy, sz, 0, skip); }
  // chamfered box centered at origin of M; c = chamfer size (0 = plain box). uv in meters.
  cbox(M, sx, sy, sz, c = 0, skip = 0) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    c = Math.min(c, hx * 0.45, hy * 0.45, hz * 0.45);
    const a = hx - c, b = hy - c, d = hz - c;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const faces = [];
    // main faces
    faces.push([1, [V(hx, -b, d), V(hx, -b, -d), V(hx, b, -d), V(hx, b, d)]]);
    faces.push([2, [V(-hx, -b, -d), V(-hx, -b, d), V(-hx, b, d), V(-hx, b, -d)]]);
    faces.push([4, [V(-a, hy, d), V(a, hy, d), V(a, hy, -d), V(-a, hy, -d)]]);
    faces.push([8, [V(-a, -hy, -d), V(a, -hy, -d), V(a, -hy, d), V(-a, -hy, d)]]);
    faces.push([16, [V(-a, -b, hz), V(a, -b, hz), V(a, b, hz), V(-a, b, hz)]]);
    faces.push([32, [V(a, -b, -hz), V(-a, -b, -hz), V(-a, b, -hz), V(a, b, -hz)]]);
    if (c > 0) {
      for (const sx_ of [1, -1]) for (const sy_ of [1, -1]) {
        faces.push([0, [V(sx_ * hx, sy_ * b, -d), V(sx_ * hx, sy_ * b, d), V(sx_ * a, sy_ * hy, d), V(sx_ * a, sy_ * hy, -d)]]); // x-y edges
        faces.push([0, [V(sx_ * hx, -b, sy_ * d), V(sx_ * hx, b, sy_ * d), V(sx_ * a, b, sy_ * hz), V(sx_ * a, -b, sy_ * hz)]]); // x-z edges
        faces.push([0, [V(-a, sx_ * hy, sy_ * d), V(a, sx_ * hy, sy_ * d), V(a, sx_ * b, sy_ * hz), V(-a, sx_ * b, sy_ * hz)]]); // y-z edges
        for (const sz_ of [1, -1]) faces.push([0, [V(sx_ * hx, sy_ * b, sz_ * d), V(sx_ * a, sy_ * hy, sz_ * d), V(sx_ * a, sy_ * b, sz_ * hz)]]);
      }
    }
    for (const [bit, pts] of faces) {
      if (bit & skip) continue;
      const nrm = newell(pts);
      const cen = pts.reduce((s, q) => s.add(q), V(0, 0, 0)).multiplyScalar(1 / pts.length);
      if (nrm.dot(cen) < 0) { pts.reverse(); nrm.negate(); }
      const ax = Math.abs(nrm.x), ay = Math.abs(nrm.y), az = Math.abs(nrm.z);
      const uvs = [];
      for (const q of pts) { if (ax >= ay && ax >= az) uvs.push(q.z * Math.sign(nrm.x) + hz, q.y + hy); else if (ay >= az) uvs.push(q.x + hx, q.z + hz); else uvs.push(q.x * Math.sign(nrm.z) + hx, q.y + hy); }
      this.poly(M, pts, nrm, uvs);
    }
  }
  // add an arbitrary BufferGeometry (indexed or not) transformed by M; uvScale multiplies uv
  add(M, g, uvScale = 1) {
    const pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv; const o = this.p.length / 3;
    _m3.getNormalMatrix(M);
    for (let i = 0; i < pa.count; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(na, i).applyMatrix3(_m3).normalize(); this.n.push(_n.x, _n.y, _n.z);
      if (ua) this.u.push(ua.getX(i) * uvScale, ua.getY(i) * uvScale); else this.u.push(0, 0);
    }
    this.pushC(pa.count);
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(o + g.index.getX(i));
    else for (let i = 0; i < pa.count; i++) this.i.push(o + i);
  }
  cyl(M, r0, r1, h, seg = 10, open = false) {
    const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open);
    const ua = g.attributes.uv; const circ = Math.PI * (r0 + r1);
    for (let i = 0; i < ua.count; i++) ua.setXY(i, ua.getX(i) * circ, ua.getY(i) * h);
    this.add(M, g); g.dispose();
  }
  tube(points, r, seg = 6, closed = false, tubular) {
    const curve = new THREE.CatmullRomCurve3(points, closed);
    const g = new THREE.TubeGeometry(curve, tubular || Math.max(4, points.length * 3), r, seg, closed);
    this.add(new THREE.Matrix4(), g); g.dispose();
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    if (this.vc) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.p.length / 3 > 65535) g.setIndex(new THREE.Uint32BufferAttribute(this.i, 1)); else g.setIndex(new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
function newell(pts) { const n = new THREE.Vector3(); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); } return n.normalize(); }

// shared instanced geometries are registered here: key -> {geom, mat}
export const ITYPE = {};
export function regInst(key, geom, mat) { ITYPE[key] = { geom, mat }; }

// a Sink collects geometry for one chunk at one level of detail
export class Sink {
  constructor() { this.geos = {}; this.inst = {}; this.objs = []; this.colors = {}; }
  g(key) {
    const vc = VCOL[key];
    if (vc) { const g = this.geos.vc || (this.geos.vc = new Geo(true)); g.setColor(vc[0], vc[1]); return g; }
    return this.geos[key] || (this.geos[key] = new Geo());
  }
  i(key, M, color) { (this.inst[key] || (this.inst[key] = [])).push(M); if (color !== undefined) (this.colors[key] || (this.colors[key] = []))[this.inst[key].length - 1] = color; }
  obj(o) { this.objs.push(o); }
  build() {
    const grp = new THREE.Group(); let tris = 0;
    for (const [k, geo] of Object.entries(this.geos)) {
      if (!geo.i.length) continue;
      const mat = typeof k === 'string' && k.startsWith('#') ? this.customMat[k] : MAT[k];
      const m = new THREE.Mesh(geo.geometry(), mat || MAT.dark); grp.add(m); tris += geo.tris;
    }
    for (const [k, list] of Object.entries(this.inst)) {
      const t = ITYPE[k]; if (!t || !list.length) continue;
      const im = new THREE.InstancedMesh(t.geom, t.mat, list.length);
      list.forEach((M, j) => im.setMatrixAt(j, M));
      const cols = this.colors[k];
      if (cols) { const c = new THREE.Color(); for (let j = 0; j < list.length; j++) { c.set(cols[j] ?? 0xffffff); im.setColorAt(j, c); } }
      im.computeBoundingSphere(); im.computeBoundingBox && im.computeBoundingBox();
      im.userData.key = k; grp.add(im);
      tris += list.length * (t.geom.index ? t.geom.index.count : t.geom.attributes.position.count) / 3;
    }
    for (const o of this.objs) { grp.add(o); o.traverse(x => { if (x.isMesh && x.geometry) tris += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3; }); }
    grp.userData.tris = tris;
    return grp;
  }
}
Sink.prototype.customMat = {};
export const customMat = Sink.prototype.customMat;

// matrix helpers
export const M4 = () => new THREE.Matrix4();
const _t = new THREE.Matrix4(), _r = new THREE.Matrix4();
export function at(F, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = F.clone().multiply(_t.makeTranslation(x, y, z));
  if (rx || ry || rz) m.multiply(_r.makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')));
  return m;
}
export function frameOf(S, d, nrm) { const m = new THREE.Matrix4().makeBasis(d, UP, nrm); m.setPosition(S); return m; }
export function disposeGroup(g) { g.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.isMesh && !o.userData.sharedGeom) o.geometry.dispose(); }); }
