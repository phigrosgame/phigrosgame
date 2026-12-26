// small shop goods with real shapes: lathe-turned ceramics, chopsticks in boxes, folded fans,
// bottles with necks and labels, folded kimono, rice sacks... (replaces plain coloured boxes)
import { THREE, at, rr, rnd, chance, pick } from './core.js';

const P2 = (x, y) => new THREE.Vector2(x, y);
// lathe from an outline that goes outside-up then back down the inside, so the vessel has a wall and a hollow
function vessel(S, key, M, out, wall = 0.006, seg = 18) {
  const pts = out.map(([r, y]) => P2(Math.max(0.0005, r), y));
  const inner = out.slice(1).reverse().map(([r, y]) => P2(Math.max(0.0005, r - wall), Math.max(out[0][1] + wall, y - (y === out[out.length - 1][1] ? 0 : 0))));
  const g = new THREE.LatheGeometry(pts.concat(inner.slice(1)), seg); S.g(key).add(M, g); g.dispose();
}
const lathe = (S, key, M, out, seg = 16) => { const g = new THREE.LatheGeometry(out.map(([r, y]) => P2(Math.max(0.0005, r), y)), seg); S.g(key).add(M, g); g.dispose(); };

export function teacup(S, F, x, y, z, key = pick(['ceramicW', 'ceramicB', 'ceramicG', 'terracotta', 'blackLacquer'])) {
  vessel(S, key, at(F, x, y, z), [[0.0, 0], [0.022, 0], [0.024, 0.008], [0.03, 0.012], [0.036, 0.035], [0.038, 0.062], [0.037, 0.066]], 0.004);
}
export function chawan(S, F, x, y, z, key = pick(['ceramicW', 'ceramicG', 'terracotta', 'blackLacquer'])) {
  vessel(S, key, at(F, x, y, z), [[0, 0], [0.025, 0], [0.027, 0.012], [0.04, 0.016], [0.055, 0.04], [0.06, 0.07], [0.058, 0.075]], 0.005, 20);
}
export function teapot(S, F, x, y, z, ry = 0, key = pick(['terracotta', 'blackLacquer', 'ceramicB'])) {
  lathe(S, key, at(F, x, y, z), [[0, 0], [0.035, 0], [0.05, 0.02], [0.055, 0.045], [0.048, 0.07], [0.03, 0.08], [0.028, 0.085], [0, 0.085]]);
  lathe(S, key, at(F, x, y + 0.083, z), [[0.03, 0], [0.026, 0.008], [0.01, 0.014], [0.008, 0.024], [0.004, 0.028], [0, 0.028]], 12); // lid and knob
  const d = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), s = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry));
  const L = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(F);
  S.g(key).tube([L(x + d.x * 0.05, y + 0.03, z + d.z * 0.05), L(x + d.x * 0.075, y + 0.05, z + d.z * 0.075), L(x + d.x * 0.09, y + 0.075, z + d.z * 0.09)], 0.008, 6);
  S.g(key).cyl(at(F, x + s.x * 0.08, y + 0.045, z + s.z * 0.08, 0, ry, Math.PI / 2 - 0.25), 0.011, 0.009, 0.07, 8); // side handle (kyusu)
}
export function vase(S, F, x, y, z, h = 0.3, key = pick(['ceramicW', 'ceramicB', 'ceramicG', 'terracotta'])) {
  const k = h / 0.3; lathe(S, key, at(F, x, y, z), [[0, 0], [0.045 * k, 0], [0.05 * k, 0.01 * k], [0.085 * k, 0.09 * k], [0.08 * k, 0.17 * k], [0.03 * k, 0.24 * k], [0.026 * k, 0.28 * k], [0.035 * k, 0.3 * k], [0.03 * k, 0.3 * k], [0.02 * k, 0.26 * k]], 18);
}
export function plate(S, F, x, y, z, r = 0.09, key = pick(['ceramicW', 'ceramicB', 'ceramicG'])) {
  lathe(S, key, at(F, x, y, z), [[0, 0.004], [r * 0.5, 0.004], [r * 0.55, 0], [r * 0.62, 0], [r * 0.65, 0.006], [r, 0.018], [r * 0.97, 0.02], [r * 0.6, 0.01], [0, 0.01]], 20);
}
export function chopsticks(S, F, x, y, z, ry, key = pick(['redLacquer', 'blackLacquer', 'hinoki', 'dark', 'wood2'])) {
  for (const o of [-0.007, 0.007]) S.g(key).cyl(at(F, x + Math.cos(ry) * o, y + 0.005, z - Math.sin(ry) * o, Math.PI / 2, ry, 0), 0.0028, 0.0048, 0.23, 6);
}
export function chopBox(S, F, x, y, z, ry = 0) { // gift box: tray, two pairs, lid leaning behind, paper band
  const box = pick(['blackLacquer', 'cloth0', 'redLacquer', 'hinoki']);
  S.g(box).cbox(at(F, x, y + 0.012, z, 0, ry, 0), 0.07, 0.024, 0.26, 0.003);
  S.g('cushion').box(at(F, x, y + 0.023, z, 0, ry, 0), 0.06, 0.004, 0.25);
  for (const o of [-0.016, 0.016]) chopsticks(S, F, x + Math.cos(ry) * o, y + 0.022, z - Math.sin(ry) * o, ry);
  S.g(box).cbox(at(F, x - Math.cos(ry) * 0.05, y + 0.04, z + Math.sin(ry) * 0.05, 0, ry, 0.95), 0.072, 0.012, 0.262, 0.003);
  S.g('label').box(at(F, x - Math.cos(ry) * 0.052, y + 0.042, z + Math.sin(ry) * 0.052, 0, ry, 0.95), 0.074, 0.013, 0.03);
}
export function chopCup(S, F, x, y, z) { // tall cup of loose chopsticks fanned upward
  vessel(S, pick(['ceramicB', 'ceramicW', 'hinoki']), at(F, x, y, z), [[0, 0], [0.04, 0], [0.042, 0.12], [0.04, 0.125]], 0.004, 14);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = 0.018 + rnd() * 0.012, t = 0.08 + rnd() * 0.08; S.g(pick(['redLacquer', 'blackLacquer', 'hinoki', 'wood2', 'dark'])).cyl(at(F, x + Math.cos(a) * r, y + 0.16, z + Math.sin(a) * r, Math.sin(a) * t, 0, -Math.cos(a) * t), 0.0026, 0.0045, 0.23, 5); }
}
export function openFan(S, F, x, y, z, ry = 0, key = pick(['cloth0', 'redLacquer', 'cloth2', 'cloth1', 'yellowP'])) {
  // pleated paper (zigzag) on a stand, with the bamboo ribs fanning from the pivot
  const n = 16, R = 0.2, r0 = 0.07, span = 2.4, p = [], idx = [];
  for (let k = 0; k <= n; k++) { const a = -span / 2 + span * k / n, dz = (k % 2) * 0.008; for (const r of [r0, R]) p.push(Math.sin(a) * r, Math.cos(a) * r, dz); }
  for (let k = 0; k < n; k++) { const a = k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a + 1, a + 2, a, a + 3, a + 2, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(p.length / 3 * 2).fill(0), 2));
  S.g(key).add(at(F, x, y + 0.06, z, -0.25, ry, 0), g); g.dispose();
  for (let k = 0; k <= n; k += 2) { const a = -span / 2 + span * k / n; S.g('bamboo').cyl(at(F, x, y + 0.06, z, -0.25, ry, -a).multiply(new THREE.Matrix4().makeTranslation(0, R * 0.5, -0.004)), 0.002, 0.002, R, 4); }
  S.g('dark').cbox(at(F, x, y + 0.03, z + 0.03, 0, ry, 0), 0.08, 0.06, 0.02, 0.003); // little stand
}
export function foldedKimono(S, F, x, y, z, ry = 0) {
  const c = pick(['cloth1', 'cloth2', 'cloth3', 'cloth4', 'redLacquer', 'awnP']);
  S.g(c).cbox(at(F, x, y + 0.03, z, 0, ry, 0), 0.32, 0.06, 0.42, 0.015);
  S.g('cloth0').cbox(at(F, x, y + 0.062, z + 0.12 * Math.cos(ry), 0, ry + 0.5, 0), 0.03, 0.006, 0.2, 0.003); // collar lines
  S.g('cloth0').cbox(at(F, x, y + 0.062, z + 0.12 * Math.cos(ry), 0, ry - 0.5, 0), 0.03, 0.006, 0.2, 0.003);
  S.g(pick(['gold', 'yellowP', 'cloth0'])).cbox(at(F, x, y + 0.065, z - 0.05, 0, ry, 0), 0.33, 0.012, 0.05, 0.004); // obi band
  S.g('label').box(at(F, x + 0.1, y + 0.071, z + 0.15, 0, ry, 0), 0.06, 0.002, 0.03);
}
export function bolt(S, F, x, y, z, rz = Math.PI / 2, ry = 0) { // roll of cloth with a paper core showing
  const c = pick(['cloth1', 'cloth2', 'cloth3', 'cloth4', 'redLacquer', 'yellowP', 'cloth0', 'awnP']);
  S.g(c).cyl(at(F, x, y, z, 0, ry, rz), 0.055, 0.055, 0.38, 16); S.g('label').cyl(at(F, x, y, z, 0, ry, rz), 0.015, 0.015, 0.385, 8);
  S.g(pick(['gold', 'cloth0', 'blackLacquer'])).cyl(at(F, x, y, z, 0, ry, rz), 0.0565, 0.0565, 0.04, 16);
}
export function sakeBottle(S, F, x, y, z, big = true) {
  const k = big ? 1 : 0.55, key = pick(['amber', 'greenP', 'blackLacquer', 'amber']);
  lathe(S, key, at(F, x, y, z), [[0, 0], [0.05 * k, 0], [0.052 * k, 0.01 * k], [0.052 * k, 0.26 * k], [0.04 * k, 0.31 * k], [0.017 * k, 0.34 * k], [0.016 * k, 0.39 * k], [0.018 * k, 0.4 * k], [0, 0.4 * k]], 14);
  S.g('label').cyl(at(F, x, y + 0.15 * k, z), 0.0525 * k, 0.0525 * k, 0.13 * k, 14, true);
  S.g(pick(['redLacquer', 'gold', 'cloth0'])).cyl(at(F, x, y + 0.392 * k, z), 0.019 * k, 0.019 * k, 0.03 * k, 10);
}
export function petBottle(S, F, x, y, z) {
  const key = pick(['glassClear', 'greenP', 'amber']);
  lathe(S, 'glassClear', at(F, x, y, z), [[0, 0], [0.03, 0.002], [0.032, 0.02], [0.031, 0.14], [0.02, 0.18], [0.013, 0.2], [0, 0.2]], 12);
  S.g(pick(['greenP', 'redP', 'blueP', 'yellowP', 'white'])).cyl(at(F, x, y + 0.085, z), 0.0322, 0.0322, 0.06, 12, true);
  S.g(pick(['white', 'blueP', 'redP', 'greenP'])).cyl(at(F, x, y + 0.209, z), 0.0145, 0.0145, 0.02, 10);
  void key;
}
export function can(S, F, x, y, z) {
  lathe(S, pick(['redP', 'blueP', 'yellowP', 'greenP', 'white', 'aluminum']), at(F, x, y, z), [[0, 0.004], [0.026, 0], [0.033, 0.01], [0.033, 0.11], [0.027, 0.122], [0.027, 0.124], [0, 0.124]], 14);
}
export function snackBag(S, F, x, y, z, ry = 0) {
  const c = pick(['redP', 'yellowP', 'blueP', 'greenP', 'orange', 'white']);
  S.g(c).cbox(at(F, x, y + 0.09, z, 0, ry, 0), 0.14, 0.17, 0.05, 0.02);
  for (const s of [-1, 1]) S.g(c).box(at(F, x, y + 0.09 + s * 0.088, z, 0, ry, 0), 0.13, 0.015, 0.006); // crimped seams
  S.g('white').box(at(F, x, y + 0.1, z + 0.026, 0, ry, 0), 0.07, 0.05, 0.002);
}
export function book(S, F, x, y, z, ry = 0, lying = false) {
  const c = pick(['cloth1', 'cloth2', 'cloth3', 'cloth4', 'redLacquer', 'cloth0', 'blackLacquer', 'amber']), h = rr(0.18, 0.24), t = rr(0.018, 0.04);
  const M = lying ? at(F, x, y + t / 2, z, 0, ry, Math.PI / 2) : at(F, x, y + h / 2, z, 0, ry, 0);
  S.g(c).cbox(M, t, h, 0.15, 0.003); // cover
  S.g('label').box(lying ? at(F, x + 0.004, y + t / 2, z, 0, ry, Math.PI / 2) : at(F, x, y + h / 2, z + 0.004, 0, ry, 0), t * 0.8, h - 0.01, 0.142); // page block
}
export function bookStack(S, F, x, y, z, n = 4 + Math.floor(rnd() * 4)) {
  let yy = y; for (let k = 0; k < n; k++) { const t = rr(0.02, 0.04); S.g(pick(['cloth1', 'cloth2', 'cloth3', 'cloth4', 'amber', 'blackLacquer'])).cbox(at(F, x + rr(-0.01, 0.01), yy + t / 2, z, 0, rr(-0.15, 0.15), 0), 0.15, t, 0.21, 0.003); S.g('label').box(at(F, x, yy + t / 2, z + 0.002), 0.142, t * 0.8, 0.2); yy += t; }
}
export function riceSack(S, F, x, y, z, ry = 0) {
  S.g('label').cbox(at(F, x, y + 0.16, z, 0, ry, 0), 0.3, 0.32, 0.14, 0.05);
  S.g('label').cbox(at(F, x, y + 0.34, z, 0, ry, 0), 0.24, 0.05, 0.06, 0.02); // folded top
  S.g('redLacquer').box(at(F, x, y + 0.18, z + 0.071 * Math.cos(ry), 0, ry, 0), 0.07, 0.14, 0.002); // printed mark
  S.g('rope').cyl(at(F, x, y + 0.31, z, Math.PI / 2, ry, 0), 0.006, 0.006, 0.16, 6);
}
export function pickleTub(S, F, x, y, z) {
  vessel(S, 'cedarNew', at(F, x, y, z), [[0, 0], [0.17, 0], [0.18, 0.18], [0.175, 0.19]], 0.012, 18);
  for (const h of [0.04, 0.15]) S.g('rope').add(at(F, x, y + h, z, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.176, 0.006, 4, 20));
  const c = pick(['yellowP', 'daikon', 'cabbage', 'awnP', 'persimmon', 'redP']);
  for (let k = 0; k < 9; k++) { const a = rnd() * 6.28, r = rnd() * 0.11; const m = new THREE.SphereGeometry(0.04, 8, 6); m.scale(1, 0.55, 1.6); S.g(c).add(at(F, x + Math.cos(a) * r, y + 0.16, z + Math.sin(a) * r, 0, rnd() * 3, 0), m); m.dispose(); }
  S.g('label').box(at(F, x, y + 0.27, z + 0.17, -0.2, 0, 0), 0.12, 0.08, 0.004); S.g('wood2').cyl(at(F, x, y + 0.2, z + 0.17), 0.004, 0.004, 0.14, 4);
}
export function fruit(S, F, x, y, z, kind = pick(['apple', 'orange', 'persimmon'])) {
  const r = kind === 'orange' ? 0.038 : 0.042, g = new THREE.SphereGeometry(r, 12, 9); if (kind === 'persimmon') g.scale(1, 0.75, 1);
  S.g(kind).add(at(F, x, y + r * (kind === 'persimmon' ? 0.75 : 0.95), z), g); g.dispose();
  S.g(kind === 'persimmon' ? 'negi' : 'stem').cyl(at(F, x, y + r * 1.75, z), 0.003, 0.004, 0.014, 5);
}
export function incense(S, F, x, y, z, ry = 0) { // box of sticks, lidded, with a paper band; and a small burner
  S.g(pick(['blackLacquer', 'redLacquer', 'cloth3', 'cloth4'])).cbox(at(F, x, y + 0.015, z, 0, ry, 0), 0.07, 0.03, 0.2, 0.004);
  S.g('gold').box(at(F, x, y + 0.031, z, 0, ry, 0), 0.071, 0.002, 0.04);
}
export function koro(S, F, x, y, z) { // three-legged incense burner with a pierced lid and a smoke wisp stick
  lathe(S, 'brass', at(F, x, y + 0.02, z), [[0, 0], [0.04, 0.002], [0.055, 0.03], [0.05, 0.055], [0.045, 0.06], [0, 0.06]], 16);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; S.g('brass').cyl(at(F, x + Math.cos(a) * 0.03, y + 0.01, z + Math.sin(a) * 0.03), 0.006, 0.004, 0.022, 6); }
  lathe(S, 'brass', at(F, x, y + 0.08, z), [[0.046, 0], [0.03, 0.025], [0.008, 0.035], [0.008, 0.045], [0, 0.048]], 12);
}
export function cigPack(S, F, x, y, z, ry = 0) {
  const c = pick(['white', 'redP', 'blueP', 'greenP', 'blackLacquer', 'gold']);
  S.g(c).cbox(at(F, x, y + 0.044, z, 0, ry, 0), 0.055, 0.088, 0.022, 0.002); S.g('white').box(at(F, x, y + 0.07, z, 0, ry, 0), 0.0555, 0.018, 0.0225);
}
export function hangingNoren(S, F, x, y, z, w, ry = 0) { // short cloth curtain split in panels, used over back-room doors
  const n = Math.max(2, Math.round(w / 0.3)), c = pick(['cloth4', 'redLacquer', 'cloth3', 'cloth1']);
  for (let k = 0; k < n; k++) S.g(c).cbox(at(F, x - w / 2 + (k + 0.5) * w / n, y - 0.25, z, rr(-0.02, 0.02), ry, 0), w / n - 0.012, 0.5, 0.008, 0.002);
  S.g('bamboo').cyl(at(F, x, y, z, 0, ry, Math.PI / 2), 0.008, 0.008, w + 0.06, 6);
}
// a full shop table/shelf's worth of goods matching the shop's trade, laid out on a surface of size w (x) by d (z) centred at x, z
export function goodsFor(S, F, name, x, y, z, w, d) {
  const cols = Math.max(1, Math.floor(w / 0.22)), rows = Math.max(1, Math.floor(d / 0.22));
  const cell = (fn) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) fn(x - w / 2 + (i + 0.5) * w / cols, z - d / 2 + (j + 0.5) * d / rows, i, j); };
  if (/箸/.test(name)) cell((a, b, i, j) => (i + j) % 3 === 0 ? chopCup(S, F, a, y, b) : chopBox(S, F, a, y, b, rr(-0.1, 0.1)));
  else if (/京焼|骨董/.test(name)) cell((a, b, i, j) => { const k = (i * 3 + j) % 4; if (k === 0) teapot(S, F, a, y, b, rr(0, 6)); else if (k === 1) vase(S, F, a, y, b, rr(0.18, 0.3)); else if (k === 2) { chawan(S, F, a, y, b); } else { teacup(S, F, a - 0.04, y, b); teacup(S, F, a + 0.04, y, b + 0.03); } });
  else if (/香/.test(name)) cell((a, b, i, j) => (i + j) % 2 ? koro(S, F, a, y, b) : (incense(S, F, a - 0.04, y, b), incense(S, F, a + 0.04, y, b, 0.1)));
  else if (/扇子/.test(name)) cell((a, b) => openFan(S, F, a, y, b, rr(-0.2, 0.2)));
  else if (/呉服/.test(name)) cell((a, b, i, j) => (i + j) % 3 === 2 ? bolt(S, F, a, y + 0.055, b, Math.PI / 2, Math.PI / 2) : foldedKimono(S, F, a, y, b));
  else if (/古書/.test(name)) cell((a, b) => bookStack(S, F, a, y, b));
  else if (/酒/.test(name)) cell((a, b, i, j) => { sakeBottle(S, F, a - 0.05, y, b, (i + j) % 2 === 0); sakeBottle(S, F, a + 0.06, y, b + 0.03, false); });
  else if (/米/.test(name)) cell((a, b) => riceSack(S, F, a, y, b, rr(-0.1, 0.1)));
  else if (/漬物/.test(name)) cell((a, b, i, j) => (i + j) % 2 === 0 && pickleTub(S, F, a, y, b));
  else if (/煙草/.test(name)) cell((a, b) => { for (let k = 0; k < 3; k++) cigPack(S, F, a - 0.06 + k * 0.06, y, b); });
  else if (/薬/.test(name)) cell((a, b) => { vessel(S, pick(['white', 'amber', 'ceramicW']), at(F, a - 0.04, y, b), [[0, 0], [0.03, 0], [0.03, 0.07], [0.018, 0.08], [0.018, 0.09]], 0.003, 12); S.g(pick(['white', 'cloth1', 'label'])).cbox(at(F, a + 0.04, y + 0.04, b), 0.06, 0.08, 0.04, 0.003); });
  else cell((a, b, i, j) => (i + j) % 2 ? teacup(S, F, a, y, b) : plate(S, F, a, y, b));
}
// convenience store shelf goods: bottles, cans, snack bags, cup noodles
export function konbiniItem(S, F, x, y, z) {
  const k = Math.floor(rnd() * 4);
  if (k === 0) petBottle(S, F, x, y, z); else if (k === 1) can(S, F, x, y, z); else if (k === 2) snackBag(S, F, x, y, z);
  else { lathe(S, pick(['white', 'redP', 'yellowP']), at(F, x, y, z), [[0, 0], [0.035, 0], [0.048, 0.1], [0, 0.1]], 14); S.g('label').cyl(at(F, x, y + 0.101, z), 0.048, 0.048, 0.004, 14); }
}
// a bowl of ramen: broth, a tangle of noodles, chashu slices, half egg, nori, scallions, chopsticks and a ceramic spoon
export function ramenBowl(S, F, x, y, z, ry = 0) {
  vessel(S, pick(['blackLacquer', 'redLacquer', 'ceramicW']), at(F, x, y, z), [[0, 0], [0.04, 0], [0.043, 0.012], [0.07, 0.03], [0.11, 0.07], [0.125, 0.09], [0.122, 0.094]], 0.006, 24);
  S.g('broth').cyl(at(F, x, y + 0.072, z), 0.106, 0.106, 0.004, 22);
  const L = (a, b, c) => new THREE.Vector3(a, b, c).applyMatrix4(F);
  for (let k = 0; k < 9; k++) { const a0 = rnd() * 6.28, pts = []; for (let j = 0; j < 6; j++) { const a = a0 + j * 0.5, r = 0.02 + j * 0.012; pts.push(L(x + Math.cos(a) * r, y + 0.077 + (j % 2) * 0.004, z + Math.sin(a) * r)); } S.g('noodle').tube(pts, 0.0032, 4); }
  const c = (u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v];
  for (let k = 0; k < 2; k++) { const [a, b] = c(-0.04 + k * 0.035, 0.04); S.g('chashu').cyl(at(F, a, y + 0.083, b, 0.25, 0, 0.1), 0.032, 0.032, 0.007, 14); }
  { const [a, b] = c(0.05, -0.02); const g = new THREE.SphereGeometry(0.022, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 1, 1.3); S.g('egg').add(at(F, a, y + 0.078, b, Math.PI, 0, 0), g); g.dispose(); S.g('yolk').cyl(at(F, a, y + 0.0785, b), 0.013, 0.013, 0.002, 10); }
  { const [a, b] = c(0.0, -0.07); S.g('nori').box(at(F, a, y + 0.105, b, -0.25, ry, 0), 0.06, 0.07, 0.002); }
  for (let k = 0; k < 10; k++) { const [a, b] = c(rr(-0.05, 0.02), rr(-0.03, 0.01)); S.g('negi').cyl(at(F, a, y + 0.081, b, Math.PI / 2, 0, 0), 0.005, 0.005, 0.002, 6); }
  { const [a, b] = c(0.0, 0.13); chopsticks(S, F, a, y + 0.088, b, ry + Math.PI / 2, 'hinoki'); }
  { const [a, b] = c(0.09, 0.06); S.g('ceramicW').cbox(at(F, a, y + 0.07, b, -0.6, ry + 0.5, 0), 0.035, 0.008, 0.11, 0.004); }
}
