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
import { initHouseParts, styleFor, buildHouse, entranceOf } from './house.js';
import { initWorldParts, pavingChunks, canalChunks, specialChunks, groundAndTown } from './world.js';
import { westChunks, westGround, makeTram, updateTram, BELL } from './west.js';
import { makeBackdrop } from './backdrop.js';
import { SKY, initSky, applySky, updateSky, isOpen, initFireworks, setFestival, setBaseBg } from './sky.js';
import { makeFestival } from './festival.js';
import { plaqueMat } from './house.js';
import { roleOf } from './rooms.js';
import { unlockAudio, sfx as sfx0, setAmbience } from './audio.js';
import { loadAnimals, addDog, addCat, addFlock, updateAnimals, CATS } from './animals.js';
import { addVehicle, updateVehicles } from './vehicles.js';
import { initGuide, updateGuide, foundCat, setCatCount, PHOTO, togglePhoto } from './guide.js';
window.sfx = (n, at) => sfx0(n, at, pos);
addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio);

const T0 = performance.now();
const $ = id => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const SHOT = Q.has('shot');
const isPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);
const NATIVE = window.devicePixelRatio || 1;
const resLevels = [0.7, 1, Math.min(NATIVE, 1.5), Math.min(NATIVE, 2), NATIVE];
let resIdx = isPhone ? 2 : 3;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: SHOT });
renderer.setPixelRatio(SHOT ? 1 : resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xc4d3e0); scene.fog = new THREE.Fog(FOG, 90, 420); scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 1500); camera.rotation.order = 'YXZ';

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
    chunks.push({ id: 'house' + i, kind: 'house', center: mid, radius: Math.hypot(p.w, p.depth) / 2 + 2, build: lv => buildHouse(p, st, lv), plot: p, door, style: st });
  });
  planPoles(plots);
  for (const c of [...pavingChunks(), ...canalChunks(), ...specialChunks(), ...plantChunks(), ...westChunks()]) chunks.push(c);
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
  c.acts = S.acts || []; c.doors = []; g.traverse(o => { if (o.userData.door) c.doors.push(o); if (o.userData.bell) BELL[o.userData.bell] = o; });
  c.plaques = []; g.traverse(o => { if (o.userData.plaque) c.plaques.push(o); }); setOpen(c);
  if (c.style && c.style.shop) for (const P of c.persons) { const h0 = P.hide; P.hide = () => c.open === false || (h0 ? h0() : false); }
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
  c.acts = null; c.doors = null;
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
renderer.domElement.addEventListener('pointerdown', e => { tapAt = { x: e.clientX, y: e.clientY, t: performance.now() }; look = { id: e.pointerId, x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); hideHint(); flyTo = null; });
renderer.domElement.addEventListener('pointermove', e => { if (!look || e.pointerId !== look.id) return; const k = 0.0042; yaw -= (e.clientX - look.x) * k; pitch -= (e.clientY - look.y) * k; pitch = Math.max(-1.45, Math.min(1.45, pitch)); look.x = e.clientX; look.y = e.clientY; });
renderer.domElement.addEventListener('pointerup', e => { look = null; if (tapAt && Math.hypot(e.clientX - tapAt.x, e.clientY - tapAt.y) < 8 && performance.now() - tapAt.t < 400) tapPerson(e.clientX, e.clientY); tapAt = null; });
// ---------- using things: sit on a free seat, buy a meal ticket, ring a bell; doors slide open as people walk up ----------
const bob = { ph: 0, a: 0, x: 0, z: 0 }; let seat = null, actNear = null;
const actBtn = document.createElement('button'); actBtn.id = 'bAct'; document.body.appendChild(actBtn);
const ticketCard = document.createElement('div'); ticketCard.id = 'ticket'; document.body.appendChild(ticketCard);
function sitOn(a) { seat = { a, cam: new THREE.Vector3(a.pos.x, a.pos.y + (a.eye || 0.82), a.pos.z), back: pos.clone() }; yaw = a.yaw; pitch = -0.12; }
function standUp() { if (!seat) return; pos.copy(seat.back); pos.y = H(pos.x, pos.z) + 1.6; seat = null; }
const ACT_LABEL = { seat: '坐下', ticket: '買餐券', bell: '敲鐘', door: '拉門' };
function useAct(a) {
  if (!a) return;
  if (seat) { standUp(); return; }
  if (a.kind === 'seat') sitOn(a);
  else if (a.kind === 'ticket') { const m = ['醤油らーめん ¥850', '味噌らーめん ¥900', '塩らーめん ¥850', 'とんこつ ¥950'][Math.floor(Math.random() * 4)]; ticketCard.innerHTML = `<small>食券</small><b>${m}</b><small>麺処 灯</small>`; ticketCard.style.display = 'block'; clearTimeout(useAct.t); useAct.t = setTimeout(() => ticketCard.style.display = 'none', 2600); window.sfx('ticket'); }
  else if (a.kind === 'bell') { if (BELL.t === undefined || BELL.t > 2.5) { BELL.t = 0; BELL.rung = false; } }
  else if (a.kind === 'door') { a.d.userData.door.manual = a.d.userData.door.s > 0.5 ? 0 : 1; a.d.userData.door.hold = 6; }
}
function updateActs() {
  if (seat) { actBtn.textContent = '站起來'; actBtn.style.display = 'block'; actNear = seat.a; return; }
  let best = null, bd = 2.0;
  _fw.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  for (const c of chunks) { if (!c.acts) continue; for (const a of c.acts) { const dx = a.pos.x - pos.x, dz = a.pos.z - pos.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(a.pos.y - pos.y) < 2 && (dx * _fw.x + dz * _fw.z) > -0.3 * d) { bd = d; best = a; } } }
  for (const a of WORLD_ACTS) { const dx = a.pos.x - pos.x, dz = a.pos.z - pos.z, d = Math.hypot(dx, dz); if (d < (a.r || 2.0) && d < bd + 0.5) { bd = d; best = a; } }
  actNear = best; actBtn.style.display = best ? 'block' : 'none'; if (best) actBtn.textContent = ACT_LABEL[best.kind] + (best.kind === 'seat' && !Q.has('touch') ? '（E）' : '');
}
const WORLD_ACTS = []; const _fw = new THREE.Vector3();
actBtn.addEventListener('click', () => useAct(actNear)); addEventListener('keydown', e => { if (e.code === 'KeyE') useAct(actNear); });
const _dp = new THREE.Vector3();
// photo mode: hide the controls, zoom and tilt the camera, a look filter, save the picture
{ const el = id => document.getElementById(id), cv = renderer.domElement;
  el('bPhoto').onclick = () => togglePhoto(true); el('phExit').onclick = () => { togglePhoto(false); PHOTO.fov = 62; PHOTO.roll = 0; cv.style.filter = ''; el('phFov').value = 62; el('phRoll').value = 0; el('phFilter').value = 'none'; };
  el('phFov').oninput = e => { PHOTO.fov = +e.target.value; }; el('phRoll').oninput = e => { PHOTO.roll = +e.target.value * Math.PI / 180; };
  el('phFilter').onchange = e => { cv.style.filter = e.target.value === 'none' ? '' : e.target.value; };
  el('phShot').onclick = () => { renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.filter = cv.style.filter || 'none'; g.drawImage(cv, 0, 0); const a = document.createElement('a'); a.download = '京都街區_' + Date.now() + '.jpg'; a.href = c.toDataURL('image/jpeg', 0.92); a.click(); window.sfx && window.sfx('shutter'); };
}
// automatic quality: if the frame rate stays low, render at a lower resolution (and back up when there is room);
// pressing the resolution button turns this off
let autoRes = !SHOT, fpsAcc = 0, fpsN = 0, fpsT = 0;
function autoQuality(dt) {
  if (!autoRes) return; fpsAcc += dt; fpsN++; fpsT += dt; if (fpsT < 2.5) return;
  const fps = fpsN / fpsAcc; fpsAcc = fpsN = fpsT = 0;
  if (fps < 26 && resIdx > 0) { resIdx--; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); }
  else if (fps > 55 && resIdx < (isPhone ? 3 : resLevels.length - 1)) { resIdx++; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); }
}
// ---------- speed and the automatic guided walk ----------
const SPEEDS = [1, 2, 4, 8]; let speedIdx = 0;
document.getElementById('bSpeed').onclick = () => { speedIdx = (speedIdx + 1) % SPEEDS.length; document.getElementById('bSpeed').textContent = '速度 ' + SPEEDS[speedIdx] + 'x'; };
// each stop: glide there (g: [x, z, yaw, pitch] or fly [x, y, z, yaw, pitch]), then walk the points w ([x, z]) at walking pace,
// do something (talk, ticket, sit, bell), change the sky, look around for `hold` seconds, with a caption the whole time
const TOUR = [
  { cap: '街上的人都有臉，會走來走去、停下來看看', g: [0, 41, 0, 0.03], w: [[0, 41], [0, 30]] },
  { cap: '點一下附近的人，他會轉過來跟你說話', g: [6.7, 56, 0.05, -0.02], act: 'talk', hold: 4 },
  { cap: '市場的鴿子，走近牠們就飛走', g: [14, 46, 0, 0.0], w: [[14, 46], [14, 52]], hold: 2.5 },
  { cap: '走到和菓子店門口，拉門會自己滑開', g: [-0.5, 29, Math.PI / 2, 0], w: [[-0.5, 29], [-1.6, 28.6], [-3.6, 28.2]], hold: 1.5 },
  { cap: '拉麵店：先在售票機買餐券', g: [-0.5, -25, -1.2, 0], w: [[-0.5, -25], [1.2, -26.5], [4.6, -27.3]], look: 0.85, act: 'ticket', hold: 3 },
  { cap: '找個空位坐下，碗裡有麵、叉燒、蛋和海苔', act: 'sit', hold: 5 },
  { cap: '商店裡的東西照店名放：筷子、陶器、扇子、和服、酒…', hc: 3, hold: 3 },
  { cap: '陶器店：茶碗、茶壺、花瓶', re: '京焼|骨董', hold: 3 },
  { cap: '往西走：水道邊步道', g: [-20, 17.3, Math.PI / 2, 0.02], w: [[-20, 17.3], [-62, 17.3], [-80, 17.3]] },
  { cap: '河邊電車街，路面電車會開過來、在小站停', g: [-91.5, 22, Math.PI, 0.02], w: [[-91.5, 22], [-90, 28]], look: Math.PI / 2 + 0.6, hold: 4 },
  { cap: '走樓梯下到鴨川河床', g: [-94.5, 1.5, Math.PI / 2, -0.1], w: [[-94.5, 1.5], [-100.5, 1.5], [-100.5, 12], [-102.5, 22]] },
  { cap: '踩跳石過河', g: [-103.6, 29.4, Math.PI / 2, -0.1], w: [[-103.6, 29.4], [-133, 29.4], [-141, 29.4], [-143, 24]] },
  { cap: '鴨川橋：木欄杆、銅擬寶珠、路燈', g: [-96, -45, Math.PI / 2, 0.03], w: [[-96, -45], [-143, -45]] },
  { cap: '彎曲的上坡路，兩邊都是房子', g: [-145, -45, Math.PI / 2, 0.06], path: 'SL' },
  { cap: '山上的寺院：山門、本堂、香爐', g: [-189, -76, Math.PI / 2, 0.08], w: [[-189, -76], [-205, -76]], hold: 2 },
  { cap: '鐘樓：撞木拉回來，撞上大鐘', g: [-196.5, -88.5, 1.1, 0.18], act: 'bell', hold: 5 },
  { cap: '可以切換早晨、黃昏、夜晚', sky: { time: 'dusk' }, g: [-112, -45, Math.PI / 2 + 0.3, 0.04], hold: 4 },
  { cap: '夜晚：燈籠和窗戶亮起來，只剩吃的店和旅館還開著', sky: { time: 'night' }, g: [0, 30, 0, 0.03], w: [[0, 30], [0, 10]], hold: 1 },
  { cap: '祭典之夜：燈籠串、攤販、煙火', sky: { festival: true }, g: [0, 40, 0, 0.12], w: [[0, 40], [0, 22]], hold: 5 },
  { cap: '下雨、下雪、四季也能換', sky: { festival: false, time: 'noon', weather: 'snow', season: 'winter' }, g: [6, 30, -0.8, 0.05], hold: 5 },
  { cap: '整個街區：舊城、鴨川、西岸和寺院', sky: { weather: 'sun', season: 'autumn' }, fly: [-40, 70, 80, 0.55, -0.5], hold: 6 },
];
let tour = null; const tourCap = document.createElement('div'); tourCap.id = 'tourCap'; document.body.appendChild(tourCap);
function startTour() { if (fly) toggleFly(); standUp(); tour = { i: -1, phase: 'next' }; document.getElementById('bTour').textContent = '停止導覽'; hideHint(); }
function stopTour() { tour = null; tourCap.style.display = 'none'; document.getElementById('bTour').textContent = '自動導覽'; if (seat) standUp(); }
document.getElementById('bTour').onclick = () => tour ? stopTour() : startTour();
function tourPts(st) {
  if (st.path === 'SL') return STREETS.find(q => q.id === 'SL').poly.map(([x, z]) => [x, z]);
  if (st.hc !== undefined || st.re) { const list = chunks.filter(q => q.kind === 'house' && q.plot.kind !== 'ramen' && q.plot.kind !== 'wagashi'); const c = st.re ? list.find(q => q.style.shop && new RegExp(st.re).test(q.style.name) && !q.style.type.startsWith('modern')) : list[st.hc]; if (!c) return null; const e = entranceOf(c.plot, c.style), n = c.plot.n; return [[e.out.x, e.out.z], [e.door.x, e.door.z], [e.inside.x + n.x * 0.6, e.inside.z + n.z * 0.6]]; }
  return st.w || null;
}
function tourStep(dt) {
  const T = tour;
  if (T.phase === 'next') {
    T.i++; if (T.i >= TOUR.length) { stopTour(); return; }
    const st = TOUR[T.i]; T.st = st; tourCap.textContent = st.cap; tourCap.style.display = 'block';
    if (st.sky) { Object.assign(SKY, st.sky); applyAll(); }
    if (seat) standUp();
    T.pts = tourPts(st);
    let p1, y1, q1;
    if (st.fly) { if (!fly) toggleFly(); p1 = new THREE.Vector3(st.fly[0], st.fly[1], st.fly[2]); y1 = st.fly[3]; q1 = st.fly[4]; }
    else { if (fly) toggleFly(); const g = st.g || (T.pts ? [T.pts[0][0], T.pts[0][1], T.pts[1] ? Math.atan2(-(T.pts[1][0] - T.pts[0][0]), -(T.pts[1][1] - T.pts[0][1])) : yaw, 0.02] : null); if (g) { p1 = new THREE.Vector3(g[0], H(g[0], g[1]) + 1.6, g[1]); y1 = g[2]; q1 = g[3]; } }
    T.glide = p1 ? { t: 0, p0: pos.clone(), p1, y0: yaw, y1, q0: pitch, q1, dur: Math.min(3.5, Math.max(1.2, pos.distanceTo(p1) / 25)) } : null;
    T.phase = T.glide ? 'glide' : 'walk'; T.d = 0; T.hold = st.hold || 0.8;
    return;
  }
  if (T.phase === 'glide') {
    const G = T.glide; G.t = Math.min(1, G.t + dt / G.dur); const e = G.t < 0.5 ? 2 * G.t * G.t : 1 - Math.pow(-2 * G.t + 2, 2) / 2;
    pos.lerpVectors(G.p0, G.p1, e); let dy = G.y1 - G.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw = G.y0 + dy * e; pitch = G.q0 + (G.q1 - G.q0) * e;
    if (G.t >= 1) T.phase = 'walk'; return;
  }
  if (T.phase === 'walk') {
    const P = T.pts; if (!P || P.length < 2) { T.phase = 'act'; return; }
    T.d += dt * 2.6 * Math.min(2.5, SPEEDS[speedIdx]); let d = T.d, k = 0;
    for (; k < P.length - 1; k++) { const L = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); if (d <= L) break; d -= L; }
    if (k >= P.length - 1) { T.phase = 'act'; return; }
    const A = P[k], B = P[k + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = d / L, x = A[0] + (B[0] - A[0]) * u, z = A[1] + (B[1] - A[1]) * u;
    pos.set(x, pos.y, z); pos.y += (H(x, z) + 1.6 - pos.y) * Math.min(1, dt * 10);
    const want = Math.atan2(-(B[0] - A[0]), -(B[1] - A[1])); let dy = want - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * Math.min(1, dt * 3); pitch += (0.02 - pitch) * Math.min(1, dt * 2);
    return;
  }
  if (T.phase === 'act') {
    const st = T.st; T.phase = 'hold';
    if (st.look !== undefined) T.look = st.look;
    if (st.act === 'talk') { let best = null, bd = 9; for (const P of persons) { if (!P.obj.visible) continue; const d = P.obj.position.distanceTo(camera.position); if (d < bd) { bd = d; best = P; } } if (best) { const v = best.obj.position.clone().sub(pos); T.look = Math.atan2(-v.x, -v.z); const L = LINES[best.role] || LINES.casual, line = L[Math.floor(Math.random() * L.length)]; best.talk = 4; best.faceTo(pos.x, pos.z); talking = { P: best, t: 4 }; bubble.innerHTML = `<b>${line[0]}</b><br>${line[1]}`; bubble.style.display = 'block'; window.sfx('talk'); } }
    if (st.act === 'ticket') { let a = null; for (const c of chunks) if (c.acts) for (const q of c.acts) if (q.kind === 'ticket' && (!a || q.pos.distanceTo(pos) < a.pos.distanceTo(pos))) a = q; if (a) useAct(a); }
    if (st.act === 'sit') { let a = null; for (const c of chunks) if (c.acts) for (const q of c.acts) if (q.kind === 'seat' && q.pos.distanceTo(pos) < 8 && (!a || q.pos.distanceTo(pos) < a.pos.distanceTo(pos))) a = q; if (a) { sitOn(a); pitch = -0.45; } }
    if (st.act === 'bell') { BELL.t = 0; BELL.rung = false; }
    return;
  }
  if (T.phase === 'hold') {
    if (T.look !== undefined) { let dy = T.look - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * Math.min(1, dt * 2.5); }
    if (seat) pos.lerp(seat.cam, Math.min(1, dt * 6));
    T.hold -= dt; if (T.hold <= 0) { T.look = undefined; T.phase = 'next'; }
  }
}
function updateLife(dt) {
  autoQuality(dt);
  updateAnimals(dt, camera.position); updateVehicles(dt, camera.position); updateGuide(dt, pos, yaw);
  for (let i = 0; i < CATS.length; i++) { const C = CATS[i]; const d = C.obj.position.distanceTo(camera.position); if (d < 3.2 && C.obj.visible) { _fw.set(-Math.sin(yaw), 0, -Math.cos(yaw)); const dx = C.obj.position.x - pos.x, dz = C.obj.position.z - pos.z; if (dx * _fw.x + dz * _fw.z > 0.5 * Math.hypot(dx, dz)) foundCat(i); } }
}
let tram = null, backdrop = null, festGroup = null, skyReady = false;
function setOpen(c) { if (!c.style || !c.style.shop) return; c.open = isOpen(roleOf(c.plot, c.style), c.style.name); for (const pl of c.plaques || []) pl.material = plaqueMat(c.open); }
const T_NAME = { morning: '早晨', noon: '中午', dusk: '黃昏', night: '夜晚' }, W_NAME = { sun: '晴天', rain: '下雨', snow: '下雪' }, S_NAME = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
function applyAll() {
  if (!skyReady) { if (!scene.environment) return; initSky(renderer, scene); initFireworks(scene); skyReady = true; }
  if (SKY.festival) SKY.time = 'night';
  applySky(backdrop); setFestival(SKY.festival, festGroup);
  for (const c of chunks) if (c.style) setOpen(c);
  const b = id => document.getElementById(id); if (b('bTime')) { b('bTime').textContent = '時間：' + T_NAME[SKY.time]; b('bWeather').textContent = W_NAME[SKY.weather]; b('bSeason').textContent = '季節：' + S_NAME[SKY.season]; b('bFest').classList.toggle('on', SKY.festival); }
}
const cyc = (a, v) => a[(a.indexOf(v) + 1) % a.length];
for (const [id, fn] of [['bTime', () => { SKY.time = cyc(['morning', 'noon', 'dusk', 'night'], SKY.time); if (SKY.time !== 'night') SKY.festival = false; }], ['bWeather', () => { SKY.weather = cyc(['sun', 'rain', 'snow'], SKY.weather); }], ['bSeason', () => { SKY.season = cyc(['spring', 'summer', 'autumn', 'winter'], SKY.season); }], ['bFest', () => { SKY.festival = !SKY.festival; }]]) { const el = document.getElementById(id); if (el) el.onclick = () => { fn(); applyAll(); }; }
if (Q.get('time')) SKY.time = Q.get('time'); if (Q.get('weather')) SKY.weather = Q.get('weather'); if (Q.get('season')) SKY.season = Q.get('season'); if (Q.has('fest')) SKY.festival = true;
function updateBell(dt) { // the log is pulled back, swings into the bell, the bell sways and hums
  if (BELL.t === undefined) return; BELL.t += dt; const t = BELL.t;
  const lg = BELL.log, b = BELL.bell; if (!lg || !b || !lg.parent) return;
  lg.rotation.z = t < 0.7 ? 0.35 * Math.sin(t / 0.7 * Math.PI / 2) : t < 1.0 ? 0.35 - (t - 0.7) / 0.3 * 0.42 : -0.07 * Math.exp(-(t - 1.0) * 3) * Math.cos((t - 1.0) * 8);
  if (t >= 1.0 && !BELL.rung) { BELL.rung = true; window.sfx('bell', BELL.pos); }
  b.rotation.z = t < 1.0 ? 0 : -0.05 * Math.exp(-(t - 1.0) * 0.9) * Math.sin((t - 1.0) * 3.2);
}
function updateDoors(dt) {
  updateBell(dt); if (tram) updateTram(tram, dt);
  for (const c of chunks) { if (!c.doors) continue; for (const d of c.doors) { const D = d.userData.door;
    let want = c.open === false ? 0 : Math.hypot(D.at.x - pos.x, D.at.z - pos.z) < 2.6 ? 1 : 0;
    if (!want && c.open !== false) for (const P of persons) { if (P.obj.visible && Math.hypot(D.at.x - P.obj.position.x, D.at.z - P.obj.position.z) < 1.4) { want = 1; break; } }
    if (D.hold > 0) { D.hold -= dt; want = D.manual; }
    const ns = D.s + Math.sign(want - D.s) * Math.min(Math.abs(want - D.s), dt * 2.2);
    if (ns !== D.s) { if (D.s === 0 || D.s === 1) window.sfx('door', D.at); D.s = ns; const e = D.s * D.s * (3 - 2 * D.s); d.position.copy(D.dir).multiplyScalar(D.open * e); }
  } }
}
// ---------- talking: tap someone near you and they turn to you and say a line ----------
let tapAt = null, talking = null; const bubble = document.createElement('div'); bubble.id = 'bubble'; document.body.appendChild(bubble);
const LINES = {
  cook: [['いらっしゃいませ！', '歡迎光臨！'], ['ラーメン、すぐできますよ。', '拉麵馬上就好喔。'], ['今日のスープは自信作です。', '今天的湯頭很有自信。']],
  shop: [['どうぞ、ゆっくり見ていってください。', '請慢慢看。'], ['これは京都の職人の手作りです。', '這是京都職人手工做的。'], ['お土産にいかがですか？', '要不要買來當伴手禮？']],
  kimono: [['ええ天気どすなあ。', '今天天氣真好呢。'], ['この先にお寺がありますよ。', '前面有一座寺廟喔。'], ['お茶でもいかがどす？', '要不要喝杯茶？']],
  casual: [['こんにちは！', '你好！'], ['この道をまっすぐ行くと市場です。', '這條路直走就是市場。'], ['ラーメン屋、おいしいですよ。', '那家拉麵店很好吃喔。'], ['観光ですか？', '來觀光的嗎？'], ['写真、撮りましょうか？', '要幫你拍照嗎？']],
};
const _r = new THREE.Raycaster(), _v = new THREE.Vector3();
function tapPerson(cx, cy) {
  const rect = renderer.domElement.getBoundingClientRect();
  _r.setFromCamera({ x: (cx - rect.left) / rect.width * 2 - 1, y: -(cy - rect.top) / rect.height * 2 + 1 }, camera);
  let best = null, bd = 1e9;
  for (const P of persons) { if (!P.obj.visible) continue; _v.copy(P.obj.position); _v.y += 0.85; const d = P.obj.position.distanceTo(camera.position); if (d > 6) continue; const off = _r.ray.distanceToPoint(_v); if (off < 0.55 && d < bd) { bd = d; best = P; } }
  if (!best) return;
  const L = LINES[best.role] || LINES.casual, line = L[Math.floor(Math.random() * L.length)];
  best.talk = 3.5; best.faceTo(camera.position.x, camera.position.z);
  talking = { P: best, t: 3.5 }; window.sfx('talk'); bubble.innerHTML = `<b>${line[0]}</b><br>${line[1]}`; bubble.style.display = 'block';
}
function updateBubble(dt) {
  if (!talking) return; talking.t -= dt; if (talking.t <= 0 || !talking.P.obj.parent) { talking = null; bubble.style.display = 'none'; return; }
  _v.copy(talking.P.obj.position); _v.y += 1.95; _v.project(camera); if (_v.z > 1) { bubble.style.display = 'none'; return; }
  bubble.style.display = 'block'; bubble.style.left = ((_v.x + 1) / 2 * innerWidth) + 'px'; bubble.style.top = ((1 - _v.y) / 2 * innerHeight) + 'px';
}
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
  { n: '河邊電車街', p: [-90.5, eye(-90.5, 8), 8], yaw: Math.PI - 0.08, pitch: 0.03 },
  { n: '鴨川河床步道', p: [-100.5, eye(-100.5, 22), 22], yaw: 0.2, pitch: 0.02 },
  { n: '跳石過河', p: [-108, eye(-108, 29.4), 29.4], yaw: Math.PI / 2, pitch: -0.12 },
  { n: '鴨川橋', p: [-99, eye(-99, -45), -45], yaw: Math.PI / 2 + 0.05, pitch: 0.04 },
  { n: '彎曲上坡路', p: [-158, eye(-158, -47), -47], yaw: 0.95, pitch: 0.1 },
  { n: '寺院山門', p: [-185, eye(-185, -74.5), -74.5], yaw: Math.PI / 2 + 0.05, pitch: 0.14 },
  { n: '寺院本堂', p: [-201, eye(-201, -76), -76], yaw: Math.PI / 2, pitch: 0.12 },
  { n: '鐘樓', p: [-196.5, eye(-196.5, -88.5), -88.5], yaw: 1.1, pitch: 0.18 },
  { n: '西邊俯瞰', p: [-60, 45, 40], yaw: 1.0, pitch: -0.42, fly: true },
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
$('bRes').onclick = () => { autoRes = false; resIdx = (resIdx + 1) % resLevels.length; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); newSeg('換解析度'); };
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
人物外觀：Quaternius 的 Ultimate Animated Character Pack（CC0，有臉、頭髮、衣服），16 個角色，每個人換衣服和頭髮顏色
人物動作：Quaternius 的 Universal Animation Library 1、2（CC0），載入時轉到角色骨架上
柴犬和貓：Quaternius 的 Ultimate Animated Animal Pack（CC0）的柴犬；貓是同一包的狐狸模型改顏色、縮短嘴和耳朵；鴿子是這裡用形狀拼的
西邊新街區：鴨川河床步道、跳石、木欄杆石橋、河邊電車街和小站、彎曲上坡路、山上的寺院（山門、本堂、香爐、可以敲的鐘）；遠山和南邊城市是不受霧影響的遠景
時間和天氣：早晨、黃昏、夜晚用畫出來的天空換掉照亮場景的天空圖，夜晚只讓燈籠、紙窗、霓虹變亮（沒有加燈光）；雨和雪是跟著鏡頭的落下線條；季節改變葉子、屋頂和地面顏色
聲音：全部用 Web Audio 即時合成（腳步、拉門、鐘、售票機、煙火、鳥叫、蟲鳴、雨聲、河水、人聲），沒有音檔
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
let lifeP = null;
// animals, passing traffic, the map and quests: started once the people are loaded
function spawnLife() {
  if (lifeP) return lifeP;
  const Hs = (x, z) => H(x, z);
  for (const [k, r] of [['rickshaw', [[1.6, 60], [1.6, -40]]], ['bike', [[-60, 17.3], [-4, 17.3]]], ['bike', [[22, 17.3], [68, 17.3]]], ['bike', [[-92.8, -100], [-92.8, 55]]], ['rickshaw', [[-90.8, -40], [-90.8, 50]]], ['truck', [[-60, -45], [80, -45]]], ['truck', [[-60, -97.5], [42, -97.5]]], ['bike', [[-63, 90], [-63, 25]]], ['bike', [[-55, 69.5], [65, 69.5]]]]) addVehicle(scene, k, r.map(([x, z]) => [x + (k === 'bike' ? 0.8 : 0), z]), Hs, { wait: Math.random() * 8 });
  const shops = chunks.filter(c => c.style && c.style.shop).map(c => { const e = c.door; return { x: e.x, z: e.z, name: c.plot.kind === 'ramen' ? '麺処 灯' : c.plot.kind === 'wagashi' ? '京菓子 小春堂' : c.style.name, role: c.plot.kind || roleOf(c.plot, c.style), roleName: c.plot.kind === 'ramen' ? '拉麵店' : c.plot.kind === 'wagashi' ? '和菓子店' : roleOfName(c.style), c, get open() { return c.open; } }; });
  initGuide(plots, shops, sh => { if (fly) toggleFly(); const n = sh.c.plot.n; const p = new THREE.Vector3(sh.x + n.x * 2.6, 0, sh.z + n.z * 2.6); p.y = H(p.x, p.z) + 1.6; flyTo = { t: 0, p0: pos.clone(), p1: p, y0: yaw, y1: Math.atan2(n.x, n.z), q0: pitch, q1: 0.05 }; });
  lifeP = loadAnimals().then(() => {
    const cats = [[-38.3, -6.4, 1.2], [13.5, 29.6, 2.6], [64.5, -74.6, -1.5], [-187.5, -79.6, 1.6], [-98.5, 7.5, -1.4], [27.5, 61, 0.5], [-21, -62.5, 2.2], [-142.5, 30.5, 1.0], [48.5, -126, 3.0]];
    cats.forEach(([x, z, yw], i) => addCat(scene, x, H(x, z), z, yw, i, { clip: i % 3 === 0 ? 'Idle' : 'Idle_2_HeadLow' })); setCatCount(cats.length);
    addDog(scene, [[1.2, 40], [1.2, -20]], Hs); addDog(scene, [[-101.5, -35], [-101.5, 50]], Hs); addDog(scene, [[-30, -78], [-16, -78], [-16, -64], [-30, -64]], Hs); addDog(scene, [[20.5, 51]], Hs, { still: true, yaw: 1.2 }); addDog(scene, [[-60, 69.5], [40, 69.5]], Hs);
    for (const [x, z] of [[11, 27.5], [14, 52], [-205, -68], [-143, -45], [-42.5, -2.6], [5, -8]]) addFlock(scene, x, z, Hs, 8);
  }).catch(e => console.log('animals', e));
  return lifeP;
}
function streetPeople() {
  if (!hasPeople()) return;
  // more walkers: along every ordinary street, back and forth, stopping to look around at the ends
  let sk = 0; const prng = () => { sk = (sk * 1664525 + 1013904223) >>> 0; return sk / 4294967296; }; sk = 4242;
  for (const st of STREETS) {
    if (st.plaza || st.top || st.shrine || st.park || !st.w) continue;
    const along = st.x1 - st.x0 > st.z1 - st.z0, len = along ? st.x1 - st.x0 : st.z1 - st.z0, n = Math.max(1, Math.round(len / 28));
    for (let k = 0; k < n; k++) {
      const off = (prng() - 0.5) * Math.max(0.4, st.w - 1.6), a0 = (along ? st.x0 : st.z0) + 2 + prng() * len * 0.3, a1 = (along ? st.x1 : st.z1) - 2 - prng() * len * 0.3;
      const c = along ? (st.z0 + st.z1) / 2 + off : (st.x0 + st.x1) / 2 + off; const pts = [];
      for (let t = 0; t <= 1.0001; t += 1 / Math.max(1, Math.round((a1 - a0) / 6))) { const a = a0 + (a1 - a0) * t; const x = along ? a : c, z = along ? c : a; pts.push(new THREE.Vector3(x, H(x, z, true), z)); }
      if (pts.length < 2) continue;
      const P = makePerson({ seed: 1200 + sk % 997, clip: prng() < 0.2 ? 'Walk_Formal_Loop' : 'Walk_Loop', idle: ['Idle_LookAround_Loop', 'Idle_TalkingPhone_Loop', 'Idle_Loop'][Math.floor(prng() * 3)], pause: 3 + prng() * 4, outfit: prng() < 0.3 ? 'kimono' : 'casual', pos: pts[0], path: pts, speed: 1.0 + prng() * 0.35 });
      if (P) { scene.add(P.obj); persons.add(P); }
    }
  }
  // shoppers: walk from the street through a shop's door, look around inside, walk back out
  const shops = chunks.filter(c => c.kind === 'house' && c.style.shop && c.plot.kind !== 'ramen' && c.plot.kind !== 'wagashi');
  for (let k = 0; k < Math.min(26, shops.length); k++) {
    const c = shops[Math.floor(prng() * shops.length)]; const e = entranceOf(c.plot, c.style), n = c.plot.n;
    const lat = (prng() - 0.5) * 3; const o = e.out.clone().addScaledVector(c.plot.d, lat);
    const pts = [new THREE.Vector3(o.x, H(o.x, o.z, true), o.z), new THREE.Vector3(e.out.x, H(e.out.x, e.out.z, true), e.out.z), new THREE.Vector3(e.door.x, e.floor, e.door.z), new THREE.Vector3(e.inside.x, e.floor, e.inside.z)];
    const P = makePerson({ seed: 1700 + k, clip: 'Walk_Loop', idle: 'Idle_LookAround_Loop', pause: 5 + prng() * 5, outfit: prng() < 0.35 ? 'kimono' : 'casual', pos: pts[0], path: pts, speed: 1.0 });
    if (!P) continue;
    // behind the door, only visible once that house's real rooms are loaded
    P.hide = () => c.level !== 2 && (P.obj.position.x - e.door.x) * n.x + (P.obj.position.z - e.door.z) * n.z < -0.1;
    scene.add(P.obj); persons.add(P);
  }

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
    const show = d > 0.75 && d < (P.indoor ? 22 : 36) && (d < 3 || frustum.intersectsSphere(sph)) && !(P.hide && P.hide()); P.obj.visible = false; P._d = d; // never right in your face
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
  const fps = plots.filter(p => !p.f.west).map(plotFootprint);
  // background houses: only the ones that can be seen from somewhere you can walk (precomputed list)
  const visList = await visP; const keep = visList ? new Set(visList) : null;
  const addTown = () => { const town = groundAndTown(fps, keep); townCount = keep ? keep.size : town.count; townAll = town.cands.length; scene.add(town.build()); scene.add(westGround(plots.filter(p => p.f.west).map(plotFootprint)).build()); backdrop = makeBackdrop(FOG.getHex()); scene.add(backdrop); if (!festGroup) { festGroup = makeFestival(); scene.add(festGroup); } applyAll(); if (!tram) { tram = makeTram(); scene.add(tram); } return town; };
  if (Q.has('bakevis')) { const town = addTown(); bakeVisibility(town.cands, fps); window.__shotsDone = true; return; }
  if (SHOT || OLDLOAD) addTown();
  prog(0.5, '天空');
  const pm = new THREE.PMREMGenerator(renderer);
  const hdr = await hdrP;
  if (hdr) { hdr.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(hdr).texture; scene.environmentIntensity = 1.0; scene.background = hdr; scene.backgroundIntensity = 1.0; } if (backdrop) applyAll();
  // sharper sky picture for the background (only what you see behind the roofs; lighting stays on the small one)
  if (OLDLOAD) new RGBELoader().load('./env/kloofendal_48d_partly_cloudy_puresky_2k.hdr', t => { t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; });
  const skyP = OLDLOAD ? Promise.resolve() : new Promise(r => new THREE.TextureLoader().load('./env/sky_bg.jpg', t => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; if (skyReady) { setBaseBg(t); applyAll(); } else scene.background = t; scene.backgroundIntensity = 1.0; r(); }, undefined, r));
  if (SHOT) await skyP;
  prog(0.7, '粗略版本');
  buildCoarseBatches(); if (SHOT || OLDLOAD) { streetPeople(); spawnLife(); }
  loadInfo.first = Math.round(performance.now() - T0); console.log('FIRST ' + loadInfo.first + ' ms');
  if (!SHOT && !OLDLOAD) { setTimeout(() => { addTown(); loadInfo.town = Math.round(performance.now() - T0); }, 30); (pplP = loadPeople().catch(e => console.log('people', e))).then(() => { streetPeople(); spawnLife(); loadInfo.people = Math.round(performance.now() - T0); }); }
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
  if (tour && (joy.id !== null || keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown)) stopTour();
  if (tour) tourStep(dt);
  else if (flyTo) {
    flyTo.t = Math.min(1, flyTo.t + dt / 1.2); const e = flyTo.t < 0.5 ? 2 * flyTo.t * flyTo.t : 1 - Math.pow(-2 * flyTo.t + 2, 2) / 2;
    pos.lerpVectors(flyTo.p0, flyTo.p1, e); let dy = flyTo.y1 - flyTo.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw = flyTo.y0 + dy * e; pitch = flyTo.q0 + (flyTo.q1 - flyTo.q0) * e;
    if (flyTo.t >= 1) flyTo = null;
  } else {
    let mx = joy.x, mz = joy.y;
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    if ((mx || mz) && seat) standUp();
    if (seat) { mx = mz = 0; pos.lerp(seat.cam, Math.min(1, dt * 6)); }
    if (mx || mz) {
      const sp = (fly ? 9 * SPEEDS[speedIdx] : 3.2 * Math.min(2.5, SPEEDS[speedIdx])) * (keys.ShiftLeft ? 2.5 : 1) * dt;
      fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); right.set(Math.cos(yaw), 0, -Math.sin(yaw));
      if (fly) fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      const nx = pos.x + (fwd.x * -mz + right.x * mx) * sp, nz = pos.z + (fwd.z * -mz + right.z * mx) * sp;
      if (fly) { pos.x = nx; pos.z = nz; pos.y += fwd.y * -mz * sp; }
      else { if (walkable(nx, pos.z)) pos.x = nx; if (walkable(pos.x, nz)) pos.z = nz; }
    }
    if (!fly && !seat) pos.y += (H(pos.x, pos.z) + 1.6 - pos.y) * Math.min(1, dt * 10);
  }
  // walking: the head bobs a little with each step and settles when you stop
  { const sp = Math.hypot(pos.x - bob.x, pos.z - bob.z); bob.x = pos.x; bob.z = pos.z; const walking = !fly && !seat && sp > 0.002 && sp < 0.5; const ph0 = bob.ph; bob.ph += sp * 3.4; if (walking && Math.floor(bob.ph / Math.PI) !== Math.floor(ph0 / Math.PI)) window.sfx('step'); bob.a += ((walking ? 1 : 0) - bob.a) * Math.min(1, dt * 6); }
  camera.position.copy(pos); camera.position.y += Math.sin(bob.ph * 2) * 0.028 * bob.a; camera.rotation.set(pitch, yaw, Math.sin(bob.ph) * 0.006 * bob.a + (PHOTO.on ? PHOTO.roll : 0)); { const fv = PHOTO.on ? PHOTO.fov : 62; if (Math.abs(camera.fov - fv) > 0.05) { camera.fov += (fv - camera.fov) * 0.25; camera.updateProjectionMatrix(); } }
  updateDoors(dt); updateActs(); updateSky(dt, camera.position, now / 1000);
  if (now - (loop.amb || 0) > 500) { loop.amb = now; const day = SKY.time !== 'night', rain = SKY.weather === 'rain';
    setAmbience({ rain: rain ? 1 : 0, river: Math.max(0, Math.min(1, 1 - (Math.abs(pos.x + 118) - 14) / 30)), crowd: SKY.festival ? 1 : Math.max(0, 1 - Math.hypot(pos.x - 17, pos.z - 56) / 25), wind: SKY.weather === 'snow' ? 0.8 : 0.15, birds: day && !rain ? 0.22 : 0, crickets: !day && SKY.season !== 'winter' ? 0.5 : 0 }); }
  camera.updateMatrixWorld();
  if (lastBuildMs < 45 || Math.random() < 0.5) schedule(); else lastBuildMs *= 0.7;
  if (!loadInfo.allFine && fineIdle && fineCount > 0) loadInfo.allFine = Math.round(performance.now() - T0);
  updatePeople(dt); updateBubble(dt); steamTime.value = now / 1000; updateLife(dt);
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
// offline walkthrough video: render frames along a scripted path (used only to make a preview video)
const _fc = document.createElement('canvas');
function frameWithBubble() {
  const W = renderer.domElement.width, Hh = renderer.domElement.height; _fc.width = W; _fc.height = Hh; const g = _fc.getContext('2d'); g.drawImage(renderer.domElement, 0, 0);
  if (talking && talking.line) {
    _v.copy(talking.P.obj.position); _v.y += 1.95; _v.project(camera);
    if (_v.z < 1) { const x = (_v.x + 1) / 2 * W, y = (1 - _v.y) / 2 * Hh; const s = W / 960;
      g.font = `bold ${15 * s}px JDSans, sans-serif`; const w1 = g.measureText(talking.line[0]).width; g.font = `${14 * s}px JDSans, sans-serif`; const w2 = g.measureText(talking.line[1]).width; const bw = Math.max(w1, w2) + 24 * s, bh = 52 * s;
      g.fillStyle = 'rgba(255,253,245,0.95)'; g.beginPath(); g.roundRect(x - bw / 2, y - bh - 8 * s, bw, bh, 12 * s); g.fill(); g.beginPath(); g.moveTo(x - 8 * s, y - 8 * s); g.lineTo(x + 8 * s, y - 8 * s); g.lineTo(x, y); g.fill();
      g.fillStyle = '#2a1f18'; g.textAlign = 'center'; g.font = `bold ${15 * s}px JDSans, sans-serif`; g.fillText(talking.line[0], x, y - bh + 14 * s); g.font = `${14 * s}px JDSans, sans-serif`; g.fillText(talking.line[1], x, y - bh + 34 * s); }
  }
  if (_ov && _ov.btn) { const s = W / 960; g.font = `${16 * s}px JDSans, sans-serif`; const w = g.measureText(_ov.btn).width + 36 * s; g.fillStyle = 'rgba(255,250,238,0.92)'; g.beginPath(); g.roundRect(W - 18 * s - w, Hh - 150 * s, w, 44 * s, 22 * s); g.fill(); g.fillStyle = '#2a1f18'; g.textAlign = 'center'; g.fillText(_ov.btn, W - 18 * s - w / 2, Hh - 122 * s); }
  if (_ov && _ov.ticket) { const s = W / 960, cx = W / 2, cy = Hh * 0.4; g.save(); g.translate(cx, cy); g.rotate(-0.05); g.fillStyle = '#f7f1de'; g.fillRect(-120 * s, -55 * s, 240 * s, 110 * s); g.strokeStyle = '#a3241b'; g.setLineDash([6 * s, 4 * s]); g.lineWidth = 2 * s; g.strokeRect(-120 * s, -55 * s, 240 * s, 110 * s); g.textAlign = 'center'; g.fillStyle = '#3a2316'; g.font = `${14 * s}px JDSans, sans-serif`; g.fillText('食券', 0, -28 * s); g.fillStyle = '#a3241b'; g.font = `bold ${22 * s}px JDSans, sans-serif`; g.fillText(_ov.ticket, 0, 4 * s); g.fillStyle = '#3a2316'; g.font = `${13 * s}px JDSans, sans-serif`; g.fillText('麺処 灯', 0, 34 * s); g.restore(); }
  // caption: which part of the walk this is
  if (_cap) { const s = W / 960; g.font = `${16 * s}px JDSans, sans-serif`; const w = g.measureText(_cap).width + 20 * s; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(12 * s, 12 * s, w, 30 * s); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(_cap, 22 * s, 33 * s); }
  return _fc.toDataURL('image/jpeg', 0.85);
}
let _cap = '', _ov = null;
async function video() {
  if (lifeP) await lifeP;
  const FPS = +(Q.get('fps') || 12), dt = 1 / FPS; const Y = (x, z) => H(x, z) + 1.6;
  const segs = [
    { n: '入口往南走', cap: '街上的人有臉了，會走來走去', t: 6, p: [[0, 41, 0, 0.04], [0, 27, 0.15, 0.02]] },
    { n: '市場跟人說話', cap: '點一下附近的人，他會轉過來跟你說話', t: 5, talk: true, p: [[6.8, 56.2, 0.05, -0.02], [6.7, 55.9, 0.05, -0.02]] },
    { n: '走進和菓子店', cap: '走到門口，拉門會自己滑開', t: 5, p: [[0, 29, 0.2, 0.02], [-1.6, 28.6, 1.6, -0.05], [-3.6, 28.2, 2.29, -0.1], [-3.6, 28.2, 2.7, -0.1]] },
    { n: '拉麵店門口', cap: '走進拉麵店', t: 5, p: [[-0.5, -20, 0, 0.05], [1.2, -26.5, -0.9, 0.0], [3.4, -29, -Math.PI / 2, -0.08]] },
    { n: '售票機', cap: '在售票機買餐券', t: 4, ticket: true, p: [[4.9, -27.6, 0.87, -0.1], [4.7, -27.1, 0.85, -0.12]] },
    { n: '坐下', cap: '找個空位坐下來，看麵碗裡的叉燒、蛋、海苔', t: 6, sit: [8, -28], p: [[5.6, -28.4, -Math.PI / 2, -0.15], [6.6, -28.6, -Math.PI / 2, -0.2]] },
    { n: '走進商店', cap: '筷子店：店員走來走去，商品是一雙雙筷子', t: 7, hc: 3 },
    { n: '京燒', cap: '陶器店：茶碗、茶壺、花瓶', t: 6, re: '京焼|骨董' },
    { n: '扇子呉服', cap: '扇子和和服店', t: 6, re: '扇子|呉服' },
    { n: '走進住家', cap: '住家裡有人在走、在煮飯', t: 6, hc: 13 },
    { n: '公園池塘', cap: '公園', t: 4, p: [[-13.5, -61.5, 0.8, -0.02], [-14.5, -63, 1.2, -0.02]] },
    { n: '高處俯瞰', cap: '整個街區', t: 4, fly: true, p: [[-35, 48, 60, -0.55, -0.55], [-30, 50, 50, -0.35, -0.6]] },
  ];
  const [s0, s1] = (Q.get('segs') || '0-99').split('-').map(Number);
  let f = 0; fly = false;
  for (let si = 0; si < segs.length; si++) {
    const sg = segs[si]; if (si < s0 || si > s1) { f += Math.round(sg.t * FPS); continue; }
    let pts = sg.p, flyS = !!sg.fly;
    if (sg.re) { const re = new RegExp(sg.re); sg.hc = chunks.filter(q => q.kind === 'house' && q.plot.kind !== 'ramen' && q.plot.kind !== 'wagashi').findIndex(q => q.plot.style.shop && re.test(q.plot.style.name) && !q.plot.style.type.startsWith('modern')); if (sg.hc < 0) { f += Math.round(sg.t * FPS); continue; } }
    if (sg.hc !== undefined) { // from the street into an ordinary house
      const c = chunks.filter(q => q.kind === 'house' && q.plot.kind !== 'ramen' && q.plot.kind !== 'wagashi')[sg.hc]; const e = c.build(2).entrance, n = c.plot.n, yw = Math.atan2(n.x, n.z);
      pts = [[e.x + n.x * 4, e.z + n.z * 4, yw, -0.05], [e.x + n.x * 0.2, e.z + n.z * 0.2, yw, -0.08], [e.x - n.x * 1.6, e.z - n.z * 1.6, yw, -0.1], [e.x - n.x * 1.7, e.z - n.z * 1.7, yw + 0.15, -0.1]];
    }
    const N = Math.round(sg.t * FPS); _cap = sg.cap || sg.n; talking = null; _ov = null; let sit = null, sitT = 0;
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(u)), w = u - k, A = pts[k], B = pts[k + 1];
      const L = (a, b) => a + (b - a) * w;
      if (flyS) { pos.set(L(A[0], B[0]), L(A[1], B[1]), L(A[2], B[2])); yaw = L(A[3], B[3]); pitch = L(A[4], B[4]); }
      else { const x = L(A[0], B[0]), z = L(A[1], B[1]); for (let r = 0; r < 2; r++) schedule(); pos.set(x, H(x, z) + 1.6, z); yaw = L(A[2], B[2]); pitch = L(A[3], B[3]); }
      if (sg.sit && i >= Math.round(N * 0.35)) { if (!sit) { let bd = 9; for (const c of chunks) if (c.acts) for (const a of c.acts) if (a.kind === 'seat') { const d = Math.hypot(a.pos.x - sg.sit[0], a.pos.z - sg.sit[1]); if (d < bd) { bd = d; sit = a; } } sitT = 0; }
        if (sit) { sitT = Math.min(1, sitT + dt / 1.2); const e = sitT * sitT * (3 - 2 * sitT); pos.lerp(new THREE.Vector3(sit.pos.x, sit.pos.y + 0.82, sit.pos.z), e); let dy = sit.yaw - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * e; pitch += (-0.42 - pitch) * e; _ov = sitT < 1 ? { btn: '坐下' } : { btn: '站起來' }; } }
      if (sg.ticket) _ov = i < N * 0.35 ? { btn: '買餐券' } : { ticket: '醤油らーめん ¥850' };
      camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld();
      for (let r = 0; r < (i === 0 ? 120 : 2); r++) { schedule(); if (i === 0 && fineIdle) break; }
      updateDoors(dt); updatePeople(dt); updateSky(dt, camera.position, f * dt); updateAnimals(dt, camera.position); updateVehicles(dt, camera.position); steamTime.value = f * dt; renderer.render(scene, camera);
      if (sg.talk && i === Math.round(N * 0.25)) { let best = null, bd = 1e9; for (const P of persons) { if (!P.obj.visible) continue; const d = P.obj.position.distanceTo(camera.position); if (d < bd && d < 7) { bd = d; best = P; } } if (best) { best.talk = sg.t; best.faceTo(camera.position.x, camera.position.z); const L = LINES[best.role] || LINES.casual; const line = L[f % L.length]; talking = { P: best, t: sg.t, line }; } }
      if (talking) { talking.t -= dt; if (talking.t <= 0) talking = null; }
      if (window.__save) await window.__save(`f${String(f).padStart(4, '0')}.jpg`, frameWithBubble());
      f++;
    }
    console.log('seg ' + sg.n + ' done, frames ' + f);
  }
}
async function tourTest() { // offline check of the guided walk: step it with a fixed clock, save one frame per stop
  if (lifeP) await lifeP; startTour(); const dt = 0.2; let last = -1, n = 0;
  while (tour && n < 6000) { n++; tourStep(dt); updateDoors(dt); updatePeople(dt); updateSky(dt, camera.position, n * dt); updateAnimals(dt, camera.position); updateVehicles(dt, camera.position);
    if (!tour) break;
    camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0); camera.updateMatrixWorld(); for (let r = 0; r < 3; r++) schedule();
    if (tour.phase === 'hold' && tour.i !== last && tour.hold < 0.5) { last = tour.i; for (let r = 0; r < 80; r++) { schedule(); if (fineIdle) break; } updatePeople(0.05); renderer.render(scene, camera); _cap = tour.st.cap; _ov = null; if (seat) _ov = { btn: '站起來' }; await window.__save(`t${String(tour.i).padStart(2, '0')}.jpg`, frameWithBubble()); console.log('tour stop', tour.i, pos.x.toFixed(1), pos.y.toFixed(1), pos.z.toFixed(1)); } }
}
async function shots() {
  if (Q.has('tourtest')) { await tourTest(); window.__shotsDone = true; return; }
  if (Q.has('video')) { await video(); window.__shotsDone = true; return; }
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
