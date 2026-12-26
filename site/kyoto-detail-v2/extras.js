// extras: the GLB street kit (models/glb, 59 kinds) loaded into the walking scene after the town is built.
// Every model is loaded once, its materials are shared by name and patched for the baked light, then every placed
// copy is merged into one mesh per material (a few dozen draw calls for the whole set). Loading runs in the
// background so the street is walkable at once; a model that fails to load is skipped and the town still works.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { H } from './plan.js';
import { patchBake } from './bake.js';
import { addGlow, SKY } from './sky.js';
import { MAT } from './core.js';
import { registerMats } from './mood.js';

const Q = new URLSearchParams(location.search);
const ONLY = Q.get('glbonly') ? new Set(Q.get('glbonly').split(',')) : null;
const OFF = Q.has('noglb');
const PI = Math.PI, E = PI / 2, W = -PI / 2, N = PI, S = 0;

// ---------- placement table ----------
// The kit's models face local -Z, so a placement stores theta = ry + PI where ry is the compass direction the
// front should face: S(0) = +z south, E = +x east, W = -x west, N = -z north. y is extra height above H(x,z).
const PL = [];
function add(s, x, z, ry = 0, y = 0, sc = 1) { PL.push({ s, x, z, ry: ry + PI, y, sc }); }
// for pieces whose arm / flag / handle runs along local +X (chochin_stand, nobori, hand_cart): (dx,dz) = the world
// direction that arm should point
function addA(s, x, z, dx, dz, y = 0, sc = 1) { PL.push({ s, x, z, ry: Math.atan2(-dz, dx), y, sc }); }
const row = (s, x0, z0, dx, dz, n, ry = 0, y = 0, sc = 1) => { for (let k = 0; k < n; k++) add(s, x0 + dx * k, z0 + dz * k, ry, y, sc); };

// ---- main street S1: the entrance (z 34..47) is the first thing you see, so it gets the densest dressing ----
row('curb_drain', -2.1, 37.2, 0, 2.4, 5, N, 0.01); // gutter channel toward the street centre
row('curb_drain', 2.1, 36.4, 0, 2.4, 5, S, 0.01);
add('manhole', 0.9, 39.6, 0, 0.015); add('manhole', 0.5, 33.0, 0, 0.015); add('manhole', -0.8, 22.4, 0, 0.015); add('manhole', 16.5, 58.2, 0, 0.015);
add('stone_bollard', -1.75, 45.3); add('stone_bollard', 1.75, 45.3);
add('street_lamp', 2.05, 45.0, S); add('street_lamp', -2.05, 34.5, S);
addA('chochin_stand', -2.28, 34.1, 1, 0); addA('chochin_stand', -2.28, 24.8, 1, 0); // flanking the wagashi shop, arms into the street
addA('chochin_stand', 2.28, -24.5, -1, 0); addA('chochin_stand', 2.28, -33.5, -1, 0); // flanking the ramen shop
add('andon', 2.2, 34.7, S);
addA('nobori', -2.15, 35.3, 1, 0); addA('nobori', 2.15, 43.2, -1, 0);
add('furin', -2.42, 26.9, E, 0.02); add('furin', 2.42, -27.0, W, 0.02);
add('bicycle', -2.02, 37.6, 1.45); add('bicycle', 2.02, -26.2, 1.5);
add('planter_row', -2.05, 41.2, E); add('planter_row', 2.05, 40.4, W);

// ---- plaza: a machiya teahouse frontage on the east side, built from the kit's facade pieces against the house wall ----
add('machiya_facade', 19.2, 30.6, W); // front face lands at x = 18.39, body runs back into the block
add('stone_paving', 17.6, 30.6, S, 0.005);
add('karahafu', 19.3, 26.6, W);
add('shoji_door', 18.36, 28.7, W, 0.02); add('noren', 18.36, 32.5, W, 0.02);
add('hisashi', 19.3, 33.6, W);
add('engawa', 19.0, 36.2, W); // veranda beside the teahouse, facing into the plaza
add('koushi_mado', 19.5, 37.4, W); add('mushiko_mado', 19.55, 38.4, W);
add('ac_unit', 19.6, 39.0, W); add('gas_meter', 19.6, 25.3, W); add('kusari_doi', 19.6, 34.4, W);
addA('chochin_stand', 18.6, 27.0, -1, 0); addA('chochin_stand', 18.6, 32.6, -1, 0);
add('furin', 18.4, 33.2, W, 0.02);
add('planter_row', 17.0, 34.4, S); add('shrub', 17.4, 35.1, S); addA('nobori', 16.0, 35.6, 1, 0);
add('chochin_string', 11, 26.6, S);
add('bicycle', 5.2, 17.4, 0.3);
add('vending_machine', 2.95, 30.6, E);

// ---- shrine: keep the existing hall, big torii and torii tunnel; add the kit's smaller pieces around them ----
add('torii', -3.7, -5, E, 0, 0.5); // small torii at the alley mouth
add('komainu', -40.3, -6.25, E); add('komainu', -40.3, -3.75, E);
add('ema_rack', -41.9, -9.55, N); add('temizuya', -45.3, -9.3, N);
add('stone_lantern', -37.5, -1.8, S); add('stone_lantern', -37.5, -8.2, S);
add('gorinto', -48.5, -9.5); add('gorinto', -48.5, -8.35); add('sotoba', -48.5, -0.7); add('sotoba', -48.5, 0.35);
add('jizo', -37.5, -10.1, E); add('shrub', -48.2, -2.0, S); add('bamboo_cluster', -48.3, 0.6, S);
add('andon', -38.25, -1.2, S); add('andon', -38.25, -8.8, S);
add('tsukubai', -46.9, 0.1, S);

// ---- park: trees, rocks, water basin, walls, stepping stones ----
add('pine_tree', -17.0, -67.2, 0.4); add('pine_tree', -31.0, -80.2, 2.1);
add('maple_tree', -28.4, -75.8, 0.8); add('maple_tree', -14.4, -63.0, 2.4); add('maple_tree', -31.8, -66.8, 1.2);
add('moss_rock', -26.6, -68.4, 0.3); add('moss_rock', -19.2, -77.0, 1.4); add('moss_rock', -31.0, -73.2, 2.6);
add('shrub', -16.0, -79.2, 0.5); add('shrub', -32.0, -76.2, 1.1); add('shrub', -20.2, -63.8, 2.0); add('shrub', -27.2, -81.0, 0.2);
add('bamboo_cluster', -33.6, -82.2, 0.6);
add('tsukubai', -13.0, -82.3, E); add('shishi_odoshi', -15.4, -81.6, 2.9);
add('stone_lantern', -17.6, -62.6, S); add('jizo', -34.0, -81.6, E); add('jizo', -34.0, -80.3, E);
add('tobi_ishi', -30.0, -77.4, 0.5); add('tobi_ishi', -15.5, -66.4, -0.4);
add('engawa', -28.2, -61.0, N); // roofed rest veranda against the south wall, facing the pond
add('furin', -28.2, -59.9, N, 0.02);
// park walls (east edge x -12.35, north edge z -83.55, south edge z -60.35, west fence x -34.55)
row('dobei', -12.35, -82.4, 0, 2.82, 5, W); row('kawara_roof', -12.35, -82.4, 0, 2.82, 5, W, 2.07);
row('namako_wall', -32.5, -83.55, 2.54, 0, 5, S); row('kawara_roof', -32.5, -83.55, 2.54, 0, 5, S, 2.04);
row('itabei', -33.5, -60.35, 2.5, 0, 7, N);
row('kenrinji_fence', -34.55, -81.2, 0, 2.9, 5, E);

// ---- market: carts, banners, lanterns, a shrine palanquin on a stand, racks ----
add('yatai', 4.7, 58.6, E); add('yatai', 29.2, 48.3, W);
add('mikoshi', 20.0, 63.4, N, -0.36); // rests on the low stand added below
addA('chochin_stand', 11.25, 64.35, 1, 0); addA('chochin_stand', 21.75, 64.35, -1, 0);
addA('nobori', 3.9, 64.9, 1, 0); addA('nobori', 29.1, 64.9, -1, 0);
add('andon', 16.5, 65.85, S); add('street_lamp', 16.5, 47.3, S);
add('chochin_string', 16.5, 55.2, S); add('chochin_string', 16.5, 47.9, S);
add('kanban', 8.2, 52.55, S); add('kanban', 24.7, 52.55, S); add('kanban', 7.9, 57.85, N); add('kanban', 28.0, 57.85, N);
addA('hand_cart', 5.9, 48.5, 1, 0.3); add('well', 30.5, 51.0, W);
add('bicycle_rack', 3.3, 62.9, E); add('bicycle', 4.9, 63.8, 1.0); add('planter_row', 3.0, 52.6, E);
add('stone_paving', 13.0, 56.6, S, 0.005);
add('fire_hydrant', 31.2, 46.6, W);

// ---- S3: the stepped street up to the pagoda and its top plaza ----
row('stone_wall', 44.55, -112.5, 0, -3.0, 4, E); row('stone_wall', 51.45, -112.5, 0, -3.0, 4, W);
row('stone_bollard', 40.0, -125.4, 3.6, 0, 6, S);
row('stone_lantern', 42.0, -128.0, 0, -4.0, 3, S); row('stone_lantern', 54.0, -128.0, 0, -4.0, 3, S);
add('stone_paving', 48, -127.4, S, 0.005);
add('torii', 48, -130.2, E, 0, 0.85);
add('komainu', 46.7, -134.2, S); add('komainu', 49.3, -134.2, S);
add('stone_lantern', 44.2, -136.5, S); add('stone_lantern', 51.8, -136.5, S);
add('kanban', 45.62, -66.0, E); add('kusari_doi', 45.5, -57.2, E); add('bicycle_rack', 45.65, -49.4, E);

// ---- S2 cross street and its corners ----
add('phone_booth', 10.5, -47.08, S); add('maru_post', -4.2, -47.05, S); add('fire_hydrant', 12.2, -43.0, N);
add('well', -20.5, -46.6, S); add('bicycle_rack', 6.4, -47.05, S);
add('vending_machine', -13.6, -47.06, S); add('vending_machine', 30.0, -47.06, S); add('vending_machine', 61.0, -47.06, S);
add('sugidama', 63.0, -47.1, S); add('sugidama', -30.0, -95.3, N);
add('planter_row', 34.5, -47.05, S); add('bicycle', -10.0, -47.2, 0.05);
add('noren', 28.0, -47.48, S); add('shoji_door', 27.1, -47.48, S, 0.02);

// ---- side streets and the east / south districts ----
add('street_lamp', 2.2, 66.6, S); add('street_lamp', 44.55, 40.0, S); add('street_lamp', -22.0, -99.4, S); add('street_lamp', 84.55, -60.0, W);
add('maru_post', -3.4, 66.5, S); add('maru_post', 44.6, 20.0, S);
add('phone_booth', -12.5, 72.55, N); add('phone_booth', -39.55, 30.0, E);
add('fire_hydrant', 8.0, 66.6, S); add('fire_hydrant', 40.6, 50.0, S);
add('bicycle_rack', 44.55, 62.0, W); add('bicycle', 44.5, 36.0, 1.5); add('bicycle', -39.6, 52.0, 1.4);
add('bicycle', -13.0, -70.2, 0.4);
add('planter_row', -22.0, 66.4, S); add('planter_row', -14.0, -99.5, S); add('planter_row', -64.4, 80.0, W); add('planter_row', -88.6, 22.0, W);
add('vending_machine', 78.0, -75.65, S); add('vending_machine', -40.0, 66.3, S); add('vending_machine', -44.0, -99.5, N);
add('vending_machine', 84.5, -52.0, W); add('vending_machine', -66.5, -47.05, S);
add('hinomi_yagura', -89.7, 47.5, E); add('hinomi_yagura', -52.0, 71.2, S);
add('well', -10.5, -95.6, N); add('well', 44.4, 32.0, W); add('well', -94.7, -14.5, E);
addA('hand_cart', -8.0, 70.6, 1, 0.5); addA('hand_cart', -200.5, -73.5, 1, 0.3);
add('sugidama', -140.55, -30.0, E);
add('andon', 62.0, -75.6, S); add('andon', 70.0, -74.4, N);
addA('chochin_stand', 66.0, -75.65, 0, 1); add('kanban', 57.0, -75.85, S); add('kanban', 70.0, -74.15, N);
add('bicycle', 54.0, -74.5, 1.2);
add('chochin_string', 66.0, -75.0, S);
add('street_lamp', -88.6, -20.0, E); add('street_lamp', -88.6, 30.0, E); add('street_lamp', -140.5, 10.0, E);
add('phone_booth', -88.7, 8.0, E); add('maru_post', -88.6, -42.8, E); add('bicycle', -89.3, -5.0, 1.5);
add('stone_lantern', 84.6, -70.0, W); add('planter_row', -64.4, 40.0, W);

// ---- canal promenade: riverside dining decks (kawadoko) over the water, a few lanterns ----
add('kawadoko', -14.0, 13.95, S); add('kawadoko', -30.0, 13.95, S); add('kawadoko', 34.0, 13.95, S); add('kawadoko', 52.0, 13.95, S);
addA('chochin_stand', -13.2, 15.0, 0, 1); addA('chochin_stand', 35.0, 15.0, 0, 1); add('furin', -29.2, 15.1, N, 0.02);
add('planter_row', 24.0, 15.9, S);

// ---- temple precinct (y 9) ----
add('torii', -193.7, -76, E, 0, 0.9);
add('komainu', -192.9, -74.5, E); add('komainu', -192.9, -77.5, E);
add('shimenawa', -190.3, -76, E, 1.5, 1.1);
add('temizuya', -197.6, -69.6, N);
add('ema_rack', -199.6, -72.4, N);
add('stone_lantern', -195.0, -73.4, S); add('stone_lantern', -195.0, -78.6, S); add('stone_lantern', -204.0, -70.0, S); add('stone_lantern', -204.0, -82.0, S);
add('stone_lantern', -216.0, -72.0, S); add('stone_lantern', -216.0, -80.0, S);
add('gorinto', -202.4, -83.6, S); add('gorinto', -201.2, -84.9, S); add('sotoba', -204.0, -84.4, S); add('sotoba', -205.4, -83.0, S);
add('jizo', -208.0, -70.6, S); add('jizo', -209.2, -70.8, S); add('jizo', -210.4, -70.6, S);
add('tsukubai', -194.4, -66.6, E); add('shishi_odoshi', -195.8, -64.8, 2.8);
add('pine_tree', -200.0, -66.0, 0.6); add('pine_tree', -218.0, -88.0, 2.0);
add('maple_tree', -214.0, -64.0, 1.1); add('maple_tree', -196.0, -88.0, 2.5);
add('moss_rock', -199.0, -71.0, 0.4); add('moss_rock', -204.0, -86.0, 1.6);
add('shrub', -193.0, -69.0, 0.2); add('shrub', -221.0, -70.0, 1.0); add('shrub', -222.0, -90.0, 2.0);
add('bamboo_cluster', -222.0, -60.0, 0.4); add('bamboo_cluster', -224.0, -84.0, 1.8);
add('engawa', -193.8, -64.2, N);
add('andon', -192.4, -73.6, S); add('andon', -192.4, -78.4, S);
add('planter_row', -193.4, -68.4, E);

// ---------- loading ----------
function clean(g) {
  // keep position / normal / uv only, make sure there is an index, so everything can be merged
  const q = g.clone();
  for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k);
  if (!q.attributes.uv) { const n = q.attributes.position.count; q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); }
  if (!q.attributes.normal) q.computeVertexNormals();
  if (!q.index) { const n = q.attributes.position.count; const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; q.setIndex(new THREE.BufferAttribute(a, 1)); }
  q.morphAttributes = {}; return q;
}

const GKC = { noon: 1, morning: 1, dusk: 1.8, night: 2.4 };
function fixMaterial(m) {
  if (!m || m.userData.xFixed) return m;
  m.userData.xFixed = true;
  const n = m.name || '';
  if (/^(maple|pine|shrub)$/.test(n)) { m.alphaTest = 0.5; m.transparent = false; m.depthWrite = true; m.side = THREE.DoubleSide; } // leaf cards: the kit exports them opaque, the png carries the cut-out
  else if (n === 'glass' || n === 'water') { m.transparent = true; m.depthWrite = false; m.side = THREE.DoubleSide; m.opacity = n === 'water' ? 0.86 : 0.42; }
  else if (n === 'paper_lit') { m.emissive = new THREE.Color(0xffb45a); m.emissiveIntensity = 1.3; addGlow(m); m.emissiveIntensity = 1.3 * (GKC[SKY.time] || 1); }
  else if (n === 'paper') { m.emissive = new THREE.Color(0xffe2a8); m.emissiveIntensity = 0.1; addGlow(m); m.emissiveIntensity = 0.1 * (GKC[SKY.time] || 1); } // banners: only a hint of lamp light, they must not glow like lanterns
  patchBake(m);
  m.needsUpdate = true;
  return m;
}

export async function loadExtras(scene) {
  const t0 = performance.now();
  if (OFF) return { skipped: true };
  const manifest = await fetch('./models/manifest.json').then(r => r.json());
  const bySlug = {}; for (const m of manifest) bySlug[m.slug] = m;
  const need = [...new Set(PL.map(p => p.s))].filter(s => bySlug[s] && (!ONLY || ONLY.has(s)));
  const loader = new GLTFLoader();
  const loaded = {}; const misses = [];
  // a small pool: 8 requests at a time, so the first frames stay smooth
  let qi = 0;
  async function worker() {
    while (qi < need.length) {
      const slug = need[qi++];
      try { loaded[slug] = await loader.loadAsync('./models/' + bySlug[slug].file); }
      catch (e) { misses.push(slug); console.log('extras miss ' + slug + ' ' + (e && e.message)); }
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, need.length) }, worker));
  // one material per name across the whole kit
  const bank = new Map();
  const geos = {}; // slug -> [{g, mat}]
  for (const slug of Object.keys(loaded)) {
    const gltf = loaded[slug]; gltf.scene.updateMatrixWorld(true);
    const list = [];
    gltf.scene.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      const src = Array.isArray(o.material) ? o.material[0] : o.material;
      const name = src.name || 'glb';
      let mat = bank.get(name);
      if (!mat) { mat = fixMaterial(src); bank.set(name, mat); }
      const g = clean(o.geometry); g.applyMatrix4(o.matrixWorld); list.push({ g, mat });
    });
    geos[slug] = list;
  }
  // place every copy and merge into one geometry per material
  const buckets = new Map();
  const counts = {}, spots = {};
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const p of PL) {
    if (!geos[p.s] || (ONLY && !ONLY.has(p.s))) continue;
    const y = H(p.x, p.z) + p.y;
    pos.set(p.x, y, p.z); q.setFromAxisAngle(up, p.ry); scl.setScalar(p.sc); M.compose(pos, q, scl);
    for (const { g, mat } of geos[p.s]) {
      const c = g.clone(); c.applyMatrix4(M);
      let b = buckets.get(mat); if (!b) { b = []; buckets.set(mat, b); } b.push(c);
    }
    counts[p.s] = (counts[p.s] || 0) + 1; (spots[p.s] || (spots[p.s] = [])).push([Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]);
  }
  const G = new THREE.Group(); G.name = 'extras';
  let tris = 0, meshes = 0;
  for (const [mat, list] of buckets) {
    let mg = null;
    try { mg = mergeGeometries(list, false); } catch (e) { console.log('extras merge ' + mat.name + ' ' + (e && e.message)); }
    if (!mg) continue;
    mg.computeBoundingSphere();
    const mesh = new THREE.Mesh(mg, mat); mesh.name = 'x_' + (mat.name || 'm'); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    G.add(mesh); meshes++; tris += (mg.index ? mg.index.count : mg.attributes.position.count) / 3;
  }
  scene.add(G);
  registerMats([...bank.values()]); // let the mood system keep its own snapshot of the kit's materials
  // the mikoshi palanquin rests on a low wooden stand
  if (geos.mikoshi) { const st = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.66, 1.0), MAT.dark); st.position.set(20.0, H(20.0, 63.4) + 0.33, 63.4); G.add(st); }
  window.__glbStats = { counts, spots, misses, tris: Math.round(tris), meshes, mats: [...bank.keys()], ms: Math.round(performance.now() - t0) };
  console.log('EXTRAS ' + JSON.stringify({ kinds: Object.keys(counts).length, placed: PL.length, tris: Math.round(tris), meshes, ms: window.__glbStats.ms, misses }));
  return window.__glbStats;
}
