// plan: street network, terrain heights, house frontages, reserved areas
import { THREE, lerp, clamp, rnd, rr, pick, chance, UP } from './core.js';

// x = east, z = south, y = up.  Streets are axis-aligned rectangles with their own height function.
export const H2a = 1.2, H2b = 4.2, H3b = 5.6, TOP = 10.0;
export const CANAL = { z0: 10.5, z1: 13.5, x0: -70, x1: 75, water: -1.25, bed: -1.7 };
const S2h = x => lerp(H2a, H2b, clamp((x + 2.5) / 53, 0, 1));
const S1h = z => {
  if (z >= 15) return 0;
  if (z >= 9) { const t = (15 - z) / 6; return lerp(0, 0.2, t) + 0.55 * Math.sin(Math.PI * t); }
  return lerp(0.2, S2h(0), clamp((9 - z) / 51.5, 0, 1));
};
const S3h = z => {
  if (z >= -110) return lerp(S2h(48), H3b, clamp((-42.5 - z) / 67.5, 0, 1));
  if (z >= -124) { const k = Math.min(27, Math.floor((-110 - z) / 0.5)); return H3b + (k + 1) * (TOP - H3b) / 28; }
  return TOP;
};
const S5h = z => 0.8 * clamp((z - 19.3) / 49.2, 0, 1);
const S6h = x => 0.8 * clamp((-2.5 - x) / 35, 0, 1);
const S9h = z => lerp(H2a, 3.0, clamp((-45 - z) / 52.5, 0, 1));
const S10h = x => lerp(3.0, S3h(-97.5), clamp((x + 37.5) / 83, 0, 1));
const S8h = z => lerp(S2h(22.5), S10h(22.5), clamp((-45 - z) / 52.5, 0, 1));
const A2h = () => S3h(-75);
const S11h = z => z > -75 ? lerp(H2b, A2h(), clamp((-45 - z) / 30, 0, 1)) : lerp(A2h(), 5.4, clamp((-75 - z) / 45, 0, 1));
export const STREETS = [
  { id: 'S1', x0: -2.5, x1: 2.5, z0: -47.5, z1: 71, h: (x, z) => S1h(z), w: 5 },
  { id: 'S2', x0: -65, x1: 85, z0: -47.5, z1: -42.5, h: (x, z) => S2h(x), w: 5 },
  { id: 'S3', x0: 45.5, x1: 50.5, z0: -124, z1: -42.5, h: (x, z) => S3h(z), w: 5 },
  { id: 'A1', x0: -37, x1: -2.5, z0: -6.25, z1: -3.75, h: (x, z) => S1h(-5) + clamp((-x - 2.5) / 34.5, 0, 1) * 0.35, w: 2.5 },
  { id: 'A2', x0: 50.5, x1: 80, z0: -76.1, z1: -73.9, h: (x, z) => A2h(), w: 2.2 },
  { id: 'PL', x0: 2.5, x1: 20, z0: 15.5, z1: 33, h: () => 0, plaza: true },
  { id: 'SH', x0: -49, x1: -37, z0: -11, z1: 1, h: () => S1h(-5) + 0.35 + 0.6, shrine: true },
  { id: 'TP', x0: 30, x1: 66, z0: -152, z1: -124, h: () => TOP, top: true },
  // ---- added district: canal promenade, south loop, market plaza, north blocks with a park, east street ----
  { id: 'K1W', x0: -65, x1: -2.5, z0: 15.3, z1: 19.3, h: () => 0, w: 4, wide: true },
  { id: 'K1E', x0: 20, x1: 70, z0: 15.3, z1: 19.3, h: () => 0, w: 4, wide: true },
  { id: 'S5', x0: -40, x1: -35, z0: 19.3, z1: 71, h: (x, z) => S5h(z), w: 5 },
  { id: 'S6', x0: -65, x1: 70, z0: 66, z1: 73, h: (x, z) => S6h(x), w: 7 },
  { id: 'S7', x0: 40, x1: 45, z0: 19.3, z1: 66, h: () => 0, w: 5 },
  { id: 'PL2', x0: 2.5, x1: 32, z0: 46, z1: 66, h: () => 0, plaza: true, market: true },
  { id: 'S9', x0: -40, x1: -35, z0: -100, z1: -47.5, h: (x, z) => S9h(z), w: 5 },
  { id: 'S10', x0: -65, x1: 45.5, z0: -100, z1: -95, h: (x, z) => S10h(x), w: 5 },
  { id: 'S8', x0: 20, x1: 25, z0: -95, z1: -47.5, h: (x, z) => S8h(z), w: 5 },
  { id: 'A4', x0: 25, x1: 45.5, z0: -80, z1: -77, h: (x, z) => lerp(S8h(-78.5), S3h(-78.5), clamp((x - 22.5) / 25.5, 0, 1)), w: 3 },
  { id: 'PL3', x0: -35, x1: -12, z0: -84, z1: -60, h: (x, z) => S9h(z), park: true },
  { id: 'S12', x0: -65, x1: -60, z0: 19.3, z1: 96, h: (x, z) => S5h(z), w: 5 },
  { id: 'S16', x0: -65, x1: 70, z0: 91, z1: 96, h: (x, z) => S6h(x), w: 5 },
  { id: 'S17', x0: 15, x1: 20, z0: 73, z1: 91, h: () => 0, w: 5 },
  { id: 'S19', x0: 65, x1: 70, z0: 73, z1: 91, h: () => 0, w: 5 },
  { id: 'S14', x0: -65, x1: -60, z0: -100, z1: -47.5, h: (x, z) => S9h(z), w: 5 },
  { id: 'S11', x0: 80, x1: 85, z0: -120, z1: -47.5, h: (x, z) => S11h(z), w: 5 },
  // ---- west district (phase 3): riverside street with a tram, the river with a walk along its bed, a bridge, the west bank, a winding slope up to a temple ----
  { id: 'W2', x0: -88, x1: -65, z0: -47.5, z1: -42.5, h: () => H2a, w: 5, west: true },
  { id: 'WK', x0: -88, x1: -65, z0: 15.3, z1: 19.3, h: () => 0, w: 4, west: true },
  { id: 'KB', x0: -96, x1: -88, z0: -110, z1: 60, h: (x, z) => KBh(z), w: 8, west: true, tram: true },
  { id: 'RB1', x0: -104, x1: -97, z0: -110, z1: -49, h: (x, z) => KBh(z) - 2.8, w: 7, west: true, riverbed: true },
  { id: 'RB2', x0: -104, x1: -97, z0: -41, z1: 60, h: (x, z) => KBh(z) - 2.8, w: 7, west: true, riverbed: true },
  { id: 'RP1', x0: -100.5, x1: -95.5, z0: 0, z1: 3, h: (x, z) => lerp(KBh(z) - 2.8, KBh(z), clamp((x + 100) / 4, 0, 1)), west: true, stairs: 'x' },
  { id: 'RP2', x0: -100.5, x1: -95.5, z0: -72, z1: -69, h: (x, z) => lerp(KBh(z) - 2.8, KBh(z), clamp((x + 100) / 4, 0, 1)), west: true, stairs: 'x' },
  { id: 'TS', x0: -133, x1: -103.5, z0: 28.6, z1: 30.2, h: (x, z) => KBh(z) - 3.25, west: true, custom: true },
  { id: 'RP3', x0: -141, x1: -132.5, z0: 28.6, z1: 30.2, h: (x, z) => lerp(KBh(z) - 3.25, H2a, clamp((-132.5 - x) / 8, 0, 1)), west: true, stairs: 'x' },
  { id: 'BR', x0: -140.5, x1: -95.5, z0: -47.5, z1: -42.5, h: x => H2a + 1.0 * Math.sin(Math.PI * clamp((x + 140.5) / 45, 0, 1)), west: true, custom: true },
  { id: 'WB', x0: -146, x1: -140, z0: -80, z1: 40, h: () => H2a, w: 6, west: true },
  { id: 'SL', x0: -192, x1: -144, z0: -80, z1: -40, west: true, custom: true, poly: [[-145, -45], [-153, -45.5], [-160, -48], [-166, -52.5], [-171, -58], [-176, -64], [-181, -69.5], [-186, -73.5], [-192, -76]], pw: 4.6, h0: H2a, h1: 9.0 },
  { id: 'TM', x0: -228, x1: -190, z0: -100, z1: -52, h: () => 9.0, west: true, custom: true, temple: true },
];
// riverside street height: level with the canal promenade in the north, with the main street (S2) in the south
function KBh(z) { return z >= 17.3 ? 0 : z <= -45 ? H2a : lerp(0, H2a, (17.3 - z) / 62.3); }
// winding street: distance to its centre line, height along it
for (const s of STREETS) if (s.poly) {
  const P = s.poly, seg = []; let L = 0;
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push([P[i - 1], P[i], L, l]); L += l; }
  s.len = L; s.seg = seg;
  s.near = (x, z) => { let best = [1e9, 0]; for (const [a, b, l0, l] of seg) { const dx = b[0] - a[0], dz = b[1] - a[1]; const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (l * l), 0, 1); const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (d < best[0]) best = [d, l0 + l * t]; } return best; };
  s.contains = (x, z, m = 0) => s.near(x, z)[0] <= s.pw / 2 - m;
  s.h = (x, z) => { const u = s.near(x, z)[1] / L; return lerp(s.h0, s.h1, u * u * (3 - 2 * u)); };
}
const STREET_ORDER = ['RP1', 'RP2', 'RP3', 'TS', 'BR', 'W2', 'WK', 'KB', 'RB1', 'RB2', 'WB', 'SL', 'TM', 'S2', 'S3', 'S6', 'S1', 'K1W', 'K1E', 'S5', 'S7', 'S9', 'S10', 'S8', 'A4', 'S11', 'S16', 'S12', 'S17', 'S19', 'S14', 'A1', 'A2', 'PL', 'PL2', 'PL3', 'SH', 'TP'];
export function inRect(r, x, z, m = 0) { if (r.contains) return x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m && r.contains(x, z, -m); return x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m; }
export function streetAt(x, z) {
  // priority: S2 at the S1/S2 overlap, S3 at the S2/S3 overlap
  for (const id of STREET_ORDER) { const s = STREETS.find(q => q.id === id); if (inRect(s, x, z)) return s; }
  return null;
}
// height anywhere: street if on one, otherwise nearest street's edge height
// walkable floors inside the two open shops (world rects with their floor height), added by the house builder
export const ZONES = [];
export function zoneAt(x, z) { for (const q of ZONES) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) return q; return null; }
export function H(x, z, noZones) {
  if (!noZones) { const q = zoneAt(x, z); if (q) return q.y; }
  const s = streetAt(x, z); if (s) return s.h(x, z);
  let best = null, bd = 1e9;
  for (const q of STREETS) { if (q.contains) { const [d] = q.near(x, z); const dd = Math.max(0, d - q.pw / 2); if (dd < bd) { bd = dd; best = [q, x, z]; } continue; } const cx = clamp(x, q.x0, q.x1), cz = clamp(z, q.z0, q.z1); const d = Math.hypot(cx - x, cz - z); if (d < bd) { bd = d; best = [q, cx, cz]; } }
  return best[0].h(best[1], best[2]);
}
export function walkable(x, z) {
  const m = 0.35;
  for (const q of ZONES) if (x > q.x0 + 0.05 && x < q.x1 - 0.05 && z > q.z0 + 0.05 && z < q.z1 - 0.05) return true;
  for (const s of STREETS) if (x > s.x0 + m && x < s.x1 - m && z > s.z0 + m && z < s.z1 - m) {
    if (s.contains) { if (s.contains(x, z, m)) return true; continue; }
    if (s.temple && (x < -227 || z < -99 || z > -53)) return false;
    if (s.id === 'TP' && (x < 31 || x > 65 || z < -151)) return false;
    return true;
  }
  return false;
}

// ---------- frontages ----------
// each: start point on street edge, direction along facade (d = UP x nrm), length, facing normal
function F(id, x0, z0, x1, z1, nrm, opts = {}) {
  const S = new THREE.Vector3(x0, 0, z0), E = new THREE.Vector3(x1, 0, z1);
  const len = S.distanceTo(E); const d = E.clone().sub(S).normalize();
  const n = new THREE.Vector3(...nrm);
  const chk = new THREE.Vector3().crossVectors(UP, n); if (chk.distanceTo(d) > 1e-6) throw new Error('frontage dir ' + id);
  return Object.assign({ id, S, d, n, len, gaps: [], specials: [], depth: 10 }, opts);
}
// gaps/specials are given in distance along the frontage
// S1w runs south to north from z 66; distances along it are 66 - z
export const FRONTAGES = [
  F('S1w', -2.5, 66, -2.5, -42.5, [1, 0, 0], { gaps: [[66 - 19.3, 66 - 9], [66 + 3.75, 66 + 6.25]], specials: [{ at: 66 - 33.5, w: 8.0, kind: 'wagashi' }] }),
  F('S1e', 2.5, -42.5, 2.5, 46, [-1, 0, 0], { gaps: [[42.5 + 9, 42.5 + 15.5], [42.5 + 15.5, 42.5 + 33]], specials: [{ at: 42.5 - 33, w: 8.0, kind: 'ramen' }] }),
  F('S2n', -35, -47.5, 35.5, -47.5, [0, 0, 1], { gaps: [[55, 60]] }),
  F('S2s', 85, -42.5, 12.5, -42.5, [0, 0, -1], { gaps: [[85 - 50.5, 85 - 45.5]] }),
  F('S2sw', -12.5, -42.5, -65, -42.5, [0, 0, -1]),
  F('S2nw', -60, -47.5, -40, -47.5, [0, 0, 1]),
  F('S3w', 45.5, -47.5, 45.5, -95, [1, 0, 0], { gaps: [[32.5, 35.5]] }),
  F('S3e', 50.5, -110, 50.5, -47.5, [-1, 0, 0], { gaps: [[110 - 76.1, 110 - 73.9]], specials: [{ at: 56, w: 6.5, kind: 'corner' }] }),
  F('A1n', -35, -6.25, -12.5, -6.25, [0, 0, 1], { depth: 6.5, alley: true }),
  F('A1s', -12.5, -3.75, -35, -3.75, [0, 0, -1], { depth: 6.5, alley: true }),
  F('A2n', 60.5, -76.1, 70, -76.1, [0, 0, 1], { depth: 7, alley: true, bar: true }),
  F('A2s', 70, -73.9, 60.5, -73.9, [0, 0, -1], { depth: 7, alley: true, bar: true }),
  // added district
  F('K1Ws', -12.5, 19.3, -60, 19.3, [0, 0, -1], { gaps: [[22.5, 27.5]] }),
  F('K1Es', 70, 19.3, 20, 19.3, [0, 0, -1], { gaps: [[25, 30]] }),
  F('S5e', -35, 29.3, -35, 56, [-1, 0, 0]),
  F('S5w', -40, 66, -40, 29.3, [1, 0, 0]),
  F('S12e', -60, 29.3, -60, 66, [-1, 0, 0]),
  F('S12w', -65, 96, -65, 19.3, [1, 0, 0]),
  F('S6n', -35, 66, 70, 66, [0, 0, 1], { gaps: [[22.5, 67], [75, 80]] }),
  F('S6s', 65, 73, -60, 73, [0, 0, -1], { depth: 9, gaps: [[45, 50]] }),
  F('S16n', -60, 91, 65, 91, [0, 0, 1], { depth: 9, gaps: [[75, 80]] }),
  F('S16s', 70, 96, -65, 96, [0, 0, -1]),
  F('S7w', 40, 46, 40, 29.3, [1, 0, 0]),
  F('S7e', 45, 29.3, 45, 56, [-1, 0, 0]),
  F('PL2n', 12.5, 46, 30, 46, [0, 0, 1], { depth: 8 }),
  F('PL2e', 32, 46, 32, 56, [-1, 0, 0], { depth: 7.5 }),
  F('S9e', -35, -95, -35, -57.5, [-1, 0, 0], { gaps: [[11, 35]] }),
  F('S9w', -40, -57.5, -40, -95, [1, 0, 0]),
  F('S14e', -60, -95, -60, -57.5, [-1, 0, 0]),
  F('S14w', -65, -47.5, -65, -100, [1, 0, 0]),
  F('S10n', -65, -100, 45.5, -100, [0, 0, 1]),
  F('S10s', 35.5, -95, -35, -95, [0, 0, -1], { gaps: [[10.5, 15.5]] }),
  F('S8w', 20, -57.5, 20, -85, [1, 0, 0]),
  F('S8e', 25, -85, 25, -57.5, [-1, 0, 0], { gaps: [[5, 8]] }),
  F('S2n2', 60.5, -47.5, 80, -47.5, [0, 0, 1]),
  F('S11w', 80, -57.5, 80, -120, [1, 0, 0], { gaps: [[16.4, 18.6]] }),
  F('S11e', 85, -120, 85, -47.5, [-1, 0, 0]),
  // west district
  F('KBe', -88, -110, -88, 60, [-1, 0, 0], { depth: 9, west: true, gaps: [[-47.5 + 110, -42.5 + 110], [15.3 + 110, 19.3 + 110]] }),
  F('WBw', -146, 40, -146, -80, [1, 0, 0], { depth: 9, west: true, gaps: [[81.5, 88.5]] }),
  ...slopeFrontages(),
];
// houses on both sides of the winding street, one frontage per straight piece (skipping the first piece by the west bank)
function slopeFrontages() {
  const P = [[-145, -45], [-153, -45.5], [-160, -48], [-166, -52.5], [-171, -58], [-176, -64], [-181, -69.5], [-186, -73.5], [-192, -76]], hw = 2.3, out = [];
  for (let i = 2; i < P.length - 1; i++) {
    const a = new THREE.Vector3(P[i - 1][0], 0, P[i - 1][1]), b = new THREE.Vector3(P[i][0], 0, P[i][1]);
    for (const side of [1, -1]) {
      const A = side > 0 ? a : b, B = side > 0 ? b : a, d = B.clone().sub(A).normalize(), n = d.clone().cross(UP);
      const S = A.clone().addScaledVector(n, -hw).addScaledVector(d, 0.6), E = B.clone().addScaledVector(n, -hw).addScaledVector(d, -0.6);
      out.push(F('SL' + i + (side > 0 ? 'a' : 'b'), S.x, S.z, E.x, E.z, [n.x, 0, n.z], { depth: 7, west: true, slope: true }));
    }
  }
  return out;
}

// split each frontage into plots
export function makePlots() {
  const plots = [];
  for (const f of FRONTAGES) {
    const blocked = [...f.gaps.map(g => ({ a: g[0], b: g[1], gap: true })), ...f.specials.map(s => ({ a: s.at, b: s.at + s.w, sp: s }))].sort((p, q) => p.a - q.a);
    let cur = 0; const runs = [];
    for (const b of blocked) { if (b.a > cur + 0.01) runs.push([cur, b.a]); if (b.sp) plots.push(mk(f, b.a, b.b - b.a, b.sp.kind)); cur = Math.max(cur, b.b); }
    if (f.len > cur + 0.01) runs.push([cur, f.len]);
    for (const [a, b] of runs) {
      let x = a; const L = b - a; if (L < 2.5) continue;
      const lo = f.alley ? 3.4 : 4.2, hi = f.alley ? 6.0 : 8.6;
      while (b - x > 0.01) {
        let w = rr(lo, hi); if (b - x - w < lo) w = b - x; if (w > hi * 1.35) w = (b - x) / 2;
        plots.push(mk(f, x, w, null)); x += w;
      }
    }
  }
  for (const p of plots) {
    const sib = plots.filter(q => q.f === p.f && q !== p);
    p.openS = !sib.some(q => Math.abs(q.s + q.w - p.s) < 0.05);
    p.openE = !sib.some(q => Math.abs(q.s - (p.s + p.w)) < 0.05);
  }
  return plots;
}
function mk(f, s, w, kind) {
  const S = f.S.clone().addScaledVector(f.d, s);
  const E = S.clone().addScaledVector(f.d, w);
  const hS = H(S.x + f.n.x * 0.3, S.z + f.n.z * 0.3), hE = H(E.x + f.n.x * 0.3, E.z + f.n.z * 0.3);
  return { f, s, w, kind, S, E, d: f.d, n: f.n, hS, hE, depth: f.depth, alley: !!f.alley, bar: !!f.bar };
}
export function plotFootprint(p) { // axis aligned rect of the house body
  const back = p.S.clone().addScaledVector(p.n, -p.depth), back2 = p.E.clone().addScaledVector(p.n, -p.depth);
  const xs = [p.S.x, p.E.x, back.x, back2.x], zs = [p.S.z, p.E.z, back.z, back2.z];
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
}
