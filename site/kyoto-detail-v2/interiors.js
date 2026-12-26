// interiors: two walk-in shops (ramen, wagashi) and fake rooms behind every other window
import { THREE, MAT, at, rr, pick, chance, Geo } from './core.js';
import { ramenBowl, teapot, teacup, book, hangingNoren, chopCup, plate } from './goods.js';
import { act } from './rooms.js';
import { carvedBoard, mergeGeos } from './signs.js';
import { personSlot } from './rooms.js';

// ---------- walkable zones for the two shops ----------
export function shopZones(p, st) {
  const w = p.w, nb = Math.max(2, Math.round(w / 1.75)), bay = w / nb, e = Math.floor(nb / 2);
  const fl = Math.max(p.hS, p.hE) + 0.26;
  const P = (x, z) => p.S.clone().addScaledVector(p.d, x).addScaledVector(p.n, z);
  const rect = (x0, x1, z0, z1, y) => { const a = P(x0, z0), b = P(x1, z1); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y }; };
  const zs = [rect(e * bay + 0.15, (e + 1) * bay - 0.15, -0.4, 0.5, fl)];
  if (p.kind === 'ramen') zs.push(rect(0.3, w - 0.3, -4.55, -0.25, fl));
  else { zs.push(rect(0.3, w - 0.3, -3.5, -0.25, fl)); zs.push(rect(0.45, w * 0.6 - 0.1, -7.3, -3.55, fl + 0.42)); }
  return zs;
}

// ---------- small shared shapes ----------
function bowlGeo(r = 0.09, h = 0.07) { const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector2(r * (0.45 + 0.55 * Math.sin(t * Math.PI / 2)), h * t)); } pts.push(new THREE.Vector2(r * 0.95, h)); pts.push(new THREE.Vector2(r * 0.85, h * 0.25)); return new THREE.LatheGeometry(pts, 18); }
function blob(S, key, M, r, k = 0.25) { const g = new THREE.IcosahedronGeometry(r, 1); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const f = 1 + (Math.sin(pa.getX(i) * 37 + pa.getY(i) * 19) * 0.5) * k; pa.setXYZ(i, pa.getX(i) * f, pa.getY(i) * f, pa.getZ(i) * f); } g.computeVertexNormals(); S.g(key).add(M, g); g.dispose(); }
const texCache = {};
function canvasMat(key, w, h, draw, emissive = 0.4) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return texCache[key] = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emissive, roughness: 0.6 });
}
function plane(S, mat, M, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.applyMatrix4(M); S.obj(m); }
function pendant(S, M, len) {
  S.g('wire').cyl(at(M, 0, -len / 2, 0), 0.004, 0.004, len, 4);
  const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new THREE.Vector2(0.03 + 0.17 * t * t, -t * 0.16)); }
  S.g('blackLacquer').add(at(M, 0, -len, 0), new THREE.LatheGeometry(pts, 20));
  S.g('paperGlow').add(at(M, 0, -len - 0.1, 0), new THREE.SphereGeometry(0.05, 10, 8));
}

// ---------- ramen shop ----------
export function ramenInterior(S, F, p, st, w, fl, y1, deep) {
  const ceil = y1 - 0.14, zk = -deep + 0.3;
  S.g('concrete').box(at(F, w / 2, fl - 0.02, -deep / 2), w - 0.1, 0.04, deep - 0.2);
  S.g('hinoki').box(at(F, w / 2, ceil, -deep / 2), w - 0.1, 0.04, deep - 0.2);
  for (let z = -0.6; z > -deep; z -= 0.9) S.g('dark').cbox(at(F, w / 2, ceil - 0.06, z), w - 0.12, 0.1, 0.12, 0.01);
  S.g('plaster').box(at(F, w / 2, (fl + ceil) / 2, zk - 0.1), w - 0.1, ceil - fl, 0.06);
  for (const sx of [0.1, w - 0.1]) { S.g('cedar').box(at(F, sx, fl + 0.5, -deep / 2), 0.03, 1.0, deep - 0.4); S.g('dark').box(at(F, sx, fl + 1.02, -deep / 2), 0.05, 0.05, deep - 0.4); }
  // kitchen: back counter, stock pots on a range, noodle boiler, shelves of bowls, hood
  S.g('steel').cbox(at(F, w / 2, fl + 0.45, zk + 0.4), w - 0.4, 0.9, 0.7, 0.01);
  S.g('steel').cbox(at(F, w / 2, fl + 0.45, -5.95), w - 2.6, 0.9, 0.6, 0.01);
  for (let k = 0; k < 3; k++) { const x = 0.9 + k * 0.7; S.g('steel').cyl(at(F, x, fl + 1.15, zk + 0.4), 0.24, 0.24, 0.48, 20, true); S.g('steel').cyl(at(F, x, fl + 1.39, zk + 0.4), 0.245, 0.245, 0.02, 20); S.g('blackMetal').cyl(at(F, x, fl + 0.92, zk + 0.4), 0.2, 0.2, 0.04, 16); }
  S.g('steel').cbox(at(F, 3.2, fl + 1.0, zk + 0.4), 0.9, 0.2, 0.6, 0.01);
  for (let k = 0; k < 6; k++) S.g('steel').add(at(F, 2.9 + (k % 3) * 0.3, fl + 1.11, zk + 0.25 + Math.floor(k / 3) * 0.3, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.1, 0.012, 5, 16));
  S.g('steel').cbox(at(F, w / 2, ceil - 0.35, zk + 0.45, 0.25, 0, 0), w - 0.5, 0.5, 0.8, 0.02);
  const bowl = bowlGeo();
  for (const y of [1.55, 1.9]) {
    S.g('hinoki').cbox(at(F, w - 1.8, fl + y, zk + 0.15), 2.6, 0.03, 0.3, 0.005);
    for (let x = w - 3.0; x < w - 0.6; x += 0.2) for (let k = 0; k < 4; k++) S.g(chance(0.5) ? 'white' : 'blackLacquer').add(at(F, x, fl + y + 0.015 + k * 0.025, zk + 0.15), bowl);
  }
  // counter, upper shelf, condiments, bowls being eaten from, 8 stools
  const cx0 = 0.45, cx1 = w - 2.3, cz = -5.45, cl = cx1 - cx0, cm = (cx0 + cx1) / 2;
  S.g('dark').cbox(at(F, cm, fl + 0.48, cz), cl, 0.96, 0.4, 0.01);
  for (let x = cx0 + 0.1; x < cx1; x += 0.15) S.g('cedar').box(at(F, x, fl + 0.48, cz + 0.205), 0.11, 0.9, 0.01);
  S.g('hinoki').cbox(at(F, cm, fl + 1.0, cz + 0.05), cl + 0.1, 0.05, 0.56, 0.01);
  S.g('hinoki').cbox(at(F, cm, fl + 1.24, cz - 0.17), cl + 0.1, 0.04, 0.24, 0.008);
  for (const x of [cx0 + 0.1, cm, cx1 - 0.1]) S.g('dark').cbox(at(F, x, fl + 1.12, cz - 0.17), 0.05, 0.2, 0.05, 0.005);
  for (let k = 0; k < 8; k++) {
    const x = cx0 + 0.3 + k * (cl - 0.6) / 7;
    S.g('steel').cyl(at(F, x, fl + 0.34, cz + 0.55), 0.025, 0.025, 0.68, 10);
    S.g('steel').cyl(at(F, x, fl + 0.01, cz + 0.55), 0.17, 0.2, 0.02, 16);
    S.g('steel').add(at(F, x, fl + 0.25, cz + 0.55, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.15, 0.01, 5, 18));
    S.g('redLacquer').cyl(at(F, x, fl + 0.72, cz + 0.55), 0.18, 0.18, 0.08, 18);
    S.g('blackMetal').cyl(at(F, x, fl + 0.675, cz + 0.55), 0.15, 0.17, 0.02, 16);
    // condiments on the upper shelf, a bowl of ramen in front of some seats
    S.g('redLacquer').cyl(at(F, x - 0.05, fl + 1.3, cz - 0.17), 0.025, 0.025, 0.08, 10); S.g('white').cyl(at(F, x + 0.04, fl + 1.31, cz - 0.17), 0.022, 0.022, 0.1, 10); S.g('blackLacquer').cbox(at(F, x + 0.12, fl + 1.3, cz - 0.17), 0.08, 0.08, 0.06, 0.005);
    if (k % 3 !== 1) ramenBowl(S, F, x, fl + 1.025, cz + 0.18, 0); // empty places are where you can sit and be served
    S.g('glassClear').cyl(at(F, x - 0.16, fl + 1.07, cz + 0.2), 0.03, 0.035, 0.1, 10);
  }
  // menu boards hanging above the kitchen (carved wooden slats)
  const menu = ['味噌', '醤油', '塩', 'とんこつ', '餃子', '大盛', '替玉', '生ビール'];
  menu.forEach((m, i) => carvedBoard(S, at(F, 0.6 + i * (w - 1.2) / 7.5, ceil - 0.42, -6.3), m, { size: 0.08, vertical: true, w: 0.16, h: 0.56, wood: 'hinoki', ink: 'blackLacquer', frame: null }));
  // ticket machine by the door
  const nb = Math.max(2, Math.round(w / 1.75)), e = Math.floor(nb / 2), dx = (e + 1) * w / nb + 0.45;
  S.g('white').cbox(at(F, dx, fl + 0.8, -0.55), 0.62, 1.6, 0.45, 0.02);
  const tm = canvasMat('ticket', 256, 512, (g, W, Hh) => { g.fillStyle = '#20242a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#e8e2d0'; g.font = '34px JDSans'; g.textAlign = 'center'; g.fillText('切符売場', W / 2, 48); const items = ['味噌', '醤油', '塩', 'とんこつ', '大盛', '替玉', '餃子', '生ビール']; items.forEach((t, i) => { const x = 18 + (i % 2) * 118, y = 80 + Math.floor(i / 2) * 76; g.fillStyle = ['#c9472f', '#d9a441', '#e8e2d0', '#8fb7d9'][i % 4]; g.fillRect(x, y, 102, 62); g.fillStyle = '#1a1a1a'; g.font = '24px JDSans'; g.fillText(t, x + 51, y + 30); g.font = '16px JDSans'; g.fillText((800 + i * 50) + '円', x + 51, y + 52); }); g.fillStyle = '#0b0b0b'; g.fillRect(40, 410, 176, 60); g.fillStyle = '#6cff9a'; g.font = '28px JDSans'; g.fillText('0円', W / 2, 450); }, 0.55);
  plane(S, tm, at(F, dx, fl + 1.0, -0.78, 0, Math.PI, 0), 0.52, 1.04); // buttons face into the shop
  S.g('blackMetal').cbox(at(F, dx, fl + 0.32, -0.77), 0.3, 0.06, 0.04, 0.01);
  // table with two chairs, pendant lamps, wall posters, clock, TV
  const tx = w - 1.0, tz = -2.6;
  S.g('dark').cbox(at(F, tx, fl + 0.72, tz), 0.75, 0.04, 0.75, 0.01); S.g('steel').cyl(at(F, tx, fl + 0.36, tz), 0.03, 0.03, 0.72, 10); S.g('steel').cyl(at(F, tx, fl + 0.01, tz), 0.25, 0.25, 0.02, 16);
  for (const sz of [-0.55, 0.55]) { S.g('steel').cyl(at(F, tx, fl + 0.22, tz + sz), 0.02, 0.02, 0.44, 8); S.g('redLacquer').cyl(at(F, tx, fl + 0.46, tz + sz), 0.17, 0.17, 0.07, 16); }
  for (let k = 0; k < 4; k++) pendant(S, at(F, cx0 + 0.6 + k * (cl - 1.2) / 3, ceil, cz + 0.15), 0.7);
  pendant(S, at(F, tx, ceil, tz), 0.8);
  const poster = canvasMat('poster', 256, 384, (g, W, Hh) => { g.fillStyle = '#f1e2b8'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#a3241b'; g.fillRect(0, 0, W, 90); g.fillStyle = '#fff6e0'; g.font = '62px JDSerif'; g.textAlign = 'center'; g.fillText('本日', W / 2, 66); g.fillStyle = '#2a1a12'; g.font = '80px JDSerif'; g.fillText('餃子', W / 2, 200); g.font = '40px JDSans'; g.fillText('450円', W / 2, 290); g.font = '28px JDSans'; g.fillText('季節限定', W / 2, 350); }, 0.2);
  plane(S, poster, at(F, 0.14, fl + 1.65, -2.2, 0, Math.PI / 2, 0), 0.5, 0.75);
  plane(S, poster, at(F, w - 0.14, fl + 1.65, -4.2, 0, -Math.PI / 2, 0), 0.5, 0.75);
  S.g('white').cyl(at(F, w / 2 + 1.2, ceil - 0.5, -6.25, Math.PI / 2, 0, 0), 0.15, 0.15, 0.04, 24); S.g('blackLacquer').add(at(F, w / 2 + 1.2, ceil - 0.5, -6.22), new THREE.TorusGeometry(0.15, 0.012, 5, 24));
  S.g('blackLacquer').cbox(at(F, w - 0.6, ceil - 0.45, -0.7, 0, -0.6, 0), 0.75, 0.45, 0.06, 0.01); S.g('blackMetal').cbox(at(F, w - 0.4, ceil - 0.15, -0.6), 0.05, 0.3, 0.05, 0.005);
  S.g('white').cbox(at(F, 0.5, fl + 0.55, -4.3), 0.4, 1.1, 0.4, 0.02); S.g('steel').cbox(at(F, 0.5, fl + 0.82, -4.09), 0.12, 0.08, 0.04, 0.005); // water cooler
  // pass-through noren between the kitchen and the counter, chopstick cups, napkin boxes, beer and gyoza on the counter
  hangingNoren(S, F, w / 2, ceil - 0.36, zk + 0.95, w - 1.2, 0);
  for (const x of [cx0 + 0.12, cm + 0.42, cx1 - 0.12]) { chopCup(S, F, x, fl + 1.025, cz + 0.2); S.g('white').cbox(at(F, x + 0.13, fl + 1.06, cz + 0.17), 0.1, 0.07, 0.1, 0.006); }
  for (const k of [1, 4]) { const x = cx0 + 0.3 + k * (cl - 0.6) / 7; S.g('glassClear').cyl(at(F, x + 0.16, fl + 1.095, cz + 0.24), 0.035, 0.032, 0.14, 12); S.g('brass').cyl(at(F, x + 0.16, fl + 1.07, cz + 0.24), 0.028, 0.03, 0.09, 12); S.g('white').cyl(at(F, x + 0.16, fl + 1.17, cz + 0.24), 0.04, 0.037, 0.015, 12); }
  { const k = 2, x = cx0 + 0.3 + k * (cl - 0.6) / 7; plate(S, F, x + 0.1, fl + 1.025, cz + 0.2, 0.1, 'ceramicW'); for (let q = 0; q < 5; q++) blob(S, 'cloth2', at(F, x + 0.1 + (q % 3 - 1) * 0.045, fl + 1.055, cz + 0.2 + (Math.floor(q / 3) - 0.5) * 0.05).multiply(new THREE.Matrix4().makeScale(1.3, 0.8, 0.8)), 0.022, 0.05); }
  // people: two cooks at the pots and the counter, customers eating, one at the table, one buying a ticket
  personSlot(S, F, 1.6, fl, zk + 1.0, Math.PI, 'Bandage_Loop', 'cook');
  personSlot(S, F, cm + 0.6, fl, cz - 0.6, 0, 'Interact', 'cook');
  for (const k of [1, 4, 7]) { const x = cx0 + 0.3 + k * (cl - 0.6) / 7; act(S, F, x, fl + 0.76, cz + 0.55, 'seat', Math.PI, { serve: new THREE.Vector3(x, fl + 1.025, cz + 0.18).applyMatrix4(F), from: new THREE.Vector3(x, fl + 1.025, cz - 0.45).applyMatrix4(F) }); }
  act(S, F, dx, fl, -1.2, 'ticket', 0);
  for (const k of [0, 2, 3, 5, 6]) personSlot(S, F, cx0 + 0.3 + k * (cl - 0.6) / 7, fl + 0.29, cz + 0.6, Math.PI, ['Sitting_Idle_Loop', 'Sitting_Talking_Loop', 'Sitting_Nodding_Loop'][k % 3], 'casual');
  personSlot(S, F, tx, fl + 0.06, tz + 0.6, Math.PI, 'Sitting_Talking_Loop', 'casual'); personSlot(S, F, tx, fl + 0.06, tz - 0.6, 0, 'Sitting_Nodding_Loop', 'kimono');
  personSlot(S, F, dx + 0.15, fl, -1.25, 0, 'Interact', 'casual');
  // steam rising from the stock pots and the noodle boiler
  for (let k = 0; k < 3; k++) steam(S, at(F, 0.9 + k * 0.7, fl + 1.4, zk + 0.4), 0.45, 0.9);
  steam(S, at(F, 3.2, fl + 1.1, zk + 0.4), 0.6, 1.0);
  for (const k of [0, 2, 3, 5, 6]) steam(S, at(F, cx0 + 0.3 + k * (cl - 0.6) / 7, fl + 1.1, cz + 0.18), 0.18, 0.35);
}
// steam: crossed soft quads with a scrolling noise shader (one shared material, animated by time)
export function steam(S, M, w, h) {
  const g = S.g('#steam'); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; const pg = new THREE.PlaneGeometry(w, h); pg.translate(0, h / 2, 0); pg.rotateY(a); const ua = pg.attributes.uv; for (let i = 0; i < ua.count; i++) ua.setX(i, ua.getX(i) * 0.5 + k * 0.33); g.add(M, pg); pg.dispose(); }
}

// ---------- wagashi shop with raised tatami room and courtyard garden ----------
export function wagashiInterior(S, F, p, st, w, fl, y1, deep) {
  const ceil = y1 - 0.14, xT = w * 0.6, zg0 = -3.6, zb = -deep + 0.3;
  S.g('slab').box(at(F, w / 2, fl - 0.02, -1.8), w - 0.1, 0.04, 3.6);
  S.g('hinoki').box(at(F, xT / 2 + 0.05, ceil, -deep / 2), xT, 0.04, deep - 0.2);
  S.g('hinoki').box(at(F, (xT + w) / 2, ceil, -1.8), w - xT - 0.1, 0.04, 3.6);
  for (let z = -0.6; z > -deep; z -= 0.9) S.g('dark').cbox(at(F, xT / 2, ceil - 0.05, z), xT - 0.1, 0.08, 0.1, 0.01);
  S.g('plaster').box(at(F, w / 2, (fl + ceil) / 2, zb - 0.05), w - 0.1, ceil - fl, 0.06);
  for (const sx of [0.1, w - 0.1]) { S.g('cedar').box(at(F, sx, fl + 0.6, -1.8), 0.03, 1.2, 3.4); S.g('dark').box(at(F, sx, fl + 1.22, -1.8), 0.05, 0.05, 3.4); for (let z = -0.4; z > -3.6; z -= 0.9) S.g('dark').cbox(at(F, sx, (fl + ceil) / 2, z), 0.08, ceil - fl, 0.1, 0.01); }
  S.g('cedar').box(at(F, 0.1, (fl + ceil) / 2 + 0.2, (zg0 + zb) / 2), 0.03, ceil - fl, -zb + zg0);
  // display case of sweets
  const dx0 = 0.5, dx1 = w * 0.55, dz = -1.5, dl = dx1 - dx0, dm = (dx0 + dx1) / 2;
  act(S, F, dm, fl, dz + 0.62, 'buy', Math.PI); // stand at the case and pick a sweet
  S.g('dark').cbox(at(F, dm, fl + 0.4, dz), dl, 0.8, 0.6, 0.01);
  S.g('glassClear').box(at(F, dm, fl + 1.05, dz), dl - 0.04, 0.5, 0.56);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.g('brass').box(at(F, dm + sx * dl / 2, fl + 1.05, dz + sz * 0.28), 0.02, 0.5, 0.02);
  S.g('brass').box(at(F, dm, fl + 1.3, dz + 0.28), dl, 0.02, 0.02); S.g('brass').box(at(F, dm, fl + 1.3, dz - 0.28), dl, 0.02, 0.02);
  for (let k = 0; Math.floor(k / 2) * 0.55 < dl - 0.5; k++) {
    const tx = dx0 + 0.3 + Math.floor(k / 2) * 0.55, tz = dz + (k % 2 ? -0.13 : 0.13);
    S.g('blackLacquer').cbox(at(F, tx, fl + 0.83, tz), 0.48, 0.03, 0.22, 0.008);
    const kind = k % 5;
    for (let j = 0; j < 4; j++) {
      const x = tx - 0.17 + j * 0.115, y = fl + 0.86;
      if (kind === 0) { blob(S, j % 2 ? 'white' : 'cloth2', at(F, x, y + 0.025, tz).multiply(new THREE.Matrix4().makeScale(1, 0.7, 1)), 0.04, 0.05); }
      else if (kind === 1) { S.g('hinoki').cyl(at(F, x, y + 0.02, tz, 0, 0, Math.PI / 2), 0.004, 0.004, 0.14, 4); ['cloth2', 'white', 'cloth3'].forEach((c, q) => S.g(c).add(at(F, x - 0.04 + q * 0.035, y + 0.022, tz), new THREE.SphereGeometry(0.017, 10, 8))); }
      else if (kind === 2) S.g('redLacquer').cbox(at(F, x, y + 0.02, tz), 0.09, 0.04, 0.05, 0.004);
      else if (kind === 3) S.g('cloth0').cbox(at(F, x, y + 0.012, tz), 0.08, 0.025, 0.08, 0.01);
      else { blob(S, 'cloth2', at(F, x, y + 0.02, tz).multiply(new THREE.Matrix4().makeScale(1.3, 0.6, 0.9)), 0.03, 0.04); S.g('cloth3').cbox(at(F, x + 0.01, y + 0.035, tz, 0, 0.3, 0.2), 0.05, 0.004, 0.03, 0.002); }
    }
    S.g('white').cbox(at(F, tx, fl + 0.87, tz + 0.1), 0.06, 0.03, 0.005, 0.002);
  }
  // gift boxes on a shelf, register counter
  for (const y of [0.4, 1.0, 1.6]) { S.g('cedar').cbox(at(F, w - 0.4, fl + y, -1.8), 0.4, 0.03, 2.6, 0.006); for (let z = -0.7; z > -3.0; z -= rr(0.28, 0.38)) { S.g(pick(['cloth0', 'cloth1', 'cloth2', 'redLacquer', 'blackLacquer'])).cbox(at(F, w - 0.42, fl + y + 0.08, z), 0.26, 0.13, 0.22, 0.008); S.g('gold').box(at(F, w - 0.42, fl + y + 0.08, z), 0.262, 0.02, 0.222); } }
  S.g('dark').cbox(at(F, w * 0.72, fl + 0.45, -2.9), 0.9, 0.9, 0.45, 0.01); S.g('blackLacquer').cbox(at(F, w * 0.72, fl + 1.0, -2.9), 0.35, 0.2, 0.3, 0.01);
  // lived-in touches on the counter: tea tray, ledger and pen, brass bell, a stack of paper bags, menu slats over the case
  {
    const cx = w * 0.72, ct = fl + 0.905, cz = -2.9;
    S.g('dark').cbox(at(F, cx - 0.2, ct + 0.012, cz + 0.02), 0.36, 0.025, 0.26, 0.01);
    teapot(S, F, cx - 0.28, ct + 0.025, cz + 0.03, 0.6, 'ceramicB'); teacup(S, F, cx - 0.13, ct + 0.025, cz + 0.07, 'ceramicW'); teacup(S, F, cx - 0.13, ct + 0.025, cz - 0.04, 'ceramicG');
    book(S, F, cx + 0.17, ct, cz + 0.02, 0.3, true); S.g('cloth2').cbox(at(F, cx + 0.17, ct + 0.045, cz + 0.02, 0, 0.3, 0), 0.16, 0.008, 0.11, 0.002);
    S.g('brass').cyl(at(F, cx + 0.3, ct + 0.03, cz - 0.1), 0.03, 0.035, 0.05, 12);
    for (let k = 0; k < 4; k++) S.g('paperDim').cbox(at(F, w - 0.8 + k * 0.012, fl + 0.01 + k * 0.018, -3.18, 0, 0.1 * k, 0), 0.3, 0.012, 0.24, 0.004);
    ['最中', '羊羹', '饅頭', '大福', '抹茶', '煎茶'].forEach((t, i) => carvedBoard(S, at(F, 0.72 + i * (xT - 1.5) / 5.3, ceil - 0.36, -0.92), t, { size: 0.075, vertical: true, w: 0.15, h: 0.5, wood: 'hinoki', ink: 'blackLacquer', frame: null }));
  }
  // raised tatami room: step beam, mats with dark borders, low table, cushions, tea set, tokonoma, shoji
  const ty = fl + 0.42;
  S.g('dark').cbox(at(F, xT / 2 + 0.2, fl + 0.21, zg0 - 0.05), xT - 0.3, 0.42, 0.14, 0.01);
  S.g('stone').cbox(at(F, xT / 2, fl + 0.1, zg0 + 0.3), 0.7, 0.2, 0.35, 0.03);
  S.g('cedar').box(at(F, xT / 2 + 0.2, fl + 0.19, (zg0 + zb) / 2), xT - 0.3, 0.38, -zb + zg0 - 0.1);
  const mats = [[0.45, xT - 0.1, zg0 - 0.1, zg0 - 1.0], [0.45, xT - 0.1, zg0 - 1.0, zg0 - 1.9], [0.45, xT * 0.5 + 0.18, zg0 - 1.9, zb + 0.9], [xT * 0.5 + 0.18, xT - 0.1, zg0 - 1.9, zb + 0.9]];
  for (const [a, b, c, d] of mats) { S.g('tatami').cbox(at(F, (a + b) / 2, ty - 0.02, (c + d) / 2), b - a - 0.01, 0.05, c - d - 0.01, 0.006); for (const z of [c - 0.03, d + 0.03]) S.g('blackLacquer').box(at(F, (a + b) / 2, ty + 0.006, z), b - a - 0.01, 0.005, 0.05); }
  S.g('blackLacquer').cbox(at(F, xT / 2, ty + 0.33, zg0 - 1.6), 0.9, 0.04, 0.6, 0.01);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.g('blackLacquer').cbox(at(F, xT / 2 + sx * 0.38, ty + 0.16, zg0 - 1.6 + sz * 0.23), 0.05, 0.32, 0.05, 0.008);
  for (const sz of [-0.62, 0.62]) S.g('cloth1').cbox(at(F, xT / 2, ty + 0.04, zg0 - 1.6 + sz), 0.55, 0.08, 0.6, 0.03);
  for (const sx of [-0.18, 0.18]) { S.g('cloth3').cyl(at(F, xT / 2 + sx, ty + 0.38, zg0 - 1.6 + sx), 0.035, 0.03, 0.07, 14); }
  S.g('blackLacquer').cyl(at(F, xT / 2, ty + 0.4, zg0 - 1.6), 0.06, 0.055, 0.1, 14);
  // tokonoma alcove with hanging scroll and vase
  S.g('dark').cbox(at(F, 1.1, ty + 0.08, zb + 0.35), 1.3, 0.12, 0.6, 0.01);
  const scroll = canvasMat('scroll', 128, 512, (g, W, Hh) => { g.fillStyle = '#efe6d2'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#6b4f2a'; g.fillRect(0, 0, W, 50); g.fillRect(0, Hh - 60, W, 60); g.fillStyle = '#1e1a16'; g.font = '92px JDSerif'; g.textAlign = 'center'; g.fillText('花', W / 2, 190); g.fillText('見', W / 2, 300); g.fillStyle = '#b3261e'; g.fillRect(W / 2 - 10, 360, 20, 20); }, 0.15);
  plane(S, scroll, at(F, 1.1, ty + 1.05, zb + 0.06), 0.36, 1.3);
  S.g('cedarNew').add(at(F, 1.45, ty + 0.14, zb + 0.35), new THREE.LatheGeometry([0, 0.05, 0.07, 0.05, 0.025, 0.03].map((r, i) => new THREE.Vector2(r + 0.001, i * 0.05)), 14));
  for (let k = 0; k < 3; k++) S.g('cloth3').cyl(at(F, 1.45 + k * 0.02 - 0.02, ty + 0.45, zb + 0.35, 0, 0, (k - 1) * 0.3), 0.003, 0.003, 0.3, 4);
  // shoji screens between the tatami room and the garden (two slid open)
  for (let k = 0; k < 4; k++) {
    const z = zg0 - 0.45 - k * 0.9 - (k < 2 ? 0 : 0.6), x = xT + (k % 2) * 0.04;
    S.g('paperDim').box(at(F, x, ty + 0.9, z), 0.006, 1.7, 0.86);
    S.g('dark').cbox(at(F, x, ty + 0.9, z), 0.03, 1.8, 0.9, 0.004);
    for (let j = 1; j < 3; j++) S.g('dark').box(at(F, x + 0.01, ty + 0.9, z - 0.43 + j * 0.29), 0.015, 1.7, 0.015);
    for (let j = 1; j < 6; j++) S.g('dark').box(at(F, x + 0.01, ty + 0.05 + j * 0.29, z), 0.015, 0.015, 0.86);
  }
  S.g('dark').cbox(at(F, xT, ty + 1.85, (zg0 + zb) / 2), 0.1, 0.1, -zb + zg0, 0.01); // lintel
  // courtyard garden: gravel, stepping stones, moss, basin with bamboo spout, lantern, bamboo fence, small maple
  const gx = (xT + w) / 2, gz = (zg0 - 0.2 + zb) / 2, gw = w - xT - 0.3, gd = -zb + zg0 - 0.3;
  S.g('gravel').box(at(F, gx, fl + 0.02, gz), gw, 0.06, gd);
  for (let k = 0; k < 5; k++) S.g('stone').cbox(at(F, xT + 0.4 + (k % 2) * 0.35, fl + 0.07, zg0 - 0.5 - k * 0.55, 0, rr(0, 1), 0), 0.4, 0.08, 0.32, 0.04);
  for (let k = 0; k < 6; k++) blob(S, 'cloth3', at(F, gx + rr(-gw / 2.5, gw / 2.5), fl + 0.04, gz + rr(-gd / 2.6, gd / 2.6)).multiply(new THREE.Matrix4().makeScale(1, 0.35, 1)), rr(0.25, 0.4), 0.3);
  const bx = w - 0.7, bz = zb + 1.0;
  S.g('stone').cyl(at(F, bx, fl + 0.22, bz), 0.32, 0.36, 0.44, 18); S.g('water').cyl(at(F, bx, fl + 0.43, bz), 0.24, 0.24, 0.01, 18);
  S.g('bamboo').cyl(at(F, bx - 0.45, fl + 0.6, bz, 0, 0, 0), 0.035, 0.035, 1.2, 8); S.g('bamboo').cyl(at(F, bx - 0.22, fl + 0.95, bz, 0, 0, Math.PI / 2 - 0.15), 0.022, 0.022, 0.5, 8);
  const L = at(F, xT + 0.55, fl, zb + 0.6);
  S.g('stone').cyl(at(L, 0, 0.35, 0), 0.07, 0.09, 0.7, 8); S.g('stone').cbox(at(L, 0, 0.82, 0), 0.26, 0.24, 0.26, 0.02); S.g('paperGlow').box(at(L, 0, 0.82, 0.131), 0.12, 0.12, 0.004); S.g('stone').cyl(at(L, 0, 1.03, 0), 0.04, 0.26, 0.16, 6);
  for (let x = xT + 0.1; x < w - 0.1; x += 0.04) S.g('bamboo').cyl(at(F, x, fl + 0.9, zb + 0.12), 0.016, 0.016, 1.8, 6);
  for (const y of [0.4, 1.4]) S.g('rope').cyl(at(F, gx, fl + y, zb + 0.16, 0, 0, Math.PI / 2), 0.012, 0.012, gw, 6);
  personSlot(S, F, dm, fl, dz - 0.6, 0, 'Counter_Idle_Loop', 'kimono');
  personSlot(S, F, dm - 0.3, fl, dz + 0.75, Math.PI, 'Idle_Talking_Loop', 'casual');
  personSlot(S, F, w * 0.72, fl, -3.4, 0, 'Counter_Show', 'shop');
  personSlot(S, F, xT / 2, ty, zg0 - 1.6 + 0.62, Math.PI, 'GroundSit_Idle_Loop', 'kimono');
  personSlot(S, F, xT / 2 + 0.1, ty, zg0 - 1.6 - 0.62, 0, 'GroundSit_Idle_Loop', 'casual');
  const mt = at(F, gx + 0.2, fl, gz + 0.3);
  S.g('dark').cyl(at(mt, 0, 0.7, 0, 0, 0, 0.12), 0.05, 0.08, 1.4, 8); S.g('dark').cyl(at(mt, 0.25, 1.35, 0, 0, 0, -0.7), 0.025, 0.035, 0.7, 6); S.g('dark').cyl(at(mt, -0.2, 1.45, 0.1, 0.4, 0, 0.6), 0.02, 0.03, 0.6, 6);
  for (let k = 0; k < 12; k++) blob(S, k % 3 ? 'redLacquer' : 'cloth2', at(mt, rr(-0.7, 0.7), rr(1.4, 2.1), rr(-0.6, 0.6)).multiply(new THREE.Matrix4().makeScale(1, 0.55, 1)), rr(0.18, 0.3), 0.35);
}

// ---------- fake rooms behind windows (interior mapping) ----------
export const steamTime = { value: 0 };
export function makeSteamMaterial() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: steamTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform float t; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = vec2(vUv.x*4.0, vUv.y*3.0 - t*0.6); float v = n(p) * 0.6 + n(p*2.3 + 7.0) * 0.4;
        float edge = smoothstep(0.0, 0.25, fract(vUv.x*2.0)) * smoothstep(1.0, 0.75, fract(vUv.x*2.0));
        float a = v * edge * smoothstep(0.0, 0.15, vUv.y) * (1.0 - vUv.y) * 0.45; gl_FragColor = vec4(vec3(0.97), a); }` });
  return m;
}
export function makeRoomMaterial() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
  const S = 256;
  // rows = variants (0 茶の間, 1 shop/storage, 2 stair landing, 3 study), cols = back, side, floor, ceiling
  const fill = (cx, cy, col) => { g.fillStyle = col; g.fillRect(cx * S, cy * S, S, S); };
  const lines = (cx, cy, col, n, vert) => { g.strokeStyle = col; g.lineWidth = 3; for (let i = 1; i < n; i++) { g.beginPath(); if (vert) { g.moveTo(cx * S + i * S / n, cy * S); g.lineTo(cx * S + i * S / n, cy * S + S); } else { g.moveTo(cx * S, cy * S + i * S / n); g.lineTo(cx * S + S, cy * S + i * S / n); } g.stroke(); } };
  for (let v = 0; v < 4; v++) {
    const wall = ['#d8c9a8', '#cfc6b4', '#d2c4a6', '#c9bea8'][v];
    fill(0, v, wall); fill(1, v, wall);
    fill(2, v, v === 1 ? '#7a7066' : '#b9a77a'); fill(3, v, '#8a6a4a'); lines(3, v, '#5c4430', 6, false);
    if (v !== 1) { lines(2, v, '#6e5e3a', 3, true); g.fillStyle = '#2a2620'; g.fillRect(2 * S, v * S + S * 0.49, S, 6); }
    else lines(2, v, '#5e564e', 4, false);
    // wainscot / skirting
    g.fillStyle = '#5c4430'; g.fillRect(0, v * S + S - 26, 2 * S, 26);
    if (v === 0) { // tokonoma + scroll, low table silhouette, fusuma on side
      g.fillStyle = '#e9dfc6'; g.fillRect(40, v * S + 40, 80, 170); g.fillStyle = '#2a2018'; g.fillRect(70, v * S + 70, 20, 100); g.fillStyle = '#3a2a1c'; g.fillRect(140, v * S + 190, 100, 18); g.fillRect(150, v * S + 206, 8, 24); g.fillRect(222, v * S + 206, 8, 24);
      g.fillStyle = '#e8dcc0'; g.fillRect(S + 20, v * S + 30, 100, 200); g.fillRect(S + 136, v * S + 30, 100, 200); g.strokeStyle = '#6a5038'; g.lineWidth = 4; g.strokeRect(S + 20, v * S + 30, 100, 200); g.strokeRect(S + 136, v * S + 30, 100, 200);
      g.fillStyle = '#fff3cc'; g.beginPath(); g.arc(3 * S + S / 2, v * S + S / 2, 26, 0, 7); g.fill();
    } else if (v === 1) { // shelves with boxes
      for (let r = 0; r < 4; r++) { g.fillStyle = '#6b5640'; g.fillRect(10, v * S + 40 + r * 50, S - 20, 6); for (let k = 0; k < 6; k++) { g.fillStyle = ['#b85c3c', '#d9b25a', '#5d6b52', '#3d4a66', '#e8e2d4'][(k + r) % 5]; g.fillRect(16 + k * 38, v * S + 46 + r * 50 - 30 + (k % 2) * 6, 30, 24 - (k % 2) * 6); } }
      for (let r = 0; r < 3; r++) { g.fillStyle = '#6b5640'; g.fillRect(S, v * S + 60 + r * 60, S, 6); g.fillStyle = '#c9b48e'; g.fillRect(S + 20, v * S + 30 + r * 60, 60, 30); g.fillRect(S + 140, v * S + 34 + r * 60, 80, 26); }
      g.fillStyle = '#f4f0e4'; g.fillRect(3 * S + 40, v * S + S / 2 - 8, 176, 16);
    } else if (v === 2) { // stair going up on the back wall
      g.fillStyle = '#6a4e36'; for (let k = 0; k < 8; k++) g.fillRect(60 + k * 20, v * S + 220 - k * 24, 120 - k * 6, 10);
      g.fillStyle = '#4a3626'; g.fillRect(40, v * S + 20, 10, 210);
      g.fillStyle = '#e8dcc0'; g.fillRect(S + 60, v * S + 40, 130, 180); g.strokeStyle = '#6a5038'; g.lineWidth = 4; g.strokeRect(S + 60, v * S + 40, 130, 180);
      g.fillStyle = '#fff3cc'; g.beginPath(); g.arc(3 * S + S / 2, v * S + S / 2, 22, 0, 7); g.fill();
    } else { // bookcase + desk lamp
      for (let r = 0; r < 5; r++) { g.fillStyle = '#4a3626'; g.fillRect(150, v * S + 20 + r * 44, 96, 5); for (let k = 0; k < 9; k++) { g.fillStyle = ['#7a2e22', '#2d3e5e', '#d8c9a0', '#3e5236', '#5a3c2a'][(k * 3 + r) % 5]; g.fillRect(152 + k * 10, v * S + 26 + r * 44, 8, 36); } }
      g.fillStyle = '#3a2a1c'; g.fillRect(20, v * S + 170, 110, 14); g.fillStyle = '#ffeaa0'; g.beginPath(); g.arc(60, v * S + 150, 14, 0, 7); g.fill();
      g.fillStyle = '#e8dcc0'; g.fillRect(S + 30, v * S + 40, 196, 150); g.strokeStyle = '#6a5038'; g.lineWidth = 6; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(S + 30 + k * 49, v * S + 40); g.lineTo(S + 30 + k * 49, v * S + 190); g.stroke(); }
      g.fillStyle = '#fff3cc'; g.beginPath(); g.arc(3 * S + S / 2, v * S + S / 2, 24, 0, 7); g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true;
  const m = new THREE.ShaderMaterial({
    uniforms: { atlas: { value: tex }, depth: { value: 1.4 }, fogColor: { value: new THREE.Color(0xb9bcbf) }, fogNear: { value: 60 }, fogFar: { value: 300 } },
    vertexShader: `varying vec2 vUv; varying vec3 vV; varying vec3 vT; varying vec3 vN; varying float vFog;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal);
        vT = normalize(cross(vec3(0.0,1.0,0.0), vN)); vV = wp.xyz - cameraPosition; vec4 mv = viewMatrix * wp; vFog = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform sampler2D atlas; uniform float depth; uniform vec3 fogColor; uniform float fogNear, fogFar;
      varying vec2 vUv; varying vec3 vV; varying vec3 vT; varying vec3 vN; varying float vFog;
      vec3 samp(float variant, float face, vec2 q){ q = clamp(q, 0.01, 0.99); return texture2D(atlas, vec2((face + q.x) / 4.0, 1.0 - (variant + 1.0 - q.y) / 4.0)).rgb; }
      void main(){
        float variant = floor(vUv.x / 2.0); vec2 p = vec2(vUv.x - variant * 2.0, vUv.y);
        vec3 B = vec3(0.0,1.0,0.0); vec3 v = normalize(vV);
        vec3 d = vec3(dot(v, vT), dot(v, B), dot(v, vN)); if (d.z > -0.001) d.z = -0.001;
        float tx = d.x > 0.0 ? (1.0 - p.x) / d.x : -p.x / d.x;
        float ty = d.y > 0.0 ? (1.0 - p.y) / d.y : -p.y / d.y;
        float tz = -depth / d.z;
        float t = min(tx, min(ty, tz)); vec3 h = vec3(p, 0.0) + d * t; float zf = -h.z / depth;
        vec3 col;
        if (t == tz) col = samp(variant, 0.0, h.xy);
        else if (t == tx) col = samp(variant, 1.0, vec2(d.x > 0.0 ? zf : 1.0 - zf, h.y)) * 0.85;
        else if (d.y < 0.0) col = samp(variant, 2.0, vec2(h.x, zf)) * 0.8;
        else col = samp(variant, 3.0, vec2(h.x, zf)) * 0.75;
        col *= mix(1.0, 0.62, zf);
        col = mix(col * 0.78, vec3(0.55,0.6,0.64), 0.12);
        float f = smoothstep(fogNear, fogFar, vFog); gl_FragColor = vec4(mix(col, fogColor, f), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  MAT.room = m;
}
// a window plane showing a fake room; variant 0..3
export function roomQuad(S, M, w, h, variant) {
  const g = new THREE.PlaneGeometry(w, h); const ua = g.attributes.uv;
  for (let i = 0; i < ua.count; i++) ua.setX(i, ua.getX(i) + variant * 2);
  S.g('room').add(M, g); g.dispose();
}
