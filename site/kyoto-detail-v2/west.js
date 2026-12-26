// west district (phase 3): river with a walk along its bed and a stone wall, stepping stones, a long bridge,
// riverside street with tram tracks and a small stop, winding slope street, temple with a bell tower.
import { stoneCourses, tsukubai, kumimono, kibana } from './detail.js';
import { THREE, MAT, Sink, at, rr, rnd, chance, pick, clamp, lerp, setSeed } from './core.js';
import { STREETS, H as H0, H2a } from './plan.js';
import { carvedBoard } from './signs.js';
import { bench, stoneLantern, roofCurved } from './world.js';
const H = (x, z) => H0(x, z, true);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const I = () => new THREE.Matrix4();
const ST = id => STREETS.find(s => s.id === id);
const KBh = z => ST('KB').h(0, z);
const WATER = z => KBh(z) - 3.35;
export const RIVER_WATER = WATER;
export const RIVER = { x0: -133, x1: -104 };

export function westChunks() {
  const ch = [];
  const add = (id, cx, cy, cz, r, fn, seed) => ch.push({ id, center: V(cx, cy, cz), radius: r, build: lv => { const S = new Sink(); setSeed(seed); fn(S, lv); return S; } });
  for (let z = -110; z < 60; z += 17) { const z1 = Math.min(60, z + 17); add('river' + z, -118, 0, (z + z1) / 2, 24, (S, lv) => river(S, lv, z, z1), 90000 + z); }
  add('bridge', -118, 2, -45, 26, (S, lv) => bridge(S, lv), 90500);
  add('stones', -118, -3, 29.4, 16, (S, lv) => steppingStones(S, lv), 90600);
  for (const id of ['RP1', 'RP2', 'RP3']) { const s = ST(id); add('stairs' + id, (s.x0 + s.x1) / 2, s.h((s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2), (s.z0 + s.z1) / 2, 6, (S, lv) => stairs(S, lv, s), 90700 + id.charCodeAt(2)); }
  const sl = ST('SL'); for (let k = 0; k < sl.seg.length; k++) { const [a, b] = sl.seg[k]; add('slope' + k, (a[0] + b[0]) / 2, sl.h(a[0], a[1]), (a[1] + b[1]) / 2, 9, (S, lv) => slopeStreet(S, lv, k), 90800 + k); }
  add('temple', -209, 12, -76, 30, (S, lv) => temple(S, lv), 91000);
  add('tramstop', -91, 1, 34, 10, (S, lv) => tramStop(S, lv), 91100);
  for (let z = -110; z < 60; z += 34) add('tracks' + z, -92, 1, z + 17, 20, (S, lv) => tracks(S, lv, z, Math.min(60, z + 34)), 91200 + z);
  return ch;
}

// river: water following the street's fall, gravel walk on the east bed, stone wall up to the street, grass bank on the west
function river(S, lv, z0, z1) {
  const nz = Math.max(2, Math.round((z1 - z0) / 2));
  const strip = (key, xa, xb, yf, segX = 1) => { const g = new THREE.PlaneGeometry(xb - xa, z1 - z0, segX, nz); g.rotateX(-Math.PI / 2); const pa = g.attributes.position, ua = g.attributes.uv; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + (xa + xb) / 2, z = pa.getZ(i) + (z0 + z1) / 2; pa.setXYZ(i, x, yf(x, z), z); ua.setXY(i, x * 0.5, z * 0.5); } g.computeVertexNormals(); S.g(key).add(I(), g); g.dispose(); };
  strip('water', RIVER.x0, RIVER.x1, (x, z) => WATER(z));
  strip('canal', RIVER.x0 - 0.5, RIVER.x1 + 0.5, (x, z) => WATER(z) - 0.5 - 0.15 * Math.sin(x * 0.4) * Math.cos(z * 0.3), 8);
  // west bank: grass slope from the water's edge up to the west bank street
  strip('lawn', -140, RIVER.x0, (x, z) => lerp(WATER(z) + 0.15, H2a - 0.05, ((RIVER.x0 - x) / 7) ** 1.4), 6);
  // east bed walk: packed earth, stone edging at the water
  for (const [za, zb] of [[-110, -49], [-41, 60]]) { const a = Math.max(z0, za), b = Math.min(z1, zb); if (b <= a) continue;
    for (let z = a; z < b - 0.01; z += 2) { const e = Math.min(b, z + 2), y = KBh((z + e) / 2) - 2.8; S.g('gravel').box(at(I(), -100.5, y - 0.08, (z + e) / 2), 7.2, 0.16, e - z + 0.02); S.g('stone').cbox(at(I(), -104.1, y - 0.25, (z + e) / 2), 0.5, 0.6, e - z, 0.04); } }
  // east wall (ishigaki) with a gap at the stairs, a low fence on the street side
  const gaps = [[-72.2, -68.8], [-0.2, 3.2], [-49, -41]];
  for (let z = z0; z < z1 - 0.01; z += 1) {
    const e = Math.min(z1, z + 1), cz = (z + e) / 2; if (gaps.some(([a, b]) => cz > a && cz < b)) continue;
    const top = KBh(cz), bot = top - 2.8;
    S.g('stone').cbox(at(I(), -96.45, (top + bot) / 2 - 0.1, cz), 0.9, top - bot + 0.2, e - z, 0.02);
    if (lv) stoneCourses(S, at(I(), -96.98, 0, 0, 0, -Math.PI / 2, 0), z, e, bot - 0.3, top, 0, { depth: 0.36 }); // ishigaki: every stone its own block
    S.g('stone').cbox(at(I(), -96.3, top + 0.2, cz), 0.5, 0.4, e - z + 0.01, 0.04); // coping
    if (lv && Math.round(z) % 2 === 0) { S.g('cedar').cbox(at(I(), -96.25, top + 0.75, cz), 0.1, 0.7, 0.1, 0.01); }
    if (lv) S.g('cedar').cbox(at(I(), -96.25, top + 1.05, cz), 0.08, 0.08, e - z + 0.02, 0.01);
  }
  if (!lv) return;
  // shoals, boulders and reeds in the water; benches on the bed walk
  for (let k = 0; k < (z1 - z0) / 4; k++) { const x = rr(RIVER.x0 + 1, RIVER.x1 - 1), z = rr(z0, z1), y = WATER(z); const sp = new THREE.SphereGeometry(rr(0.3, 0.8), 8, 6); sp.scale(1, 0.45, rr(0.8, 1.4)); S.g('stone').add(at(I(), x, y - 0.05, z, 0, rr(0, 3), 0), sp); sp.dispose(); }
  for (let z = z0 + 1; z < z1; z += rr(1.2, 3)) for (let k = 0; k < 5; k++) { const x = RIVER.x1 - 0.2 - rnd() * 0.7, y = WATER(z); S.g('negi').cyl(at(I(), x + rr(-0.3, 0.3), y + 0.35, z + rr(-0.5, 0.5), rr(-0.15, 0.15), 0, rr(-0.15, 0.15)), 0.006, 0.012, 0.75, 4); }
  for (let z = z0 + 6; z < z1; z += 14) if (!(z > -49 && z < -41)) bench(S, at(I(), -98.0, KBh(z) - 2.8, z, 0, -Math.PI / 2, 0));
}

function bridge(S, lv) {
  const s = ST('BR'), z0 = s.z0, z1 = s.z1;
  for (let x = s.x0; x < s.x1 - 0.01; x += 1) { const e = Math.min(s.x1, x + 1), cx = (x + e) / 2, y = s.h(cx), sl = Math.atan2(s.h(e) - s.h(x), e - x);
    S.g('concrete').box(at(I(), cx, y - 0.35, (z0 + z1) / 2, 0, 0, sl), e - x + 0.03, 0.7, z1 - z0 + 0.6);
    if (lv) for (let z = z0 + 0.2; z < z1 - 0.1; z += 0.6) S.i('paver', at(I(), cx, y + 0.015, z + 0.25, 0, 0, sl).multiply(new THREE.Matrix4().makeScale(0.96, 0.05, 0.56)));
  }
  // piers standing in the water
  for (const px of [-126, -117, -108]) { const y = s.h(px); S.g('stone').cbox(at(I(), px, (y - 0.7 + WATER(-45) - 1) / 2, (z0 + z1) / 2), 1.6, y - 0.7 - WATER(-45) + 1, z1 - z0 + 0.2, 0.08); S.g('stone').cyl(at(I(), px, WATER(-45) + 0.4, z0 - 0.2, 0, 0, 0), 0.8, 0.8, 1.2, 12); S.g('stone').cyl(at(I(), px, WATER(-45) + 0.4, z1 + 0.2), 0.8, 0.8, 1.2, 12); }
  if (!lv) return;
  // wooden railings with bronze giboshi caps, like the old Kyoto bridges; lamps every 9 m
  for (const z of [z0 - 0.15, z1 + 0.15]) {
    for (let x = s.x0 + 0.3; x < s.x1; x += 2.25) { const y = s.h(x); S.g('cedar').cbox(at(I(), x, y + 0.55, z), 0.2, 1.1, 0.2, 0.02); const g = new THREE.LatheGeometry([[0.001, 0], [0.11, 0], [0.12, 0.05], [0.09, 0.09], [0.06, 0.12], [0.1, 0.2], [0.07, 0.3], [0.02, 0.36], [0.001, 0.4]].map(([a, b]) => new THREE.Vector2(a, b)), 12); S.g('brass').add(at(I(), x, y + 1.1, z), g); g.dispose(); }
    for (let x = s.x0 + 0.3; x < s.x1 - 2.2; x += 2.25) { const xa = x + 0.1, xb = x + 2.15, ya = s.h(xa), yb = s.h(xb), sl = Math.atan2(yb - ya, xb - xa), L = Math.hypot(xb - xa, yb - ya);
      for (const h of [0.95, 0.5]) S.g('cedar').cbox(at(I(), (xa + xb) / 2, (ya + yb) / 2 + h, z, 0, 0, sl), L, 0.1, 0.1, 0.012); }
    for (let x = s.x0 + 4.8; x < s.x1; x += 9) { const y = s.h(x); S.g('blackMetal').cyl(at(I(), x, y + 2.0, z), 0.05, 0.07, 4.0, 8); S.g('paperGlow').cyl(at(I(), x, y + 4.15, z), 0.16, 0.14, 0.4, 10); S.g('blackMetal').cyl(at(I(), x, y + 4.42, z), 0.03, 0.2, 0.14, 10); }
  }
  carvedBoard(S, at(I(), s.x1 - 0.4, s.h(s.x1 - 0.4) + 1.05, z1 + 0.27), '鴨川橋', { size: 0.1, vertical: true, wood: 'cedar', ink: 'blackLacquer', frame: null });
}

function steppingStones(S, lv) { // tobi-ishi: round stones and turtle-shaped ones across the river
  const s = ST('TS'); let k = 0;
  for (let x = s.x1 - 0.5; x > s.x0 + 0.3; x -= 0.95, k++) {
    const z = (s.z0 + s.z1) / 2 + rr(-0.12, 0.12), y = s.h(x, z), turtle = k % 6 === 3;
    const g = new THREE.CylinderGeometry(turtle ? 0.55 : 0.5, 0.6, 0.6, turtle ? 8 : 14); S.g('stone').add(at(I(), x, y - 0.27, z, 0, rr(0, 3), 0), g); g.dispose();
    if (turtle && lv) { const h = new THREE.SphereGeometry(0.16, 10, 8); h.scale(1.3, 0.7, 1); S.g('stone').add(at(I(), x, y - 0.02, z + 0.62), h); h.dispose(); for (const [a, b] of [[-0.45, 0.4], [0.45, 0.4], [-0.45, -0.4], [0.45, -0.4]]) { const f = new THREE.SphereGeometry(0.12, 8, 6); f.scale(1.4, 0.5, 1); S.g('stone').add(at(I(), x + a, y - 0.06, z + b), f); f.dispose(); } }
  }
}

function stairs(S, lv, s) { // stone steps; s.stairs = 'x': steps run across x
  const n = Math.max(4, Math.round((s.x1 - s.x0) / 0.36)), w = s.z1 - s.z0, cz = (s.z0 + s.z1) / 2;
  for (let k = 0; k < n; k++) { const xa = s.x0 + k * (s.x1 - s.x0) / n, xb = xa + (s.x1 - s.x0) / n, y = s.h((xa + xb) / 2, cz), yl = Math.min(s.h(s.x0, cz), s.h(s.x1, cz));
    S.g('stone').cbox(at(I(), (xa + xb) / 2, (y + yl) / 2 - 0.12, cz), xb - xa + 0.02, y - yl + 0.24, w, 0.02); }
  if (lv) for (const z of [s.z0 - 0.1, s.z1 + 0.1]) { const pts = []; for (let k = 0; k <= 8; k++) { const x = lerp(s.x0, s.x1, k / 8); pts.push(V(x, s.h(x, cz) + 0.9, z)); } S.g('steel').tube(pts, 0.025, 6); for (let k = 0; k <= 8; k += 2) { const x = lerp(s.x0, s.x1, k / 8); S.g('steel').cyl(at(I(), x, s.h(x, cz) + 0.45, z), 0.02, 0.02, 0.9, 6); } }
}

function slopeStreet(S, lv, k) { // stone slab paving along the winding street, low stone curbs and a lantern now and then
  const sl = ST('SL'), [a, b] = sl.seg[k], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, ry = Math.atan2(ux, uz);
  for (let t = 0; t < L - 0.01; t += 0.5) {
    const x = a[0] + ux * (t + 0.25), z = a[1] + uz * (t + 0.25), y = sl.h(x, z), y2 = sl.h(x + ux * 0.3, z + uz * 0.3), pitch = -Math.atan2(y2 - y, 0.3);
    if (lv) { for (let c = -sl.pw / 2 + 0.35; c < sl.pw / 2 - 0.3; c += rr(0.55, 0.9)) S.i('paver', at(I(), x - uz * c, y + 0.01, z + ux * c, 0, ry, 0).multiply(new THREE.Matrix4().makeRotationX(pitch)).multiply(new THREE.Matrix4().makeScale(rr(0.5, 0.8), 0.06, 0.47))); }
    S.g('slab').box(at(I(), x, y - 0.08, z, 0, ry, 0).multiply(new THREE.Matrix4().makeRotationX(pitch)), sl.pw, 0.16, 0.52);
    if (lv) for (const c of [-1, 1]) S.g('stone').cbox(at(I(), x - uz * c * (sl.pw / 2 - 0.12), y + 0.08, z + ux * c * (sl.pw / 2 - 0.12), 0, ry, 0), 0.22, 0.2, 0.52, 0.03);
  }
  if (lv && k % 2 === 1) { const t = L * 0.5, x = a[0] + ux * t - uz * (sl.pw / 2 + 0.5), z = a[1] + uz * t + ux * (sl.pw / 2 + 0.5); stoneLantern(S, at(I(), x, sl.h(x, z) - 0.05, z)); }
}

// temple on top of the slope: gravel court, gate, main hall, bell tower with a bell you can ring, incense burner, lanterns
export const BELL = { pos: V(-202, 9, -91.5), swing: 0, obj: null };
function temple(S, lv) {
  const s = ST('TM'), y = 9.0, cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
  S.g('gravel').box(at(I(), cx, y - 0.1, cz), s.x1 - s.x0, 0.2, s.z1 - s.z0);
  for (const [x0, x1, z0, z1] of [[s.x0, s.x1, s.z0 - 0.4, s.z0], [s.x0, s.x1, s.z1, s.z1 + 0.4], [s.x0 - 0.4, s.x0, s.z0, s.z1], [s.x1, s.x1 + 0.4, s.z0, s.z1]]) S.g('stone').box(at(I(), (x0 + x1) / 2, y - 1.2, (z0 + z1) / 2), x1 - x0, 2.4, z1 - z0); // stone retaining edge of the terrace
  for (const [x0, x1, z0, z1] of [[s.x0, s.x1, s.z0, s.z0 + 0.6], [s.x0, s.x1, s.z1 - 0.6, s.z1], [s.x0, s.x0 + 0.6, s.z0, s.z1]]) S.g('plaster').box(at(I(), (x0 + x1) / 2, y + 0.9, (z0 + z1) / 2), x1 - x0, 1.8, z1 - z0); // earthen walls
  for (const [z0, z1] of [[s.z0, -79], [-72.8, s.z1]]) S.g('plaster').box(at(I(), s.x1 - 0.3, y + 0.9, (z0 + z1) / 2), 0.6, 1.8, z1 - z0);
  const wallRoof = (x, z, w, d) => S.g('tile').box(at(I(), x, y + 1.9, z), w + 0.4, 0.12, d + 0.4);
  wallRoof(cx, s.z0 + 0.3, s.x1 - s.x0, 0.6); wallRoof(cx, s.z1 - 0.3, s.x1 - s.x0, 0.6); wallRoof(s.x0 + 0.3, cz, 0.6, s.z1 - s.z0);
  const st = { tile: 'tile', tileTint: 0.02, wood: 'cedar' };
  // sanmon gate at the top of the slope
  const G = at(I(), s.x1 - 0.3, y, -76, 0, Math.PI / 2, 0);
  for (const sx of [-2.6, -1.0, 1.0, 2.6]) for (const sz of [-1.2, 1.2]) S.g('cedar').cyl(at(G, sx, 2.2, sz), 0.17, 0.17, 4.4, 14);
  S.g('cedar').cbox(at(G, 0, 4.3, 0), 6.0, 0.3, 2.8, 0.03);
  if (lv) { kumimono(S, G, [-2.6, -1.0, 1.0, 2.6], 1.4, 4.0, 'cedar', 6.2); kumimono(S, at(G, 0, 0, 0, 0, Math.PI, 0), [-2.6, -1.0, 1.0, 2.6], 1.4, 4.0, 'cedar', 6.2); for (const sz of [-1.2, 1.2]) { kibana(S, G, -3.0, 4.3, sz, -1, 'cedar'); kibana(S, G, 3.0, 4.3, sz, 1, 'cedar'); } }
  if (lv) roofCurved(S, G, 7.4, 4.6, 4.6, 1.7, st); else S.g('roofslab').box(at(G, 0, 5.3, 0), 7.4, 1.6, 4.6);
  carvedBoard(S, at(G, 0, 3.75, 1.45), '清水山', { size: 0.2, wood: 'blackLacquer', ink: 'gold', frame: 'gold' });
  for (let k = 0; k < 5; k++) S.g('stone').cbox(at(I(), s.x1 + 0.6 - k * 0.0, y - 0.1, -76), 1.2, 0.2, 4.6, 0.03);
  // stone path from the gate to the hall, lanterns either side
  for (let x = s.x1 - 2; x > -213; x -= 0.75) S.g('slab').cbox(at(I(), x, y + 0.04, -76, 0, rr(-0.04, 0.04), 0), 0.7, 0.08, 1.8, 0.02);
  for (let x = s.x1 - 5; x > -208; x -= 4.5) for (const sz of [-2.2, 2.2]) stoneLantern(S, at(I(), x, y, -76 + sz));
  // main hall (hondo): stone base, veranda, posts, latticed doors, big curved roof
  const Hm = at(I(), -218, y, -76, 0, Math.PI / 2, 0);
  S.g('stone').cbox(at(Hm, 0, 0.4, 0), 13, 0.8, 10, 0.05);
  S.g('cedar').box(at(Hm, 0, 1.0, 0), 12.4, 0.12, 9.4);
  for (let k = 0; k < 6; k++) S.g('stone').cbox(at(Hm, 0, 0.12 + k * 0.15, 5.6 + (5 - k) * 0.3), 3.6, 0.14, 0.32, 0.02);
  for (let sx = -5.6; sx <= 5.61; sx += 1.87) for (const sz of [-4.2, 4.2]) S.g('cedar').cyl(at(Hm, sx, 3.2, sz), 0.2, 0.2, 4.4, 14);
  for (let sx = -5.6; sx <= 5.61; sx += 3.73) S.g('cedar').cyl(at(Hm, sx, 3.2, 0), 0.2, 0.2, 4.4, 14);
  S.g('cedar').box(at(Hm, 0, 3.2, -4.15), 11.4, 4.3, 0.1); for (const sx of [-1, 1]) S.g('cedar').box(at(Hm, sx * 5.65, 3.2, 0), 0.1, 4.3, 8.2);
  for (let k = 0; k < 6; k++) { const x = -4.65 + k * 1.86; S.g('dark').box(at(Hm, x, 2.8, 4.05), 1.7, 3.5, 0.06); if (lv) for (let j = 0; j < 12; j++) S.g('cedar').box(at(Hm, x, 1.2 + j * 0.28, 4.1), 1.6, 0.03, 0.03); }
  S.g('cedar').cbox(at(Hm, 0, 5.55, 0), 12.6, 0.4, 9.6, 0.04);
  if (lv) { const xs = [-5.6, -3.73, -1.87, 0, 1.87, 3.73, 5.6]; kumimono(S, Hm, xs, 4.8, 5.75, 'cedar', 12.8); kumimono(S, at(Hm, 0, 0, 0, 0, Math.PI, 0), xs, 4.8, 5.75, 'cedar', 12.8); for (const sz of [-4.2, 0, 4.2]) { kibana(S, at(Hm, 0, 0, 0), -6.3, 5.55, sz, -1, 'cedar'); kibana(S, at(Hm, 0, 0, 0), 6.3, 5.55, sz, 1, 'cedar'); } }
  if (lv) roofCurved(S, Hm, 15.5, 13.5, 6.0, 4.8, st); else S.g('roofslab').box(at(Hm, 0, 8.2, 0), 15.5, 4.8, 13.5);
  carvedBoard(S, at(Hm, 0, 5.2, 4.35), '本堂', { size: 0.26, wood: 'blackLacquer', ink: 'gold', frame: 'gold' });
  if (lv) { // 賽銭箱 at the foot of the steps, 鰐口 gong under the eave with its striking rope
    S.g('cedar').cbox(at(Hm, 0, 0.45, 7.55), 1.6, 0.9, 0.7, 0.02); for (let k = 0; k < 8; k++) S.g('dark').cbox(at(Hm, 0, 0.92, 7.25 + k * 0.085, Math.PI / 4, 0, 0), 1.56, 0.04, 0.04, 0.004);
    carvedBoard(S, at(Hm, 0, 0.55, 7.91), '奉納', { size: 0.12, wood: 'cedar', ink: 'gold', frame: null });
    const gong = new THREE.LatheGeometry([[0, 0.08], [0.32, 0.06], [0.4, 0.02], [0.42, -0.02], [0.3, -0.06], [0, -0.07]].map(([r, h]) => new THREE.Vector2(r, h)), 24); gong.rotateX(Math.PI / 2); S.g('brass').add(at(Hm, 0, 4.2, 4.85), gong); gong.dispose();
    const G2 = new Sink(); const rp = []; for (let k = 0; k <= 8; k++) { const t = k / 8; rp.push(new THREE.Vector3(Math.sin(t * 9) * 0.02, -t * 2.7, t * 2.2)); } G2.g('redLacquer').tube(rp, 0.03, 8, false, 24); G2.g('white').tube(rp.map(q => q.clone().add(new THREE.Vector3(0.04, 0, 0))), 0.02, 8, false, 24);
    const g2 = G2.build(); g2.position.copy(new THREE.Vector3(0, 4.05, 4.95).applyMatrix4(Hm)); g2.rotation.y = Math.PI / 2; g2.userData.swing = { a: 0, v: 0, axis: 'x' }; S.obj(g2); }
  (S.acts || (S.acts = [])).push({ kind: 'saisen', mode: 'temple', pos: V(-209.6, y + 0.2, -76), yaw: Math.PI / 2, r: 2.0 });
  // incense burner (jokoro) in front of the hall
  { const g = new THREE.LatheGeometry([[0.001, 0], [0.5, 0], [0.55, 0.1], [0.75, 0.5], [0.8, 0.75], [0.7, 0.8], [0.001, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)), 20); S.g('brass').add(at(I(), -206.5, y + 0.5, -76), g); g.dispose();
    for (let k = 0; k < 3; k++) { const a = k * 2.094; S.g('brass').cbox(at(I(), -206.5 + Math.cos(a) * 0.45, y + 0.25, -76 + Math.sin(a) * 0.45), 0.15, 0.5, 0.15, 0.03); }
    for (const sx of [-0.55, 0.55]) S.g('brass').cyl(at(I(), -206.5 + sx, y + 2.0, -76), 0.05, 0.05, 1.8, 8);
    if (lv) roofCurved(S, at(I(), -206.5, y, -76), 1.6, 1.6, 2.8, 0.5, st); }
  // bell tower (shoro): stone platform, four splayed posts, roof; the bell itself and the striking log are separate so they can swing
  const B = at(I(), BELL.pos.x, y, BELL.pos.z);
  S.g('stone').cbox(at(B, 0, 0.5, 0), 4.6, 1.0, 4.6, 0.05);
  for (let k = 0; k < 5; k++) S.g('stone').cbox(at(B, 2.6 + k * 0.0, 0.1 + k * 0.2 - 0.0, 0), 0.6, 0.2 + k * 0.4, 1.6, 0.02);
  for (const sx of [-1.6, 1.6]) for (const sz of [-1.6, 1.6]) S.g('cedar').cyl(at(B, sx, 3.0, sz, sz * 0.03, 0, -sx * 0.03), 0.16, 0.2, 4.2, 12);
  for (const sz of [-1.5, 1.5]) S.g('cedar').cbox(at(B, 0, 4.8, sz), 3.8, 0.28, 0.28, 0.03); for (const sx of [-1.5, 1.5]) S.g('cedar').cbox(at(B, sx, 4.9, 0), 0.28, 0.28, 3.8, 0.03);
  S.g('cedar').cbox(at(B, 0, 4.95, 0), 0.3, 0.3, 3.6, 0.03);
  if (lv) roofCurved(S, B, 5.8, 5.8, 5.2, 2.0, st); else S.g('roofslab').box(at(B, 0, 6.0, 0), 5.8, 1.8, 5.8);
  if (lv) {
    const bell = new Sink(); // bell: lathe profile with lip, nipple rows (chichi) and a dragon-head loop on top
    const g = new THREE.LatheGeometry([[0.001, 0], [0.62, 0], [0.66, 0.08], [0.63, 0.2], [0.56, 0.6], [0.54, 1.2], [0.5, 1.45], [0.3, 1.55], [0.001, 1.58]].map(([a, b]) => new THREE.Vector2(a, b)), 32); bell.g('brass').add(at(I(), 0, -2.2, 0), g); g.dispose();
    for (let r = 0; r < 4; r++) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, h = 1.0 + r * 0.1, rr0 = 0.55 - r * 0.01; const sp = new THREE.SphereGeometry(0.035, 6, 5); bell.g('brass').add(at(I(), Math.cos(a) * rr0, h - 2.2, Math.sin(a) * rr0), sp); sp.dispose(); }
    for (const yy of [0.35, 0.9]) bell.g('brass').add(at(I(), 0, yy - 2.2, 0, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.565, 0.022, 6, 32));
    bell.g('brass').add(at(I(), 0, -0.55, 0), new THREE.TorusGeometry(0.16, 0.06, 8, 16));
    bell.g('blackMetal').cyl(at(I(), 0, -0.2, 0), 0.04, 0.04, 0.4, 8);
    const bg = bell.build(); bg.position.set(BELL.pos.x, y + 4.75, BELL.pos.z); bg.userData.bell = 'bell'; S.obj(bg);
    const log = new Sink(); log.g('cedarNew').cyl(at(I(), 0, -1.2, 0, 0, 0, Math.PI / 2), 0.16, 0.16, 1.8, 14); for (const sx of [-0.6, 0.6]) log.g('rope').cyl(at(I(), sx, -0.6, 0), 0.02, 0.02, 1.2, 6);
    const lg = log.build(); lg.position.set(BELL.pos.x + 1.5, y + 4.75, BELL.pos.z - 0.85); lg.userData.bell = 'log'; S.obj(lg);
  }
  (S.acts || (S.acts = [])).push({ kind: 'bell', pos: V(BELL.pos.x + 1.9, y + 1.0, BELL.pos.z), yaw: Math.PI / 2, r: 3.2 });
  if (!lv) return;
  // pines and gravel raked lines, a stone water basin
  for (let x = s.x0 + 2; x < s.x1 - 2; x += 1.2) S.g('gravel').box(at(I(), x, y + 0.005, -88), 0.04, 0.01, 8);
  tsukubai(S, at(I(), -196, y, -63, 0, Math.PI, 0));
  // terrace retaining walls: individual stones on the outer faces
  { const yb = y - 2.4; stoneCourses(S, at(I(), s.x1, 0, s.z0 - 0.42, 0, Math.PI, 0), 0, s.x1 - s.x0, yb, y - 0.02, 0); stoneCourses(S, at(I(), s.x0, 0, s.z1 + 0.42), 0, s.x1 - s.x0, yb, y - 0.02, 0); stoneCourses(S, at(I(), s.x1 + 0.42, 0, s.z1, 0, Math.PI / 2, 0), 0, s.z1 - s.z0, yb, y - 0.02, 0); stoneCourses(S, at(I(), s.x0 - 0.42, 0, s.z0, 0, -Math.PI / 2, 0), 0, s.z1 - s.z0, yb, y - 0.02, 0); }
}

// tram: rails in the middle of the riverside street, a low island platform with a shelter and a station sign
export const TRAM = { x: -92, z0: -105, z1: 55, stop: 34 };
function tracks(S, lv, z0, z1) {
  for (let z = z0; z < z1 - 0.01; z += 2) { const e = Math.min(z1, z + 2), cz = (z + e) / 2, y = KBh(cz);
    for (const sx of [-0.535, 0.535]) S.g('steel').box(at(I(), TRAM.x + sx, y + 0.035, cz, -Math.atan2(KBh(e) - KBh(z), e - z), 0, 0), 0.07, 0.04, e - z + 0.01);
    S.g('concrete').box(at(I(), TRAM.x, y + 0.008, cz), 1.9, 0.02, e - z); }
  if (!lv) return;
  for (let z = z0 + 10; z < z1; z += 25) { const y = KBh(z); S.g('blackMetal').cyl(at(I(), -95.6, y + 3, z), 0.08, 0.1, 6, 8); S.g('blackMetal').cyl(at(I(), -93.8, y + 5.6, z, 0, 0, Math.PI / 2), 0.03, 0.03, 3.6, 6); }
  const wire = []; for (let z = z0; z <= z1; z += 4) wire.push(V(TRAM.x, KBh(z) + 5.5, z)); if (wire.length > 1) S.g('wire').tube(wire, 0.008, 4);
}
function tramStop(S, lv) {
  const z0 = TRAM.stop - 7, z1 = TRAM.stop + 7, y = KBh(TRAM.stop), x0 = -90.6, x1 = -88.6;
  S.g('concrete').cbox(at(I(), (x0 + x1) / 2, y + 0.18, TRAM.stop), x1 - x0, 0.36, z1 - z0, 0.03);
  if (lv) { S.g('yellowP').box(at(I(), x0 + 0.35, y + 0.365, TRAM.stop), 0.3, 0.01, z1 - z0 - 0.4); for (let z = z0 + 0.5; z < z1 - 0.2; z += 0.3) S.g('yellowP').cyl(at(I(), x0 + 0.35, y + 0.37, z), 0.015, 0.015, 0.01, 6); }
  for (const z of [TRAM.stop - 3, TRAM.stop + 3]) S.g('blackMetal').cyl(at(I(), x1 - 0.4, y + 1.6, z), 0.05, 0.05, 2.5, 8);
  S.g('roofslab').cbox(at(I(), x1 - 0.7, y + 2.9, TRAM.stop, 0, 0, 0.08), 1.8, 0.08, 7.5, 0.02);
  S.g('glassClear').box(at(I(), x1 - 0.2, y + 1.5, TRAM.stop), 0.02, 1.8, 6.0);
  bench(S, at(I(), x1 - 0.55, y + 0.36, TRAM.stop, 0, Math.PI / 2, 0));
  carvedBoard(S, at(I(), x1 - 0.4, y + 2.4, TRAM.stop + 3.4, 0, 0, 0), '鴨川口', { size: 0.13, wood: 'white', ink: 'blackLacquer', frame: 'blackMetal' });
  carvedBoard(S, at(I(), x1 - 0.4, y + 2.4, TRAM.stop - 3.4, 0, Math.PI, 0), '鴨川口', { size: 0.13, wood: 'white', ink: 'blackLacquer', frame: 'blackMetal' });
  (S.acts || (S.acts = [])).push({ kind: 'seat', pos: V(x1 - 0.55, y + 0.8, TRAM.stop), yaw: Math.PI / 2, eye: 0.85 });
}

// a single-car tram running up and down the riverside street, stopping at the platform
export function makeTram() {
  const S = new Sink(), L = 13, W = 2.4;
  S.g('cloth3').cbox(at(I(), 0, 1.15, 0), W, 1.5, L, 0.18); // lower body (green)
  S.g('cloth0').cbox(at(I(), 0, 2.35, 0), W - 0.02, 0.95, L - 0.05, 0.15); // cream upper body
  for (let z = -L / 2 + 1.0; z < L / 2 - 0.8; z += 1.15) for (const sx of [-1, 1]) S.g('glassClear').box(at(I(), sx * (W / 2 + 0.005), 2.3, z), 0.01, 0.7, 0.95);
  for (const sz of [-1, 1]) { S.g('glassClear').box(at(I(), 0, 2.3, sz * (L / 2 + 0.005)), 1.9, 0.75, 0.01); S.g('paperGlow').box(at(I(), 0, 2.85, sz * (L / 2 + 0.01)), 0.6, 0.2, 0.01); S.g('white').cyl(at(I(), sz * 0.0 + 0.7, 0.95, sz * (L / 2 + 0.01), Math.PI / 2, 0, 0), 0.1, 0.1, 0.02, 10); S.g('white').cyl(at(I(), -0.7, 0.95, sz * (L / 2 + 0.01), Math.PI / 2, 0, 0), 0.1, 0.1, 0.02, 10); }
  S.g('aluminum').cbox(at(I(), 0, 2.9, 0), W - 0.2, 0.1, L - 0.4, 0.03);
  S.g('blackMetal').box(at(I(), 0, 3.25, 1), 0.05, 0.6, 0.05); S.g('blackMetal').box(at(I(), 0, 3.55, 1, 0.6, 0, 0), 0.04, 0.04, 1.2); S.g('blackMetal').box(at(I(), 0, 3.85, 1.4), 1.0, 0.04, 0.06); // pantograph
  for (const sz of [-L / 2 + 2, L / 2 - 2]) { S.g('blackMetal').cbox(at(I(), 0, 0.42, sz), 2.0, 0.4, 2.2, 0.05); for (const sx of [-0.55, 0.55]) for (const dz of [-0.7, 0.7]) S.g('blackMetal').cyl(at(I(), sx, 0.33, sz + dz, 0, 0, Math.PI / 2), 0.33, 0.33, 0.1, 14); }
  for (const sx of [-1, 1]) { S.g('cloth3').box(at(I(), sx * (W / 2 + 0.01), 1.5, L / 2 - 1.6), 0.01, 1.9, 1.0); S.g('glassClear').box(at(I(), sx * (W / 2 + 0.015), 1.8, L / 2 - 1.6), 0.01, 1.0, 0.8); }
  S.g('cloth0').box(at(I(), 1.205, 1.4, -1), 0.005, 0.25, 4.5); // stripe
  const g = S.build(); g.userData.tram = { z: TRAM.z0, dir: 1, wait: 0, v: 0 };
  return g;
}
export function updateTram(g, dt) {
  const T = g.userData.tram, vmax = 6;
  if (T.wait > 0) { T.wait -= dt; T.v = 0; }
  else {
    const toStop = (TRAM.stop - T.z) * T.dir, toEnd = ((T.dir > 0 ? TRAM.z1 : TRAM.z0) - T.z) * T.dir;
    const d = toStop > 0.05 && !T.stopped ? toStop : toEnd;
    const vt = Math.min(vmax, Math.sqrt(Math.max(0, 2 * 1.2 * d)) + 0.3);
    T.v += clamp(vt - T.v, -dt * 1.5, dt * 1.2); T.z += T.v * T.dir * dt;
    if (!T.stopped && toStop <= 0.05) { T.stopped = true; T.wait = 9; }
    if (toEnd <= 0.05) { T.dir *= -1; T.wait = 6; T.stopped = false; }
  }
  const y = KBh(T.z); g.position.set(TRAM.x, y + 0.06, T.z); g.rotation.set(-Math.atan2(KBh(T.z + 1) - KBh(T.z - 1), 2), 0, 0);
}

// ground of the west district: follows the streets, a channel for the river, the temple hill
export function westGround(foot = []) {
  const S = new Sink(); setSeed(92000);
  const x0 = -240, x1 = -96, z0 = -125, z1 = 70, nx = 144, nz = 98;
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position, ua = g.attributes.uv;
  const hill = (x, z) => { const s = ST('TM'); const dx = Math.max(s.x0 - x, 0, x - s.x1), dz = Math.max(s.z0 - z, 0, z - s.z1); const d = Math.hypot(dx, dz); return 8.86 - d * 0.35; };
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i) + (x0 + x1) / 2, z = pa.getZ(i) + (z0 + z1) / 2;
    let y = H(x, z) - 0.14;
    if (x > RIVER.x0 - 0.5 && x < -96.8) y = x > -104 ? KBh(z) - 2.95 : WATER(z) - 0.8;
    else if (x > -140 && x <= RIVER.x0 - 0.5) y = lerp(WATER(z) + 0.1, H2a - 0.15, ((RIVER.x0 - x) / 7) ** 1.4);
    if (x < -146) y = Math.max(y, Math.min(8.86, hill(x, z)));
    pa.setXYZ(i, x, y, z); ua.setXY(i, x, z);
  }
  g.computeVertexNormals(); S.g('lawn').add(I(), g); g.dispose();
  // background houses on the free land of the west bank and around the slope (simple masses with tiled roofs)
  const sl = ST('SL'), tm = ST('TM'); S.masses = [];
  const reserved = [...foot.map(f => ({ x0: f.x0 - 1, x1: f.x1 + 1, z0: f.z0 - 1, z1: f.z1 + 1 })), { x0: -146.8, x1: -60, z0: -130, z1: 80 }, { x0: tm.x0 - 3, x1: tm.x1 + 3, z0: tm.z0 - 3, z1: tm.z1 + 3 }, { x0: -236, x1: -226, z0: -104, z1: -48 }];
  const hit = r => reserved.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.z0 < q.z1 && r.z1 > q.z0) || [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1], [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]].some(([x, z]) => sl.near(x, z)[0] < sl.pw / 2 + 2);
  for (let z = -122; z < 66; z += 10.5) for (let x = -238; x < -150;) {
    const w = rr(5, 9), d = rr(8, 10), r = { x0: x, x1: x + w, z0: z, z1: z + d };
    if (!hit(r)) {
      const cxm = x + w / 2, czm = z + d / 2; let y = 1e9; for (const [a, b] of [[x, z], [x + w, z], [x, z + d], [x + w, z + d]]) { const i = Math.round((a - x0) / (x1 - x0) * nx) + Math.round((b - z0) / (z1 - z0) * nz) * (nx + 1); y = Math.min(y, pa.getY(Math.max(0, Math.min(pa.count - 1, i)))); }
      S.masses.push({ x0: cxm - Math.max(w, d) / 2, x1: cxm + Math.max(w, d) / 2, z0: czm - Math.max(w, d) / 2, z1: czm + Math.max(w, d) / 2 });
      const top = rr(4.4, 6.4), rise = d / 2 * 0.45, ry = chance(0.5) ? 0 : Math.PI / 2, M = at(I(), cxm, 0, czm, 0, ry, 0), ww = ry ? d : w, dd = ry ? w : d;
      S.g(pick(['plaster', 'plaster', 'cedar', 'stucco'])).box(at(M, 0, y + top / 2 - 0.3, 0), ww - 0.1, top + 0.6, dd - 0.2);
      const a = Math.atan2(rise, dd / 2 + 0.6), len = Math.hypot(rise, dd / 2 + 0.6);
      for (const sd of [1, -1]) S.g('roofslab').box(at(M, 0, y + top + rise / 2 - 0.1, sd * (dd / 4 + 0.3), sd * a, 0, 0), ww + 0.3, 0.1, len);
      S.g('tile').cbox(at(M, 0, y + top + rise - 0.05, 0), ww + 0.3, 0.22, 0.3, 0.02);
    }
    x += w + (chance(0.2) ? rr(1, 4) : 0.05);
  }
  return S;
}
