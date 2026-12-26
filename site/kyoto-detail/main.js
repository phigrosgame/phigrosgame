import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MAT, Sink, customMat, makeMaterials, streamHiTextures, texCount, disposeGroup, ITYPE } from './core.js';
import { makePlots, plotFootprint, H, walkable, TOP, ZONES, STREETS } from './plan.js';
import { shopZones, makeRoomMaterial, makeSteamMaterial, steamTime } from './interiors.js';
import { planPoles } from './clutter.js';
import { makeWearMaterials } from './wear.js';
import { makePlantMaterials, plantChunks } from './plants.js';
import { loadPeople, makePerson, disposePerson, hasPeople } from './people.js';
import { loadGlyphs } from './signs.js';
import { initHouseParts, styleFor, buildHouse } from './house.js';
import { initWorldParts, pavingChunks, canalChunks, specialChunks, groundAndTown } from './world.js';

const T0 = performance.now();
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const SHOT = Q.has('shot');
const isPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);
const NATIVE = window.devicePixelRatio || 1;
const resLevels = [1, Math.min(NATIVE, 1.5), Math.min(NATIVE, 2), NATIVE];
let resIdx = isPhone ? 1 : 2;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: SHOT });
renderer.setPixelRatio(SHOT ? 1 : resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xc4d3e0); scene.fog = new THREE.Fog(FOG, 90, 420); scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 700); camera.rotation.order = 'YXZ';

function prog(f, t) { if (Q.has('timing')) console.log('PHASE ' + Math.round(performance.now() - T0) + ' ' + arguments[1]); $('bar').firstChild.style.width = (f * 100).toFixed(0) + '%'; $('lt').textContent = t; }

// ---------- chunks: each has a coarse and a fine version ----------
const chunks = [];
let plots = [];
function registerChunks() {
  plots = makePlots();
  plots.forEach((p, i) => {
    const st = styleFor(p, i); p.style = st;
    if (p.kind === 'ramen' || p.kind === 'wagashi') ZONES.push(...shopZones(p, st));
    const mid = p.S.clone().lerp(p.E, 0.5).addScaledVector(p.n, -p.depth / 2); mid.y = Math.min(p.hS, p.hE) + 4;
    const door = p.S.clone().lerp(p.E, 0.5).addScaledVector(p.n, 0.8); door.y = Math.max(p.hS, p.hE) + 1.5;
    chunks.push({ id: 'house' + i, kind: 'house', center: mid, radius: Math.hypot(p.w, p.depth) / 2 + 2, build: lv => buildHouse(p, st, lv), plot: p, door });
  });
  planPoles(plots);
  for (const c of [...pavingChunks(), ...canalChunks(), ...specialChunks(), ...plantChunks()]) chunks.push(c);
  for (const c of chunks) { c.level = -1; c.groups = [null, null]; c.tris = [0, 0]; }
}
// all coarse versions are packed into one BatchedMesh per material (few draw calls); a chunk's coarse
// instances are hidden while its fine version is shown
function buildCoarseBatches() {
  const per = {};
  for (const c of chunks) {
    const S = c.build(0); c.coarse = []; c.tris[0] = 0;
    for (const [k, geo] of Object.entries(S.geos)) { if (!geo.i.length) continue; const g = geo.geometry(); (per[k] || (per[k] = [])).push([c, g]); c.tris[0] += geo.tris; }
    if (S.objs.length || Object.keys(S.inst).length) { const extra = new Sink(); extra.objs = S.objs; extra.inst = S.inst; extra.colors = S.colors; c.groups[0] = extra.build(); scene.add(c.groups[0]); }
  }
  for (const [k, list] of Object.entries(per)) {
    let nv = 0, ni = 0; for (const [, g] of list) { nv += g.attributes.position.count; ni += g.index.count; }
    const bm = new THREE.BatchedMesh(list.length, nv, ni, MAT[k] || MAT.dark);
    for (const [c, g] of list) { const gid = bm.addGeometry(g); const iid = bm.addInstance(gid); c.coarse.push([bm, iid]); g.dispose(); }
    scene.add(bm); coarseBatches.push(bm);
  }
  for (const c of chunks) c.level = 0;
}
const coarseBatches = [];
// fine versions: plain geometry goes into one growing BatchedMesh per material (one draw call per material
// for the whole street); instanced parts and special objects stay as their own meshes per chunk
const persons = new Set(); // everyone currently spawned (in fine chunks or on the street)
const pools = {}; const NOPOOL = new Set(Q.has('plaindecal') ? ['shade', 'grime'] : []);
function poolMat(k) { return (k.startsWith('#') ? Sink.prototype.customMat[k] : MAT[k]) || MAT.dark; }
function poolAdd(k, g) {
  const v = g.attributes.position.count, n = g.index.count;
  let P = pools[k];
  if (!P) {
    const nv = Math.max(70000, v * 3), ni = Math.max(nv * 2, n * 3);
    const bm = new THREE.BatchedMesh(64, nv, ni, poolMat(k)); bm.userData.key = 'pool:' + k; bm.frustumCulled = false; bm.sortObjects = false;
    scene.add(bm); P = pools[k] = { bm, used: 0 };
  }
  const bm = P.bm;
  if (bm._nextVertexStart + v > bm._maxVertexCount || bm._nextIndexStart + n > bm._maxIndexCount) {
    bm.optimize();
    if (bm._nextVertexStart + v > bm._maxVertexCount || bm._nextIndexStart + n > bm._maxIndexCount)
      bm.setGeometrySize(Math.ceil(Math.max(bm._maxVertexCount, (bm._nextVertexStart + v) * 1.4)), Math.ceil(Math.max(bm._maxIndexCount, (bm._nextIndexStart + n) * 1.4)));
  }
  if (P.used >= bm.maxInstanceCount) bm.setInstanceCount(bm.maxInstanceCount * 2);
  const gid = bm.addGeometry(g); bm.addInstance(gid); P.used++;
  return [P, gid];
}
// instanced parts (roof tiles, pavers, bamboo...) of every fine chunk share one InstancedMesh per kind: one draw call per kind
const ipools = {}; const ZERO = new THREE.Matrix4().makeScale(0, 0, 0), WHITE = new THREE.Color(1, 1, 1), _ic = new THREE.Color();
function ipoolGrow(P, cap) {
  const t = ITYPE[P.k]; const im = new THREE.InstancedMesh(t.geom, t.mat, cap); im.frustumCulled = false; im.userData.key = 'ipool:' + P.k;
  if (P.im) { im.instanceMatrix.array.set(P.im.instanceMatrix.array); if (P.im.instanceColor) { im.setColorAt(0, WHITE); im.instanceColor.array.set(P.im.instanceColor.array); } scene.remove(P.im); P.im.dispose(); }
  for (let j = P.cap; j < cap; j++) im.setMatrixAt(j, ZERO);
  P.im = im; P.cap = cap; im.count = P.top; scene.add(im);
}
function ipoolAdd(k, list, cols) {
  let P = ipools[k];
  if (!P) { P = ipools[k] = { k, im: null, cap: 0, top: 0, free: [] }; ipoolGrow(P, Math.max(2048, list.length * 2)); }
  const slots = [];
  for (let j = 0; j < list.length; j++) { let s = P.free.pop(); if (s === undefined) { if (P.top >= P.cap) ipoolGrow(P, P.cap * 2); s = P.top++; } slots.push(s); }
  const im = P.im;
  if (cols && !im.instanceColor) { for (let j = 0; j < P.cap; j++) im.setColorAt(j, WHITE); }
  for (let j = 0; j < list.length; j++) { im.setMatrixAt(slots[j], list[j]); if (im.instanceColor) im.setColorAt(slots[j], cols ? _ic.set(cols[j] ?? 0xffffff) : WHITE); }
  im.count = P.top; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  return [P, slots];
}
function ipoolDrop([P, slots]) {
  for (const s of slots) { P.im.setMatrixAt(s, ZERO); P.free.push(s); }
  P.im.instanceMatrix.needsUpdate = true;
}
function setLevel(c, lv) {
  if (c.level === lv || lv < 1) return;
  if (c.level >= 1) dropFine(c);
  const S = c.build(lv); c.fine = []; let tris = 0; const keep = {};
  for (const [k, geo] of Object.entries(S.geos)) { if (!geo.i.length) continue; if (NOPOOL.has(k)) { keep[k] = geo; continue; } const g = geo.geometry(); c.fine.push(poolAdd(k, g)); tris += geo.tris; g.dispose(); }
  S.geos = keep;
  c.ifine = [];
  for (const [k, list] of Object.entries(S.inst)) { if (!list.length || !ITYPE[k]) continue; c.ifine.push(ipoolAdd(k, list, S.colors[k])); tris += list.length * (ITYPE[k].geom.index ? ITYPE[k].geom.index.count : ITYPE[k].geom.attributes.position.count) / 3; }
  S.inst = {};
  const g = S.build(); c.groups[1] = g; c.tris[1] = tris + g.userData.tris; scene.add(g);
  c.persons = (S.people || []).map((sl, k) => makePerson(Object.assign({ seed: c.id.length * 31 + k * 7 + Math.round(sl.pos.x * 3 + sl.pos.z) }, sl))).filter(Boolean);
  for (const P of c.persons) { P.indoor = true; scene.add(P.obj); persons.add(P); }
  if (S.zones) { c.zones = S.zones; ZONES.push(...S.zones); }
  if (lv === 1 && c.level < 1) flog.push([logClock(), '細節', c.id, Math.round(c.dist)]);
  if (lv === 2) ilog.push(`${logClock().toFixed(1)} s 載入室內 ${c.id}（${roleOfName(c.plot.style)}${c.plot.style.shop ? '・' + c.plot.style.name : ''}，${c.persons.length} 人）`);
  for (const [bm, id] of c.coarse) bm.setVisibleAt(id, false);
  if (c.groups[0]) c.groups[0].visible = false;
  c.level = lv;
}
function dropFine(c) {
  if (c.level >= 1) flog.push([logClock(), '卸下', c.id, Math.round(c.dist)]);
  if (c.level === 2) ilog.push(`${logClock().toFixed(1)} s 卸下室內 ${c.id}`);
  if (c.groups[1]) { scene.remove(c.groups[1]); disposeGroup(c.groups[1]); c.groups[1] = null; }
  if (c.fine) { for (const [P, gid] of c.fine) { P.bm.deleteGeometry(gid); P.used--; } c.fine = null; }
  if (c.ifine) { for (const h of c.ifine) ipoolDrop(h); c.ifine = null; }
  if (c.persons) { for (const P of c.persons) { scene.remove(P.obj); persons.delete(P); disposePerson(P); } c.persons = null; }
  if (c.zones) { for (const z of c.zones) { const i = ZONES.indexOf(z); if (i >= 0) ZONES.splice(i, 1); } c.zones = null; }
  for (const [bm, id] of c.coarse) bm.setVisibleAt(id, true);
  if (c.groups[0]) c.groups[0].visible = true;
  c.level = 0;
}
const ilog = []; // interior load / unload log (shown in the report)
const flog = []; // street blocks switching between rough and detailed
let simClock = null; const logClock = () => simClock ?? performance.now() / 1000;

const frustum = new THREE.Frustum(), projM = new THREE.Matrix4(), sph = new THREE.Sphere();
const FINE_NEAR = 26, FINE_VIEW = 56, DROP = 85, MAX_FINE = isPhone ? 26 : 52;
let fineIdle = false, noInterior = false; // true once the scheduler has nothing left to sharpen from where you stand
let lastBuildMs = 0, fineCount = 0;
function schedule() {
  projM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(projM);
  let best = null, bs = Infinity; fineCount = 0;
  for (const c of chunks) {
    const d = Math.max(0, camera.position.distanceTo(c.center) - c.radius);
    sph.set(c.center, c.radius); const vis = frustum.intersectsSphere(sph);
    c.dist = d; c.vis = vis;
    if (c.level >= 1) { fineCount++; if (d > DROP) dropFine(c); continue; }
    if (d < FINE_NEAR || (vis && d < FINE_VIEW)) { const s = d * (vis ? 1 : 2.5); if (s < bs) { bs = s; best = c; } }
  }
  if (best && fineCount >= MAX_FINE) { // make room: drop the fine chunk that matters least, if it matters less than the candidate
    let worst = null, ws = -1; for (const c of chunks) if (c.level >= 1) { const s = c.dist * (c.vis ? 1 : 2.5); if (s > ws) { ws = s; worst = c; } }
    if (worst && ws > bs + 4) { dropFine(worst); fineCount--; } else best = null;
  }
  fineIdle = !best;
  if (best) { const t = performance.now(); setLevel(best, 1); lastBuildMs = performance.now() - t; if (!loadInfo.allFine) loadInfo.buildMs = (loadInfo.buildMs || 0) + lastBuildMs; return; }
  // interiors: the nearest house within 11 m of its door gets its rooms; leave them beyond 17 m
  if (noInterior) return;
  let ib = null, id2 = 1e9, open = 0;
  for (const c of chunks) {
    if (c.kind !== 'house' || c.plot.kind === 'ramen' || c.plot.kind === 'wagashi') continue;
    const dd = camera.position.distanceTo(c.door);
    if (c.level === 2) { open++; if (dd > 17) { setLevel(c, 1); return; } }
    else if (c.level === 1 && dd < 11 && dd < id2) { id2 = dd; ib = c; }
  }
  if (ib && open < 4) { const t = performance.now(); setLevel(ib, 2); lastBuildMs = performance.now() - t; }
}

// ---------- controls ----------
const pos = new THREE.Vector3(0, 1.6, 41); let yaw = 0, pitch = 0.06, fly = false;
const keys = {}; addEventListener('keydown', e => { keys[e.code] = true; }); addEventListener('keyup', e => { keys[e.code] = false; });
const joy = { x: 0, y: 0, id: null }; const joyEl = $('joy'), joyKnob = joyEl.firstChild;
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

// ---------- spots (scrollable bar: native scroll + drag fallback) ----------
const eye = (x, z) => H(x, z) + 1.6;
const spots = [
  { n: '入口', p: [0, eye(0, 41), 41], yaw: 0, pitch: 0.05 },
  { n: '和菓子店', p: [1.4, eye(1.4, 35), 35], yaw: Math.PI / 2 - 0.55, pitch: 0.06 },
  { n: '和菓子店裡', p: [-3.6, 0, 28.2], yaw: 2.29, pitch: -0.1, inside: true },
  { n: '石橋看水道', p: [0.6, eye(0, 12), 12], yaw: -Math.PI / 2 + 0.15, pitch: -0.12 },
  { n: '抬頭看屋簷', p: [-1.2, eye(-1.2, -12), -12], yaw: Math.PI / 2 - 0.35, pitch: 0.62 },
  { n: '小巷看神社', p: [-4.5, eye(-4.5, -5), -5], yaw: Math.PI / 2, pitch: 0.05 },
  { n: '拉麵店', p: [-1.8, eye(-1.8, -21), -21], yaw: -Math.PI / 2 + 0.55, pitch: 0.1 },
  { n: '拉麵店裡', p: [3.4, 0, -29], yaw: -Math.PI / 2, pitch: -0.08, inside: true },
  { n: '轉角斜坡', p: [3, eye(3, -45), -45], yaw: -Math.PI / 2, pitch: 0.06 },
  { n: '霓虹死巷', p: [61.5, eye(61.5, -75), -75], yaw: -Math.PI / 2, pitch: 0.3 },
  { n: '石階往上', p: [48, eye(48, -100), -100], yaw: 0, pitch: 0.28 },
  { n: '塔下回看', p: [48, TOP + 1.6, -127], yaw: Math.PI, pitch: -0.12 },
  { n: '屋頂高度', p: [0, 9, 20], yaw: 0, pitch: -0.12, fly: true },
  { n: '高處俯瞰', p: [-35, 48, 60], yaw: -0.55, pitch: -0.55, fly: true },
  { n: '廣場楓樹', p: [3.5, eye(3.5, 33), 33], yaw: -0.69, pitch: 0.16 },
  { n: '神社', p: [-38.5, 0, -5], yaw: Math.PI / 2, pitch: 0.06 },
  { n: '市場', p: [5, eye(5, 52), 52], yaw: -1.3, pitch: 0.04 },
  { n: '公園池塘', p: [-13.5, eye(-13.5, -61.5), -61.5], yaw: 0.8, pitch: -0.02 },
  { n: '水道邊步道', p: [-5, eye(-5, 17.3), 17.3], yaw: Math.PI / 2, pitch: 0.04 },
  { n: '北邊長街', p: [60, eye(60, 69.5), 69.5], yaw: Math.PI / 2, pitch: 0.05 },
  { n: '最北大街', p: [-55, eye(-55, 93.5), 93.5], yaw: -Math.PI / 2, pitch: 0.05 },
  { n: '南邊長街', p: [40, eye(40, -97.5), -97.5], yaw: Math.PI / 2, pitch: 0.05 },
  { n: '拉麵吧台', p: [8.7, 0, -28.5], yaw: Math.PI / 2 - 0.25, pitch: -0.3, inside: true },
  { n: '拉麵店售票機', p: [4.7, 0, -26.9], yaw: 0.87, pitch: -0.1, inside: true },
];
let flyTo = null;
const spotBar = $('spots'); let drag = null, dragMoved = false;
spotBar.addEventListener('pointerdown', e => { drag = { x: e.clientX, s: spotBar.scrollLeft, id: e.pointerId }; dragMoved = false; });
spotBar.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 6) { dragMoved = true; spotBar.scrollLeft = drag.s - dx; } });
const endDrag = () => { drag = null; }; spotBar.addEventListener('pointerup', endDrag); spotBar.addEventListener('pointercancel', endDrag);
for (const s of spots) {
  const b = document.createElement('button'); b.textContent = s.n;
  b.onclick = () => { if (dragMoved) return; goSpot(s); };
  spotBar.appendChild(b);
}
$('spL').onclick = () => spotBar.scrollBy({ left: -spotBar.clientWidth * 0.7, behavior: 'smooth' });
$('spR').onclick = () => spotBar.scrollBy({ left: spotBar.clientWidth * 0.7, behavior: 'smooth' });
function spotPos(s) { const v = new THREE.Vector3(...s.p); if (!s.fly) v.y = H(v.x, v.z) + 1.6; return v; }
function goSpot(s) { if (!!s.fly !== fly) toggleFly(); flyTo = { t: 0, p0: pos.clone(), p1: spotPos(s), y0: yaw, y1: s.yaw, q0: pitch, q1: s.pitch }; newSeg('景點 ' + s.n); hideHint(); }
function toggleFly() { fly = !fly; $('bFly').textContent = fly ? '飛行' : '走路'; $('bFly').classList.toggle('on', fly); if (!fly) { if (!walkable(pos.x, pos.z)) pos.set(0, 1.6, 41); pos.y = H(pos.x, pos.z) + 1.6; } }
$('bFly').onclick = toggleFly;

// ---------- UI + stats ----------
function resLabel() { $('bRes').textContent = '解析度 ' + resLevels[resIdx].toFixed(2) + 'x'; }
$('bRes').onclick = () => { resIdx = (resIdx + 1) % resLevels.length; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); newSeg('換解析度'); };
resLabel();
let showStats = !SHOT;
$('bStat').onclick = e => { showStats = !showStats; $('stats').style.display = showStats ? '' : 'none'; e.target.classList.toggle('on', showStats); };
const credits = `京都細節版街區：主街會轉彎、有坡道，24 條街巷、一條水道和石拱橋、巷底小神社、石階上五重塔，入口旁的小廣場、北邊的市場廣場和南邊有池塘紅橋的公園。

細節做法：屋頂是一片一片的桟瓦（每片有 S 形斷面和前緣厚度，軒先那排有萬十），屋脊有疊瓦、白漆和鬼瓦；千本格子、蟲籠窗、犬矢來每根竹子、雨水管和管夾、卯建、鐵皮加蓋、冷氣室外機、物干台、天線。招牌是用字型輪廓直接擠出的立體字、刻進木頭的凹字、燈箱和霓虹管，掛在有螺絲和鍊子的鐵架上。

每一棟臨街的房子都可以走進去。離門口還遠時，窗戶和門後面是一張會隨角度變深的假室內圖；走到門口 11 公尺內才把真正的房間載入（最多同時 4 間），走遠到 17 公尺就卸下。房間有住家（榻榻米、矮桌、廚房、樓梯）、小吃店、咖啡茶館、旅館、理髮店和各種商店，裡面有人在煮麵、吃東西、聊天、顧店、澆花。拉麵店和和菓子店有更多細節（湯鍋冒蒸氣、售票機、展示櫃、小庭院）。街上也有人在走路、聊天、講電話、坐長椅。街上有腳踏車、盆栽、垃圾桶、電錶、販賣機、郵筒、水溝蓋，電線桿有橫擔、礙子、變壓器和接到每棟房子的電線。

磨損和光影：屋簷下、牆腳、腳踏車和盆栽底下的暗影是事先畫好的貼片（不是即時光影），牆上有水漬、鏽痕、裂縫、剝落、青苔，水道牆有水線，石階每一階的內角有暗影。

植物：廣場有一棵紅葉大楓樹和兩棵小楓樹，神社有楓樹、松樹和竹子，石階兩旁是竹林，水道邊有垂柳，石縫和牆腳長小草，水道牆上有爬藤。葉子是照片葉片剪成楓葉、竹葉、柳葉的小片，不是球。

沒有光線追蹤、沒有即時陰影和反射。

邊走邊變清楚：一進來是粗略版本，你看向哪裡、靠近哪裡，那一塊就換成細節版；照片材質先用小圖，之後在背景一次三組換成 2K（WebP，在背景執行緒解碼）。遠處背景房子和人物模型在你能走之後才載入；從走得到的地方看不到的背景房子已事先算好刪掉。

照片材質（Poly Haven，CC0）：Japanese Stone Wall、Mossy Stone Wall、Japanese Wooden Wall、Japanese Cedar Planks、Hinoki Planks、Dark Wood、White Stucco、Clay Plaster、Plastered Wall、Painted Plaster Wall、Concrete Tile Facade、Brushed Concrete、Bamboo Wall、Corrugated Iron 02、Rusty Corrugated Iron、Metal Plate、Gravel Floor、Rock Pitted Mossy、Tatami Mat、Grey Roof 01
樹皮：Japanese Zelkova Bark（Poly Haven，CC0）；葉片和小草的照片：取自 Poly Haven 的 Island Tree 01、Grass Medium 01 模型貼圖（CC0）
天空：Kloofendal 48d Partly Cloudy（Poly Haven，CC0），晴天有雲的天空，光從天空貼圖來，沒有即時陰影
草地：Leafy Grass（Poly Haven，CC0）
人物和動作：Quaternius 的 Universal Animation Library 1、2（CC0），用 meshopt 壓縮過，衣服顏色每個人不同
字型：Noto Serif CJK、Noto Sans CJK（SIL Open Font License）
店名都是虛構的。`;
$('bCred').onclick = () => { const p = $('panel'); if (p.style.display === 'block') { p.style.display = 'none'; return; } p.innerHTML = '<b>關於這個場景</b><pre>' + credits + '</pre>'; p.style.display = 'block'; };
$('panel').onclick = () => { $('panel').style.display = 'none'; };
const segs = []; let seg = null;
let gpu = ''; try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { }
function newSeg(why) { if (seg && seg.f.length) segs.push(seg); seg = { label: `${resLevels[resIdx].toFixed(2)}x${fly ? '／飛行' : ''}`, why, f: [], tris: 0, calls: 0 }; }
function segStats(sg) { const s = [...sg.f].sort((a, b) => a - b); const n = s.length; if (!n) return null; const sum = s.reduce((a, b) => a + b, 0); return { n, dur: sum / 1000, fps: n / (sum / 1000), p90: s[Math.floor(n * 0.9)], low: 1000 / s[Math.min(n - 1, Math.floor(n * 0.99))], tris: sg.tris / n, calls: sg.calls / n }; }
const loadInfo = {}; let texDone = 0, townCount = 0, townAll = 0;
function report() {
  const all = [...segs, seg].filter(x => x && x.f.length);
  const lines = all.map((sg, k) => { const st = segStats(sg); if (!st || st.dur < 1.5) return null; return `${k + 1}. ${sg.label}（${sg.why}）${st.dur.toFixed(0)} 秒：平均 ${st.fps.toFixed(1)} fps，p90 ${st.p90.toFixed(1)} ms，最差 1% ${st.low.toFixed(1)} fps，畫面中 ${(st.tris / 1e6).toFixed(2)}M 面，${st.calls.toFixed(0)} calls`; }).filter(Boolean);
  const i = renderer.info; const fineTris = chunks.reduce((a, c) => a + (c.level >= 1 ? c.tris[1] : 0), 0);
  return `京都細節版街區 v3（第 1 到 15 步）實測
GPU：${gpu}
畫面：${innerWidth}x${innerHeight} DPR ${NATIVE.toFixed(2)}，現在渲染 ${resLevels[resIdx].toFixed(2)}x
場景：${plots.length} 棟臨街房子、背景 ${townCount} 棟（從走得到的地方看不到的 ${townAll - townCount} 棟已刪掉），分成 ${chunks.length} 塊；目前細節版 ${fineCount} 塊（${(fineTris / 1e6).toFixed(1)}M 面），材質 2K ${texDone}/${texCount()}，細節合併成 ${Object.keys(pools).length} 個批次
分段：
${lines.join('\n') || '（還不到 2 秒）'}
現在：畫面中 ${(i.render.triangles / 1e6).toFixed(2)}M 面，${i.render.calls} calls，最近一次換細節花 ${lastBuildMs.toFixed(0)} ms
載入：可以走 ${loadInfo.first || '-'} ms，全部細節 ${loadInfo.allFine || '-'} ms
室內載入紀錄（最近）：
${ilog.slice(-10).join('\n') || '（還沒有走近房子）'}
UA：${navigator.userAgent}`;
}
$('bCopy').onclick = async () => { const txt = report(); try { await navigator.clipboard.writeText(txt); $('bCopy').textContent = '已複製'; } catch (e) { const p = $('panel'); p.innerHTML = '<b>長按選取複製</b><pre>' + txt + '</pre>'; p.style.display = 'block'; } setTimeout(() => $('bCopy').textContent = '複製報告', 1500); };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// people on the streets: walkers going back and forth, people standing and talking, shoppers, park visitors
function streetPeople() {
  if (!hasPeople()) return;
  const G = (x, z) => H(x, z, true);
  const V3 = (x, z) => new THREE.Vector3(x, G(x, z), z);
  const walk = [[[-1.2, 40], [-1.2, 20], [-0.8, 4], [-1.1, -20], [-1.3, -40]], [[1.2, -38], [1.0, -10], [1.2, 6]], [[-55, 17], [-25, 17.6], [-5, 17.2]], [[25, 17], [60, 17.5]], [[-30, 68], [10, 69], [60, 70]], [[-37.5, 25], [-37.5, 62]], [[42.5, 24], [42.5, 60]], [[1, 50], [1, 68]], [[-37.5, -50], [-37.5, -92]], [[22.5, -52], [22.5, -90]], [[82.5, -52], [82.5, -110]], [[48, -50], [48, -100]], [[-50, -97], [30, -97.5]], [[-62.5, 25], [-62.5, 88]], [[-50, 93], [60, 93.5]]];
  walk.forEach((pth, k) => { const P = makePerson({ seed: 500 + k, clip: k % 4 === 3 ? 'Walk_Formal_Loop' : k % 5 === 4 ? 'Walk_Carry_Loop' : 'Walk_Loop', outfit: k % 3 === 0 ? 'kimono' : 'casual', pos: V3(...pth[0]), path: pth.map(q => V3(...q)), ground: G, speed: k % 5 === 4 ? 0.9 : 1.15 }); if (P) { scene.add(P.obj); persons.add(P); } });
  const stand = [[6.5, 53, Math.PI, 'Idle_LookAround_Loop'], [9.9, 53.2, Math.PI, 'Idle_Talking_Loop'], [16.8, 57.4, 0, 'Idle_Talking_Loop'], [17.3, 58.4, Math.PI, 'Yes'], [23.6, 53, Math.PI, 'PickUp_Table'], [27, 57.5, 0.4, 'Idle_TalkingPhone_Loop'],
    [10, 21, 2.2, 'Idle_Talking_Loop'], [10.8, 20.2, -0.9, 'Idle_FoldArms_Loop'], [-40.5, -4.2, Math.PI / 2, 'Idle_Loop'], [-1.6, -30.5, Math.PI / 2, 'Idle_LookAround_Loop'], [-20, -64.5, 0.3, 'Farm_Watering'], [-12.5, 16.2, 0, 'Idle_Loop'], [60, -75, -Math.PI / 2, 'Idle_TalkingPhone_Loop'], [47, -105, 0, 'Idle_LookAround_Loop']];
  stand.forEach(([x, z, yaw, clip], k) => { const P = makePerson({ seed: 700 + k, clip, outfit: k % 3 === 1 ? 'kimono' : k % 4 === 2 ? 'shop' : 'casual', pos: V3(x, z), yaw }); if (P) { scene.add(P.obj); persons.add(P); } });
  for (const [x, z, a] of [[-31, -64, 0.4], [-16, -64, -0.4], [12, 55.2, 0], [19, 55.2, 0]]) { const P = makePerson({ seed: 900 + x, clip: 'Sitting_Idle_Loop', pos: V3(x + Math.sin(a) * 0.1, z + Math.cos(a) * 0.1), yaw: a + Math.PI, outfit: 'casual' }); if (P) { scene.add(P.obj); persons.add(P); } }
}
// each person is one draw call: show only the ones that can matter (indoor people from near the door, at most 22 at once)
const MAX_PPL = 22; const pplVis = [];
function updatePeople(dt) {
  pplVis.length = 0;
  for (const P of persons) {
    const d = P.obj.position.distanceTo(camera.position); sph.set(P.obj.position, 1.2);
    const show = d > 0.75 && d < (P.indoor ? 22 : 36) && (d < 3 || frustum.intersectsSphere(sph)); P.obj.visible = false; P._d = d; // never right in your face
    if (show) pplVis.push(P); else if (P.path) P.update(dt);
  }
  pplVis.sort((a, b) => a._d - b._d);
  for (let k = 0; k < pplVis.length; k++) { const P = pplVis[k]; if (k < MAX_PPL) { P.obj.visible = true; P.update(dt); } else if (P.path) P.update(dt); }
}
// ---------- offline: which background houses can be seen from walkable ground ----------
function bakeVisibility(cands, fps) {
  const t0 = performance.now();
  const occ = plots.map((p, i) => { const st = p.style; const base = Math.min(p.hS, p.hE), fl = Math.max(p.hS, p.hE) - base + 0.26; const storeys = st.type === 'machiya1' || st.type === 'nagaya' ? 1 : st.type === 'modern3' ? 3 : 2; const y2 = storeys === 1 ? fl + st.h1 : st.type.startsWith('modern') ? fl + st.h1 + (storeys - 1) * 2.9 : fl + st.h1 + 0.35 + st.h2; const f = fps[i]; return { x0: f.x0 + 0.1, x1: f.x1 - 0.1, z0: f.z0 + 0.1, z1: f.z1 - 0.1, y0: base - 5, y1: base + y2 - 0.3 }; });
  const pts = [];
  for (let x = -80; x < 100; x += 2) for (let z = -160; z < 100; z += 2) if (walkable(x, z) && !(Q.has('noTP') && z < -123.5)) pts.push([x, H(x, z) + 1.6, z]);
  const seg = (a, b, o) => { let t0 = 0, t1 = 1; for (const [ax, lo, hi] of [[0, o.x0, o.x1], [1, o.y0, o.y1], [2, o.z0, o.z1]]) { const d = b[ax] - a[ax]; if (Math.abs(d) < 1e-9) { if (a[ax] < lo || a[ax] > hi) return false; continue; } let u = (lo - a[ax]) / d, v = (hi - a[ax]) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false; } return t1 > 0.001 && t0 < 0.999; };
  // background houses block the view too (except the one being tested): grid of 8 m cells for speed
  cands.forEach((c, i) => occ.push({ x0: c.x0 + 0.1, x1: c.x1 - 0.1, z0: c.z0 + 0.1, z1: c.z1 - 0.1, y0: c.y - 5, y1: c.y + c.top - 0.2, self: i }));
  const G = 8, grid = new Map(), key = (gx, gz) => gx * 10007 + gz;
  occ.forEach((o, k) => { for (let gx = Math.floor(o.x0 / G); gx <= Math.floor(o.x1 / G); gx++) for (let gz = Math.floor(o.z0 / G); gz <= Math.floor(o.z1 / G); gz++) { const kk = key(gx, gz); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(k); } });
  let stamp = 0; const seen = new Int32Array(occ.length);
  const blockedBy = (a, b, self) => { stamp++; const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(L / 3)); for (let k = 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) { const list = grid.get(key(Math.floor(x / G) + dx, Math.floor(z / G) + dz)); if (!list) continue; for (const oi of list) { if (seen[oi] === stamp) continue; seen[oi] = stamp; const o = occ[oi]; if (o.self === self) continue; if (seg(a, b, o)) return true; } } } return false; };
  console.log('pts', pts.length, 'occ', occ.length);
  const keepIdx = [];
  cands.forEach((c, i) => {
    const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, yt = c.y + c.top, yr = yt + c.rise;
    const tg = [[cx, yr, cz], [c.x0, yt, c.z0], [c.x1, yt, c.z0], [c.x0, yt, c.z1], [c.x1, yt, c.z1], [cx, yr, c.z0 + 0.3], [cx, yr, c.z1 - 0.3], [c.x0, c.y + 1.5, cz], [c.x1, c.y + 1.5, cz], [cx, c.y + 1.5, c.z0], [cx, c.y + 1.5, c.z1]];
    // counts as seen only if, from one walkable point within 160 m, at least 3 of its 11 sample points are in view
    let vis = false;
    for (const p of pts) {
      if (Math.hypot(p[0] - cx, p[2] - cz) > 160) continue;
      let n = 0;
      for (const t of tg) { if (!blockedBy(p, t, i) && ++n >= 3) { vis = true; break; } }
      if (vis) break;
    }
    if (vis) keepIdx.push(i);
  });
  console.log('VIS ' + keepIdx.length + '/' + cands.length + ' in ' + (performance.now() - t0).toFixed(0) + 'ms');
  if (window.__save) window.__save('town_vis.json', 'data:application/json;base64,' + btoa(JSON.stringify(keepIdx)));
}

// ---------- boot ----------
async function boot() {
  prog(0.05, '載入字型');
  // start every download at once; only the street itself is awaited before you can walk
  const OLDLOAD = Q.has('oldload');
  // sky lighting: a small HDR shipped as base64 in .json (the page host doesn't serve .hdr files on a public link)
  const hdrUrl = OLDLOAD ? Promise.resolve('./env/kloofendal_48d_partly_cloudy_puresky_1k.hdr') : fetch('./env/sky_env_256.json').then(r => r.json()).then(j => { const s = atob(j.b64); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return URL.createObjectURL(new Blob([a])); }).catch(() => null);
  const hdrP = hdrUrl.then(u => u ? new Promise(r => new RGBELoader().load(u, r, undefined, () => r(null))) : null);
  const visP = Q.has('bakevis') ? Promise.resolve(null) : fetch('./town_vis.json').then(r => r.ok ? r.json() : null).catch(() => null);
  // people models come after you can walk (they only show up near you), except for still pictures
  let pplP = SHOT || OLDLOAD ? loadPeople().catch(e => console.log('people', e)) : null;
  const fontP = Promise.all([new FontFace('JDSerif', 'url(./font/serif.woff2)'), new FontFace('JDSans', 'url(./font/sans.woff2)')].map(f => f.load().then(x => document.fonts.add(x)))).catch(e => console.log('font', e));
  prog(0.15, '載入小圖材質');
  await Promise.all([fontP, makeMaterials(), loadGlyphs(), makePlantMaterials()]);
  if (SHOT || OLDLOAD) await pplP;
  makeRoomMaterial(); customMat['#steam'] = makeSteamMaterial(); makeWearMaterials(); initHouseParts(); initWorldParts();
  prog(0.35, '排街區');
  registerChunks(); prog(0.4, 'chunks');
  const fps = plots.map(plotFootprint);
  // background houses: only the ones that can be seen from somewhere you can walk (precomputed list)
  const visList = await visP; const keep = visList ? new Set(visList) : null;
  const addTown = () => { const town = groundAndTown(fps, keep); townCount = keep ? keep.size : town.count; townAll = town.cands.length; scene.add(town.build()); return town; };
  if (Q.has('bakevis')) { const town = addTown(); bakeVisibility(town.cands, fps); window.__shotsDone = true; return; }
  if (SHOT || OLDLOAD) addTown();
  prog(0.5, '天空');
  const pm = new THREE.PMREMGenerator(renderer);
  const hdr = await hdrP;
  if (hdr) { hdr.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(hdr).texture; scene.environmentIntensity = 1.0; scene.background = hdr; scene.backgroundIntensity = 1.0; }
  // sharper sky picture for the background (only what you see behind the roofs; lighting stays on the small one)
  if (OLDLOAD) new RGBELoader().load('./env/kloofendal_48d_partly_cloudy_puresky_2k.hdr', t => { t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; });
  const skyP = OLDLOAD ? Promise.resolve() : new Promise(r => new THREE.TextureLoader().load('./env/sky_bg.jpg', t => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.background = t; scene.backgroundIntensity = 1.0; r(); }, undefined, r));
  if (SHOT) await skyP;
  prog(0.7, '粗略版本');
  buildCoarseBatches(); if (SHOT || OLDLOAD) streetPeople();
  loadInfo.first = Math.round(performance.now() - T0); console.log('FIRST ' + loadInfo.first + ' ms');
  if (!SHOT && !OLDLOAD) { setTimeout(() => { addTown(); loadInfo.town = Math.round(performance.now() - T0); }, 30); (pplP = loadPeople().catch(e => console.log('people', e))).then(() => { streetPeople(); loadInfo.people = Math.round(performance.now() - T0); }); }
  $('load').style.opacity = 0; setTimeout(() => $('load').style.display = 'none', 700);
  newSeg('開始');
  if (SHOT) { await shots(); return; }
  setTimeout(() => streamHiTextures((n, t) => { texDone = n; if (n === t) loadInfo.texAll = Math.round(performance.now() - T0); }, ['japanese_cedar_planks', 'japanese_stone_wall', 'white_stucco', 'brushed_concrete', 'clay_plaster', 'dark_wood', 'japanese_wooden_wall', 'grey_roof_01']), 400);
  requestAnimationFrame(loop);
}

let last = performance.now(), statT = 0;
const fwd = new THREE.Vector3(), right = new THREE.Vector3();
function loop(now) {
  if (Q.has('timing') && now - (loop.tl || 0) > 4000) { loop.tl = now; console.log('T ' + Math.round(now - T0) + ' tex ' + texDone + '/' + texCount() + ' fine ' + fineCount + ' allFine ' + loadInfo.allFine + ' pend ' + chunks.filter(c => c.level < 1 && (c.dist < FINE_NEAR || (c.vis && c.dist < FINE_VIEW))).length); }
  if (Q.has('timing') && !loadInfo.sharp && loadInfo.allFine && texDone >= texCount()) { loadInfo.sharp = Math.round(performance.now() - T0); console.log('SHARP ' + loadInfo.sharp + ' ms (fine ' + loadInfo.allFine + ', build cpu ' + Math.round(loadInfo.buildMs) + ' ms, tex ' + loadInfo.texAll + ')'); window.__shotsDone = true; }
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (seg) { seg.f.push(dt * 1000); seg.tris += renderer.info.render.triangles; seg.calls += renderer.info.render.calls; }
  if (flyTo) {
    flyTo.t = Math.min(1, flyTo.t + dt / 1.2); const e = flyTo.t < 0.5 ? 2 * flyTo.t * flyTo.t : 1 - Math.pow(-2 * flyTo.t + 2, 2) / 2;
    pos.lerpVectors(flyTo.p0, flyTo.p1, e); let dy = flyTo.y1 - flyTo.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw = flyTo.y0 + dy * e; pitch = flyTo.q0 + (flyTo.q1 - flyTo.q0) * e;
    if (flyTo.t >= 1) flyTo = null;
  } else {
    let mx = joy.x, mz = joy.y;
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (mx || mz) {
      const sp = (fly ? 9 : 3.2) * (keys.ShiftLeft ? 2.5 : 1) * dt;
      fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      if (fly) fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      const nx = pos.x + (fwd.x * -mz + right.x * mx) * sp, nz = pos.z + (fwd.z * -mz + right.z * mx) * sp;
      if (fly) { pos.x = nx; pos.z = nz; pos.y += fwd.y * -mz * sp; }
      else { if (walkable(nx, pos.z)) pos.x = nx; if (walkable(pos.x, nz)) pos.z = nz; }
    }
    if (!fly) pos.y += (H(pos.x, pos.z) + 1.6 - pos.y) * Math.min(1, dt * 10);
  }
  camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0);
  camera.updateMatrixWorld();
  if (lastBuildMs < 45 || Math.random() < 0.5) schedule(); else lastBuildMs *= 0.7;
  if (!loadInfo.allFine && fineIdle && fineCount > 0) loadInfo.allFine = Math.round(performance.now() - T0);
  updatePeople(dt); steamTime.value = now / 1000;
  if (!Q.has('timing') || now - (loop.lr || 0) > 600) { renderer.render(scene, camera); loop.lr = now; }
  statT += dt;
  const pending = chunks.filter(c => c.level < 1 && (c.dist < FINE_NEAR || (c.vis && c.dist < FINE_VIEW))).length;
  $('stream').textContent = pending || texDone < texCount() ? `畫質提升中：附近還有 ${pending} 塊、2K 材質 ${texDone}/${texCount()}` : '';
  $('stream').style.display = $('stream').textContent ? '' : 'none';
  if (showStats && statT > 0.4) {
    statT = 0; const i = renderer.info;
    $('stats').textContent = `${(1 / dt).toFixed(0)} fps\n${(i.render.triangles / 1e6).toFixed(2)}M 面\n${i.render.calls} calls\n細節 ${fineCount}/${chunks.length}`;
  }
}

// ---------- offline screenshots (?shot) ----------
async function audit() {
  const out = [];
  const houses = chunks.filter(c => c.kind === 'house');
  let reach = 0, enter = 0, withPeople = 0, totalPeople = 0; const roles = {};
  for (const c of houses) {
    const p = c.plot; const sp = p.kind === 'ramen' || p.kind === 'wagashi'; const S = sp ? c.build(1) : c.build(2);
    const door = S.entrance || c.door; let ok = false; for (const d of [0, 0.6, 1.2, 1.8, 2.4, 3.0]) if (walkable(door.x + p.n.x * d, door.z + p.n.z * d)) ok = true;
    if (ok) reach++;
    const zones = sp ? 2 : (S.zones ? S.zones.length : 0); if (ok && zones) enter++;
    const np = (S.people || []).length; totalPeople += np; if (np) withPeople++;
    const r = sp ? (p.kind === 'ramen' ? '拉麵店' : '和菓子店') : roleOfName(p.style); roles[r] = (roles[r] || 0) + 1;
  }
  out.push(`臨街房子 ${houses.length} 棟；門口走得到 ${reach} 棟；其中能走進去 ${enter} 棟`);
  out.push(`有人在裡面的房間 ${withPeople} 間，室內人物共 ${totalPeople} 人；街上人物 ${[...persons].length} 人`);
  out.push('房間種類：' + Object.entries(roles).map(([k, v]) => k + ' ' + v).join('、'));
  // walkable area on a 2 m grid: the previous version's 8 streets vs today's 24 (interiors not counted)
  const OLD = [[-2.5, 2.5, -47.5, 44], [-2.5, 50.5, -47.5, -42.5], [45.5, 50.5, -124, -42.5], [-37, -2.5, -6.25, -3.75], [50.5, 80, -76.1, -73.9], [2.5, 20, 15.5, 33], [-49, -37, -11, 1], [30, 66, -152, -124]];
  const inRects = (R, x, z, top) => { for (const r of R) if (x > r[0] + 0.35 && x < r[1] - 0.35 && z > r[2] + 0.35 && z < r[3] - 0.35) { if (r === top && (x < 31 || x > 65 || z < -151)) return false; return true; } return false; };
  const NEW = STREETS.map(q => [q.x0, q.x1, q.z0, q.z1]); const topN = NEW[STREETS.findIndex(q => q.id === 'TP')];
  let nOld = 0, nNew = 0; const cv = document.createElement('canvas'); const PX = 3, X0 = -100, X1 = 112, Z0 = -170, Z1 = 126; cv.width = (X1 - X0) * PX; cv.height = (Z1 - Z0) * PX + 60; const g2 = cv.getContext('2d'); g2.fillStyle = '#f4f1ea'; g2.fillRect(0, 0, cv.width, cv.height);
  for (let x = X0 + 0.5; x < X1; x += 1) for (let z = Z0 + 0.5; z < Z1; z += 1) { const a = inRects(OLD, x, z, OLD[7]), b = inRects(NEW, x, z, topN); if (a) nOld++; if (b) nNew++; if (a || b) { g2.fillStyle = a ? '#d0533f' : '#3d7fd0'; g2.fillRect((x - 0.5 - X0) * PX, (z - 0.5 - Z0) * PX + 60, PX, PX); } }
  g2.fillStyle = '#222'; g2.font = '22px sans-serif'; g2.fillText(`可走範圍（1 公尺格點，五重塔在上）`, 10, 24); g2.fillText(`紅＝改版前 ${nOld} 平方公尺，紅＋藍＝改版後 ${nNew} 平方公尺，${(nNew / nOld).toFixed(2)} 倍`, 10, 50);
  if (window.__save) await window.__save('walkable_map.png', cv.toDataURL('image/png'));
  out.push(`可走面積（1 公尺格點，只算街道和廣場，不含室內；改版前的街道取自上一版的 plan.js）：改版前 ${nOld} 平方公尺，改版後 ${nNew} 平方公尺，${(nNew / nOld).toFixed(2)} 倍；俯視圖見 walkable_map.png`);
  // walk a route and record interior loads / unloads and street-block streaming
  for (const c of chunks) if (c.level >= 1) dropFine(c);
  ilog.length = 0; flog.length = 0; fly = false; const route = [[0, 40], [0, -44], [20, -45], [47, -45], [47, -75], [70, -75]];
  let tt = 0;
  for (let i = 1; i < route.length; i++) { const a = route[i - 1], b = route[i]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += 0.4) { const x = a[0] + (b[0] - a[0]) * d / L, z = a[1] + (b[1] - a[1]) * d / L; pos.set(x, H(x, z) + 1.6, z); yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])); camera.position.copy(pos); camera.rotation.set(0, yaw, 0); camera.updateMatrixWorld(); simClock = tt; for (let r = 0; r < 4; r++) schedule(); tt += 0.125; } }
  const loads = ilog.filter(l => l.includes('載入')).length, unl = ilog.filter(l => l.includes('卸下')).length;
  out.push(`沿路走一趟：主街往南、轉角、東邊坡道、霓虹死巷，共約 ${Math.round(tt * 3.2)} 公尺（每秒 3.2 公尺，${tt.toFixed(0)} 秒）。`);
  out.push(`街區分塊：沿路有 ${flog.filter(f => f[1] === '細節').length} 次從粗略換成細節版、${flog.filter(f => f[1] === '卸下').length} 次退回粗略（同時最多 ${MAX_FINE} 塊細節版，超過 ${DROP} 公尺一定退回）。`);
  out.push(`室內：載入 ${loads} 次、卸下 ${unl} 次（門口 11 公尺內載入，同時最多 4 間，離開 17 公尺卸下）。完整紀錄：`);
  out.push(...ilog);
  out.push('', '街區分塊紀錄（時間、動作、區塊、當時距離公尺）：');
  out.push(...flog.map(f => `${f[0].toFixed(1)} s ${f[1]} ${f[2]}（${f[3]} m）`));
  const txt = out.join('\n'); console.log(txt.slice(0, 380));
  if (window.__save) await window.__save('audit.txt', 'data:text/plain;base64,' + btoa(unescape(encodeURIComponent(txt))));
}
function roleOfName(st) { const n = st.name || ''; if (!st.shop) return '住家'; if (/焼鳥|おでん|蕎麦|寿司|居酒屋|天ぷら|うどん|スナック|BAR|カラオケ/.test(n)) return '小吃店'; if (/茶寮|喫茶|珈琲|甘味/.test(n)) return '咖啡茶館'; if (/旅館/.test(n)) return '旅館'; if (/理容/.test(n)) return '理髮店'; return '商店'; }
async function shots() {
  if (Q.has('audit')) { await audit(); window.__shotsDone = true; return; }
  prog(0.8, '2K 材質'); await streamHiTextures((n, t) => { texDone = n; if (n === t) loadInfo.texAll = Math.round(performance.now() - T0); });
  const list = (Q.get('spots') || '').split(',').filter(Boolean).map(Number);
  let todo = list.length ? list.map(i => spots[i]) : spots;
  if (Q.get('cam')) { const c = Q.get('cam').split(',').map(Number); todo = [{ n: 'cam', p: [c[0], c[1], c[2]], yaw: c[3], pitch: c[4], fly: true, fov: c[5] }]; }
  if (Q.get('house')) { // look into chosen houses from just inside their door
    todo = [];
    for (const hi of Q.get('house').split(',').map(Number)) {
      const c = chunks.filter(q => q.kind === 'house' && q.plot.kind !== 'ramen' && q.plot.kind !== 'wagashi')[hi]; if (!c) continue;
      const p = c.plot; const S0 = c.build(2); const e = S0.entrance; const n = p.n;
      const y = Math.max(p.hS, p.hE) + 0.26 + 1.6 + (S0.zones ? 0 : 0);
      todo.push({ n: c.id + '_' + roleOfName(p.style) + (p.style.shop ? '・' + p.style.name : ''), p: [e.x - n.x * 1.5, y, e.z - n.z * 1.5], yaw: Math.atan2(n.x, n.z), pitch: -0.12, fly: true, fov: 78, hc: c });
    }
  }
  if (Q.get('fakereal')) { // same house: from the street (picture interior) and from its door (real rooms)
    todo = [];
    for (const hi of Q.get('fakereal').split(',').map(Number)) {
      const c = chunks.filter(q => q.kind === 'house' && q.plot.kind !== 'ramen' && q.plot.kind !== 'wagashi')[hi]; if (!c) continue;
      const p = c.plot; const S0 = c.build(2); const e = S0.entrance; const n = p.n; const nm = c.id + '_' + roleOfName(p.style);
      const ox = e.x + n.x * 4.2, oz = e.z + n.z * 4.2;
      todo.push({ n: nm + '_1外面看是假室內', p: [ox, H(ox, oz) + 1.6, oz], yaw: Math.atan2(e.x - ox, e.z - oz) + Math.PI, pitch: -0.05, fly: true, fov: 70, fake: c });
      todo.push({ n: nm + '_2走到門口換成真室內', p: [ox, H(ox, oz) + 1.6, oz], yaw: Math.atan2(e.x - ox, e.z - oz) + Math.PI, pitch: -0.05, fly: true, fov: 70, hc: c });
    }
  }
  let k = 0;
  for (const s of todo) {
    noInterior = !!s.fake; if (s.fake && s.fake.level === 2) setLevel(s.fake, 1);
    fly = !!s.fly; pos.copy(s.n === 'cam' ? new THREE.Vector3(...s.p) : spotPos(s)); yaw = s.yaw; pitch = s.pitch;
    if (s.fov) { camera.fov = s.fov; } camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
    for (let it = 0; it < 400; it++) { schedule(); if (fineIdle) break; }
    for (let it = 0; it < 10; it++) schedule();
    if (Q.has('ppltest') && !window.__pt) { window.__pt = 1; const clipsT = ['Idle_Loop', 'Walk_Loop', 'Sitting_Idle_Loop', 'GroundSit_Idle_Loop', 'Counter_Idle_Loop', 'Consume', 'Bandage_Loop']; clipsT.forEach((cl, k) => { const P = makePerson({ seed: k + 1, clip: cl, outfit: ['casual', 'cook', 'kimono', 'shop'][k % 4], pos: new THREE.Vector3(-1.5 + k * 0.5, H(0, 37), 37 - (k % 2) * 0.6), yaw: 0 }); if (P) { scene.add(P.obj); persons.add(P); } }); }
    updatePeople(0.4);
    renderer.render(scene, camera); await new Promise(r => setTimeout(r, 300)); renderer.render(scene, camera);
    const i = renderer.info;
    if (Q.has('callbd')) { const bd = {}; scene.traverseVisible(o => { if (!o.isMesh && !o.isBatchedMesh) return; if (o.frustumCulled && o.geometry && o.geometry.boundingSphere) { sph.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (!frustum.intersectsSphere(sph)) return; } const t = (o.isBatchedMesh ? 'B' : o.isInstancedMesh ? 'I' : o.isSkinnedMesh ? 'P' : 'M') + ':' + (o.userData.key || o.material.name || o.material.type); bd[t] = (bd[t] || 0) + 1; }); { const inSet = new Set([...persons].map(P => P.obj)); let orphan = 0, vis = 0, parts = 0; scene.traverse(o => { if (o.isSkinnedMesh) { parts++; let r = o; while (r.parent && r.parent !== scene) r = r.parent; if (!inSet.has(r)) orphan++; } }); console.log('PPL persons ' + persons.size + ' skinned ' + parts + ' orphan ' + orphan); }
      console.log('BD ' + Object.entries(bd).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ')); }
    console.log(`spot ${s.n}: ${(i.render.triangles / 1e6).toFixed(2)}M tris, ${i.render.calls} calls, fine ${fineCount}, people ${Math.min(MAX_PPL, pplVis.length)}, pools ${Object.keys(pools).length}`);
    if (Q.has('dbg')) { const b = { mesh: 0, inst: 0, obj: 0, batched: 0 }; const keys = {}; scene.traverse(o => { if (!o.visible) return; if (o.isBatchedMesh) b.batched++; else if (o.isInstancedMesh) { b.inst++; } else if (o.isMesh) { b.mesh++; const k = (o.material && (o.material.name || o.material.type)); keys[k] = (keys[k] || 0) + 1; } }); console.log('dbg', JSON.stringify(b), JSON.stringify(keys)); if (MAT.shade && window.__save) await window.__save('atlas.png', MAT.shade.map.image.toDataURL());
    if (pools.shade) { const bm = pools.shade.bm; console.log('shade', bm._multiDrawCount, bm.material.type, bm.material.transparent, bm.visible, bm.parent === scene, JSON.stringify(bm.getBoundingSphereAt(0, new THREE.Sphere()))); }
    console.log('pools', Object.entries(pools).map(([k, P]) => k + ':' + P.used + '/' + P.bm._nextVertexStart).join(' ')); }
    if (s.hc && s.hc.level !== 2) setLevel(s.hc, 2);
    if (s.hc) { updatePeople(0.4); renderer.render(scene, camera); }
    const name = s.hc || s.fake ? s.n + '.jpg' : (s.n === 'cam' ? 'cam' : String(spots.indexOf(s)).padStart(2, '0') + '_' + s.n) + '.jpg';
    if (window.__save) await window.__save(name, renderer.domElement.toDataURL('image/jpeg', 0.9));
    k++;
  }
  console.log(report());
  window.__shotsDone = true;
}
boot().catch(e => { console.error(e); $('lt').textContent = '載入失敗：' + e.message; window.__shotsDone = true; });
