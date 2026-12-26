// street clutter (step 9) and utility poles with wires (step 10)
import { THREE, MAT, at, rr, pick, chance, rnd, Geo } from './core.js';
import { mergeGeos } from './signs.js';
import { blobShade } from './wear.js';
import { shrubCards, FT } from './plants.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function blob(S, key, M, r, k = 0.3, det = 2) { const g = new THREE.IcosahedronGeometry(r, det); const pa = g.attributes.position; for (let i = 0; i < pa.count; i++) { const f = 1 + Math.sin(pa.getX(i) * 31 + pa.getY(i) * 17 + pa.getZ(i) * 11) * 0.5 * k; pa.setXYZ(i, pa.getX(i) * f, pa.getY(i) * f, pa.getZ(i) * f); } g.computeVertexNormals(); S.g(key).add(M, g); g.dispose(); }

// ---------- pieces ----------
export function pottedPlant(S, M, size = 1) {
  const r = 0.12 * size, h = 0.22 * size;
  blobShade(S, M, r * 4, r * 4);
  const pot = new THREE.LatheGeometry([V(0, 0, 0), V(r * 0.75, 0, 0), V(r, h, 0), V(r * 1.08, h, 0), V(r * 1.08, h + 0.02, 0), V(r * 0.95, h + 0.02, 0)].map(p => new THREE.Vector2(p.x, p.y)), 16);
  S.g(chance(0.7) ? 'terracotta' : pick(['blueP', 'white', 'blackLacquer'])).add(M, pot); pot.dispose();
  S.g('soil').cyl(at(M, 0, h - 0.01, 0), r * 0.95, r * 0.95, 0.01, 12);
  const kind = rnd();
  if (kind < 0.62) { plantSpecies(S, M, size, h, r, Math.floor(rnd() * 5)); return; }
  if (kind < 0.72) shrubCards(S, at(M, 0, h + r * 0.5, 0), r * 1.5, 0.2 * size, FT.IVY, 16);
  else if (kind < 0.8) { for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, l = rr(0.25, 0.5) * size; S.g('leaf2').add(at(M, Math.cos(a) * 0.03, h + l / 2, Math.sin(a) * 0.03, Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35), new THREE.BoxGeometry(0.035 * size, l, 0.004)); } }
  else { S.g('dark').cyl(at(M, 0, h + 0.25 * size, 0), 0.015 * size, 0.022 * size, 0.5 * size, 8); shrubCards(S, at(M, 0, h + 0.5 * size, 0), 0.16 * size, 0.2 * size, pick([FT.MAPLE_G, FT.MAPLE_R, FT.PINE]), 12); }
}
// potted plants by species: 松 bonsai, 楓 bonsai, 朝顔 on a bamboo frame, 紫陽花, 南天
function plantSpecies(S, M, size, h, r, sp) {
  if (sp === 0 || sp === 1) { // bonsai: shallow pot replaced by the round one already drawn; curved trunk, foliage pads
    const pts = []; const lean = rr(-0.5, 0.5); for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(new THREE.Vector3(Math.sin(t * 2.4 + lean) * 0.06 * size, h + t * 0.42 * size, Math.cos(t * 1.7) * 0.03 * size)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.022 * size, 6, false); S.g('stem').add(M, tg); tg.dispose();
    for (let k = 0; k < 4; k++) { const p = pts[2 + (k % 4)] || pts[5]; shrubCards(S, at(M, p.x + rr(-0.1, 0.1) * size, p.y + 0.04, p.z + rr(-0.08, 0.08) * size), 0.1 * size, 0.12 * size, sp === 0 ? FT.PINE : pick([FT.MAPLE_R, FT.MAPLE_G, FT.MAPLE_Y]), 7); }
  } else if (sp === 2) { // 朝顔: three stakes tied at the top, rings, vine leaves and trumpet flowers
    const H2 = 0.75 * size;
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; S.g('bamboo').cyl(at(M, Math.cos(a) * r * 0.5, h + H2 / 2, Math.sin(a) * r * 0.5, Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12), 0.006, 0.006, H2, 5); }
    for (const y of [0.3, 0.55]) S.g('bamboo').add(at(M, 0, h + y * H2 / 0.75, 0, Math.PI / 2, 0, 0), new THREE.TorusGeometry(r * 0.5 * (1 - y * 0.25), 0.004, 3, 14));
    const fc = pick(['purpleF', 'blueF', 'pinkF']);
    for (let k = 0; k < 26; k++) { const a = rr(0, 6.28), y = rr(0.05, 0.95) * H2, rad = r * 0.55 * (1 - y / H2 * 0.3);
      if (k % 4 === 0) { const T = at(M, Math.cos(a) * rad * 1.1, h + y, Math.sin(a) * rad * 1.1, 0, -a, Math.PI / 2); const cg = new THREE.CylinderGeometry(0.04 * size, 0.006, 0.05 * size, 10, 1, true); S.g(fc).add(T, cg); cg.dispose(); S.g('white').cyl(at(T, 0, 0.026 * size, 0), 0.012, 0.012, 0.003, 8); }
      else S.g('leaf2').add(at(M, Math.cos(a) * rad, h + y, Math.sin(a) * rad, rr(-0.5, 0.5), -a, rr(-0.4, 0.4)), new THREE.CircleGeometry(0.035 * size, 6)); }
  } else if (sp === 3) { // 紫陽花: leaves and round flower heads of little florets
    for (let k = 0; k < 14; k++) { const a = rr(0, 6.28), d = rr(0, r); S.g('leafD').add(at(M, Math.cos(a) * d, h + rr(0.05, 0.25) * size, Math.sin(a) * d, rr(-0.8, -0.2), a, 0), new THREE.CircleGeometry(0.06 * size, 7)); }
    const fc = pick(['hydraB', 'hydraP', 'white']);
    for (let k = 0; k < 3 + Math.floor(rnd() * 2); k++) { const a = k * 2.1 + rr(-0.3, 0.3), cx = Math.cos(a) * r * 0.6, cz = Math.sin(a) * r * 0.6, cy = h + rr(0.25, 0.34) * size;
      for (let q = 0; q < 14; q++) { const u = rr(0, 6.28), v = rr(0, 1.4), R = 0.075 * size; S.g(fc).add(at(M, cx + Math.cos(u) * Math.sin(v) * R, cy + Math.cos(v) * R, cz + Math.sin(u) * Math.sin(v) * R), new THREE.IcosahedronGeometry(0.022 * size, 0)); } }
  } else { // 南天: thin canes, compound leaves, red berry clusters
    for (let k = 0; k < 5; k++) { const a = k * 1.3, l = rr(0.4, 0.7) * size, T = at(M, Math.cos(a) * 0.03, h, Math.sin(a) * 0.03, Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); S.g('stem').cyl(at(T, 0, l / 2, 0), 0.006, 0.008, l, 5);
      for (let q = 0; q < 5; q++) S.g('leaf2').add(at(T, rr(-0.08, 0.08), l * rr(0.5, 1), rr(-0.08, 0.08), rr(-1, 1), rr(0, 6), 0), new THREE.CircleGeometry(0.03 * size, 5));
      if (k % 2 === 0) for (let q = 0; q < 8; q++) S.g('redP').add(at(T, rr(-0.03, 0.03), l + rr(-0.05, 0.02), rr(-0.03, 0.03)), new THREE.IcosahedronGeometry(0.01, 0)); }
  }
}
// 生け花 at a shop door: low stand, vase, branch line, flowers
export function ikebana(S, M) {
  S.g('dark').cbox(at(M, 0, 0.32, 0), 0.42, 0.04, 0.32, 0.006); for (const [x, z] of [[-0.18, -0.13], [0.18, -0.13], [0.18, 0.13], [-0.18, 0.13]]) S.g('dark').cbox(at(M, x, 0.15, z), 0.03, 0.3, 0.03, 0.004);
  const v = new THREE.LatheGeometry([[0, 0], [0.07, 0], [0.1, 0.06], [0.06, 0.2], [0.05, 0.24], [0.07, 0.27]].map(([r, y]) => new THREE.Vector2(r, y)), 14); S.g(pick(['ceramicB', 'ceramicG', 'blackLacquer'])).add(at(M, 0, 0.34, 0), v); v.dispose();
  const fc = pick(['redP', 'pinkF', 'white', 'yellowP', 'purpleF']);
  for (let k = 0; k < 3; k++) { const pts = []; const a = (k - 1) * 0.7, L = [0.75, 0.5, 0.32][k]; for (let q = 0; q <= 4; q++) { const t = q / 4; pts.push(new THREE.Vector3(Math.sin(a) * t * L * 0.8, 0.6 + t * L * Math.cos(a * 0.6), Math.cos(a) * t * 0.08)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.006, 4, false); S.g('stem').add(M, tg); tg.dispose();
    for (let q = 1; q <= 4; q++) { const p = pts[q]; if (k === 0) S.g('leaf2').add(at(M, p.x, p.y, p.z, rr(-1, 1), rr(0, 6), 0), new THREE.CircleGeometry(0.03, 6)); else { S.g(fc).add(at(M, p.x, p.y, p.z), new THREE.IcosahedronGeometry(0.03, 0)); S.g('yellowP').add(at(M, p.x, p.y + 0.02, p.z), new THREE.IcosahedronGeometry(0.008, 0)); } } }
}
export function bicycle(S, M) {
  blobShade(S, M, 1.9, 0.55);
  const wheel = (x) => { S.g('rubber').add(at(M, x, 0.33, 0), new THREE.TorusGeometry(0.31, 0.02, 6, 28)); S.g('steel').add(at(M, x, 0.33, 0), new THREE.TorusGeometry(0.29, 0.008, 4, 28)); for (let k = 0; k < 12; k++) S.g('steel').box(at(M, x, 0.33, 0, 0, 0, k * Math.PI / 12), 0.58, 0.003, 0.003); S.g('steel').cyl(at(M, x, 0.33, 0, Math.PI / 2, 0, 0), 0.025, 0.025, 0.1, 8); };
  wheel(-0.52); wheel(0.52);
  const col = pick(['redP', 'blueP', 'white', 'greenP', 'steel']);
  const tube = (a, b, r = 0.016) => { const d = b.clone().sub(a), len = d.length(); const m = new THREE.Matrix4().lookAt(V(0, 0, 0), d, V(0, 1, 0)); const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); const T = M.clone().multiply(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, V(1, 1, 1))); S.g(col).cyl(T, r, r, len, 8); };
  const bb = V(0, 0.3, 0), seat = V(-0.15, 0.82, 0), head = V(0.38, 0.86, 0);
  tube(bb, seat); tube(bb, head); tube(seat, head.clone().add(V(-0.02, -0.08, 0))); tube(bb, V(-0.52, 0.33, 0)); tube(seat, V(-0.52, 0.33, 0)); tube(head, V(0.52, 0.33, 0));
  S.g('rubber').cbox(at(M, -0.17, 0.88, 0), 0.24, 0.05, 0.12, 0.02);
  S.g('steel').cyl(at(M, 0.38, 0.98, 0, Math.PI / 2, 0, 0), 0.012, 0.012, 0.55, 6);
  for (const s of [-1, 1]) S.g('rubber').cyl(at(M, 0.38, 0.98, s * 0.25, Math.PI / 2, 0, 0), 0.018, 0.018, 0.1, 8);
  // front basket (mamachari) and rear carrier, kickstand
  for (const y of [0.8, 1.0]) { S.g('steel').box(at(M, 0.58, y, 0.16), 0.3, 0.008, 0.008); S.g('steel').box(at(M, 0.58, y, -0.16), 0.3, 0.008, 0.008); S.g('steel').box(at(M, 0.43, y, 0), 0.008, 0.008, 0.32); S.g('steel').box(at(M, 0.73, y, 0), 0.008, 0.008, 0.32); }
  S.g('steel').box(at(M, 0.58, 0.8, 0), 0.3, 0.006, 0.32); for (let k = 0; k <= 10; k++) { S.g('steel').box(at(M, 0.73, 0.9, -0.16 + k * 0.032), 0.004, 0.2, 0.004); S.g('steel').box(at(M, 0.43, 0.9, -0.16 + k * 0.032), 0.004, 0.2, 0.004); }
  S.g('steel').box(at(M, -0.48, 0.72, 0), 0.4, 0.015, 0.16);
  S.g('steel').cyl(at(M, 0, 0.33, 0, Math.PI / 2, 0, 0), 0.09, 0.09, 0.012, 16);
  S.g('steel').box(at(M, -0.2, 0.15, 0.08, 0.3, 0, 0), 0.01, 0.3, 0.012);
  // fenders, chain guard, chainring teeth, cranks and pedals, bell, lamp, lock ring, reflector, wire basket
  for (const x of [-0.52, 0.52]) { const f = new THREE.TorusGeometry(0.335, 0.022, 4, 16, Math.PI * 0.62); f.scale(1, 1, 1.6); S.g(col).add(at(M, x, 0.33, 0, 0, 0, x < 0 ? Math.PI * 0.32 : Math.PI * 0.06), f); f.dispose(); }
  S.g(col).cbox(at(M, -0.25, 0.32, 0.05, 0, 0, -0.04), 0.62, 0.11, 0.012, 0.01);
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; S.g('steel').box(at(M, Math.cos(a) * 0.1, 0.33 + Math.sin(a) * 0.1, 0.012, 0, 0, a), 0.012, 0.012, 0.006); }
  for (const s2 of [-1, 1]) { S.g('steel').box(at(M, s2 * 0.06, 0.33 - s2 * 0.08, s2 * 0.06, 0, 0, s2 * 0.6), 0.025, 0.17, 0.012); S.g('rubber').cbox(at(M, s2 * 0.11, 0.33 - s2 * 0.15, s2 * 0.11), 0.1, 0.022, 0.06, 0.006); }
  S.g('chrome').add(at(M, 0.38, 1.0, 0.16), new THREE.SphereGeometry(0.025, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2));
  S.g('chrome').cyl(at(M, 0.72, 0.62, 0, 0, 0, Math.PI / 2), 0.04, 0.05, 0.08, 12); S.g('white').cyl(at(M, 0.765, 0.62, 0, 0, 0, Math.PI / 2), 0.035, 0.035, 0.005, 12);
  S.g('steel').add(at(M, -0.52, 0.33, 0.03, 0, 0, 0), new THREE.TorusGeometry(0.1, 0.012, 4, 12, Math.PI * 1.4));
  S.g('redP').cbox(at(M, -0.72, 0.68, 0), 0.02, 0.05, 0.08, 0.008);
  for (let k = 0; k <= 10; k++) S.g('steel').box(at(M, 0.43 + k * 0.03, 0.9, 0.16), 0.004, 0.2, 0.004);
  for (let k = 0; k <= 10; k++) S.g('steel').box(at(M, 0.43 + k * 0.03, 0.9, -0.16), 0.004, 0.2, 0.004);
}
function umbrellaStand(S, M) {
  blobShade(S, M, 0.55, 0.55);
  S.g('steel').cyl(at(M, 0, 0.25, 0), 0.14, 0.14, 0.5, 16, true);
  for (let k = 0; k < 4; k++) { const a = k * 1.7; const c = pick(['blueP', 'white', 'rubber', 'redP', 'greenP']); S.g(c).cyl(at(M, Math.cos(a) * 0.06, 0.6, Math.sin(a) * 0.06, Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), 0.035, 0.012, 0.6, 8); S.g('rubber').add(at(M, Math.cos(a) * 0.07, 0.95, Math.sin(a) * 0.07), new THREE.TorusGeometry(0.035, 0.008, 4, 10, Math.PI)); }
}
function bins(S, M) {
  blobShade(S, M, 1.3, 0.75, 2);
  for (const [x, c] of [[-0.27, 'blueP'], [0.27, 'greenP']]) { S.g(c).cyl(at(M, x, 0.32, 0), 0.22, 0.19, 0.64, 18); S.g(c).cyl(at(M, x, 0.66, 0), 0.24, 0.24, 0.05, 18); S.g(c).cbox(at(M, x, 0.7, 0), 0.14, 0.03, 0.04, 0.01); }
}
function meters(S, M) { // electric meter + gas meter with yellow pipe on the wall
  S.g('white').cbox(at(M, 0, 1.55, 0.06), 0.22, 0.3, 0.12, 0.02); S.g('glassClear').cyl(at(M, 0, 1.58, 0.125, Math.PI / 2, 0, 0), 0.07, 0.07, 0.01, 14);
  S.g('steel').cbox(at(M, 0.45, 1.1, 0.07), 0.25, 0.32, 0.14, 0.02);
  S.g('yellowP').cyl(at(M, 0.45, 0.5, 0.06), 0.02, 0.02, 0.9, 8); S.g('yellowP').cyl(at(M, 0.45, 1.3, 0.06), 0.02, 0.02, 0.1, 8);
  S.g('rubber').cyl(at(M, 0.05, 1.0, 0.04), 0.015, 0.015, 0.8, 6);
}
function extinguisher(S, M) { S.g('redP').cbox(at(M, 0, 0.45, 0.12), 0.32, 0.6, 0.22, 0.02); S.g('redP').cyl(at(M, 0, 0.95, 0.12), 0.07, 0.07, 0.3, 12); S.g('white').box(at(M, 0, 0.55, 0.235), 0.2, 0.1, 0.005); }
function bucket(S, M) { blobShade(S, M, 0.5, 0.5); const g = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.13, 0), new THREE.Vector2(0.16, 0.26), new THREE.Vector2(0.155, 0.26), new THREE.Vector2(0.12, 0.02)], 16); S.g('cedarNew').add(M, g); g.dispose(); for (const y of [0.05, 0.21]) S.g('steel').add(at(M, 0, y, 0, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.135 + y * 0.12, 0.006, 4, 18)); }

// clutter in front of one house (called from the fine house build). F = facade frame, ground(x) local ground height
export const PLACE = { doorClutter: 0, acDoor: 0, acFloat: 0, slots: 0 };
export function doorX(st, w) { const nb = Math.max(2, Math.round(w / 1.75)), bay = w / nb; return st.type.startsWith('modern') ? w - 0.6 : (st.entrance + 0.5) * bay; }
export function houseClutter(S, F, p, st, w, ground, fl) {
  if (p.kind === 'ramen' || p.kind === 'wagashi') { pottedPlant(S, at(F, 0.3, ground(0.3), 0.35), 1.2); pottedPlant(S, at(F, w - 0.4, ground(w - 0.4), 0.35), 0.9); if (p.kind === 'wagashi') bucket(S, at(F, w - 0.8, ground(w - 0.8), 0.3)); return; }
  const z0 = st.setback > 0 ? 0.25 : 0.3;
  let x = 0.2;
  const slots = [];
  while (x < w - 0.3) { slots.push(x); x += rr(0.6, 1.4); }
  const dx = doorX(st, w); let ike = -9;
  if (st.shop && chance(0.55)) { ike = dx + (dx > w / 2 ? -0.95 : 0.95); if (ike > 0.3 && ike < w - 0.3) ikebana(S, at(F, ike, ground(ike), z0 + 0.1)); else ike = -9; }
  for (const sx of slots) {
    const r = rnd(); const y = ground(sx); PLACE.slots++;
    const span = r < 0.32 ? 0.75 : r < 0.42 ? 1.3 : 0.45; // how far along the facade the item reaches
    if (sx + span > dx - 0.6 && sx - 0.2 < dx + 0.6) { PLACE.doorClutter++; continue; } // keep the doorway clear
    if (sx + span > ike - 0.35 && sx - 0.2 < ike + 0.35) continue;
    if (r < 0.32) { const n = 1 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) pottedPlant(S, at(F, sx + k * 0.24, ground(sx + k * 0.24), z0 + (k % 2) * 0.15), rr(0.6, 1.3)); }
    else if (r < 0.42 && !p.alley) bicycle(S, at(F, sx + 0.4, y, z0 + 0.35, 0, rr(-0.15, 0.15), 0));
    else if (r < 0.47) umbrellaStand(S, at(F, sx, y, z0));
    else if (r < 0.52) bins(S, at(F, sx + 0.3, y, z0 + 0.1));
    else if (r < 0.57) bucket(S, at(F, sx, y, z0));
    else if (r < 0.6) extinguisher(S, at(F, sx, y, 0));
  }
  if (chance(0.45)) meters(S, at(F, chance(0.5) ? 0.35 : w - 0.8, fl, 0));
}

// ---------- utility poles ----------
export const POLES = [];
export function planPoles(plots) {
  const add = (line, small) => { const L = line.map(([x, z]) => ({ x, z, small, drops: [] })); for (let i = 0; i < L.length; i++) { L[i].next = L[i + 1] || null; POLES.push(L[i]); } return L; };
  let k = 0; const s1 = []; for (let z = 38; z > -44; z -= 15.5) { if (z > 6.5 && z < 17) continue; s1.push([k++ % 2 ? 2.15 : -2.15, z]); }
  const s2 = []; for (let x = 7; x < 46; x += 15.5) s2.push([x, k++ % 2 ? -42.85 : -47.15]);
  const s3 = []; for (let z = -52; z > -107; z -= 15.5) s3.push([k++ % 2 ? 50.15 : 45.85, z]);
  const a = add([...s1, ...s2, ...s3], false);
  add([[-11, -4.05], [-21, -5.95], [-31, -4.05]], true);
  add([[57, -74.05], [66.5, -75.95], [76, -74.05]], true);
  // added district: one line of poles per street, alternating sides
  const line = (ax, c0, c1, a0, a1, step = 15.5) => { const L = []; for (let a = a0; a < a1; a += step) L.push(ax === 'z' ? [k++ % 2 ? c1 : c0, a] : [a, k++ % 2 ? c1 : c0]); if (L.length > 1) add(L, false); };
  line('x', -47.15, -42.85, -36, -6); line('x', -47.15, -42.85, 56, 84); line('z', 2.15, 2.15, 52, 70);
  line('z', -39.65, -35.35, 24, 64); line('x', 66.35, 72.65, -36, 68); line('x', 91.35, 95.65, -60, 68); line('z', 40.35, 44.65, 24, 62);
  line('z', -39.65, -35.35, -96, -50); line('x', -99.65, -95.35, -34, 44); line('z', 20.35, 24.65, -92, -50); line('z', 80.35, 84.65, -118, -50); line('z', -64.65, -60.35, 24, 90); line('z', -64.65, -60.35, -96, -50);
  // drop wires to the nearest facades
  for (const pole of POLES) {
    const near = plots.map(p => { const m = p.S.clone().lerp(p.E, 0.5); return [p, Math.hypot(m.x - pole.x, m.z - pole.z)]; }).filter(q => q[1] < 13).sort((x, y) => x[1] - y[1]).slice(0, pole.small ? 2 : 3);
    for (const [p] of near) { const t = rr(0.2, 0.8); const m = p.S.clone().lerp(p.E, t); const y = Math.max(p.hS, p.hE) + 0.26 + (p.style ? p.style.h1 : 2.8) + 0.35; pole.drops.push(m.setY(y).addScaledVector(p.n, 0.05)); }
  }
}
function sag(S, a, b, s, r = 0.011, seg = 14) {
  const pts = []; for (let i = 0; i <= seg; i++) { const t = i / seg; const q = a.clone().lerp(b, t); q.y -= s * 4 * t * (1 - t); pts.push(q); }
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 4, false); S.g('wire').add(new THREE.Matrix4(), g); g.dispose();
}
export function buildPole(S, pole, H, lv) {
  const y0 = H(pole.x, pole.z), P = at(new THREE.Matrix4(), pole.x, y0, pole.z, 0, Math.atan2(pole.next ? pole.next.x - pole.x : 1, pole.next ? pole.next.z - pole.z : 0) + Math.PI / 2, 0);
  const h = pole.small ? 7.5 : 10.5, top = h - 0.6;
  if (lv) blobShade(S, P, 0.9, 0.9, 2);
  S.g(pole.small ? 'cedar' : 'concrete').cyl(at(P, 0, h / 2, 0), pole.small ? 0.12 : 0.17, pole.small ? 0.09 : 0.12, h, lv ? 16 : 8);
  S.g('steel').cbox(at(P, 0, top, 0), 1.7, 0.1, 0.1, lv ? 0.01 : 0);
  if (!pole.small) S.g('steel').cbox(at(P, 0, top - 0.75, 0), 1.2, 0.09, 0.09, lv ? 0.01 : 0);
  const tops = [-0.75, -0.25, 0.25, 0.75].map(x => new THREE.Vector3(x, top + 0.18, 0).applyMatrix4(P));
  const lows = pole.small ? [] : [-0.5, 0.5].map(x => new THREE.Vector3(x, top - 0.75 + 0.15, 0).applyMatrix4(P));
  if (lv) {
    for (const x of [-0.75, -0.25, 0.25, 0.75]) { S.g('steel').cyl(at(P, x, top + 0.07, 0), 0.012, 0.012, 0.08, 6); for (let k = 0; k < 3; k++) S.g('white').add(at(P, x, top + 0.1 + k * 0.035, 0, Math.PI / 2, 0, 0), new THREE.TorusGeometry(0.035 - k * 0.006, 0.01, 5, 12)); }
    for (const sx of [-1, 1]) S.g('steel').box(at(P, sx * 0.35, top - 0.35, 0, 0, 0, sx * 0.9), 0.02, 0.85, 0.02); // braces
    if (!pole.small) {
      const T = at(P, 0, top - 2.1, 0.32);
      S.g('steel').cyl(T, 0.26, 0.26, 0.8, 18); S.g('steel').cyl(at(T, 0, 0.42, 0), 0.27, 0.27, 0.04, 18);
      for (let k = 0; k < 12; k++) S.g('steel').box(at(T, 0, 0, 0, 0, k * Math.PI / 6, 0), 0.6, 0.6, 0.01);
      for (let k = 0; k < 2; k++) S.g('white').cyl(at(T, -0.1 + k * 0.2, 0.52, 0), 0.03, 0.04, 0.14, 8);
      S.g('steel').cbox(at(P, 0, top - 1.75, 0.17), 0.08, 0.6, 0.12, 0.01);
      for (const sx of [-0.35, 0, 0.35]) { S.g('white').cyl(at(P, sx, top - 1.05, 0.2, 0.35, 0, 0), 0.025, 0.025, 0.28, 8); S.g('steel').cyl(at(P, sx, top - 0.9, 0.24, 0.35, 0, 0), 0.008, 0.008, 0.12, 6); for (let k = 0; k < 3; k++) S.g('white').cyl(at(P, sx, top - 1.18 + k * 0.05, 0.16, 0.35, 0, 0), 0.04, 0.04, 0.012, 10); } // fuse cutouts (COS)
      S.g('steel').box(at(P, 0, top - 1.2, 0.12), 1.0, 0.05, 0.05);
      S.g('white').cyl(at(P, 0.5, top - 1.3, 0.12), 0.035, 0.03, 0.2, 10); // lightning arrester
      S.g('wire').cyl(at(P, 0.16, (top - 2.5) / 2 + 0.3, 0.16), 0.006, 0.006, top - 2.5, 4); // ground wire
      sag(S, tops[1], new THREE.Vector3(-0.1, 0.55, 0).applyMatrix4(T), 0.05, 0.008, 6);
      // street lamp arm
      S.g('steel').cyl(at(P, 0, 5.6, 0.5, Math.PI / 2 - 0.2, 0, 0), 0.03, 0.03, 1.0, 8);
      S.g('white').cbox(at(P, 0, 5.75, 1.0), 0.18, 0.12, 0.45, 0.02); S.g('paperGlow').box(at(P, 0, 5.685, 1.0), 0.14, 0.01, 0.38);
      // tiger-stripe guard sleeve at the base, number plate
      for (let k = 0; k < 8; k++) S.g(k % 2 ? 'rubber' : 'yellowP').cyl(at(P, 0, 0.1 + k * 0.2, 0), 0.185, 0.185, 0.2, 16, true);
      S.g('white').cbox(at(P, 0, 2.1, 0.175), 0.2, 0.32, 0.01, 0.003); S.g('blueP').box(at(P, 0, 2.18, 0.181), 0.16, 0.06, 0.002);
    }
    for (let y = 1.9; y < top - 0.9; y += 0.45) { const s = Math.round(y / 0.45) % 2 ? 1 : -1; S.g('steel').cyl(at(P, 0, y, s * 0.22, Math.PI / 2, 0, 0), 0.012, 0.012, 0.18, 6); }
  }
  if (pole.next) {
    const n = pole.next; const y1 = H(n.x, n.z), Pn = at(new THREE.Matrix4(), n.x, y1, n.z, 0, Math.atan2(n.next ? n.next.x - n.x : 1, n.next ? n.next.z - n.z : 0) + Math.PI / 2, 0);
    const hn = n.small ? 7.5 : 10.5, tn = hn - 0.6;
    const ntops = [-0.75, -0.25, 0.25, 0.75].map(x => new THREE.Vector3(x, tn + 0.18, 0).applyMatrix4(Pn));
    const nlow = n.small ? [] : [-0.5, 0.5].map(x => new THREE.Vector3(x, tn - 0.75 + 0.15, 0).applyMatrix4(Pn));
    const idx = lv ? [0, 1, 2, 3] : [0, 3];
    for (const i of idx) sag(S, tops[i], ntops[i], 0.35 + i * 0.04, 0.011, lv ? 14 : 6);
    if (lv && lows.length && nlow.length) for (let i = 0; i < 2; i++) { sag(S, lows[i], nlow[i], 0.55, 0.018, 14); }
  }
  if (lv) for (const d of pole.drops) sag(S, (lows[0] || tops[0]).clone(), d, 0.4, 0.008, 10);
}

// vending machines (one shared face texture), manhole covers, red post box
let vendMat = null;
function vendFace() {
  if (vendMat) return vendMat;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#d63a2c'; g.fillRect(0, 0, 256, 34);
  for (let r = 0; r < 3; r++) { g.fillStyle = '#20262c'; g.fillRect(12, 46 + r * 86, 232, 76); for (let k = 0; k < 6; k++) { const x = 22 + k * 37; g.fillStyle = ['#e2b23c', '#3d7a4a', '#c23b2a', '#2d5fa8', '#e8e2d4', '#6b3a22'][(k + r * 2) % 6]; g.fillRect(x, 54 + r * 86, 26, 48); g.fillStyle = '#ffffff'; g.fillRect(x + 6, 50 + r * 86, 14, 6); g.fillStyle = '#ff5a3c'; g.fillRect(x + 4, 108 + r * 86, 18, 6); } }
  g.fillStyle = '#20262c'; g.fillRect(40, 330, 60, 34); g.fillStyle = '#6cff9a'; g.fillRect(48, 338, 44, 18); g.fillStyle = '#9aa0a6'; g.fillRect(150, 330, 70, 60); g.fillStyle = '#1a1a1a'; g.fillRect(30, 420, 196, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return vendMat = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55, roughness: 0.3 });
}
export function vending(S, M, n = 1) {
  const faces = [];
  blobShade(S, at(M, (n - 1) * 0.5, 0, 0), n * 1.0 + 0.6, 1.3, 2);
  for (let k = 0; k < n; k++) {
    const Mk = at(M, k * 1.0, 0, 0);
    S.g(pick(['white', 'redP', 'blueP'])).cbox(at(Mk, 0, 0.92, 0), 0.95, 1.84, 0.72, 0.02);
    S.g('rubber').cbox(at(Mk, 0, 0.18, 0.37), 0.6, 0.18, 0.04, 0.01);
    const g = new THREE.PlaneGeometry(0.85, 1.3); g.applyMatrix4(at(Mk, 0, 1.05, 0.362)); faces.push(g);
    S.g('plastic').cyl(at(Mk, 0.55, 0.4, 0.2), 0.12, 0.1, 0.8, 12); // can bin
    // 3D sample bottles behind the glass, a button under each, coin/bill slots, return lever, logo panel
    for (let r = 0; r < 3; r++) for (let q = 0; q < 6; q++) { const x = -0.33 + q * 0.13, y = 1.55 - r * 0.29; const c = ['yellowP', 'greenP', 'redP', 'blueP', 'white', 'amber'][(q + r * 2) % 6];
      S.g(c).cyl(at(Mk, x, y, 0.37), 0.028, 0.03, 0.15, 10); S.g(c).cyl(at(Mk, x, y + 0.09, 0.37), 0.012, 0.022, 0.035, 8); S.g('white').cyl(at(Mk, x, y + 0.115, 0.37), 0.013, 0.013, 0.015, 8);
      S.g(q % 3 === 0 ? 'redP' : 'white').cbox(at(Mk, x, y - 0.12, 0.372), 0.06, 0.025, 0.02, 0.006); }
    S.g('glassClear').box(at(Mk, 0, 1.25, 0.405), 0.86, 0.95, 0.008);
    S.g('steel').cbox(at(Mk, 0.32, 0.72, 0.37), 0.08, 0.14, 0.03, 0.008); S.g('blackMetal').box(at(Mk, 0.32, 0.76, 0.386), 0.012, 0.04, 0.004);
    S.g('steel').cbox(at(Mk, 0.2, 0.72, 0.37), 0.1, 0.05, 0.03, 0.008); S.g('blackMetal').box(at(Mk, 0.2, 0.72, 0.386), 0.07, 0.008, 0.004);
    S.g('chrome').cyl(at(Mk, 0.32, 0.6, 0.38, Math.PI / 2, 0, 0), 0.015, 0.015, 0.03, 8);
    S.g('redP').cbox(at(Mk, 0, 1.78, 0.37), 0.9, 0.08, 0.02, 0.01);
  }
  S.obj(new THREE.Mesh(mergeGeos(faces), vendFace()));
}
export function manhole(S, M) {
  S.g('blackMetal').cyl(at(M, 0, 0.005, 0), 0.3, 0.3, 0.02, 24);
  for (let r = 0.07; r < 0.29; r += 0.05) S.g('blackMetal').add(at(M, 0, 0.018, 0, Math.PI / 2, 0, 0), new THREE.TorusGeometry(r, 0.008, 3, 24));
  for (let k = 0; k < 6; k++) S.g('blackMetal').box(at(M, 0, 0.018, 0, 0, k * Math.PI / 6, 0), 0.56, 0.012, 0.015);
}
export function postBox(S, M) {
  blobShade(S, M, 0.8, 0.8, 2);
  S.g('redP').cyl(at(M, 0, 0.65, 0), 0.24, 0.24, 1.0, 20); S.g('redP').add(at(M, 0, 1.15, 0), new THREE.SphereGeometry(0.24, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2));
  S.g('rubber').box(at(M, 0, 0.95, 0.235), 0.24, 0.035, 0.02); S.g('white').box(at(M, 0, 0.7, 0.24), 0.16, 0.12, 0.005);
  S.g('blackMetal').cyl(at(M, 0, 0.08, 0), 0.18, 0.2, 0.16, 16);
  // two slots with lips, 〒 mark, collection plate, door seam, keyhole
  for (const y of [0.98, 0.9]) { S.g('rubber').box(at(M, 0, y, 0.24), 0.2, 0.018, 0.012); S.g('redP').cbox(at(M, 0, y + 0.02, 0.25), 0.24, 0.012, 0.03, 0.004); }
  S.g('white').box(at(M, 0, 1.18, 0.205), 0.12, 0.014, 0.008); S.g('white').box(at(M, 0, 1.15, 0.208), 0.12, 0.014, 0.008); S.g('white').box(at(M, 0, 1.1, 0.21), 0.016, 0.1, 0.008);
  S.g('white').cbox(at(M, 0, 0.55, 0.238), 0.18, 0.22, 0.006, 0.004); for (let k = 0; k < 4; k++) S.g('rubber').box(at(M, 0, 0.62 - k * 0.045, 0.243), 0.13, 0.008, 0.002);
  for (const sx of [-0.1, 0.1]) S.g('blackMetal').box(at(M, sx, 0.45, 0.231), 0.004, 0.5, 0.004);
  S.g('chrome').cyl(at(M, 0.07, 0.35, 0.236, Math.PI / 2, 0, 0), 0.012, 0.012, 0.01, 10);
}
