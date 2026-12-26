// step 11 + 13: weathering decals (stains, rust, cracks, moss, peeling) and baked contact shading
// (soft dark gradients under eaves, at wall bases, under objects). All decals are thin quads that sample one
// procedurally painted atlas; 'grime' is lit, 'shade' is unlit black (alpha = darkening). No runtime lights.
import { THREE, MAT, at, rr, rnd, chance, pick } from './core.js';

export const T = { DRIP: 0, RUST: 1, DAMP: 2, CRACK: 3, MOSS: 4, PEEL: 5, STAIN: 6, WATER: 7, AO_TOP: 8, AO_EDGE: 9, AO_BLOB: 10, DIRT: 11, LEAVES: 12, SPOTS: 13, AO_SIDE: 14 };
const N = 4, TS = 256; // 4x4 tiles of 256px

// ---------- tiny value noise ----------
function hash(x, y, s) { let h = x * 374761393 + y * 668265263 + s * 2147483647; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, y, s, oct = 4) { let a = 0, f = 1, amp = 0.5; for (let o = 0; o < oct; o++) { a += amp * vnoise(x * f, y * f, s + o * 17); f *= 2.03; amp *= 0.5; } return a; }
const sat = x => x < 0 ? 0 : x > 1 ? 1 : x, sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function paintTile(ctx, tile, fn) {
  const img = ctx.createImageData(TS, TS), d = img.data;
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const r = fn(i / TS, j / TS); const k = (j * TS + i) * 4;
    d[k] = r[0]; d[k + 1] = r[1]; d[k + 2] = r[2]; d[k + 3] = Math.round(sat(r[3]) * 255);
  }
  ctx.putImageData(img, (tile % N) * TS, Math.floor(tile / N) * TS);
}

function buildAtlas() {
  let sd = 1234567; const lr = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const lrr = (a, b) => a + (b - a) * lr(), lpick = arr => arr[Math.floor(lr() * arr.length)];
  const cv = document.createElement('canvas'); cv.width = cv.height = N * TS;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  // DRIP: vertical water stains running down from the top edge
  paintTile(ctx, T.DRIP, (u, v) => {
    const col = fbm(u * 14, 0.5, 3, 3), len = 0.25 + 0.75 * fbm(u * 6, 2.5, 4, 2);
    const a = sm(0.3, 0.5, col) * (1 - sm(len * 0.5, len, v)) * (0.5 + 0.5 * fbm(u * 30, v * 3, 5)) * (1 - sm(0.92, 1, v));
    return [40, 37, 32, a * 0.9 + (1 - sm(0, 0.15, v)) * 0.35];
  });
  // RUST: narrow orange-brown streaks
  paintTile(ctx, T.RUST, (u, v) => {
    const c = 1 - Math.abs(u - 0.5) * 2 + (fbm(u * 8, v * 2, 7) - 0.5) * 0.6; const len = 0.6 + 0.4 * fbm(u * 5, 1, 8);
    const a = sm(0.25, 0.75, c) * (1 - sm(len * 0.4, len, v)) * (0.6 + 0.4 * fbm(u * 25, v * 6, 9));
    return [118, 62, 30, a * 0.85];
  });
  // DAMP: dark band rising from the bottom edge with a ragged top
  paintTile(ctx, T.DAMP, (u, v) => {
    const top = 0.35 + 0.3 * fbm(u * 6, 0.3, 11); const a = sm(1 - top - 0.12, 1 - top + 0.12, v) * (0.55 + 0.45 * fbm(u * 18, v * 18, 12));
    return [38, 40, 33, a * 0.8];
  });
  // MOSS: speckled green patch, densest at the bottom
  paintTile(ctx, T.MOSS, (u, v) => {
    const r = Math.hypot((u - 0.5) * 1.6, (v - 0.75) * 1.4); const n = fbm(u * 9, v * 9, 21);
    const a = sm(0.75, 0.5, r + (0.5 - n) * 0.55) * (0.5 + 0.5 * sm(0.3, 0.6, fbm(u * 40, v * 40, 22)));
    const g = fbm(u * 30, v * 30, 23);
    return [48 + g * 40, 70 + g * 50, 26 + g * 18, a];
  });
  // PEEL: patch where the top plaster fell off and the earth wall shows, darker rim
  paintTile(ctx, T.PEEL, (u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2 + (fbm(u * 6, v * 6, 31) - 0.5) * 0.9;
    const inside = sm(0.82, 0.74, r), rim = sm(0.88, 0.8, r) - inside; const n = fbm(u * 40, v * 40, 32);
    return inside > 0.02 ? [140 + n * 30, 112 + n * 26, 82 + n * 20, inside] : [70, 62, 52, rim * 0.6];
  });
  // STAIN: dark blotch on the ground
  paintTile(ctx, T.STAIN, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2 + (fbm(u * 5, v * 5, 41) - 0.5) * 0.7; return [28, 28, 26, sm(1, 0.35, r) * 0.55 * (0.6 + 0.4 * fbm(u * 20, v * 20, 42))]; });
  // WATER: algae line on canal walls: dark lower part, greenish ragged upper edge
  paintTile(ctx, T.WATER, (u, v) => { const top = 0.3 + 0.15 * fbm(u * 8, 0.5, 51); const a = sm(top - 0.05, top + 0.1, v); const g = fbm(u * 25, v * 25, 52); return v < top + 0.25 ? [40 + g * 30, 58 + g * 40, 30, a * 0.85] : [22, 26, 20, a * 0.9]; });
  // AO tiles (alpha only matters for 'shade')
  paintTile(ctx, T.AO_TOP, (u, v) => [0, 0, 0, Math.pow(1 - v, 1.7) * (1 - Math.pow(Math.abs(u - 0.5) * 2, 6))]);
  paintTile(ctx, T.AO_EDGE, (u, v) => [0, 0, 0, Math.exp(-v * 4.5) * (1 - Math.pow(Math.abs(u - 0.5) * 2, 8))]);
  paintTile(ctx, T.AO_BLOB, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; return [0, 0, 0, Math.pow(sat(1 - r * r), 2)]; });
  paintTile(ctx, T.AO_SIDE, (u, v) => [0, 0, 0, Math.exp(-u * 5) * (1 - Math.pow(Math.abs(v - 0.5) * 2, 8))]);
  // DIRT: faint mottled grime over a whole wall
  paintTile(ctx, T.DIRT, (u, v) => { const n = fbm(u * 5, v * 5, 61), m = fbm(u * 22, v * 22, 62); return [60, 55, 46, sm(0.45, 0.75, n) * 0.35 * (0.5 + m) * (0.4 + 0.6 * v)]; });
  // SPOTS: lichen / splash dots
  paintTile(ctx, T.SPOTS, (u, v) => { const n = fbm(u * 50, v * 50, 71); return [70, 74, 60, sm(0.68, 0.74, n) * 0.6 * sm(1, 0.6, Math.hypot(u - 0.5, v - 0.5) * 2)]; });
  // CRACK: branching thin cracks drawn as strokes
  const ox = (T.CRACK % N) * TS, oy = Math.floor(T.CRACK / N) * TS;
  ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, TS, TS); ctx.clip();
  const crack = (x, y, a, len, w, depth) => {
    let px = x, py = y;
    for (let s = 0; s < len; s++) {
      a += (lr() - 0.5) * 0.9; const nx = px + Math.cos(a) * 5, ny = py + Math.sin(a) * 5;
      ctx.strokeStyle = 'rgba(28,24,20,0.85)'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(ox + px, oy + py); ctx.lineTo(ox + nx, oy + ny); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,240,0.25)'; ctx.lineWidth = w * 0.6; ctx.beginPath(); ctx.moveTo(ox + px + 1, oy + py + 1); ctx.lineTo(ox + nx + 1, oy + ny + 1); ctx.stroke();
      px = nx; py = ny; w = Math.max(0.6, w * 0.97);
      if (depth < 3 && lr() < 0.08) crack(px, py, a + (lr() < 0.5 ? 0.8 : -0.8), len * 0.5, w * 0.7, depth + 1);
    }
  };
  for (let k = 0; k < 3; k++) crack(TS * (0.3 + 0.4 * lr()), 4, Math.PI / 2 + (lr() - 0.5) * 0.6, 40, 2.2, 0);
  ctx.restore();
  // LEAVES: fallen-leaf litter, small ellipses in autumn colours
  const lx = (T.LEAVES % N) * TS, ly = Math.floor(T.LEAVES / N) * TS;
  ctx.save(); ctx.beginPath(); ctx.rect(lx, ly, TS, TS); ctx.clip();
  for (let k = 0; k < 140; k++) {
    const r = Math.hypot(lr() - 0.5, lr() - 0.5); const x = lx + TS * (0.5 + (lr() - 0.5) * 0.9 * (1 - r * 0.5)), y = ly + TS * (0.5 + (lr() - 0.5) * 0.9);
    const c = lpick(['#9a3b1e', '#b8571f', '#c9862b', '#7d2a17', '#8a6a2c', '#5f4a22']);
    ctx.fillStyle = c; ctx.globalAlpha = 0.95; ctx.save(); ctx.translate(x, y); ctx.rotate(lr() * 6.3);
    if (lr() < 0.5) { ctx.beginPath(); for (let p = 0; p < 10; p++) { const ang = p / 10 * Math.PI * 2, rad = (p % 2 ? 2.2 : 5.5) * lrr(0.8, 1.2); ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); } ctx.fill(); } // momiji star
    else { ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.4, 0, 0, 6.3); ctx.fill(); }
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.restore();
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.generateMipmaps = true;
  return tx;
}

export function makeWearMaterials() {
  const tx = buildAtlas();
  MAT.grime = new THREE.MeshStandardMaterial({ map: tx, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  MAT.shade = new THREE.MeshBasicMaterial({ map: tx, color: 0x000000, opacity: 0.52, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, fog: true });

  MAT.grime.name = 'grime'; MAT.shade.name = 'shade';
}

// ---------- decal placement ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
// quad in the XY plane of M (facing +Z), centred, w x h; uv rect inside the tile (crop 0..1), optional mirror
export function decal(S, key, M, tile, w, h, crop = [0, 0, 1, 1], flip = false) {
  const tu = (tile % N) / N, tv = 1 - (Math.floor(tile / N) + 1) / N, e = 0.5 / (N * TS) * 2;
  let u0 = tu + e + crop[0] * (1 / N - 2 * e), u1 = tu + e + crop[2] * (1 / N - 2 * e);
  const v1 = tv + 1 / N - e - crop[1] * (1 / N - 2 * e), v0 = tv + 1 / N - e - crop[3] * (1 / N - 2 * e);
  if (flip) [u0, u1] = [u1, u0];
  _a.set(-w / 2, -h / 2, 0); _b.set(w / 2, -h / 2, 0); _c.set(w / 2, h / 2, 0); _d.set(-w / 2, h / 2, 0);
  S.g(key).poly(M, [_a, _b, _c, _d], new THREE.Vector3(0, 0, 1), [u0, v0, u1, v0, u1, v1, u0, v1]);
}
// decal lying on the ground, corners given in world/local coordinates (p0..p3 counter-clockwise seen from above)
// pts = [nearA, farA, farB, nearB]: the 'near' edge gets the top of the tile (dark edge of the AO tiles)
export function groundDecal(S, key, pts, tile, crop = [0, 0, 1, 1]) {
  const tu = (tile % N) / N, tv = 1 - (Math.floor(tile / N) + 1) / N, e = 1 / (N * TS);
  const u0 = tu + e + crop[0] * (1 / N - 2 * e), u1 = tu + e + crop[2] * (1 / N - 2 * e);
  const v1 = tv + 1 / N - e - crop[1] * (1 / N - 2 * e), v0 = tv + 1 / N - e - crop[3] * (1 / N - 2 * e);
  S.g(key).poly(new THREE.Matrix4(), pts, new THREE.Vector3(0, 1, 0), [u0, v1, u0, v0, u1, v0, u1, v1]);
}
const rc = () => { const s = rr(0.45, 0.8), x = rr(0, 1 - s); return [x, 0, x + s, 1]; };

// weathering + baked shading for one machiya / modern house, in its facade frame F (x along, y up, z to street)
export function houseWear(S, F, p, st, w, fl, y1, yu, y2, deep, modern, storeys, ground) {
  const age = st.tile === 'tileNew' || st.wood === 'cedarNew' ? rr(0.05, 0.35) : rr(0.35, 1);
  const gmin = Math.min(ground(0), ground(w));
  const W = (x, y, z, rx = 0, ry = 0) => at(F, x, y, z, rx, ry, 0);
  // contact shade on the street along the whole facade (strip 1 m wide, dark at the wall)
  for (let x = 0; x < w - 0.01; x += 1) {
    const x1 = Math.min(w, x + 1), z0 = 0.165, lift = st.setback > 0 ? 0.075 : 0.012;
    const P = (xx, zz) => new THREE.Vector3(xx, ground(xx) + lift, zz).applyMatrix4(F);
    groundDecal(S, 'shade', [P(x, z0), P(x, z0 + 0.9), P(x1, z0 + 0.9), P(x1, z0)], T.AO_EDGE);
  }
  if (modern) {
    // under each balcony slab: shade on the facade; drips and rust streaks from the slab edge
    for (let f = 1; f < storeys; f++) {
      const fy = fl + f * 2.9;
      decal(S, 'shade', W(w / 2, fy - 0.16 - 0.45, 0.004), T.AO_TOP, w, 0.9);
      for (let x = rr(0.2, 0.8); x < w - 0.2; x += rr(0.5, 1.4)) decal(S, 'grime', W(x, fy - 0.16 - 0.7, 0.003), chance(0.3) ? T.RUST : T.DRIP, rr(0.25, 0.6), rr(0.6, 1.6) * (0.4 + age), rc());
    }
    decal(S, 'grime', W(w / 2, (fl + y2) / 2, 0.002), T.DIRT, w, y2 - fl, rc());
    decal(S, 'shade', W(w / 2, y2 - 0.4, 0.004), T.AO_TOP, w, 0.8);
    decal(S, 'grime', W(w / 2, fl + 0.35, 0.004), T.DAMP, w, 0.7, rc());
    return;
  }
  // ---- machiya ----
  const zUp = -0.567, zPl = 0.157;
  if (storeys > 1) {
    const h2 = y2 - yu;
    // main roof eave throws a soft shadow on the upper wall
    decal(S, 'shade', W(w / 2, y2 - 0.7, -0.556), T.AO_TOP, w, 1.4);
    decal(S, 'shade', W(w / 2, y2 - 0.3, -0.555), T.AO_TOP, w, 0.6);
    // water stains running down from under the eave
    for (let x = rr(0.15, 0.5); x < w - 0.2; x += rr(0.35, 1.0)) if (chance(0.35 + age * 0.5)) decal(S, 'grime', W(x, y2 - 0.12 - 0.5 * rr(0.6, 1.4) * (0.5 + age), zUp + 0.0005), T.DRIP, rr(0.3, 0.7), rr(0.6, 1.4) * (0.5 + age), rc(), chance(0.5));
    // overall grime, cracks, peeled plaster
    decal(S, 'grime', W(w / 2, yu + h2 / 2, zUp - 0.0005), T.DIRT, w, h2, rc(), chance(0.5));
    const ncr = Math.floor(age * 3 * rnd() + (age > 0.6 ? 1 : 0));
    for (let k = 0; k < ncr; k++) { const x = chance(0.5) ? rr(0.25, 0.7) : rr(w - 0.7, w - 0.25); decal(S, 'grime', W(x, rr(yu + 0.4, y2 - 0.3), zUp + 0.001), T.CRACK, rr(0.35, 0.6), rr(0.5, 0.9), [0, 0, 1, 1], chance(0.5)); }
    if (age > 0.55 && chance(0.6)) { const x = chance(0.5) ? rr(0.3, 0.8) : rr(w - 0.8, w - 0.3); decal(S, 'grime', W(x, rr(yu + 0.3, yu + 0.9), zUp + 0.0012), T.PEEL, rr(0.25, 0.5), rr(0.2, 0.4)); }
    // under the hisashi: the lower facade is in shade near the top
    decal(S, 'shade', W(w / 2, y1 - 0.65, 0.14), T.AO_TOP, w, 1.3);
    decal(S, 'shade', W(w / 2, y1 - 0.25, 0.141), T.AO_TOP, w, 0.5);
  } else {
    decal(S, 'shade', W(w / 2, y1 - 0.5, 0.14), T.AO_TOP, w, 1.0);
  }
  // plinth: damp band, moss tufts, splash spots
  const ph = fl - gmin + 0.02;
  decal(S, 'grime', W(w / 2, gmin + ph / 2, zPl), T.DAMP, w, ph, rc(), chance(0.5));
  decal(S, 'shade', W(w / 2, gmin + 0.18, zPl + 0.001), T.AO_EDGE, w, 0.36, [0, 0, 1, 1]);
  for (let x = rr(0.1, 0.6); x < w - 0.15; x += rr(0.5, 1.5)) if (chance(0.25 + age * 0.55)) decal(S, 'grime', W(x, ground(x) + 0.1, zPl + 0.0015), T.MOSS, rr(0.25, 0.55), rr(0.18, 0.3), rc());
  if (age > 0.4) decal(S, 'grime', W(w / 2, gmin + 0.25, zPl + 0.002), T.SPOTS, w, 0.4, rc());
}

// ---------- shade blob under a free-standing object (bike, pots, vending machine, pole) ----------
export function blobShade(S, M, sx, sz, strength = 1) {
  const m = M.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.012));
  decal(S, 'shade', m, T.AO_BLOB, sx, sz);
  if (strength > 1) decal(S, 'shade', m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.001)), T.AO_BLOB, sx * 0.6, sz * 0.6);
}

// coarse level: just the two eave shadows and the street contact strip (a handful of quads per house)
export function houseWearCoarse(S, F, st, w, fl, y1, y2, modern, storeys, ground) {
  const W = (x, y, z) => at(F, x, y, z);
  if (!modern) { decal(S, 'shade', W(w / 2, y1 - 0.6, 0.14), T.AO_TOP, w, 1.2); if (storeys > 1) decal(S, 'shade', W(w / 2, y2 - 0.6, -0.5), T.AO_TOP, w, 1.2); }
  const P = (xx, zz) => new THREE.Vector3(xx, ground(xx) + 0.02, zz).applyMatrix4(F);
  groundDecal(S, 'shade', [P(0, 0.17), P(0, 1.1), P(w, 1.1), P(w, 0.17)], T.AO_EDGE);
}
