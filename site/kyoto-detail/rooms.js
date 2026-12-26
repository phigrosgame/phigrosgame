// enterable ground floors for every house: built only when you come close (chunk level 2).
// Machiya: earthen passage (doma) from the door to a kitchen at the back, raised wooden / tatami rooms beside it.
// What fills the rooms depends on the house: home, food counter, cafe, shop by its trade, inn, barber.
import { initRoomPapers, kamidana, tokonoma, byobu, photoFrames } from './detail.js';
import { THREE, at, rr, rnd, chance, pick, setSeed } from './core.js';
import { carvedBoard } from './signs.js';
import { decal, T as WT } from './wear.js';
import { goodsFor, konbiniItem, chopsticks, teacup, chawan, teapot, sakeBottle, plate, hangingNoren } from './goods.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function roleOf(p, st) {
  if (!st.shop) return 'home';
  const n = st.name;
  if (/焼鳥|おでん|蕎麦|寿司|居酒屋|天ぷら|うどん|スナック|BAR|カラオケ/.test(n)) return 'food';
  if (/茶寮|喫茶|珈琲|甘味/.test(n)) return 'cafe';
  if (/旅館/.test(n)) return 'inn';
  if (/理容/.test(n)) return 'barber';
  return 'retail';
}
// a person slot in local coordinates; dir = facing in local frame (radians, 0 = toward the street)
function person(S, F, x, y, z, dir, clip, outfit) {
  const pos = V(x, y, z).applyMatrix4(F);
  const f = V(Math.sin(dir), 0, Math.cos(dir)).transformDirection(F);
  (S.people || (S.people = [])).push({ pos, yaw: Math.atan2(f.x, f.z), clip, outfit });
}
export { person as personSlot };
// something you can use: kind 'seat' (sit down, facing dir), 'ticket' (buy a meal ticket), 'bell' ...
export function act(S, F, x, y, z, kind, dir = 0, extra) {
  const pos = V(x, y, z).applyMatrix4(F), f = V(Math.sin(dir), 0, Math.cos(dir)).transformDirection(F);
  (S.acts || (S.acts = [])).push(Object.assign({ kind, pos, yaw: Math.atan2(-f.x, -f.z) }, extra));
}
// someone walking between local points (x, z) at height y, stopping a while at each end doing the idle clip
function walker(S, F, pts, y, outfit, idle, pause = 4) {
  const path = pts.map(([x, z]) => V(x, y, z).applyMatrix4(F));
  (S.people || (S.people = [])).push({ pos: path[0].clone(), yaw: 0, clip: 'Walk_Loop', outfit, path, idle, pause, speed: 0.8 });
}
function bowl(S, key, M, r = 0.08) { const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(r * (0.45 + 0.55 * Math.sin(t * Math.PI / 2)), r * 0.8 * t)); } S.g(key).add(M, new THREE.LatheGeometry(pts, 14)); }
function chabudai(S, F, x, y, z, r = 0.45) { S.g('dark').cyl(at(F, x, y + 0.32, z), r, r, 0.035, 24); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; S.g('dark').cbox(at(F, x + Math.cos(a) * r * 0.6, y + 0.15, z + Math.sin(a) * r * 0.6), 0.04, 0.3, 0.04, 0.006); } }
function zabuton(S, F, x, y, z, c) { S.g(c).cbox(at(F, x, y + 0.04, z), 0.55, 0.08, 0.6, 0.03); }
function teaSet(S, F, x, y, z) { S.g('cloth3').cyl(at(F, x, y + 0.05, z), 0.06, 0.055, 0.1, 12); for (let k = 0; k < 2; k++) S.g('white').cyl(at(F, x + 0.15 - k * 0.3, y + 0.03, z + 0.1), 0.035, 0.03, 0.06, 10); }
function shelf(S, F, x0, x1, z, y0, rows, depth, wood, fill) { // wall shelf unit along x at depth z, items via fill(x, y)
  const w = x1 - x0; for (const sx of [x0, x1]) S.g(wood).cbox(at(F, sx, y0 + rows * 0.21, z), 0.03, rows * 0.42 + 0.05, depth, 0.004);
  for (let r = 0; r <= rows; r++) { const y = y0 + r * 0.42; S.g(wood).cbox(at(F, (x0 + x1) / 2, y, z), w, 0.025, depth, 0.004); if (r < rows && fill) fill(y + 0.0125, r); }
  S.g(wood).box(at(F, (x0 + x1) / 2, y0 + rows * 0.21, z - depth / 2), w, rows * 0.42, 0.01);
}
function shelfZ(S, F, x, z0, z1, y0, rows, depth, wood, fill) { // wall shelf along z at side x (facing +x if x small)
  const L = z0 - z1; for (const sz of [z0, z1]) S.g(wood).cbox(at(F, x, y0 + rows * 0.21, sz), depth, rows * 0.42 + 0.05, 0.03, 0.004);
  for (let r = 0; r <= rows; r++) { const y = y0 + r * 0.42; S.g(wood).cbox(at(F, x, y, (z0 + z1) / 2), depth, 0.025, L, 0.004); if (r < rows && fill) fill(y + 0.0125, r); }
}
function kitchen(S, F, x0, x1, zBack, fl, ceil) { // counter with sink and stove along the back wall, fridge, shelf, hanging pans
  const w = x1 - x0, cx = (x0 + x1) / 2;
  S.g('white').cbox(at(F, cx, fl + 0.42, zBack + 0.33), w - 0.1, 0.84, 0.6, 0.01);
  S.g('steel').cbox(at(F, cx, fl + 0.855, zBack + 0.33), w - 0.06, 0.03, 0.64, 0.005);
  S.g('steel').box(at(F, x0 + w * 0.3, fl + 0.85, zBack + 0.35), 0.45, 0.04, 0.38); S.g('steel').cyl(at(F, x0 + w * 0.3, fl + 1.05, zBack + 0.12, 0.5, 0, 0), 0.012, 0.012, 0.35, 6);
  S.g('blackMetal').cbox(at(F, x1 - 0.4, fl + 0.88, zBack + 0.33), 0.55, 0.04, 0.45, 0.005);
  for (const dx of [-0.13, 0.13]) S.g('blackMetal').add(at(F, x1 - 0.4 + dx, fl + 0.91, zBack + 0.33, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.07, 0.01, 4, 14));
  S.g('steel').cyl(at(F, x1 - 0.53, fl + 0.98, zBack + 0.33), 0.11, 0.1, 0.14, 14); S.g('blackLacquer').cyl(at(F, x1 - 0.27, fl + 0.94, zBack + 0.33), 0.12, 0.12, 0.05, 14);
  S.g('hinoki').cbox(at(F, cx, fl + 1.55, zBack + 0.15), w - 0.2, 0.03, 0.3, 0.005);
  for (let x = x0 + 0.2; x < x1 - 0.2; x += 0.22) { const k = Math.floor(rnd() * 3); if (k === 0) bowl(S, 'white', at(F, x, fl + 1.57, zBack + 0.15)); else if (k === 1) S.g(pick(['redP', 'yellowP', 'cloth1', 'white'])).cyl(at(F, x, fl + 1.65, zBack + 0.15), 0.04, 0.04, 0.17, 10); else S.g('terracotta').cyl(at(F, x, fl + 1.62, zBack + 0.15), 0.07, 0.06, 0.1, 12); }
  S.g('steel').cyl(at(F, cx, fl + 1.95, zBack + 0.08, 0, 0, Math.PI / 2), 0.008, 0.008, w - 0.4, 6);
  for (let k = 0; k < 4; k++) { const x = x0 + 0.35 + k * (w - 0.7) / 3; S.g('steel').cyl(at(F, x, fl + 1.8, zBack + 0.1, Math.PI / 2, 0, 0), 0.08, 0.08, 0.02, 12); }
  S.g('white').cbox(at(F, x0 + 0.33, fl + 0.85, zBack + 1.05), 0.6, 1.7, 0.6, 0.03); S.g('steel').cbox(at(F, x0 + 0.62, fl + 1.1, zBack + 0.88), 0.02, 0.4, 0.03, 0.005);
  S.g('blackLacquer').cbox(at(F, cx, fl + 0.2, zBack + 0.68), 0.5, 0.02, 0.3, 0.01); // mat
}
function stairs(S, F, x, z, fl, ceil, wood, dirX) { // 箱階段: stair chest, drawers in the risers
  const n = 8, rise = (ceil - fl) / n;
  for (let k = 0; k < n; k++) { const h = (k + 1) * rise; S.g(wood).cbox(at(F, x + dirX * k * 0.24, fl + h / 2, z), 0.25, h, 0.85, 0.008); if (k < 5) for (const sz of [-0.2, 0.2]) S.g('brass').cyl(at(F, x + dirX * (k * 0.24 - 0.126), fl + h - 0.12, z + sz, 0, 0, Math.PI / 2), 0.012, 0.012, 0.01, 8); }
}
function fusuma(S, F, x0, x1, z, y0, y1, openFrom) { // sliding panels across x at z, the part beyond openFrom left out
  const n = Math.max(2, Math.round((x1 - x0) / 0.9)), pw = (x1 - x0) / n;
  for (let k = 0; k < n; k++) { const cx = x0 + (k + 0.5) * pw; if (openFrom !== undefined && cx > openFrom) continue; S.g('karakami').box(at(F, cx, (y0 + y1) / 2, z + (k % 2) * 0.03), pw - 0.02, y1 - y0, 0.02); S.g('blackLacquer').cbox(at(F, cx, (y0 + y1) / 2, z + (k % 2) * 0.03), pw, y1 - y0 + 0.02, 0.03, 0.004); S.g('brass').cyl(at(F, cx + pw * 0.35, (y0 + y1) / 2, z + 0.02 + (k % 2) * 0.03, Math.PI / 2, 0, 0), 0.025, 0.025, 0.005, 10); }
  S.g('dark').cbox(at(F, (x0 + x1) / 2, y1 + 0.05, z), x1 - x0, 0.1, 0.1, 0.008);
}
function tatamiRoom(S, F, x0, x1, z0, z1, y) { // mats laid in rows with black borders
  const mw = 0.9, ml = 1.8; for (let z = z0; z > z1 + 0.3; z -= mw) for (let x = x0; x < x1 - 0.3; x += ml) { const xe = Math.min(x1, x + ml), ze = Math.max(z1, z - mw); S.g('tatami').cbox(at(F, (x + xe) / 2, y - 0.02, (z + ze) / 2), xe - x - 0.01, 0.05, z - ze - 0.01, 0.005); S.g('blackLacquer').box(at(F, (x + xe) / 2, y + 0.006, z - 0.02), xe - x - 0.01, 0.004, 0.04); S.g('cloth4').box(at(F, (x + xe) / 2, y + 0.006, ze + 0.02), xe - x - 0.01, 0.004, 0.04); for (let q = 0; q < 6; q++) S.g('gold').box(at(F, x + (q + 0.5) * (xe - x) / 6, y + 0.009, ze + 0.02), 0.05, 0.002, 0.012); } // 畳縁 on both long sides, with a woven pattern
}
function pend(S, F, x, y, z) { S.g('wire').cyl(at(F, x, y - 0.25, z), 0.004, 0.004, 0.5, 4); S.g('paperGlow').cyl(at(F, x, y - 0.65, z), 0.2, 0.24, 0.3, 16); S.g('dark').cyl(at(F, x, y - 0.49, z), 0.21, 0.21, 0.02, 16); }

// ---------- machiya ground floor ----------
export function machiyaRooms(S, F, p, st, w, fl, y1, deep, nb, entr) {
  initRoomPapers();
  setSeed(st.seed + 4242);
  const role = roleOf(p, st), ceil = y1 - 0.14, D = deep - 1.2, bay = w / nb;
  let e0 = entr * bay, e1 = (entr + 1) * bay; if (e1 - e0 < 1.25) { const m = (e0 + e1) / 2; e0 = Math.max(0.1, m - 0.62); e1 = Math.min(w - 0.1, m + 0.62); }
  const ry = fl + 0.42; // raised floor
  // shell: floor, ceiling with beams, back wall, plastered inner faces of the side walls with wainscot
  S.g('concrete').box(at(F, (e0 + e1) / 2, fl - 0.02, -D / 2 - 0.1), e1 - e0, 0.04, D);
  S.g('hinoki').box(at(F, w / 2, ceil, -D / 2 - 0.1), w - 0.16, 0.04, D + 0.2);
  for (let z = -0.7; z > -D; z -= 0.9) S.g('dark').cbox(at(F, w / 2, ceil - 0.06, z), w - 0.18, 0.11, 0.13, 0.01);
  S.g('dark').cbox(at(F, (e0 + e1) / 2, ceil - 0.12, -D / 2), 0.16, 0.2, D, 0.012);
  S.g(st.wall).box(at(F, w / 2, (fl + ceil) / 2, -D - 0.12), w - 0.16, ceil - fl, 0.06);
  for (const sx of [0.085, w - 0.085]) { S.g('cedar').box(at(F, sx, fl + 0.55, -D / 2), 0.012, 1.1, D); S.g('dark').cbox(at(F, sx, fl + 1.11, -D / 2), 0.03, 0.04, D, 0.004); for (let z = -0.5; z > -D; z -= 1.8) S.g(st.wood).cbox(at(F, sx, (fl + ceil) / 2, z), 0.05, ceil - fl, 0.12, 0.01); }
  // raised floors either side of the doma
  const sides = [[0.09, e0], [e1, w - 0.09]].filter(([a, b]) => b - a > 0.8);
  const food = role === 'food', cafe = role === 'cafe';
  for (const [a, b] of sides) {
    if (food || cafe) { S.g('hinoki').box(at(F, (a + b) / 2, fl + 0.005, -D / 2 - 0.1), b - a, 0.02, D); continue; } // shops with counters keep one level
    S.g('dark').cbox(at(F, (a + b) / 2, fl + 0.2, -0.45 - (D - 0.45) / 2), b - a, 0.4, D - 0.45, 0.01);
    S.g('dark').cbox(at(F, a > e0 ? a + 0.04 : b - 0.04, ry - 0.02, -0.45 - (D - 0.45) / 2), 0.1, 0.05, D - 0.45, 0.01); // edge beam
    S.g('stone').cbox(at(F, a > e0 ? a - 0.22 : b + 0.22, fl + 0.12, -1.6 - rnd() * 1.4), 0.4, 0.24, 0.55, 0.04); // step stone
    if (role === 'home' || role === 'inn') { S.g('hinoki').box(at(F, (a + b) / 2, ry, -1.2), b - a - 0.06, 0.03, 1.5); tatamiRoom(S, F, a + 0.05, b - 0.05, -2.0, -D + 0.1, ry + 0.03); }
    else S.g('hinoki').box(at(F, (a + b) / 2, ry, -0.45 - (D - 0.45) / 2), b - a - 0.06, 0.03, D - 0.45);
  }
  const big = sides.slice().sort((u, v) => (v[1] - v[0]) - (u[1] - u[0]))[0] || [0.1, w - 0.1];
  const bx = (big[0] + big[1]) / 2, bw = big[1] - big[0];
  // kitchen at the back of the doma, stairs, pendant lights
  if (!food) kitchen(S, F, e0 + 0.05, e1 - 0.05, -D - 0.08, fl, ceil);
  if (sides.length && !food && !cafe) stairs(S, F, big[0] + 0.2, -D + 0.6, ry, ceil, st.wood, 1);
  for (let z = -1.4; z > -D + 0.5; z -= 2.2) pend(S, F, bx, ceil, z);
  // ----- contents by role -----
  if (role === 'home') {
    // front room: low table with tea, cushions, TV, chest of drawers; back room behind sliding panels: altar, futons, kotatsu
    fusuma(S, F, big[0] + 0.05, big[1] - 0.05, -2.0, ry + 0.03, ry + 1.8, bx + 0.2);
    chabudai(S, F, bx, ry + 0.03, -3.2); teaSet(S, F, bx, ry + 0.38, -3.2);
    { const wallLeft = big[0] < 0.35, wx = wallLeft ? big[0] : big[1], dir = wallLeft ? 1 : -1;
      kamidana(S, F, wx, ry + 1.95, -2.7, dir); // 神棚 high on the wall of the front room
      if (D > 4.6) tokonoma(S, F, bx, ry + 0.03, -D + 0.1, Math.min(1.6, bw - 0.4)); // 床の間 with a scroll at the back
      else if (D > 4.0) byobu(S, F, bx, ry + 0.03, -D + 0.4, Math.min(2.4, bw * 0.7), 1.2); }
    zabuton(S, F, bx, ry + 0.03, -2.55, 'cloth1'); zabuton(S, F, bx, ry + 0.03, -3.85, 'cloth2'); act(S, F, bx, ry + 0.11, -3.85, 'seat', 0, { eye: 0.85 });
    S.g('blackLacquer').cbox(at(F, big[1] - 0.35, ry + 0.25, -3.2), 0.5, 0.5, 0.9, 0.01); S.g('blackLacquer').cbox(at(F, big[1] - 0.4, ry + 0.75, -3.2, 0, -Math.PI / 2, 0), 0.9, 0.5, 0.06, 0.01); // TV on a stand
    S.g(st.wood).cbox(at(F, big[0] + 0.3, ry + 0.55, -4.6), 0.45, 1.1, 0.9, 0.01); for (let k = 0; k < 4; k++) S.g('brass').cyl(at(F, big[0] + 0.53, ry + 0.2 + k * 0.25, -4.6, 0, 0, Math.PI / 2), 0.02, 0.02, 0.01, 8);
    S.g('blackLacquer').cbox(at(F, big[1] - 0.35, ry + 0.6, -D + 0.6), 0.5, 1.2, 0.8, 0.01); S.g('gold').cbox(at(F, big[1] - 0.58, ry + 0.75, -D + 0.6), 0.02, 0.5, 0.5, 0.005); // butsudan
    for (let k = 0; k < 3; k++) S.g(pick(['cloth0', 'cloth1', 'cloth4', 'white'])).cbox(at(F, bx, ry + 0.06 + k * 0.12, -D + 0.6), 1.0, 0.11, 0.7, 0.04); // futons
    person(S, F, bx, ry + 0.03, -2.55, Math.PI, 'GroundSit_Idle_Loop', 'kimono');
    if (chance(0.7)) person(S, F, (e0 + e1) / 2, fl, -D + 0.75, Math.PI, 'Bandage_Loop', 'casual');
    if (chance(0.4)) person(S, F, e0 + 0.35, fl, -3.4, -Math.PI / 2, 'Farm_Watering', 'casual');
    if (chance(0.6)) walker(S, F, [[(e0 + e1) / 2, -1.9], [(e0 + e1) / 2, -D + 1.6]], fl, chance(0.5) ? 'kimono' : 'casual', chance(0.5) ? 'Idle_LookAround_Loop' : 'Interact', 5);
  } else if (food) {
    // L-shaped counter along the big side, stools, kitchen behind, menu slats, sake bottles
    const cxa = big[0] + 0.4, cxb = big[1] - 0.15, cz = -2.4;
    S.g('dark').cbox(at(F, (cxa + cxb) / 2, fl + 0.5, cz), cxb - cxa, 1.0, 0.45, 0.01);
    S.g('hinoki').cbox(at(F, (cxa + cxb) / 2, fl + 1.02, cz + 0.05), cxb - cxa + 0.1, 0.05, 0.6, 0.01);
    S.g('steel').cbox(at(F, (cxa + cxb) / 2, fl + 0.45, cz - 1.0), cxb - cxa, 0.9, 0.65, 0.01);
    for (let k = 0; k < 3; k++) { const x = cxa + 0.4 + k * 0.6; S.g('steel').cyl(at(F, x, fl + 1.05, cz - 1.0), 0.16, 0.16, 0.25, 14, true); }
    const nS = Math.max(2, Math.floor((cxb - cxa) / 0.6));
    for (let k = 0; k < nS; k++) { const x = cxa + 0.3 + k * (cxb - cxa - 0.6) / Math.max(1, nS - 1); S.g('steel').cyl(at(F, x, fl + 0.33, cz + 0.62), 0.025, 0.025, 0.66, 8); S.g(st.wood).cyl(at(F, x, fl + 0.68, cz + 0.62), 0.17, 0.17, 0.06, 14); if (k % 2 === 0) { bowl(S, 'blackLacquer', at(F, x, fl + 1.045, cz + 0.2), 0.1); person(S, F, x, fl + 0.28, cz + 0.66, Math.PI, chance(0.6) ? 'Sitting_Idle_Loop' : 'Sitting_Talking_Loop', 'casual'); } }
    for (let x = cxa + 0.06; x < cxb - 0.06; x += 0.14) sakeBottle(S, F, x, fl + 1.135, cz - 1.4, chance(0.4)); // bottles on the shelf
    for (let x = cxa + 0.3; x < cxb - 0.3; x += 0.6) { plate(S, F, x, fl + 1.045, cz + 0.2, 0.08); chopsticks(S, F, x + 0.12, fl + 1.045, cz + 0.22, Math.PI / 2); teacup(S, F, x - 0.13, fl + 1.045, cz + 0.12, 'ceramicG'); }
    S.g('hinoki').cbox(at(F, (cxa + cxb) / 2, fl + 1.12, cz - 1.4), cxb - cxa, 0.03, 0.25, 0.005);
    const menu = /寿司/.test(st.name) ? ['まぐろ', 'えび', 'たまご', 'いか', 'さば'] : /焼鳥/.test(st.name) ? ['ねぎま', 'つくね', 'かわ', 'ささみ', 'ビール'] : /蕎麦|うどん/.test(st.name) ? ['かけ', 'ざる', 'きつね', '天ぷら', '月見'] : ['おでん', '枝豆', '冷奴', '焼酎', 'ビール'];
    menu.forEach((m, i) => carvedBoard(S, at(F, big[0] + 0.12, ceil - 0.45, -1.0 - i * 0.28, 0, Math.PI / 2, 0), m, { size: 0.07, vertical: true, w: 0.14, h: 0.5, wood: 'hinoki', ink: 'blackLacquer', frame: null }));
    person(S, F, (cxa + cxb) / 2, fl, cz - 0.55, 0, 'Bandage_Loop', 'cook');
    if (cxb - cxa > 2.2) person(S, F, cxa + 0.5, fl, cz - 0.6, 0, 'Interact', 'cook');
    kitchen(S, F, e0 + 0.05, e1 - 0.05, -D - 0.08, fl, ceil);
  } else if (cafe) {
    // counter at the back of the big side, small tables with chairs, cakes in a case
    const cz = -D + 1.2;
    S.g('hinoki').cbox(at(F, bx, fl + 0.5, cz), bw - 0.3, 1.0, 0.5, 0.01); S.g('steel').cbox(at(F, bx - bw / 4, fl + 1.2, cz - 0.1), 0.35, 0.4, 0.3, 0.01);
    S.g('glassClear').box(at(F, bx + bw / 5, fl + 1.15, cz), 0.7, 0.3, 0.4); for (let k = 0; k < 5; k++) { const x = bx + bw / 5 - 0.28 + k * 0.14; plate(S, F, x, fl + 1.02, cz, 0.06, 'ceramicW'); S.g(pick(['cloth2', 'egg', 'yellowP', 'terracotta', 'negi'])).cbox(at(F, x, fl + 1.06, cz), 0.06, 0.05, 0.05, 0.012); S.g(pick(['apple', 'egg', 'negi'])).cbox(at(F, x, fl + 1.088, cz), 0.035, 0.008, 0.035, 0.003); }
    person(S, F, bx, fl, cz - 0.55, 0, 'Counter_Idle_Loop', 'shop');
    for (let z = -1.1, k = 0; z > cz + 1.0; z -= 1.6, k++) {
      S.g('dark').cyl(at(F, bx, fl + 0.72, z), 0.38, 0.38, 0.04, 18); S.g('blackMetal').cyl(at(F, bx, fl + 0.36, z), 0.03, 0.03, 0.72, 8);
      for (const sx of [-0.6, 0.6]) { S.g(st.wood).cbox(at(F, bx + sx, fl + 0.44, z), 0.4, 0.05, 0.4, 0.01); S.g(st.wood).cbox(at(F, bx + sx * 1.3, fl + 0.7, z), 0.05, 0.5, 0.4, 0.01); for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) S.g(st.wood).cyl(at(F, bx + sx + a, fl + 0.21, z + b), 0.015, 0.015, 0.42, 6); }
      teacup(S, F, bx - 0.15, fl + 0.74, z); plate(S, F, bx + 0.15, fl + 0.74, z + 0.05, 0.08, 'ceramicW'); teapot(S, F, bx, fl + 0.74, z - 0.15, 1.2); S.g('cloth2').cbox(at(F, bx + 0.15, fl + 0.77, z + 0.05), 0.07, 0.04, 0.06, 0.008);
      if (k < 2) { person(S, F, bx - 0.6, fl, z, Math.PI / 2, 'Sitting_Talking_Loop', 'casual'); if (k === 0) person(S, F, bx + 0.6, fl, z, -Math.PI / 2, 'Sitting_Nodding_Loop', 'kimono'); else act(S, F, bx + 0.6, fl + 0.47, z, 'seat', -Math.PI / 2); } else { act(S, F, bx + 0.6, fl + 0.47, z, 'seat', -Math.PI / 2); act(S, F, bx - 0.6, fl + 0.47, z, 'seat', Math.PI / 2); }
    }
  } else if (role === 'inn') {
    S.g('dark').cbox(at(F, bx, ry + 0.5, -1.5), bw - 0.5, 1.0, 0.5, 0.01); S.g('hinoki').cbox(at(F, bx, ry + 1.02, -1.5), bw - 0.4, 0.04, 0.6, 0.01);
    carvedBoard(S, at(F, bx, ry + 1.6, -2.35), st.name.split(' ').pop(), { size: 0.12, wood: 'hinoki', ink: 'blackLacquer' });
    S.g('cedarNew').add(at(F, bx + 0.4, ry + 1.04, -1.45), new THREE.LatheGeometry([0.001, 0.07, 0.09, 0.05, 0.03].map((r, i) => new THREE.Vector2(r, i * 0.06)), 14));
    for (let k = 0; k < 5; k++) S.g(k % 2 ? 'redLacquer' : 'cloth3').cyl(at(F, bx + 0.4 + (k - 2) * 0.03, ry + 1.4, -1.45, 0, 0, (k - 2) * 0.25), 0.004, 0.004, 0.45, 4);
    for (let k = 0; k < 6; k++) S.g(pick(['cloth1', 'cloth4', 'redP'])).cbox(at(F, (e0 + e1) / 2 - 0.4 + (k % 3) * 0.3, fl + 0.03 + Math.floor(k / 3) * 0.35, -0.9), 0.1, 0.04, 0.26, 0.01); // slippers
    person(S, F, bx, ry, -2.0, 0, 'Counter_Idle_Loop', 'kimono'); person(S, F, e1 - 0.35, fl, -2.9, Math.PI / 2, 'Idle_Talking_Loop', 'casual');
    fusuma(S, F, big[0] + 0.05, big[1] - 0.05, -2.5, ry + 0.03, ry + 1.8);
    byobu(S, F, bx, ry + 0.03, -2.2, Math.min(2.2, bw * 0.6), 1.1); // gold screen behind the front desk
    { const wallLeft = big[0] < 0.35, wx = wallLeft ? big[0] : big[1]; photoFrames(S, F, wx, ry + 1.5, -2.9, wallLeft ? 1 : -1, Math.min(6, Math.floor((D - 3.2) / 0.62))); } // your photos, framed
    if (D > 4.6) tokonoma(S, F, bx, ry + 0.03, -D + 0.1, Math.min(1.6, bw - 0.4));
  } else if (role === 'barber') {
    for (let k = 0; k < 2; k++) { const z = -1.4 - k * 1.5; S.g('redLacquer').cbox(at(F, bx, ry + 0.45, z), 0.6, 0.18, 0.6, 0.04); S.g('redLacquer').cbox(at(F, bx - 0.25, ry + 0.85, z, 0, 0, 0.25), 0.12, 0.7, 0.55, 0.04); S.g('steel').cyl(at(F, bx, ry + 0.2, z), 0.2, 0.25, 0.36, 14); S.g('glassClear').box(at(F, big[0] + 0.12, ry + 1.25, z), 0.01, 0.9, 0.7); S.g('white').cbox(at(F, big[0] + 0.2, ry + 0.8, z), 0.25, 0.04, 0.7, 0.01); }
    person(S, F, bx, ry + 0.12, -1.4, -Math.PI / 2, 'Sitting_Idle_Loop', 'casual'); person(S, F, bx + 0.5, ry, -1.6, -Math.PI / 2 - 0.5, 'Bandage_Loop', 'cook');
  } else { // retail
    retail(S, F, st, big, bx, bw, ry, D);
    person(S, F, bx, ry, -D + 1.6, 0, chance(0.5) ? 'Counter_Idle_Loop' : 'Counter_Show', 'shop');
    walker(S, F, [[bx - 0.1, -1.4], [bx + 0.1, -D + 2.0]], ry, 'shop', 'Counter_Show', 5);
    if (chance(0.6)) person(S, F, bx > (e0 + e1) / 2 ? e0 + 0.35 : e1 - 0.35, fl, -3.2, -Math.PI / 2 * (bx > (e0 + e1) / 2 ? -1 : 1), 'Idle_LookAround_Loop', chance(0.5) ? 'kimono' : 'casual');
  }
  decal(S, 'shade', at(F, w / 2, ceil - 0.5, -D - 0.08), WT.AO_TOP, w - 0.2, 1.0);
}
function retail(S, F, st, big, bx, bw, ry, D) {
  const n = st.name, x0 = big[0] + 0.1, x1 = big[1] - 0.1;
  // counter with register at the back, goods along the outer wall and on a table in the middle
  S.g('dark').cbox(at(F, bx, ry + 0.45, -D + 1.1), bw - 0.4, 0.9, 0.45, 0.01); S.g('blackLacquer').cbox(at(F, bx + bw / 4, ry + 1.0, -D + 1.1), 0.3, 0.18, 0.25, 0.01);
  const wallX = big[0] < 0.5 ? x0 : x1, dirX = big[0] < 0.5 ? 1 : -1;
  if (/古書/.test(n)) shelfZ(S, F, wallX + dirX * 0.15, -0.6, -D + 1.6, ry, 4, 0.3, 'dark', y => { for (let z = -0.7; z > -D + 1.7; z -= 0.035 + rnd() * 0.02) S.g(pick(['cloth1', 'cloth2', 'cloth3', 'cloth4', 'redLacquer', 'cloth0', 'blackLacquer'])).box(at(F, wallX + dirX * 0.15, y + 0.13 + rnd() * 0.04, z), 0.22, 0.24 + rnd() * 0.08, 0.03); });
  else if (/京焼|骨董|香/.test(n)) shelfZ(S, F, wallX + dirX * 0.2, -0.6, -D + 1.6, ry, 4, 0.36, 'hinoki', y => { for (let z = -0.8; z > -D + 1.8; z -= 0.3) { const c = pick(['white', 'cloth1', 'cloth3', 'terracotta', 'blackLacquer']); if (chance(0.5)) bowl(S, c, at(F, wallX + dirX * 0.2, y, z), 0.09); else S.g(c).add(at(F, wallX + dirX * 0.2, y, z), new THREE.LatheGeometry([0.001, 0.06, 0.08, 0.05, 0.03, 0.04].map((r, i) => new THREE.Vector2(r, i * 0.05)), 12)); } });
  else if (/呉服|扇子/.test(n)) shelfZ(S, F, wallX + dirX * 0.2, -0.6, -D + 1.6, ry, 4, 0.4, 'dark', y => { for (let z = -0.8; z > -D + 1.8; z -= 0.12) S.g(pick(['cloth1', 'cloth2', 'cloth3', 'cloth4', 'redLacquer', 'yellowP', 'cloth0'])).cyl(at(F, wallX + dirX * 0.2, y + 0.06, z, 0, 0, Math.PI / 2), 0.055, 0.055, 0.38, 10); });
  else if (/豆腐|湯葉/.test(n)) { for (let k = 0; k < 2; k++) { const z = -1.2 - k * 1.3; S.g('steel').cbox(at(F, bx, ry + 0.35, z), 0.9, 0.7, 1.0, 0.02); S.g('water').box(at(F, bx, ry + 0.69, z), 0.84, 0.01, 0.94); for (let j = 0; j < 6; j++) S.g('white').cbox(at(F, bx - 0.25 + (j % 3) * 0.25, ry + 0.66, z - 0.2 + Math.floor(j / 3) * 0.4), 0.18, 0.08, 0.22, 0.01); } }
  else if (/漬物|米|酒/.test(n)) { for (let k = 0; k < 6; k++) { const z = -0.9 - Math.floor(k / 2) * 0.9, x = bx + (k % 2 ? 0.35 : -0.35); S.g('cedarNew').cyl(at(F, x, ry + 0.3, z), 0.28, 0.25, 0.6, 16); for (const y of [0.1, 0.5]) S.g('steel').add(at(F, x, ry + y, z, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.27, 0.01, 4, 18)); S.g(/米/.test(n) ? 'white' : /酒/.test(n) ? 'blackLacquer' : 'yellowP').cyl(at(F, x, ry + 0.6, z), 0.24, 0.24, 0.02, 16); } if (/酒/.test(n)) shelfZ(S, F, wallX + dirX * 0.15, -0.6, -D + 1.6, ry, 3, 0.3, 'dark', y => { for (let z = -0.7; z > -D + 1.7; z -= 0.12) S.g(pick(['blackLacquer', 'greenP', 'white'])).cyl(at(F, wallX + dirX * 0.15, y + 0.17, z), 0.045, 0.045, 0.34, 8); }); }
  else if (/薬/.test(n)) { S.g('dark').cbox(at(F, wallX + dirX * 0.25, ry + 0.95, (-0.6 - D + 1.6) / 2), 0.5, 1.9, D - 2.4, 0.01); for (let r = 0; r < 7; r++) for (let z = -0.8; z > -D + 1.8; z -= 0.25) { S.g(r % 2 ? 'hinoki' : 'cedarNew').cbox(at(F, wallX + dirX * 0.505, ry + 0.2 + r * 0.25, z), 0.012, 0.22, 0.22, 0.004); S.g('white').box(at(F, wallX + dirX * 0.513, ry + 0.27 + r * 0.25, z), 0.004, 0.05, 0.1); } for (let r = 0; r < 7; r++) for (let z = -0.8; z > -D + 1.8; z -= 0.25) S.g('brass').cyl(at(F, wallX + dirX * 0.522, ry + 0.17 + r * 0.25, z, 0, 0, Math.PI / 2), 0.012, 0.012, 0.016, 6); }
  else shelfZ(S, F, wallX + dirX * 0.18, -0.6, -D + 1.6, ry, 4, 0.32, 'hinoki', y => goodsFor(S, F, n, wallX + dirX * 0.18, y, (-0.6 - D + 1.6) / 2, 0.24, D - 2.4));
  // middle display table with goods
  S.g('dark').cbox(at(F, bx + dirX * 0.2, ry + 0.38, -2.4), Math.min(1.0, bw - 0.8), 0.06, 1.4, 0.01);
  for (const [a, b] of [[-0.4, -0.6], [0.4, -0.6], [-0.4, 0.6], [0.4, 0.6]]) S.g('dark').cbox(at(F, bx + dirX * 0.2 + a * Math.min(1, (bw - 0.8)), ry + 0.18, -2.4 + b), 0.05, 0.36, 0.05, 0.006);
  goodsFor(S, F, n, bx + dirX * 0.2, ry + 0.41, -2.4, Math.min(1.0, bw - 0.8) - 0.1, 1.3);
  hangingNoren(S, F, bx, ry + 2.0, -D + 0.35, Math.min(1.2, bw - 0.6));
}

// ---------- modern houses: shop, cafe or living room behind the glass ----------
export function modernRooms(S, F, p, st, w, fl, deep) {
  setSeed(st.seed + 5151);
  const D = deep - 1.2, ceil = fl + 2.6, role = roleOf(p, st);
  S.g('slab').box(at(F, w / 2, fl - 0.02, -D / 2), w - 0.16, 0.04, D);
  S.g('painted').box(at(F, w / 2, ceil, -D / 2), w - 0.16, 0.04, D);
  S.g('painted').box(at(F, w / 2, (fl + ceil) / 2, -D - 0.05), w - 0.16, ceil - fl, 0.06);
  for (let z = -1.2; z > -D; z -= 2.2) { S.g('white').box(at(F, w / 2, ceil - 0.03, z), 1.2, 0.02, 0.2); S.g('paperGlow').box(at(F, w / 2, ceil - 0.045, z), 1.15, 0.01, 0.15); }
  if (role === 'home') {
    S.g('cloth4').cbox(at(F, w * 0.35, fl + 0.22, -2.6), 1.8, 0.44, 0.8, 0.06); S.g('cloth4').cbox(at(F, w * 0.35, fl + 0.55, -2.95), 1.8, 0.5, 0.18, 0.05);
    S.g('dark').cbox(at(F, w * 0.35, fl + 0.22, -1.6), 1.0, 0.04, 0.5, 0.01); S.g('blackLacquer').cbox(at(F, w * 0.35, fl + 0.7, -0.6, 0, Math.PI, 0), 1.0, 0.6, 0.06, 0.01);
    S.g('dark').cbox(at(F, w * 0.7, fl + 0.38, -4.0), 1.2, 0.04, 0.8, 0.01); for (const sx of [-0.4, 0.4]) S.g('dark').cbox(at(F, w * 0.7 + sx, fl + 0.22, -4.6), 0.4, 0.44, 0.4, 0.01);
    kitchen(S, F, 0.15, Math.min(w - 0.15, 3.0), -D - 0.03, fl, ceil);
    person(S, F, w * 0.35, fl + 0.02, -2.5, 0, 'Sitting_Idle_Loop', 'casual'); if (chance(0.6)) person(S, F, 1.2, fl, -D + 0.75, Math.PI, 'Bandage_Loop', 'casual');
  } else {
    // convenience-style shelves in rows, a counter by the door
    for (let r = 0; r < 2; r++) { const x = w * (0.35 + r * 0.3); for (let y = 0.2; y < 1.6; y += 0.4) { S.g('white').cbox(at(F, x, fl + y, -D / 2 - 0.5), 0.6, 0.03, D - 3, 0.005); for (let z = -2.2; z > -D + 1.2; z -= 0.09) for (const sx of [0.15, -0.15]) konbiniItem(S, F, x + sx, fl + y + 0.015, z); } S.g('white').box(at(F, x, fl + 0.85, -D / 2 - 0.5), 0.04, 1.7, D - 3); }
    S.g('white').cbox(at(F, w - 0.9, fl + 0.5, -1.4), 1.2, 1.0, 0.6, 0.01); S.g('blackLacquer').cbox(at(F, w - 0.8, fl + 1.1, -1.4), 0.35, 0.2, 0.3, 0.01);
    person(S, F, w - 0.9, fl, -2.0, 0, 'Counter_Idle_Loop', 'shop'); person(S, F, w * 0.5, fl, -3.2, Math.PI / 2, 'Idle_LookAround_Loop', 'casual');
  }
}
