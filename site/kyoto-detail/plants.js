// step 12: trees, bamboo, willows, grass tufts, ivy. Leaves are photo-textured cards (CC0 leaf photos from
// Poly Haven, cut into maple / bamboo / willow / ivy shapes on a canvas atlas at load), never spheres.
import { THREE, MAT, Sink, Geo, at, rr, rnd, chance, pick, setSeed, clamp } from './core.js';
import { H as H0, CANAL, H3b, TOP, STREETS } from './plan.js';
import { groundDecal, T as WT } from './wear.js';
const H = (x, z) => H0(x, z, true);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const FT = { MAPLE_G: 0, MAPLE_R: 1, MAPLE_Y: 2, BAMBOO: 3, WILLOW: 4, GRASS: 5, IVY: 6, PINE: 7 };
const TW = 512, NX = 4, NY = 2;
const LEAF_RECTS = [[20, 24, 152, 420], [172, 24, 348, 404], [712, 24, 836, 424], [372, 36, 496, 372], [532, 52, 668, 372], [224, 596, 364, 1024], [436, 620, 576, 1024], [20, 648, 188, 1024]];
const TUFTS = [[220, 0, 488, 136], [616, 0, 844, 108], [64, 112, 184, 244], [616, 116, 772, 244], [256, 132, 488, 244]];

function loadImg(src) { return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }

export async function makePlantMaterials() {
  const [leaf, grass] = await Promise.all([loadImg('./plants/leaves.webp'), loadImg('./plants/grass.webp')]);
  let sd = 424242; const lr = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; const lrr = (a, b) => a + (b - a) * lr();
  const cv = document.createElement('canvas'); cv.width = TW * NX; cv.height = TW * NY; const ctx = cv.getContext('2d');
  // one leaf sprite: photo leaf, optionally cut to a maple outline and tinted
  const sprite = (kind, tint, tintA, narrow = 1) => {
    const c = document.createElement('canvas'); c.width = 96; c.height = 96; const x = c.getContext('2d');
    const r = LEAF_RECTS[Math.floor(lr() * LEAF_RECTS.length)];
    x.save();
    if (kind === 'maple') { // 7-lobed palmate leaf
      x.beginPath(); const cx = 48, cy = 54;
      for (let k = 0; k <= 70; k++) { const a = -Math.PI / 2 + (k / 70) * Math.PI * 2; const lobe = Math.abs(Math.cos(a * 3.5 + Math.PI / 2)); const off = Math.abs(((a + Math.PI / 2) % (Math.PI * 2)) - Math.PI); const rad = (12 + 34 * Math.pow(lobe, 0.6)) * (off < 0.45 ? 0.55 : 1); x.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.95); }
      x.closePath(); x.clip();
      if (leaf) x.drawImage(leaf, r[0], r[1], r[2] - r[0], r[3] - r[1], 0, 0, 96, 96); else { x.fillStyle = '#4b6b2a'; x.fillRect(0, 0, 96, 96); }
    } else if (leaf) { const w = 96 * narrow; x.drawImage(leaf, r[0], r[1], r[2] - r[0], r[3] - r[1], 48 - w / 2, 0, w, 96); }
    x.restore();
    if (tint) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = tintA; x.fillStyle = tint; x.fillRect(0, 0, 96, 96); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    return c;
  };
  const tileXY = t => [(t % NX) * TW, Math.floor(t / NX) * TW];
  const clipTile = t => { const [ox, oy] = tileXY(t); ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, TW, TW); ctx.clip(); return [ox, oy]; };
  const stamp = (spr, x, y, s, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(spr, -s / 2, -s * 0.9, s, s); ctx.restore(); };
  const twig = (x0, y0, x1, y1, w, col = '#4a3326') => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + lrr(-20, 20), (y0 + y1) / 2, x1, y1); ctx.stroke(); };
  // maple clusters: twigs fanning from the bottom, leaves at the twig ends
  const mapleTile = (t, tints) => {
    const [ox, oy] = clipTile(t); const sprites = tints.map(([c, a]) => sprite('maple', c, a));
    const ends = [];
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + lrr(-1.2, 1.2), L = lrr(150, 230); const x1 = ox + TW / 2 + Math.cos(a) * L, y1 = oy + TW - 20 + Math.sin(a) * L; twig(ox + TW / 2, oy + TW - 10, x1, y1, 3); ends.push([x1, y1]); for (let j = 0; j < 3; j++) { const b = a + lrr(-0.8, 0.8), l2 = lrr(40, 90); const x2 = x1 + Math.cos(b) * l2, y2 = y1 + Math.sin(b) * l2; twig(x1, y1, x2, y2, 1.5); ends.push([x2, y2]); } }
    for (let k = 0; k < 150; k++) { const e = ends[Math.floor(lr() * ends.length)]; stamp(sprites[Math.floor(lr() * sprites.length)], e[0] + lrr(-40, 40), e[1] + lrr(-40, 40), lrr(52, 78), lrr(-0.9, 0.9) + (lr() < 0.5 ? Math.PI : 0) * 0.15); }
    ctx.restore();
  };
  mapleTile(FT.MAPLE_G, [['#3f6b1f', 0.25], ['#55801f', 0.3], ['#2f5a1a', 0.2], ['#7a9a2a', 0.25]]);
  mapleTile(FT.MAPLE_R, [['#c0301a', 0.62], ['#d4481c', 0.6], ['#a82416', 0.65], ['#e0702a', 0.55], ['#8e2014', 0.6]]);
  mapleTile(FT.MAPLE_Y, [['#d99a26', 0.55], ['#c8b030', 0.45], ['#7a9a2a', 0.3], ['#e07a2a', 0.5]]);
  // bamboo spray: thin twigs with narrow drooping leaves
  { const [ox, oy] = clipTile(FT.BAMBOO); const sprites = [0, 1, 2].map(() => sprite('leaf', '#9ab83a', 0.3, 0.26));
    for (let k = 0; k < 7; k++) { const x0 = ox + lrr(60, TW - 60), y0 = oy + lrr(20, 120), x1 = x0 + lrr(-120, 120), y1 = y0 + lrr(200, 320); twig(x0, y0, x1, y1, 2, '#6f7a3a');
      for (let j = 0; j < 9; j++) { const t = j / 9; const px = x0 + (x1 - x0) * t, py = y0 + (y1 - y0) * t; stamp(sprites[j % 3], px, py, lrr(110, 150), lrr(-0.5, 0.5) + (j % 2 ? 2.4 : -2.4) * 0.5 + Math.PI); } }
    ctx.restore(); }
  // willow: long hanging strands with small narrow leaves
  { const [ox, oy] = clipTile(FT.WILLOW); const sprites = [0, 1].map(() => sprite('leaf', '#a8b84a', 0.35, 0.22));
    for (let k = 0; k < 16; k++) { const x0 = ox + lrr(20, TW - 20); let px = x0, py = oy; const sway = lrr(-30, 30);
      for (let j = 0; j < 22; j++) { const nx = x0 + sway * (j / 22) * (j / 22), ny = oy + j * (TW / 22); twig(px, py, nx, ny, 1.2, '#6e6a3a'); px = nx; py = ny; if (j > 1) stamp(sprites[j % 2], px + lrr(-4, 4), py, lrr(34, 46), (j % 2 ? 0.5 : -0.5) + Math.PI); } }
    ctx.restore(); }
  // grass tufts from the photo
  { const [ox, oy] = clipTile(FT.GRASS);
    if (grass) for (let k = 0; k < 6; k++) { const r = TUFTS[k % TUFTS.length]; const cw = TW / 3, ch = TW / 2; ctx.drawImage(grass, r[0], r[1], r[2] - r[0], r[3] - r[1], ox + (k % 3) * cw, oy + Math.floor(k / 3) * ch, cw, ch); }
    ctx.restore(); }
  // ivy: dense small leaves
  { const [ox, oy] = clipTile(FT.IVY); const sprites = [0, 1, 2].map((k) => sprite('leaf', ['#2e4a1c', '#3d5e22', '#4f6e2a'][k], 0.35, 0.8));
    for (let k = 0; k < 220; k++) { const r = Math.sqrt(lr()) * TW * 0.46, a = lr() * 6.3; stamp(sprites[k % 3], ox + TW / 2 + Math.cos(a) * r, oy + TW / 2 + Math.sin(a) * r + 20, lrr(46, 70), lr() * 6.3); }
    ctx.restore(); }
  // pine: needle tufts
  { const [ox, oy] = clipTile(FT.PINE);
    for (let k = 0; k < 26; k++) { const cx = ox + lrr(70, TW - 70), cy = oy + lrr(90, TW - 60); twig(cx, cy + 40, cx + lrr(-20, 20), cy, 3);
      for (let j = 0; j < 70; j++) { const a = -Math.PI / 2 + lrr(-1.5, 1.5), L = lrr(30, 62); ctx.strokeStyle = ['#2b4a22', '#35562a', '#41632c', '#25401d'][Math.floor(lr() * 4)]; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); ctx.stroke(); } }
    ctx.restore(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  MAT.foliage = new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  MAT.foliage.name = 'foliage';
  MAT.culm = new THREE.MeshStandardMaterial({ color: 0x7d8c45, roughness: 0.55, metalness: 0 });
  MAT.culmDry = new THREE.MeshStandardMaterial({ color: 0xa79a62, roughness: 0.6, metalness: 0 });
}

// ---------- geometry helpers ----------
// a leaf card: centre c, half-extent vectors ax (width) and ay (height), shared normal nrm (pointing out of the crown)
function card(g, c, ax, ay, nrm, tile, crop = [0, 0, 1, 1]) {
  const tu = (tile % NX) / NX, tv = 1 - (Math.floor(tile / NX) + 1) / NY, sw = 1 / NX, sh = 1 / NY;
  const u0 = tu + crop[0] * sw, u1 = tu + crop[2] * sw, v0 = tv + (1 - crop[3]) * sh, v1 = tv + (1 - crop[1]) * sh;
  const o = g.p.length / 3;
  const pts = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]];
  for (const [sx, sy, u, v] of pts) { g.p.push(c.x + ax.x * sx + ay.x * sy, c.y + ax.y * sx + ay.y * sy, c.z + ax.z * sx + ay.z * sy); g.n.push(nrm.x, nrm.y, nrm.z); g.u.push(u, v); }
  g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
const _q = new THREE.Quaternion(), _y = V(0, 1, 0);
function seg(S, key, a, b, r0, r1, sides = 8) {
  const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return;
  _q.setFromUnitVectors(_y, d.clone().normalize());
  const M = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), _q, V(1, 1, 1));
  S.g(key).cyl(M, r0, r1, len, sides);
}
const randUnit = () => { const z = rr(-1, 1), a = rr(0, Math.PI * 2), s = Math.sqrt(1 - z * z); return V(s * Math.cos(a), z, s * Math.sin(a)); };
// a cloud of cards around point p
function leafCloud(S, p, n, rad, size, tile, center, upBias = 0.35, flat = 0) {
  const g = S.g('foliage');
  for (let k = 0; k < n; k++) {
    const c = p.clone().add(randUnit().multiplyScalar(rad * Math.cbrt(rnd())));
    let nr = c.clone().sub(center).normalize().multiplyScalar(1 - upBias).add(V(0, upBias, 0)).normalize();
    const f = randUnit(); if (flat) f.lerp(V(0, 1, 0), flat).normalize();
    const ax = new THREE.Vector3().crossVectors(f, randUnit()).normalize(); const ay = new THREE.Vector3().crossVectors(f, ax).normalize();
    const s = size * rr(0.75, 1.25);
    card(g, c, ax.multiplyScalar(s / 2), ay.multiplyScalar(s / 2), nr, tile);
  }
}

// ---------- species ----------
function maple(S, lv, x, z, o = {}) {
  const y = o.y ?? H(x, z); const base = V(x, y, z);
  const hf = o.fork ?? rr(1.3, 1.8), sc = o.scale ?? 1; const tiles = o.tiles || [FT.MAPLE_G];
  const lean = V(rr(-0.25, 0.25), 1, rr(-0.25, 0.25)).normalize();
  const fork = base.clone().addScaledVector(lean, hf * sc);
  seg(S, 'bark', base, fork, 0.2 * sc, 0.15 * sc, lv ? 12 : 7);
  if (lv) { for (let k = 0; k < 5; k++) { const a = k * 1.3 + rr(0, 0.5); seg(S, 'bark', V(x, y + 0.25, z), V(x + Math.cos(a) * 0.45 * sc, y - 0.05, z + Math.sin(a) * 0.45 * sc), 0.08 * sc, 0.03 * sc, 6); } } // root flare
  const ends = [];
  const branch = (p, dir, len, r, depth) => {
    const end = p.clone().addScaledVector(dir, len); end.y += (depth > 1 ? 0.1 : -0.05) * len;
    seg(S, 'bark', p, end, r, r * 0.7, lv ? Math.max(5, 9 - (3 - depth) * 2) : 5);
    if (depth === 0 || (!lv && depth <= 1)) { ends.push(end); if (lv) ends.push(p.clone().lerp(end, 0.5)); return; }
    const n = depth > 1 ? 3 : 2;
    for (let k = 0; k < n; k++) { const nd = dir.clone().add(randUnit().multiplyScalar(0.75)); nd.y = Math.max(-0.15, nd.y * 0.8 + 0.12); nd.normalize(); branch(end, nd, len * rr(0.62, 0.8), r * 0.62, depth - 1); }
  };
  const nl = o.limbs ?? 4;
  for (let k = 0; k < nl; k++) { const a = k / nl * Math.PI * 2 + rr(-0.3, 0.3), el = rr(0.45, 0.85); branch(fork, V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), rr(1.4, 2.0) * sc, 0.12 * sc, 3); }
  const cen = ends.reduce((s, e) => s.add(e), V(0, 0, 0)).multiplyScalar(1 / ends.length); cen.y -= 0.6 * sc;
  for (const e of ends) leafCloud(S, e, lv ? 12 : 3, (lv ? 0.6 : 0.9) * sc, (lv ? 0.95 : 1.9) * sc, pick(tiles), cen, 0.35, 0.25);
  if (lv && o.litter) for (let k = 0; k < 10; k++) { const a = rr(0, 6.3), r = rr(0, 3.2) * sc, cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r, s = rr(0.6, 1.2), t = rr(0, 6.3); const ly = o.planter && r < 1.8 ? y + 0.045 : H(cx, cz) + 0.014; const P = (u, v) => V(cx + Math.cos(t) * u - Math.sin(t) * v, ly, cz + Math.sin(t) * u + Math.cos(t) * v); groundDecal(S, 'grime', [P(-s, -s), P(-s, s), P(s, s), P(s, -s)], WT.LEAVES); }
}
function pine(S, lv, x, z, o = {}) { // garden pine: leaning, twisting trunk with flat needle pads
  const y = o.y ?? H(x, z), sc = o.scale ?? 1;
  let p = V(x, y, z), dir = V(rr(-0.35, 0.35), 1, rr(-0.35, 0.35)).normalize(), r = 0.18 * sc;
  const pts = [p.clone()];
  for (let k = 0; k < 6; k++) { const q = p.clone().addScaledVector(dir, 0.75 * sc); seg(S, 'bark', p, q, r, r * 0.88, lv ? 10 : 6); p = q; r *= 0.88; dir.add(V(rr(-0.35, 0.35), 0.15, rr(-0.35, 0.35))).normalize(); pts.push(p.clone()); }
  const cen = p.clone(); cen.y -= 1.5 * sc;
  for (let k = 1; k < pts.length; k++) {
    const a = rr(0, 6.3), L = rr(0.8, 1.8) * sc * (1 - k / 9); const e = pts[k].clone().add(V(Math.cos(a) * L, rr(0.1, 0.4), Math.sin(a) * L));
    seg(S, 'bark', pts[k], e, r * 0.8, r * 0.35, lv ? 7 : 5);
    leafCloud(S, e.clone().add(V(0, 0.15, 0)), lv ? 18 : 4, (lv ? 0.65 : 0.9) * sc, (lv ? 0.65 : 1.4) * sc, FT.PINE, cen, 0.7, 0.85);
  }
  leafCloud(S, p.clone().add(V(0, 0.2, 0)), lv ? 22 : 5, 0.8 * sc, (lv ? 0.7 : 1.5) * sc, FT.PINE, cen, 0.7, 0.85);
}
function bambooGrove(S, lv, x0, x1, z0, z1, y, seed) {
  setSeed(seed); const n = Math.round((x1 - x0) * (z1 - z0) * (lv ? 1.1 : 0.35));
  for (let k = 0; k < n; k++) {
    const x = rr(x0, x1), z = rr(z0, z1), h = rr(6, 9.5), r = rr(0.028, 0.05), lean = V(rr(-0.12, 0.12), 1, rr(-0.12, 0.12)).normalize();
    const dry = chance(0.12); const key = dry ? 'culmDry' : 'culm';
    let p = V(x, y, z); const segs = lv ? Math.ceil(h / 0.38) : 3;
    for (let s = 0; s < segs; s++) {
      const t = (s + 1) / segs; const q = V(x, y, z).addScaledVector(lean, h * t); q.x += Math.pow(t, 2) * lean.x * 1.5; q.z += Math.pow(t, 2) * lean.z * 1.5;
      seg(S, key, p, q, r * (1 - t * 0.5), r * (1 - (t + 1 / segs) * 0.5), lv ? 8 : 5);
      if (lv) seg(S, key, q.clone().addScaledVector(lean, -0.012), q.clone().addScaledVector(lean, 0.012), r * 1.18 * (1 - t * 0.5), r * 1.18 * (1 - t * 0.5), 8); // node ring
      if (t > 0.55 && (lv ? s % 2 === 0 : true)) { const cen = q.clone().add(V(0, -1, 0)); leafCloud(S, q, lv ? 3 : 2, lv ? 0.5 : 0.8, lv ? 1.0 : 1.8, FT.BAMBOO, cen, 0.3, 0); }
      p = q;
    }
  }
  if (lv) for (let k = 0; k < (x1 - x0) * (z1 - z0) * 0.25; k++) { const cx = rr(x0, x1), cz = rr(z0, z1), s = rr(0.6, 1.2); const P = (u, v) => V(cx + u, y + 0.012, cz + v); groundDecal(S, 'grime', [P(-s, -s), P(-s, s), P(s, s), P(s, -s)], WT.LEAVES); }
}
function willow(S, lv, x, z, o = {}) {
  const y = o.y ?? H(x, z), sc = o.scale ?? 1; const base = V(x, y, z);
  const top = base.clone().add(V(rr(-0.4, 0.4), 2.4 * sc, rr(-0.4, 0.4)));
  seg(S, 'bark', base, top, 0.24 * sc, 0.17 * sc, lv ? 12 : 7);
  const g = S.g('foliage'); const nl = 6;
  for (let k = 0; k < nl; k++) {
    const a = k / nl * 6.28 + rr(-0.3, 0.3); const e = top.clone().add(V(Math.cos(a) * 2.0 * sc, rr(0.5, 1.0) * sc, Math.sin(a) * 2.0 * sc));
    seg(S, 'bark', top, e, 0.11 * sc, 0.05 * sc, lv ? 7 : 5);
    const ns = lv ? 30 : 6;
    for (let s = 0; s < ns; s++) { // hanging strands from the limb, curtain-like
      const t = rr(0.15, 1.1); const hp = top.clone().lerp(e, t).add(V(rr(-0.6, 0.6), 0.35 + rr(0, 0.5) * (1 - t), rr(-0.6, 0.6)).multiplyScalar(sc));
      const len = rr(1.8, 3.2) * sc * (lv ? 1 : 1.2); const yaw = rr(0, 6.3); const ax = V(Math.cos(yaw), 0, Math.sin(yaw)).multiplyScalar((lv ? 0.35 : 0.8) * sc), ay = V(0, len / 2, 0);
      const c = hp.clone().add(V(0, -len / 2, 0)); const nr = c.clone().sub(top).setY(0.4).normalize();
      card(g, c, ax, ay, nr, FT.WILLOW, [0, 0, 1, clamp(len / 3.2, 0.5, 1)]);
    }
  }
  leafCloud(S, top.clone().add(V(0, 0.9 * sc, 0)), lv ? 26 : 6, 1.2 * sc, (lv ? 1.0 : 2.0) * sc, FT.WILLOW, top, 0.4, 0);
}
// grass tuft: 2-3 crossed vertical cards
export function grassTuft(S, x, y, z, s = 0.25) {
  const g = S.g('foliage'); const k = Math.floor(rnd() * 6); const crop = [(k % 3) / 3, Math.floor(k / 3) / 2, (k % 3 + 1) / 3, (Math.floor(k / 3) + 1) / 2];
  const n = chance(0.5) ? 2 : 3, yaw0 = rr(0, 3.14);
  for (let j = 0; j < n; j++) { const a = yaw0 + j * Math.PI / n; const ax = V(Math.cos(a) * s * 0.6, 0, Math.sin(a) * s * 0.6); card(g, V(x, y + s * 0.42, z), ax, V(0, s * 0.45, 0), V(0, 1, 0), FT.GRASS, crop); }
}
// ivy patch on a wall: M = wall frame (facing +z), w x h patch
export function ivyPatch(S, M, w, h, dens = 1) {
  const g = S.g('foliage'); const nrm = V(0, 0, 1).transformDirection(M);
  const n = Math.round(w * h * 14 * dens);
  for (let k = 0; k < n; k++) {
    const lx = rr(-w / 2, w / 2), ly = rr(-h / 2, h / 2) * (1 - Math.pow(Math.abs(lx) / (w / 2), 3) * 0.5);
    const c = V(lx, ly, rr(0.02, 0.1)).applyMatrix4(M); const s = rr(0.3, 0.5); const a = rr(0, 6.3), tilt = rr(-0.5, 0.5);
    const ax = V(Math.cos(a), Math.sin(a), tilt).transformDirection(M).multiplyScalar(s / 2), ay = V(-Math.sin(a), Math.cos(a), -tilt * 0.5).transformDirection(M).multiplyScalar(s / 2);
    card(g, c, ax, ay, nrm, FT.IVY);
  }
}
// small cluster of leaf cards for potted plants and shrubs
export function shrubCards(S, M, rad, size, tile, n) {
  const g = S.g('foliage'); const cen = V(0, 0, 0).applyMatrix4(M);
  for (let k = 0; k < n; k++) {
    const c = randUnit().multiplyScalar(rad * Math.cbrt(rnd())); c.y = Math.abs(c.y) * 0.8; c.applyMatrix4(M);
    const nr = c.clone().sub(cen).normalize().add(V(0, 0.5, 0)).normalize();
    const f = randUnit(); const ax = new THREE.Vector3().crossVectors(f, randUnit()).normalize(), ay = new THREE.Vector3().crossVectors(f, ax).normalize(); const s = size * rr(0.8, 1.2);
    card(g, c, ax.multiplyScalar(s / 2), ay.multiplyScalar(s / 2), nr, tile);
  }
}

// ---------- placement: each tree / grove is its own chunk (coarse + fine) ----------
export function plantChunks() {
  const ch = [];
  const add = (id, cx, cy, cz, r, fn, seed) => ch.push({ id, kind: 'plant', center: V(cx, cy, cz), radius: r, build: lv => { const S = new Sink(); setSeed(seed); fn(S, lv); return S; } });
  // plaza: big red maple in the ring planter, two smaller ones by the benches
  add('maple-plaza', 11, 3.5, 24, 5, (S, lv) => maple(S, lv, 11, 24, { y: 0.32, scale: 1.25, tiles: [FT.MAPLE_R, FT.MAPLE_R, FT.MAPLE_Y], litter: true, planter: true }), 81000);
  add('maple-plaza2', 8.5, 2.5, 31.8, 3.5, (S, lv) => maple(S, lv, 8.5, 31.8, { scale: 0.75, tiles: [FT.MAPLE_G, FT.MAPLE_Y], limbs: 3, litter: true }), 81100);
  add('maple-plaza3', 17.5, 2.5, 31.5, 3.5, (S, lv) => maple(S, lv, 17.5, 31.5, { scale: 0.7, tiles: [FT.MAPLE_G, FT.MAPLE_G, FT.MAPLE_R], limbs: 3 }), 81200);
  // shrine: maple and pine inside the fence, bamboo behind the hall
  const sh = STREETS.find(s => s.id === 'SH'); const ys = sh.h();
  add('shrine-maple', -42.6, ys + 3, -9.0, 4, (S, lv) => maple(S, lv, -42.6, -9.0, { y: ys, scale: 0.9, tiles: [FT.MAPLE_G, FT.MAPLE_Y, FT.MAPLE_R], litter: true }), 81300);
  add('shrine-pine', -42.4, ys + 3, -0.9, 4, (S, lv) => pine(S, lv, -42.4, -0.9, { y: ys, scale: 0.9 }), 81400);
  add('shrine-bamboo', -48.3, ys + 4, -5, 6, (S, lv) => bambooGrove(S, lv, -48.9, -47.9, -10.6, 0.6, ys, 81500), 81500);
  // bamboo groves either side of the stone steps
  add('bamboo-w', 40, H3b + 4, -117, 8, (S, lv) => bambooGrove(S, lv, 36.5, 44.0, -123.5, -110.5, H3b, 81600), 81600);
  add('bamboo-e', 56, H3b + 4, -117, 8, (S, lv) => bambooGrove(S, lv, 52.0, 59.5, -123.5, -110.5, H3b, 81700), 81700);
  // willows along the canal banks
  for (const [k, [x, side]] of [[-9, 0], [-23, 1], [8.5, 1], [22, 0], [-40, 0], [-52, 1], [-37, 1], [-12, 1], [27, 1], [39, 1], [52, 1], [64, 1], [-55, 0], [35, 0], [55, 0]].entries()) {
    const z = side ? CANAL.z1 + 0.9 : CANAL.z0 - 0.9; const y = H(x, side ? CANAL.z1 + 1.5 : CANAL.z0 - 1.5);
    add('willow' + k, x, y + 3, z, 5, (S, lv) => willow(S, lv, x, z, { y, scale: rr(0.9, 1.1) }), 81800 + k * 37);
  }
  // market plaza corners, park, along the south street
  add('maple-mk1', 4.5, 2.5, 64, 3.5, (S, lv) => maple(S, lv, 4.5, 64, { scale: 0.85, tiles: [FT.MAPLE_G, FT.MAPLE_Y], litter: true }), 82000);
  add('maple-mk3', 15.5, 4, 55.2, 6, (S, lv) => maple(S, lv, 15.5, 55.2, { scale: 1.35, tiles: [FT.MAPLE_Y, FT.MAPLE_Y, FT.MAPLE_R], litter: true, planter: true }), 82150); // the market's big tree, the plaza's centrepiece
  add('maple-mk2', 30.5, 2.5, 47.5, 3.5, (S, lv) => maple(S, lv, 30.5, 47.5, { scale: 0.8, tiles: [FT.MAPLE_R, FT.MAPLE_Y], litter: true }), 82100);
  const pk = STREETS.find(s => s.id === 'PL3');
  add('park-maple1', -31, 4, -76, 4, (S, lv) => maple(S, lv, -31, -76, { y: pk.h(-31, -76), scale: 1.05, tiles: [FT.MAPLE_R, FT.MAPLE_R, FT.MAPLE_Y], litter: true }), 82200);
  add('park-maple2', -15, 4, -79, 4, (S, lv) => maple(S, lv, -15, -79, { y: pk.h(-15, -79), scale: 0.9, tiles: [FT.MAPLE_G, FT.MAPLE_Y], litter: true }), 82300);
  add('park-pine', -19, 4, -67.5, 4, (S, lv) => pine(S, lv, -19, -67.5, { y: pk.h(-19, -67.5), scale: 1.0 }), 82400);
  add('park-willow', -27, 4, -67.3, 5, (S, lv) => willow(S, lv, -27, -67.3, { y: pk.h(-27, -67.3), scale: 0.95 }), 82500);
  add('park-bamboo', -14, 4, -83, 5, (S, lv) => bambooGrove(S, lv, -19, -12.5, -83.7, -81.5, pk.h(-15, -82.5), 82600), 82600);
  // west district: willows on the river bed, maples on the west bank, pines and maples at the temple, bamboo behind it
  for (let k = 0, z = -104; z < 56; z += 13, k++) { if (z > -52 && z < -38) continue; const x = -103.75, y = H(x, z); add('rwillow' + k, x, y + 3, z, 5, (S, lv) => willow(S, lv, x, z, { y, scale: rr(0.95, 1.15) }), 83000 + k * 41); }
  for (let k = 0, z = -76; z < 36; z += 11, k++) { if (z > -52 && z < -38) continue; const x = -137.5, y = 0.4 + (k % 2) * 0.2; add('wbmaple' + k, x, y + 3, z, 4, (S, lv) => maple(S, lv, x, z, { y, scale: rr(0.8, 1.0), tiles: [FT.MAPLE_G, FT.MAPLE_R, FT.MAPLE_Y], litter: true }), 83500 + k * 43); }
  for (const [k, [x, z, kind]] of [[-197, -60, 'pine'], [-224, -62, 'maple'], [-224, -91, 'maple'], [-196, -97, 'pine'], [-213, -95, 'maple'], [-206, -60, 'maple']].entries()) add('tmtree' + k, x, 12, z, 5, (S, lv) => kind === 'pine' ? pine(S, lv, x, z, { y: 9, scale: 1.1 }) : maple(S, lv, x, z, { y: 9, scale: 1.1, tiles: [FT.MAPLE_R, FT.MAPLE_R, FT.MAPLE_Y], litter: true }), 84000 + k * 47);
  add('tm-bamboo', -230, 13, -76, 12, (S, lv) => bambooGrove(S, lv, -234, -229, -100, -52, 9, 84500), 84500);
  return ch;
}
export const PLANT_RESERVED = [{ x0: 35.5, x1: 61, z0: -125, z1: -109 }];
