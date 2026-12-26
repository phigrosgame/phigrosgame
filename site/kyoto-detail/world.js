// world: paving, canal + bridge, shrine, plaza, steps, pagoda, ground, background town
import { THREE, MAT, Sink, Geo, regInst, at, frameOf, rnd, rr, pick, chance, clamp, lerp, setSeed, UP } from './core.js';
import { STREETS, H as H0, CANAL, TOP, H3b, inRect } from './plan.js';
const H = (x, z) => H0(x, z, true);
import { raisedLetters, carvedBoard } from './signs.js';
import { POLES, buildPole, vending, manhole, postBox } from './clutter.js';
import { lanternFine } from './detail.js';
import { decal, groundDecal, T as WT } from './wear.js';
import { grassTuft, ivyPatch, PLANT_RESERVED } from './plants.js';

export function initWorldParts() {
  regInst('paver', wornPaver(), MAT.slab);
  const g2 = new Geo(); g2.cbox(new THREE.Matrix4(), 1, 1, 1, 0.1); regInst('block', g2.geometry(), MAT.stone);
  MAT.bgFacade = bgFacadeMat();
}
// painted facades for the background houses (instead of plain plaster boxes): a 24 m strip of town fronts — lattice
// and sliding doors below, a tiled eave, plaster with slatted or lattice windows above, downpipes between houses.
// Sampled by world position along the wall, so neighbouring houses show different fronts.
function bgFacadeMat() {
  const PX = 85, W = 24 * PX, Hh = 8 * PX, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  let sd = 5150; const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const Y = m => Hh - m * PX; // canvas y for a height in metres
  const plaster = ['#d8d0c0', '#e2dccf', '#cfc4ae', '#c9c1b4', '#d9c9a8'], woods = ['#4a3426', '#5b4030', '#3a2a20', '#6a4c34'];
  let x = 0;
  while (x < W) {
    const w = Math.min(W - x, Math.round((5 + r() * 4) * PX)), pl = plaster[Math.floor(r() * plaster.length)], wd = woods[Math.floor(r() * woods.length)], kind = r();
    g.fillStyle = pl; g.fillRect(x, 0, w, Hh);
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`; g.fillRect(x + r() * w, r() * Hh, 2 + r() * 6, 2 + r() * 6); }
    // ground floor (0.3 to 3.0 m above the box bottom)
    if (kind < 0.6) { g.fillStyle = wd; g.fillRect(x, Y(3.0), w, 2.7 * PX); g.fillStyle = 'rgba(0,0,0,0.35)'; for (let lx = x + 4; lx < x + w; lx += 9) g.fillRect(lx, Y(2.9), 3, 2.5 * PX); g.fillStyle = 'rgba(255,240,210,0.12)'; for (let b = x; b < x + w; b += 1.75 * PX) g.fillRect(b, Y(3.0), 4, 2.7 * PX); }
    else if (kind < 0.85) { g.fillStyle = '#2a2e33'; g.fillRect(x + 0.3 * PX, Y(2.8), w - 0.6 * PX, 2.4 * PX); g.fillStyle = '#8a959c'; for (let b = x + 0.3 * PX; b < x + w - 0.3 * PX; b += 0.9 * PX) g.fillRect(b, Y(2.8), 5, 2.4 * PX); g.fillStyle = '#5a4030'; g.fillRect(x, Y(0.6), w, 0.3 * PX); }
    else { g.fillStyle = '#8f9497'; g.fillRect(x + 0.3 * PX, Y(2.9), w - 0.6 * PX, 2.5 * PX); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = Y(2.9); yy < Y(0.4); yy += 7) g.fillRect(x + 0.3 * PX, yy, w - 0.6 * PX, 2); }
    // eave line with its shadow
    g.fillStyle = '#3c4146'; g.fillRect(x, Y(3.35), w, 0.32 * PX); g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, Y(3.03), w, 0.25 * PX);
    for (let t = x; t < x + w; t += 14) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(t, Y(3.35), 6, 0.32 * PX); }
    // upper floor windows
    const up = r(); const nwin = Math.max(1, Math.floor(w / (2.2 * PX)));
    for (let k = 0; k < nwin; k++) { const cx = x + (k + 0.5) * w / nwin, ww = 1.3 * PX, wh = up < 0.5 ? 0.7 * PX : 1.1 * PX, wy = Y(up < 0.5 ? 4.6 : 5.0);
      g.fillStyle = up < 0.5 ? '#3a2e26' : '#2a3036'; g.fillRect(cx - ww / 2, wy, ww, wh);
      if (up < 0.5) { g.fillStyle = pl; for (let s2 = cx - ww / 2 + 6; s2 < cx + ww / 2 - 4; s2 += 12) g.fillRect(s2, wy, 6, wh); } // 虫籠窓 slats
      else { g.fillStyle = '#6a4c34'; for (let s2 = cx - ww / 2; s2 <= cx + ww / 2; s2 += ww / 4) g.fillRect(s2, wy, 4, wh); g.fillRect(cx - ww / 2, wy + wh / 2, ww, 4); g.fillStyle = 'rgba(200,220,235,0.25)'; g.fillRect(cx - ww / 2 + 4, wy + 4, ww - 8, wh / 2 - 8); }
      if (r() < 0.3) { g.fillStyle = '#e8e8e4'; g.fillRect(cx + ww / 2 + 8, wy + wh - 30, 44, 32); g.fillStyle = '#888'; for (let k2 = 0; k2 < 5; k2++) g.fillRect(cx + ww / 2 + 12, wy + wh - 26 + k2 * 6, 36, 2); } // air-con unit
    }
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, Y(7.9), w, 0.2 * PX); // roof shadow line
    g.fillStyle = '#5a5f63'; g.fillRect(x + w - 8, Y(6.5), 6, 6.2 * PX); // downpipe
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, Y(0.6), w, 0.3 * PX); // splash dirt at the foot
    x += w;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
  vec4 sampledDiffuseColor = texture2D( map, vec2( ( abs( vBkN.x ) > 0.5 ? vBkP.z : vBkP.x ) / 24.0 + floor( ( vBkP.x + vBkP.z ) / 60.0 ) * 0.37, clamp( vMapUv.y / 8.0, 0.0, 1.0 ) ) );
  diffuseColor *= sampledDiffuseColor;`); };
  m.customProgramCacheKey = () => 'bgfac';
  return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function wornPaver() { // 石畳: rounded, worn-down edges and a slightly dished top (shared by every paver; each is scaled and turned differently)
  const g = new THREE.BoxGeometry(1, 1, 1, 10, 1, 10); const pa = g.attributes.position;
  const hash = (x, z) => { const s2 = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s2 - Math.floor(s2); };
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i); if (y < 0) continue;
    const d = Math.min(0.5 - Math.abs(x), 0.5 - Math.abs(z)), e = Math.max(0, 1 - d / 0.16);
    const drop = 0.09 * e * e + (d > 0.02 ? hash(x, z) * 0.012 : 0) + 0.01 * (1 - Math.min(1, (x * x + z * z) * 4)); // edge wear + chips + dished middle
    pa.setY(i, 0.5 - drop); const pull = 1 - 0.05 * e * e; pa.setX(i, x * pull); pa.setZ(i, z * pull); }
  g.computeVertexNormals(); return g;
}
function slopeAt(x, z, ax) { const e = 0.25; return ax === 'z' ? Math.atan2(H(x, z - e) - H(x, z + e), 2 * e) : Math.atan2(H(x + e, z) - H(x - e, z), 2 * e); }

// ---------- paving chunks ----------
export function pavingChunks() {
  const chunks = [];
  for (const s of STREETS) {
    if (s.shrine || s.top || s.park || s.custom || s.stairs || s.riverbed || s.poly) continue;
    const ax = s.plaza ? 'z' : (s.x1 - s.x0 > s.z1 - s.z0 ? 'x' : 'z');
    const L0 = ax === 'x' ? s.x0 : s.z0, L1 = ax === 'x' ? s.x1 : s.z1;
    const step = 18;
    for (let a = L0; a < L1 - 0.01; a += step) {
      const b = Math.min(L1, a + step);
      const r = ax === 'x' ? { x0: a, x1: b, z0: s.z0, z1: s.z1 } : { x0: s.x0, x1: s.x1, z0: a, z1: b };
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      const ch = { id: `pave-${s.id}-${a.toFixed(0)}`, center: V(cx, H(cx, cz) + 3, cz), radius: Math.hypot(r.x1 - r.x0, r.z1 - r.z0) / 2 + 3, poles: [] };
      ch.build = lv => { const S = pave(s, r, ax, lv); for (const pl of ch.poles) buildPole(S, pl, H, lv); return S; };
      ch.rect = r; chunks.push(ch);
    }
  }
  for (const pl of POLES) { const ch = chunks.find(c => pl.x >= c.rect.x0 && pl.x <= c.rect.x1 && pl.z >= c.rect.z0 && pl.z <= c.rect.z1); if (ch) ch.poles.push(pl); }
  return chunks;
}
function pave(s, r, ax, lv) {
  const S = new Sink(); setSeed(Math.floor(r.x0 * 13 + r.z0 * 7) + 50000);
  const cross0 = ax === 'x' ? r.z0 : r.x0, cross1 = ax === 'x' ? r.z1 : r.x1;
  const L0 = ax === 'x' ? r.x0 : r.z0, L1 = ax === 'x' ? r.x1 : r.z1;
  const P = (along, cross) => ax === 'x' ? [along, cross] : [cross, along];
  if (lv === 0) {
    // coarse: a strip that follows the height in 1 m steps
    const g = S.g('stone');
    for (let a = L0; a < L1; a += 1) { const b = Math.min(L1, a + 1); const [x, z] = P((a + b) / 2, (cross0 + cross1) / 2); const y = H(x, z); const sl = slopeAt(x, z, ax); const M = at(new THREE.Matrix4(), x, y - 0.06, z, ax === 'z' ? sl : 0, 0, ax === 'x' ? sl : 0); g.box(M, ax === 'x' ? b - a + 0.02 : cross1 - cross0, 0.12, ax === 'x' ? cross1 - cross0 : b - a + 0.02); }
    return S;
  }
  const gutter = s.plaza ? 0 : (s.w > 3 ? 0.42 : 0.3);
  const c0 = cross0 + gutter, c1 = cross1 - gutter;
  const plaza = !!s.plaza;
  for (let a = L0; a < L1 - 0.05;) {
    const dep = plaza ? 0.6 : rr(0.3, 0.44); const b = Math.min(L1, a + dep);
    let c = c0 + (plaza ? 0 : rr(0, 0.3)) * 0; let first = true;
    while (c < c1 - 0.05) {
      let len = plaza ? 0.6 : rr(0.42, 0.92); if (first && !plaza) { len = rr(0.2, 0.9); first = false; }
      const e = Math.min(c1, c + len);
      const [x, z] = P((a + b) / 2, (c + e) / 2);
      const y = H(x, z); const sl = slopeAt(x, z, ax);
      const lx = ax === 'x' ? b - a - 0.012 : e - c - 0.012, lz = ax === 'x' ? e - c - 0.012 : b - a - 0.012;
      const th = 0.16;
      const M = at(new THREE.Matrix4(), x, y - th / 2 + rr(-0.006, 0.006), z, (ax === 'z' ? sl : 0) + rr(-0.006, 0.006), rr(-0.008, 0.008), (ax === 'x' ? sl : 0) + rr(-0.006, 0.006)).multiply(new THREE.Matrix4().makeScale(lx, th, lz));
      const k = rr(0.78, 1.05); const tint = plaza ? new THREE.Color(k * 0.95, k * 0.93, k * 0.88) : new THREE.Color(k, k * 0.985, k * 0.96);
      S.i('paver', M, tint.getHex());
      c = e;
    }
    a = b;
  }
  if (!plaza) for (let a = L0 + 5; a < L1 - 1; a += 11) { const [x, z] = P(a, (cross0 + cross1) / 2 + (s.w > 3 ? 0.6 : 0)); manhole(S, at(new THREE.Matrix4(), x, H(x, z) + 0.002, z)); }
  if (gutter) { // 側溝: stone curbs, channel, iron grates every few meters
    for (const side of [0, 1]) {
      const cc = side ? cross1 - gutter / 2 : cross0 + gutter / 2;
      for (let a = L0; a < L1 - 0.05; a += 0.6) {
        const b = Math.min(L1, a + 0.6); const [x, z] = P((a + b) / 2, cc); const y = H(x, z); const sl = slopeAt(x, z, ax);
        const R = (rx, rz) => at(new THREE.Matrix4(), x, y, z, ax === 'z' ? sl : 0, 0, ax === 'x' ? sl : 0);
        const lx = ax === 'x' ? b - a - 0.01 : gutter * 0.95, lz = ax === 'x' ? gutter * 0.95 : b - a - 0.01;
        const grate = Math.floor(a * 1.7 + side * 3) % 7 === 0;
        if (grate) {
          S.g('blackMetal').box(at(R(), 0, -0.02, 0), lx, 0.03, lz);
          for (let k = -4; k <= 4; k++) S.g('blackMetal').box(at(R(), ax === 'x' ? k * lx / 9 : 0, -0.005, ax === 'z' ? k * lz / 9 : 0), ax === 'x' ? 0.012 : lx, 0.03, ax === 'z' ? 0.012 : lz);
        } else S.g('curb').cbox(at(R(), 0, -0.05, 0), lx, 0.1, lz, 0.015);
      }
    }
  }
  // weeds in the joints: along the wall line, along the gutter edge, a few in the middle; dark stains
  for (let a = L0 + rr(0, 1); a < L1 - 0.2; a += rr(0.5, 2.2)) {
    const where = rnd(); const cr = where < 0.4 ? (chance(0.5) ? cross0 + 0.04 : cross1 - 0.04) : where < 0.8 ? (chance(0.5) ? c0 : c1) : rr(c0 + 0.3, c1 - 0.3);
    const [x, z] = P(a, cr); grassTuft(S, x, H(x, z) - 0.005, z, where < 0.8 ? rr(0.16, 0.34) : rr(0.07, 0.14));
  }
  for (let k = 0; k < (L1 - L0) * 0.25; k++) { const a = rr(L0, L1), cr = rr(c0, c1), [x, z] = P(a, cr), s2 = rr(0.3, 0.8), t = rr(0, 6.3), y = H(x, z) + 0.008; const Q = (u, v) => new THREE.Vector3(x + Math.cos(t) * u - Math.sin(t) * v, y, z + Math.sin(t) * u + Math.cos(t) * v); groundDecal(S, 'grime', [Q(-s2, -s2), Q(-s2, s2), Q(s2, s2), Q(s2, -s2)], WT.STAIN); }
  return S;
}

// ---------- canal + bridge ----------
export function canalChunks() {
  const chunks = []; const { z0, z1, x0, x1 } = CANAL;
  for (let a = x0; a < x1; a += 24) {
    const b = Math.min(x1, a + 24);
    chunks.push({ id: 'canal' + a, center: V((a + b) / 2, 0, (z0 + z1) / 2), radius: (b - a) / 2 + 3, build: lv => canal(a, b, lv) });
  }
  chunks.push({ id: 'bridge', center: V(0, 0.5, 12), radius: 6, build: lv => bridge(lv) });
  return chunks;
}
function bank(x, side) { return side ? H(x, CANAL.z1 + 1.5) : H(x, CANAL.z0 - 1.5); }
function canal(a, b, lv) {
  const S = new Sink(); setSeed(Math.floor(a) + 70000); const { z0, z1, water, bed } = CANAL;
  const skip = x => x > -2.6 && x < 2.6; // bridge
  for (const side of [0, 1]) {
    const z = side ? z1 : z0, out = side ? 1 : -1;
    for (let x = a; x < b; x += 2) {
      const e = Math.min(b, x + 2); const top = bank((x + e) / 2, side);
      S.g('canal').box(at(new THREE.Matrix4(), (x + e) / 2, (top + bed) / 2, z + out * 0.3), e - x + 0.01, top - bed, 0.6);
      if (lv && !skip((x + e) / 2)) for (let k = x; k < e - 0.01; k += 0.5) S.g('curb').cbox(at(new THREE.Matrix4(), k + 0.25, top + 0.06, z + out * 0.28, 0, rr(-0.01, 0.01), 0), 0.49, 0.14, 0.62, 0.02);
      if (lv && chance(0.25)) S.g('concrete').cyl(at(new THREE.Matrix4(), (x + e) / 2, water + 0.6, z - out * 0.02, Math.PI / 2, 0, 0), 0.09, 0.09, 0.2, 12); // drain pipes
      if (lv) { // algae line at the water, stains running down from the coping, moss
        const Mw = at(new THREE.Matrix4(), (x + e) / 2, 0, z - out * 0.004, 0, side ? Math.PI : 0, 0);
        decal(S, 'grime', at(Mw, 0, water + 0.3, 0), WT.WATER, e - x + 0.02, 0.9, [rr(0, 0.4), 0, rr(0.6, 1), 1], chance(0.5));
        for (let k = x + rr(0, 0.6); k < e - 0.2; k += rr(0.4, 1.0)) decal(S, 'grime', at(Mw, k - (x + e) / 2, top - 0.5, 0.0005), WT.DRIP, rr(0.3, 0.6), rr(0.6, 1.0), [rr(0, 0.4), 0, rr(0.6, 1), 1]);
        if (chance(0.6)) decal(S, 'grime', at(Mw, rr(-0.7, 0.7), rr(water + 0.5, top - 0.3), 0.001), WT.MOSS, rr(0.4, 0.8), rr(0.3, 0.5));
        decal(S, 'shade', at(Mw, 0, top - 0.25, 0.0012), WT.AO_TOP, e - x + 0.02, 0.5);
      }
    }
    // bank walkway strip (grass/gravel) behind the coping
    for (let x = a; x < b; x += 3) { const e = Math.min(b, x + 3); const top = bank((x + e) / 2, side); if (!skip((x + e) / 2)) { S.g('gravel').box(at(new THREE.Matrix4(), (x + e) / 2, top - 0.02, z + out * 1.2), e - x, 0.04, 1.2); if (lv) for (let k = 0; k < 7; k++) { const gx = rr(x, e), gz = z + out * rr(0.65, 1.8); grassTuft(S, gx, top, gz, rr(0.2, 0.45)); } } }
    if (lv) for (let x = a + 1; x < b - 1; x += 2) if (!skip(x) && chance(0.18)) { const top = bank(x, side); ivyPatch(S, at(new THREE.Matrix4(), x, top - 0.55, z - out * 0.0, 0, side ? Math.PI : 0, 0), rr(0.8, 1.8), rr(0.7, 1.1), 0.9); }
  }
  S.g('gravel').box(at(new THREE.Matrix4(), (a + b) / 2, bed - 0.05, (z0 + z1) / 2), b - a, 0.1, z1 - z0);
  const wg = new THREE.PlaneGeometry(b - a, z1 - z0, Math.max(2, Math.floor((b - a) / 2)), 4); wg.rotateX(-Math.PI / 2);
  const pa = wg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, Math.sin(pa.getX(i) * 1.7) * 0.012 + Math.cos(pa.getZ(i) * 3.1) * 0.01);
  wg.computeVertexNormals();
  const wm = new THREE.Mesh(wg, MAT.water); wm.position.set((a + b) / 2, water, (z0 + z1) / 2); S.obj(wm);
  if (lv) for (let k = 0; k < 6; k++) S.g('canal').cbox(at(new THREE.Matrix4(), rr(a, b), water - 0.05, rr(z0 + 0.3, z1 - 0.3), rr(0, 1), rr(0, 6), rr(0, 1)), rr(0.2, 0.5), rr(0.2, 0.35), rr(0.2, 0.5), 0.06); // stones
  return S;
}
function bridge(lv) {
  const S = new Sink(); setSeed(71000); const { z0, z1, water, bed } = CANAL;
  // stone arch vault under the deck
  const span = z1 - z0 + 0.4;
  const sh = new THREE.Shape(); sh.moveTo(-span / 2 - 0.6, bed); sh.lineTo(-span / 2 - 0.6, 0.15); sh.lineTo(span / 2 + 0.6, 0.15); sh.lineTo(span / 2 + 0.6, bed); sh.lineTo(span / 2, bed);
  for (let k = 0; k <= 16; k++) { const t = Math.PI * k / 16; sh.lineTo(span / 2 * Math.cos(t), water + 0.2 + 1.15 * Math.sin(t)); }
  sh.lineTo(-span / 2, bed); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 5.2, bevelEnabled: false, curveSegments: 4 });
  S.g('stone').add(at(new THREE.Matrix4(), -2.6, 0, (z0 + z1) / 2, 0, Math.PI / 2, 0), g); g.dispose();
  if (!lv) return S;
  // voussoir stones on both faces of the arch ring
  for (const sx of [-2.62, 2.62]) for (let k = 0; k < 15; k++) {
    const t = Math.PI * (k + 0.5) / 15; const cz = (z0 + z1) / 2 + span / 2 * Math.cos(t) * 1.06, cy = water + 0.2 + 1.15 * Math.sin(t) * 1.06 + 0.12;
    S.g('stone').cbox(at(new THREE.Matrix4(), sx, cy, cz, -(t - Math.PI / 2), 0, 0), 0.08, 0.36, 0.22, 0.02);
  }
  // parapets: granite posts with ball tops, rails following the deck
  for (const sx of [-2.35, 2.35]) {
    let prev = null;
    for (let z = 8.4; z <= 15.6; z += 1.2) {
      const y = H(0, z);
      S.g('curb').cbox(at(new THREE.Matrix4(), sx, y + 0.45, z), 0.2, 0.9, 0.2, 0.02);
      S.g('curb').cyl(at(new THREE.Matrix4(), sx, y + 0.95, z), 0.07, 0.11, 0.1, 12);
      const sp = new THREE.SphereGeometry(0.085, 14, 10); S.g('curb').add(at(new THREE.Matrix4(), sx, y + 1.07, z), sp); sp.dispose();
      if (prev) { const mz = (prev[0] + z) / 2, my = (prev[1] + y) / 2, d = Math.hypot(z - prev[0], y - prev[1]), a = Math.atan2(prev[1] - y, z - prev[0]); for (const hh of [0.75, 0.25]) S.g('curb').cbox(at(new THREE.Matrix4(), sx, my + hh, mz, a, 0, 0), 0.12, 0.12, d - 0.18, 0.02); S.g('curb').cbox(at(new THREE.Matrix4(), sx, my + 0.08, mz, a, 0, 0), 0.24, 0.16, d, 0.02); }
      prev = [z, y];
    }
  }
  // name plate carved into the end post
  carvedBoard(S, at(new THREE.Matrix4(), -2.35 + 0.11, H(0, 15.6) + 0.5, 15.6, 0, Math.PI / 2, 0), '花見', { size: 0.11, vertical: true, wood: 'curb', ink: 'blackLacquer', frame: null });
  return S;
}

// ---------- plaza extras, shrine, steps + pagoda ----------
export function specialChunks() {
  return [
    { id: 'plaza', center: V(11, 0, 24), radius: 13, build: lv => plaza(lv) },
    { id: 'shrine', center: V(-43, 1.5, -5), radius: 10, build: lv => shrine(lv) },
    { id: 'steps', center: V(48, 7.5, -117), radius: 12, build: lv => steps(lv) },
    { id: 'pagoda', center: V(48, 25, -138), radius: 22, build: lv => pagodaChunk(lv) },
    { id: 'market', center: V(17, 1.5, 56), radius: 15, build: lv => market(lv) },
    { id: 'park', center: V(-23.5, 3, -72), radius: 14, build: lv => park(lv) },
    { id: 'promenade-w', center: V(-31, 1, 17.3), radius: 30, build: lv => promenade(lv, -60, -2.5) },
    { id: 'promenade-e', center: V(45, 1, 17.3), radius: 26, build: lv => promenade(lv, 20, 70) },
  ];
}
// market plaza: two rows of stalls with cloth awnings and produce, benches, a few planters
const AWN = ['awnR', 'awnB', 'awnY', 'awnG', 'awnP'];
function stall(S, M, lv) {
  const c = pick(AWN), c2 = chance(0.6) ? 'awnW' : c;
  for (const [x, z] of [[-1.2, -0.8], [1.2, -0.8], [-1.2, 0.8], [1.2, 0.8]]) S.g('cedar').cbox(at(M, x, 1.1, z), 0.08, 2.2, 0.08, 0.01);
  S.g('cedar').cbox(at(M, 0, 0.8, 0.35), 2.5, 0.06, 1.0, 0.01); S.g('cedar').cbox(at(M, 0, 0.4, 0.35), 2.4, 0.8, 0.05, 0.01);
  if (!lv) { S.g('tin').box(at(M, 0, 2.3, 0, -0.18, 0, 0), 2.8, 0.03, 2.1); return; }
  // striped awning: sloped strips in two colours plus a scalloped front valance
  for (let k = 0; k < 8; k++) S.g(k % 2 ? c : c2).box(at(M, -1.4 + (k + 0.5) * 2.8 / 8, 2.32, 0, -0.18, 0, 0), 2.8 / 8, 0.02, 2.2);
  for (let k = 0; k < 14; k++) S.g(c).cyl(at(M, -1.3 + k * 0.2, 2.06, 1.1, Math.PI / 2, 0, 0), 0.1, 0.1, 0.02, 10); // scalloped valance
  S.g(c).box(at(M, 0, 2.14, 1.1), 2.8, 0.1, 0.02);
  // goods: each stall sells one kind of thing, piled on tilted bamboo baskets (ざる), with the board saying what
  const kind = pick(['veg', 'veg', 'fruit', 'pickle', 'tofu', 'flower', 'dry']);
  const ell = (key, x, y, z, rx, ry, rz, r, sy = 1, sx = 1, sz = 1, seg = 9) => { const g2 = new THREE.SphereGeometry(r, seg, Math.max(5, seg - 3)); g2.scale(sx, sy, sz); S.g(key).add(at(M, x, y, z, rx, ry, rz), g2); g2.dispose(); };
  const cyl = (key, x, y, z, rx, ry, rz, r0, r1, h, seg = 8) => { const g2 = new THREE.CylinderGeometry(r0, r1, h, seg); S.g(key).add(at(M, x, y, z, rx, ry, rz), g2); g2.dispose(); };
  const basket = (x, z, r = 0.24, tilt = 0.25) => { const pr = [[0.001, 0], [r * 0.75, 0.01], [r, 0.06], [r * 1.04, 0.07]].map(([a, b]) => new THREE.Vector2(a, b)); const g2 = new THREE.LatheGeometry(pr, 18); S.g('basket').add(at(M, x, 0.84, z, tilt, 0, 0), g2); g2.dispose(); const rim = new THREE.TorusGeometry(r * 1.03, 0.008, 4, 18); rim.rotateX(Math.PI / 2); S.g('basketD').add(at(M, x, 0.84 + 0.07 * Math.cos(tilt), z + 0.07 * Math.sin(tilt), tilt, 0, 0), rim); rim.dispose(); };
  const onB = (x, z, tilt, f) => { for (let k = 0; k < 14; k++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.17; const lx = x + Math.cos(a) * d, lz0 = Math.sin(a) * d; f(lx, 0.88 + lz0 * -Math.sin(tilt) * 0.0 + 0.02 + Math.max(0, 0.06 - d * 0.25), z + lz0 * Math.cos(tilt), k); } };
  const tag = (x, z, red) => { S.g('white').box(at(M, x, 1.06, z + 0.2, -0.3, 0, 0), 0.12, 0.08, 0.006); S.g(red ? 'redP' : 'cloth4').box(at(M, x - 0.03, 1.065, z + 0.205, -0.3, 0, 0), 0.03, 0.05, 0.002); };
  if (kind === 'veg' || kind === 'fruit') {
    const items = kind === 'veg' ? ['tomato', 'eggplant', 'cucumber', 'cabbage', 'daikon'] : ['persimmon', 'apple', 'orange', 'persimmon'];
    for (let k = 0; k < 4; k++) {
      const x = -0.9 + k * 0.6, z = 0.42, it = items[(k + Math.floor(rnd() * 5)) % items.length], tilt = 0.28;
      S.g('cedarNew').cbox(at(M, x, 0.86, 0.45), 0.52, 0.1, 0.42, 0.01);
      if (it === 'daikon') { for (let j = 0; j < 5; j++) { const zz = z - 0.12 + j * 0.06; cyl('daikon', x, 0.98 + (j % 2) * 0.05, zz, 0, 0, Math.PI / 2 + rr(-0.05, 0.05), 0.035, 0.022, 0.42, 9); for (let q = 0; q < 4; q++) cyl('leaf2', x - 0.26 - q * 0.03, 0.99 + (j % 2) * 0.05 + rr(-0.03, 0.03), zz + rr(-0.03, 0.03), 0, 0, Math.PI / 2 + rr(-0.4, 0.4), 0.008, 0.02, 0.22, 4); } tag(x, z, true); continue; }
      if (it === 'cabbage') { for (const [dx, dz] of [[-0.12, -0.05], [0.12, -0.05], [0, 0.1], [0, -0.14]]) { ell('cabbage', x + dx, 1.0, z + dz, 0, rnd() * 6, 0, 0.1, 0.85, 1, 1, 10); for (let q = 0; q < 3; q++) ell('leaf2', x + dx, 0.99, z + dz, rr(-0.5, 0.5), rnd() * 6, rr(-0.5, 0.5), 0.11, 0.35, 1.08, 0.7, 8); } tag(x, z, false); continue; }
      basket(x, z, 0.24, tilt);
      onB(x, z, tilt, (lx, ly, lz) => {
        if (it === 'tomato') { ell('tomato', lx, ly, lz, 0, rnd() * 6, 0, 0.04, 0.8); cyl('leaf', lx, ly + 0.032, lz, 0, rnd() * 6, 0, 0.012, 0.004, 0.01, 5); }
        else if (it === 'eggplant') { ell('eggplant', lx, ly, lz, rr(-0.2, 0.2), rnd() * 6, Math.PI / 2, 0.032, 2.2, 1, 1); cyl('cucumber', lx, ly, lz, 0, 0, 0, 0.01, 0.01, 0.01, 5); }
        else if (it === 'cucumber') { ell('cucumber', lx, ly, lz, 0, rnd() * 6, Math.PI / 2, 0.016, 5.5, 1, 1, 7); }
        else if (it === 'persimmon') { ell('persimmon', lx, ly, lz, 0, rnd() * 6, 0, 0.042, 0.72); ell('leafD', lx, ly + 0.03, lz, 0, rnd() * 6, 0, 0.022, 0.25, 1.4, 1, 6); }
        else { ell(it, lx, ly, lz, 0, rnd() * 6, 0, it === 'apple' ? 0.042 : 0.038, 0.92); cyl('stem', lx, ly + 0.04, lz, rr(-0.3, 0.3), 0, 0, 0.003, 0.003, 0.02, 3); }
      });
      tag(x, z, k % 2 === 0);
    }
  } else if (kind === 'pickle') { // 漬物: little wooden barrels with yellow takuan, purple shibazuke, greens
    for (let k = 0; k < 4; k++) { const x = -0.9 + k * 0.6, z = 0.42; cyl('wood2', x, 0.95, z, 0, 0, 0, 0.2, 0.18, 0.2, 14); cyl('blackMetal', x, 1.0, z, 0, 0, 0, 0.205, 0.205, 0.02, 14); cyl('blackMetal', x, 0.9, z, 0, 0, 0, 0.19, 0.19, 0.02, 14); const c = ['takuan', 'shiba', 'leaf2', 'takuan'][k]; for (let j = 0; j < 10; j++) ell(c, x + rr(-0.12, 0.12), 1.05, z + rr(-0.12, 0.12), rnd(), rnd() * 6, rnd(), 0.045, 0.45, c === 'takuan' ? 1.6 : 1, 1, 7); tag(x, z, true); }
  } else if (kind === 'tofu') { // 豆腐: steel trays of water with white blocks, a ladle
    for (let k = 0; k < 2; k++) { const x = -0.6 + k * 1.2, z = 0.42; S.g('steel').box(at(M, x, 0.9, z), 0.9, 0.08, 0.5); S.g('water').box(at(M, x, 0.935, z), 0.86, 0.01, 0.46); for (let j = 0; j < 6; j++) S.g('tofu').cbox(at(M, x - 0.3 + (j % 3) * 0.3, 0.945, z - 0.1 + Math.floor(j / 3) * 0.2, 0, rr(-0.1, 0.1), 0), 0.18, 0.06, 0.12, 0.006); }
    cyl('wood2', 0.95, 1.0, 0.5, 0.6, 0, 0, 0.008, 0.008, 0.4, 5);
  } else if (kind === 'flower') { // 花: buckets of cut flowers on stepped stands
    for (let k = 0; k < 5; k++) { const x = -1.0 + k * 0.5, z = 0.42, y0 = 0.82; cyl('steel', x, y0 + 0.13, z, 0, 0, 0, 0.11, 0.09, 0.26, 12); const c = ['pinkF', 'yellowP', 'purpleF', 'redP', 'white'][k]; for (let j = 0; j < 12; j++) { const a = rnd() * 6.28, d = rnd() * 0.08, h = rr(0.35, 0.55); cyl('leaf2', x + Math.cos(a) * d * 0.5, y0 + 0.26 + h / 2, z + Math.sin(a) * d * 0.5, Math.sin(a) * 0.15, 0, Math.cos(a) * 0.15, 0.004, 0.004, h, 3); ell(c, x + Math.cos(a) * d * 1.6, y0 + 0.26 + h, z + Math.sin(a) * d * 1.6, 0, 0, 0, 0.035, 0.7, 1, 1, 7); } }
  } else { // 乾物: kraft bags rolled open, small boxes, tea tins
    for (let k = 0; k < 4; k++) { const x = -0.9 + k * 0.6, z = 0.42; S.g('kraft').cbox(at(M, x, 1.0, z), 0.3, 0.26, 0.26, 0.03); S.g(k % 2 ? 'greenTea' : 'takuan').box(at(M, x, 1.132, z), 0.26, 0.01, 0.22); S.g('kraft').cbox(at(M, x, 1.13, z), 0.33, 0.04, 0.29, 0.015); for (let j = 0; j < 3; j++) cyl(['ceramicG', 'redLacquer', 'blackLacquer'][j], x - 0.2 + j * 0.2, 0.9, z + 0.25, 0, 0, 0, 0.04, 0.04, 0.1, 10); tag(x, z, false); }
  }
  for (let k = 0; k < 3; k++) S.g('cedarNew').cbox(at(M, rr(-1, 1), 0.15, -0.5 + rr(-0.2, 0.2), 0, rr(-0.3, 0.3), 0), 0.45, 0.3, 0.35, 0.01);
  carvedBoard(S, at(M, 0, 2.1, 1.12), { veg: '八百屋', fruit: '果物', pickle: '漬物', tofu: '豆腐', flower: '花', dry: '乾物' }[kind], { size: 0.14, wood: 'hinoki', ink: 'dark' });
}
function market(lv) {
  const S = new Sink(); setSeed(72500);
  for (let x = 6.5; x < 30; x += 3.4) { stall(S, at(new THREE.Matrix4(), x, 0, 50.2), lv); if (x < 26) stall(S, at(new THREE.Matrix4(), x + 1.7, 0, 60.2, 0, Math.PI, 0), lv); }
  // market gate on the north side: two posts, a tiled beam, a big lit sign and a row of paper lanterns
  { const G = at(new THREE.Matrix4(), 16.5, 0, 65.4); const span = 9.5;
    for (const sx of [-span / 2, span / 2]) { S.g('dark').cbox(at(G, sx, 2.4, 0), 0.32, 4.8, 0.32, 0.02); S.g('stone').cbox(at(G, sx, 0.15, 0), 0.5, 0.3, 0.5, 0.03); }
    S.g('dark').cbox(at(G, 0, 4.55, 0), span + 0.9, 0.28, 0.36, 0.02); S.g('dark').cbox(at(G, 0, 4.05, 0), span, 0.16, 0.22, 0.02);
    S.g('tile').cbox(at(G, 0, 4.85, 0, 0.0, 0, 0), span + 1.4, 0.14, 0.9, 0.03);
    if (lv) { carvedBoard(S, at(G, 0, 4.3, 0.2), '市場', { size: 0.62, wood: 'blackLacquer', ink: 'gold', frame: 'gold' }); carvedBoard(S, at(G, 0, 4.3, -0.2, 0, Math.PI, 0), '市場', { size: 0.62, wood: 'blackLacquer', ink: 'gold', frame: 'gold' });
      for (let k = 0; k < 8; k++) { const x = -span / 2 + 0.8 + k * (span - 1.6) / 7; S.g('wire').cyl(at(G, x, 3.88, 0), 0.004, 0.004, 0.2, 3); const lg = new THREE.SphereGeometry(0.16, 12, 9); lg.scale(1, 1.3, 1); S.g('paperGlow').add(at(G, x, 3.6, 0), lg); lg.dispose(); } } }
  if (lv) { for (const [x, z, r] of [[5, 55.2, 0], [10.5, 55.2, 0], [21, 55.2, 0], [26, 55.2, 0]]) bench(S, at(new THREE.Matrix4(), x, 0, z, 0, r, 0)); vending(S, at(new THREE.Matrix4(), 31.4, 0, 63.5, 0, -Math.PI / 2, 0), 2); }
  return S;
}
// park on the north side: grass, a pond with stone rim and a red arched bridge, gravel paths, lantern, benches
function park(lv) {
  const S = new Sink(); setSeed(72600);
  const r = STREETS.find(s => s.id === 'PL3'); const cx = -23.5, cz = -72, Hc = r.h(cx, cz);
  const g = new THREE.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0, lv ? 46 : 12, lv ? 48 : 12); g.rotateX(-Math.PI / 2);
  const pa = g.attributes.position, ua = g.attributes.uv;
  for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + (r.x0 + r.x1) / 2, z = pa.getZ(i) + (r.z0 + r.z1) / 2; const pd = Math.hypot((x - cx) / 5.2, (z - cz) / 3.6); pa.setXYZ(i, x, pd < 1 ? Hc - 0.45 : r.h(x, z) - 0.02 - (pd < 1.25 ? (1.25 - pd) * 1.2 : 0), z); ua.setXY(i, x, z); }
  g.computeVertexNormals(); S.g('grass').add(new THREE.Matrix4(), g); g.dispose();
  const wg = new THREE.CircleGeometry(1, 40); wg.rotateX(-Math.PI / 2); wg.scale(5.3, 1, 3.7); const wm = new THREE.Mesh(wg, MAT.water); wm.position.set(cx, Hc - 0.07, cz); S.obj(wm); // above the town ground plane (H - 0.14) that runs under the park
  if (!lv) return S;
  for (let k = 0; k < 46; k++) { const t = k / 46 * Math.PI * 2; const x = cx + Math.cos(t) * 5.35, z = cz + Math.sin(t) * 3.75; S.g('stone').cbox(at(new THREE.Matrix4(), x, Hc - 0.12, z, rr(-0.2, 0.2), -t, rr(-0.2, 0.2)), rr(0.5, 0.8), rr(0.25, 0.4), rr(0.4, 0.6), 0.1); }
  // red arched bridge across the narrow middle
  const B = at(new THREE.Matrix4(), cx, Hc, cz);
  for (let k = 0; k <= 16; k++) { const t = k / 16 - 0.5, y = 0.55 * Math.cos(t * Math.PI) - 0.05; S.g('cedar').cbox(at(B, t * 8.4, y, 0, 0, 0, -Math.sin(t * Math.PI) * 0.45), 0.55, 0.06, 1.4, 0.01); }
  for (const sz of [-0.7, 0.7]) { const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16 - 0.5; pts.push(new THREE.Vector3(t * 8.4, 0.55 * Math.cos(t * Math.PI) + 0.85, sz).applyMatrix4(B)); } S.g('redLacquer').tube(pts, 0.05, 8, false, 40); for (let k = 0; k <= 8; k++) { const t = k / 8 - 0.5; S.g('redLacquer').cyl(at(B, t * 8.4, 0.55 * Math.cos(t * Math.PI) + 0.4, sz), 0.05, 0.05, 0.9, 10); } }
  // gravel paths from the street to the bridge and around, stepping stones, lantern, benches
  for (let x = r.x0 + 0.3; x < cx - 4; x += 0.7) S.g('slab').cbox(at(new THREE.Matrix4(), x, r.h(x, cz) + 0.03, cz + Math.sin(x) * 0.15, 0, rr(-0.1, 0.1), 0), 0.55, 0.06, 0.9, 0.02);
  for (let x = cx + 4.4; x < r.x1 - 0.3; x += 0.75) S.g('slab').cbox(at(new THREE.Matrix4(), x, r.h(x, cz) + 0.03, cz + Math.sin(x * 0.7) * 0.4, 0, rr(-0.2, 0.2), 0), 0.6, 0.06, 0.6, 0.02);
  stoneLantern(S, at(new THREE.Matrix4(), cx - 6.5, r.h(cx - 6.5, cz + 3), cz + 3));
  for (const [x, z, a] of [[-31, -64, 0.4], [-16, -64, -0.4], [-30, -81, Math.PI - 0.3]]) bench(S, at(new THREE.Matrix4(), x, r.h(x, z), z, 0, a, 0));
  for (let k = 0; k < 140; k++) { const x = rr(r.x0 + 0.5, r.x1 - 0.5), z = rr(r.z0 + 0.5, r.z1 - 0.5); if (Math.hypot((x - cx) / 5.8, (z - cz) / 4.2) < 1) continue; grassTuft(S, x, r.h(x, z) - 0.02, z, rr(0.2, 0.42)); }
  for (let k = 0; k < 30; k++) { const t = rr(0, 6.3); grassTuft(S, cx + Math.cos(t) * rr(5.2, 5.8), Hc - 0.2, cz + Math.sin(t) * rr(3.6, 4.1), rr(0.35, 0.7)); } // reeds at the edge
  return S;
}
// canal promenade: lamps, benches facing the water, planters
function promenade(lv, xa, xb) {
  const S = new Sink(); setSeed(72700 + xa);
  if (!lv) return S;
  for (let x = xa + 4; x < xb - 2; x += 9) {
    if (Math.abs(x) < 4) continue;
    const z = 15.75; S.g('blackMetal').cyl(at(new THREE.Matrix4(), x, 1.7, z), 0.05, 0.06, 3.4, 10);
    S.g('paperGlow').cbox(at(new THREE.Matrix4(), x, 3.55, z), 0.32, 0.42, 0.32, 0.04); S.g('blackMetal').cyl(at(new THREE.Matrix4(), x, 3.82, z), 0.04, 0.26, 0.14, 8);
    if (chance(0.7)) bench(S, at(new THREE.Matrix4(), x + 4.5, 0, 15.9, 0, Math.PI, 0));
  }
  return S;
}
function plaza(lv) {
  const S = new Sink(); setSeed(72000);
  if (!lv) return S;
  // stone ring planter in the center (tree comes in step 12), benches, stone monument
  const c = V(11, 0, 24);
  for (let k = 0; k < 20; k++) { const t = k / 20 * Math.PI * 2; S.g('curb').cbox(at(new THREE.Matrix4(), c.x + Math.cos(t) * 1.6, 0.22, c.z + Math.sin(t) * 1.6, 0, -t, 0), 0.25, 0.44, 0.52, 0.03); }
  S.g('gravel').cyl(at(new THREE.Matrix4(), c.x, 0.3, c.z), 1.5, 1.5, 0.1, 24);
  for (const [x, z, r] of [[6, 18.5, 0], [16, 18.5, 0], [18.5, 27, Math.PI / 2]]) bench(S, at(new THREE.Matrix4(), x, 0, z, 0, r, 0));
  vending(S, at(new THREE.Matrix4(), 19.4, 0, 18.2, 0, -Math.PI / 2, 0), 3);
  postBox(S, at(new THREE.Matrix4(), 3.6, 0, 16.6));
  S.g('stone').cbox(at(new THREE.Matrix4(), 5, 0.75, 30.5), 0.9, 1.5, 0.35, 0.05);
  raisedLetters(S, at(new THREE.Matrix4(), 5, 0.85, 30.68, 0, Math.PI, 0), '花見小路', { font: 'serif', size: 0.16, vertical: true, mat: 'blackLacquer', depth: 0.008 });
  return S;
}
export function bench(S, M) {
  for (const sx of [-0.7, 0.7]) { S.g('stone').cbox(at(M, sx, 0.2, 0), 0.12, 0.4, 0.42, 0.02); }
  for (let k = -2; k <= 2; k++) S.g('cedar').cbox(at(M, 0, 0.43, k * 0.085), 1.7, 0.04, 0.075, 0.008);
}
export function stoneLantern(S, M) { lanternFine(S, M); } // 石灯籠 (carved version in detail.js)
function shrine(lv) {
  const S = new Sink(); setSeed(73000);
  const r = STREETS.find(s => s.id === 'SH'); const y0 = r.h(); const ya = STREETS.find(s => s.id === 'A1').h(-36.9, -5);
  S.g('gravel').box(at(new THREE.Matrix4(), (r.x0 + r.x1) / 2, y0 - 0.1, (r.z0 + r.z1) / 2), r.x1 - r.x0, 0.2, r.z1 - r.z0);
  S.g('canal').box(at(new THREE.Matrix4(), (r.x0 + r.x1) / 2, (y0 + ya - 0.3) / 2, (r.z0 + r.z1) / 2), r.x1 - r.x0 - 0.1, y0 - ya + 0.2, r.z1 - r.z0 - 0.1);
  // steps up from the alley
  for (let k = 0; k < 4; k++) S.g('stone').cbox(at(new THREE.Matrix4(), -37 - k * 0.32 + 0.4, ya + (k + 0.5) * (y0 - ya) / 4 - 0.05, -5), 0.36, (k + 1) * (y0 - ya) / 4 + 0.1, 2.2, 0.03);
  if (!lv) { S.g('redLacquer').box(at(new THREE.Matrix4(), -39, y0 + 1.7, -5), 0.3, 3.4, 3.0); S.g('cedar').box(at(new THREE.Matrix4(), -45, y0 + 1.6, -5), 4, 3.2, 4); return S; }
  // torii
  const T = at(new THREE.Matrix4(), -38.8, y0, -5, 0, Math.PI / 2, 0);
  for (const sx of [-1.25, 1.25]) { S.g('redLacquer').cyl(at(T, sx, 1.75, 0), 0.15, 0.13, 3.5, 20); S.g('blackLacquer').cyl(at(T, sx, 0.15, 0), 0.19, 0.19, 0.3, 20); }
  S.g('redLacquer').cbox(at(T, 0, 2.85, 0), 3.4, 0.18, 0.16, 0.02); // nuki
  const kas = new THREE.Shape(); kas.moveTo(-2.15, 0.08); kas.quadraticCurveTo(0, -0.08, 2.15, 0.08); kas.lineTo(2.2, 0.3); kas.quadraticCurveTo(0, 0.12, -2.2, 0.3); kas.closePath();
  const kg = new THREE.ExtrudeGeometry(kas, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 12 });
  S.g('blackLacquer').add(at(T, 0, 3.45, -0.15), kg); kg.dispose();
  S.g('redLacquer').cbox(at(T, 0, 3.32, 0), 4.0, 0.2, 0.26, 0.02);
  S.g('redLacquer').cbox(at(T, 0, 3.08, 0), 0.16, 0.32, 0.14, 0.02); // gakuzuka
  carvedBoard(S, at(T, 0, 3.1, 0.1), '小森神社', { size: 0.14, vertical: true, wood: 'blackLacquer', ink: 'gold', frame: 'gold' });
  // 千本鳥居: a short tunnel of small vermilion torii along the approach, from the big torii to the hall
  for (let k = 0; k < 6; k++) { const Tk = at(new THREE.Matrix4(), -40.0 - k * 0.62, y0, -5, 0, Math.PI / 2, 0); const s2 = 1 - k * 0.02;
    for (const sx of [-0.78, 0.78]) { S.g('redLacquer').cyl(at(Tk, sx * s2, 1.18 * s2, 0), 0.06, 0.055, 2.36 * s2, 10); S.g('blackLacquer').cyl(at(Tk, sx * s2, 0.08, 0), 0.075, 0.075, 0.16, 10); }
    S.g('redLacquer').cbox(at(Tk, 0, 1.95 * s2, 0), 1.85 * s2, 0.08, 0.07, 0.01); S.g('blackLacquer').cbox(at(Tk, 0, 2.28 * s2, 0), 2.2 * s2, 0.1, 0.14, 0.01); S.g('redLacquer').cbox(at(Tk, 0, 2.2 * s2, 0), 2.1 * s2, 0.08, 0.11, 0.01); }
  // shimenawa rope with shide
  const rope = []; for (let k = 0; k <= 10; k++) { const t = k / 10; rope.push(new THREE.Vector3(-1.1 + 2.2 * t, 2.62 - Math.sin(Math.PI * t) * 0.18, 0.12).applyMatrix4(T)); }
  S.g('rope').tube(rope, 0.06, 8, false, 30);
  for (const t of [0.25, 0.5, 0.75]) { const p = new THREE.Vector3(-1.1 + 2.2 * t, 2.5 - Math.sin(Math.PI * t) * 0.18, 0.14); for (let k = 0; k < 4; k++) S.g('white').box(at(T, p.x + (k % 2) * 0.03, p.y - k * 0.07, p.z), 0.06, 0.07, 0.004); }
  // stone lanterns + tamagaki fence posts
  for (const sz of [-2.6, 2.6]) stoneLantern(S, at(new THREE.Matrix4(), -40.8, y0, -5 + sz));
  for (let x = r.x0 + 0.3; x < r.x1 - 0.2; x += 0.8) for (const z of [r.z0 + 0.25, r.z1 - 0.25]) S.g('stone').cbox(at(new THREE.Matrix4(), x, y0 + 0.4, z), 0.16, 0.8, 0.16, 0.03);
  // stone path
  for (let x = -39.5; x > -43.6; x -= 0.62) S.g('slab').cbox(at(new THREE.Matrix4(), x, y0 + 0.04, -5, 0, rr(-0.05, 0.05), 0), 0.56, 0.08, 1.3, 0.02);
  // honden: raised floor, posts, walls, curved tiled roof, offering box, bell rope
  const Hm = at(new THREE.Matrix4(), -45.5, y0, -5, 0, Math.PI / 2, 0);
  S.g('stone').cbox(at(Hm, 0, 0.25, 0), 4.2, 0.5, 4.2, 0.04);
  S.g('cedar').box(at(Hm, 0, 0.62, 0.2), 4.0, 0.08, 3.6);
  for (const sx of [-1.8, -0.6, 0.6, 1.8]) for (const sz of [-1.6, 1.6]) S.g('cedar').cbox(at(Hm, sx, 1.9, sz), 0.2, 2.6, 0.2, 0.02);
  S.g('cedar').box(at(Hm, 0, 1.9, -1.55), 3.8, 2.5, 0.08);
  for (const sx of [-1, 1]) S.g('cedar').box(at(Hm, sx * 1.85, 1.9, 0), 0.08, 2.5, 3.2);
  for (let k = 0; k < 4; k++) S.g('cedar').cbox(at(Hm, -1.2 + k * 0.8, 1.9, 1.55), 0.75, 2.4, 0.05, 0.01); // doors
  for (let k = 0; k < 4; k++) for (let j = 0; j < 8; j++) S.g('dark').box(at(Hm, -1.2 + k * 0.8, 1.0 + j * 0.24, 1.58), 0.7, 0.02, 0.02);
  for (let k = 0; k < 4; k++) S.g('stone').cbox(at(Hm, 0, 0.12 + k * 0.12, 2.3 + k * -0.15), 1.6, 0.12, 0.35, 0.02); // front steps
  const st = { tile: 'tile', tileTint: 0.02, wood: 'cedar' };
  roofCurved(S, Hm, 5.4, 5.6, 3.3, 1.8, st);
  S.g('cedar').cbox(at(Hm, 0, 0.9, 2.6), 1.0, 0.6, 0.55, 0.02); // saisen box
  for (let k = 0; k < 6; k++) S.g('dark').box(at(Hm, 0, 1.2, 2.38 + k * 0.09), 0.96, 0.02, 0.03);
  const br = []; for (let k = 0; k <= 6; k++) br.push(new THREE.Vector3(Math.sin(k) * 0.03, 3.1 - k * 0.4, 2.45).applyMatrix4(Hm)); S.g('redLacquer').tube(br, 0.035, 6, false, 20);
  // bell and rope as their own object so they can swing when you pray
  { const B = new Sink(); const br2 = []; for (let k = 0; k <= 6; k++) br2.push(new THREE.Vector3(Math.sin(k) * 0.03, -k * 0.4, 0)); B.g('redLacquer').tube(br2, 0.035, 6, false, 20); B.g('brass').add(at(new THREE.Matrix4(), 0, 0.05, 0), new THREE.SphereGeometry(0.16, 16, 12)); B.g('blackMetal').box(at(new THREE.Matrix4(), 0, 0.0, 0.16), 0.2, 0.02, 0.02);
    const g = B.build(); g.position.copy(new THREE.Vector3(0, 3.1, 2.45).applyMatrix4(Hm)); g.userData.swing = { a: 0, v: 0, axis: 'z' }; S.obj(g); }
  (S.acts || (S.acts = [])).push({ kind: 'saisen', mode: 'shrine', pos: new THREE.Vector3(-41.9, y0, -5), yaw: Math.PI / 2, r: 1.8 });
  // おみくじ: hexagonal box on a stand, and the rack where people tie their fortunes
  { const O = at(new THREE.Matrix4(), -38.9, y0, -9.7);
    S.g('cedar').cbox(at(O, 0, 0.45, 0), 0.7, 0.9, 0.5, 0.02); S.g('redLacquer').cbox(at(O, 0, 0.95, 0), 0.8, 0.08, 0.6, 0.01);
    S.g('cedar').cyl(at(O, 0, 1.12, 0, 0, 0, 0.0), 0.08, 0.08, 0.26, 6); S.g('white').box(at(O, 0, 0.6, 0.26), 0.4, 0.3, 0.005);
    carvedBoard(S, at(O, 0, 0.62, 0.27), 'おみくじ', { size: 0.08, wood: 'white', ink: 'redLacquer', frame: null });
    const R = at(new THREE.Matrix4(), -46.2, y0, -10.0);
    for (const sx of [-1.1, 1.1]) S.g('cedar').cbox(at(R, sx, 0.8, 0), 0.08, 1.6, 0.08, 0.01);
    for (const y of [0.9, 1.2, 1.5]) { S.g('rope').cyl(at(R, 0, y, 0, 0, 0, Math.PI / 2), 0.008, 0.008, 2.2, 5); for (let x = -1.0; x < 1.0; x += rr(0.05, 0.11)) { S.g('white').cbox(at(R, x, y - 0.02, 0, 0, 0, rr(-0.3, 0.3)), 0.035, 0.07, 0.012, 0.004); S.g('white').box(at(R, x + 0.01, y - 0.09, 0.004), 0.02, 0.08, 0.003); } }
    S.acts.push({ kind: 'omikuji', pos: new THREE.Vector3(-38.9, y0, -8.6), yaw: 0, r: 1.6 }); }
  return S;
}
// roof with a slight curve (反り) on both slopes, real pan tiles, gables with barge boards
export function roofCurved(S, F, w, d, yEave, rise, st) {
  const nZ = 12;
  for (const side of [1, -1]) {
    let prev = null;
    for (let k = 0; k <= nZ; k++) {
      const t = k / nZ; const z = side * (d / 2) * (1 - t); const y = yEave + rise * (t ** 0.8) + (1 - t) * (1 - t) * 0.1;
      if (prev) {
        const mz = (prev[0] + z) / 2, my = (prev[1] + y) / 2, len = Math.hypot(z - prev[0], y - prev[1]), a = Math.atan2(y - prev[1], -(z - prev[0]) * side);
        S.g('roofslab').box(at(F, 0, my, mz, side * a, 0, 0), w, 0.06, len + 0.01);
        const R = new THREE.Matrix4().makeRotationX(side * (a - 0.05));
        const Rs = side < 0 ? new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeRotationX(a - 0.05)) : R;
        for (let x = -w / 2 + 0.15; x < w / 2 - 0.1; x += 0.265) for (let s = 0.12; s < len; s += 0.235) {
          const zz = prev[0] + (z - prev[0]) * s / len, yy = prev[1] + (y - prev[1]) * s / len + 0.04;
          const kk = 0.7 + rr(-0.07, 0.07); S.i(k === 1 && s < 0.2 ? 'panEave' : 'pan', at(F, x, yy, zz).multiply(Rs), new THREE.Color(kk, kk, kk * 1.03).getHex());
        }
      }
      prev = [z, y];
    }
    for (let x = -w / 2; x < w / 2; x += 0.3) S.g(st.wood).cbox(at(F, x, yEave - 0.12, side * (d / 2 - 0.4)), 0.07, 0.09, 0.9, 0.01);
    S.g(st.wood).cbox(at(F, 0, yEave + 0.02, side * d / 2), w, 0.16, 0.06, 0.01);
  }
  const yR = yEave + rise;
  for (let k = 0; k < 4; k++) S.g(st.tile).cbox(at(F, 0, yR + 0.1 + k * 0.05, 0), w + 0.1, 0.045, 0.32 - k * 0.03, 0.006);
  S.g(st.tile).cyl(at(F, 0, yR + 0.32, 0, 0, 0, Math.PI / 2), 0.1, 0.1, w + 0.12, 14);
  for (const sx of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rise); tri.closePath(); const g = new THREE.ShapeGeometry(tri); S.g('cedar').add(at(F, sx * (w / 2 - 0.3), yEave, 0, 0, sx * Math.PI / 2, 0), g); g.dispose(); }
}
function steps(lv) {
  const S = new Sink(); setSeed(74000);
  const z0 = -110, z1 = -124, n = 28;
  for (let k = 0; k < n; k++) {
    const y = H3b + (k + 1) * (TOP - H3b) / n, z = z0 - k * 0.5 - 0.25;
    if (!lv) { S.g('stone').box(at(new THREE.Matrix4(), 48, (y + H3b) / 2 - 0.1, z), 5, y - H3b + 0.2, 0.5); continue; }
    let x = 45.55; while (x < 50.45) { const l = Math.min(50.45 - x, rr(0.8, 1.6)); S.i('block', at(new THREE.Matrix4(), x + l / 2, y - 0.1, z + rr(-0.01, 0.01), 0, rr(-0.01, 0.01), 0).multiply(new THREE.Matrix4().makeScale(l - 0.01, 0.2, 0.52)), new THREE.Color().setScalar(rr(0.8, 1.05)).getHex()); x += l; }
    S.g('stone').box(at(new THREE.Matrix4(), 48, (y - 0.2 + H3b) / 2 - 0.1, z), 4.9, Math.max(0.05, y - 0.2 - H3b), 0.48);
  }
  // retaining walls along both sides and across the front of the upper terrace
  for (const sx of [44.9, 51.1]) for (let k = 0; k < n; k += 2) { const yt = H3b + (k + 2) * (TOP - H3b) / n + 0.55; S.g('canal').box(at(new THREE.Matrix4(), sx, (yt + H3b - 0.5) / 2, z0 - k * 0.5 - 0.5), 1.2, yt - H3b + 0.5, 1.02); }
  for (const [xa, xb] of [[30, 44.3], [51.7, 66]]) S.g('canal').box(at(new THREE.Matrix4(), (xa + xb) / 2, (TOP + H3b) / 2 - 0.5, -124.4), xb - xa, TOP - H3b + 1, 0.8);
  if (!lv) return S;
  // iron handrail in the middle, stone lanterns at the top and bottom
  let prev = null; for (let k = 0; k <= n; k += 2) { const y = H3b + k * (TOP - H3b) / n, z = z0 - k * 0.5; S.g('blackMetal').cyl(at(new THREE.Matrix4(), 48, y + 0.45, z), 0.022, 0.022, 0.9, 8); if (prev) { const a = Math.atan2(y - prev[1], prev[0] - z); S.g('blackMetal').cyl(at(new THREE.Matrix4(), 48, (y + prev[1]) / 2 + 0.92, (z + prev[0]) / 2, Math.PI / 2 - a, 0, 0), 0.025, 0.025, Math.hypot(y - prev[1], z - prev[0]), 10); } prev = [z, y]; }
  vending(S, at(new THREE.Matrix4(), 46.0, H(46, -106.5), -107.4, 0, Math.PI / 2, 0), 2);
  for (const sx of [44.6, 51.4]) { stoneLantern(S, at(new THREE.Matrix4(), sx, H3b, -109)); stoneLantern(S, at(new THREE.Matrix4(), sx, TOP, -125.5)); }
  for (let k = 0; k < n; k++) { // dark inside corner where each tread meets the next riser, worn moss at the wall ends
    const y = H3b + (k + 1) * (TOP - H3b) / n + 0.006, z = z0 - k * 0.5 - 0.25;
    groundDecal(S, 'shade', [V(45.55, y, z - 0.25), V(45.55, y, z + 0.08), V(50.45, y, z + 0.08), V(50.45, y, z - 0.25)], WT.AO_EDGE);
    if (chance(0.5)) grassTuft(S, chance(0.5) ? 45.6 : 50.4, y - 0.006, z - 0.2, rr(0.12, 0.25));
    for (const [xs, ry] of [[45.5 + 0.003, Math.PI / 2], [50.5 - 0.003, -Math.PI / 2]]) if (chance(0.55)) decal(S, 'grime', at(new THREE.Matrix4(), xs, y + 0.12, z, 0, ry, 0), chance(0.6) ? WT.MOSS : WT.DAMP, rr(0.4, 0.9), 0.3);
  }
  for (const sx of [44.9, 51.1]) for (let k = 0; k < n; k += 2) S.g('curb').cbox(at(new THREE.Matrix4(), sx, H3b + (k + 2) * (TOP - H3b) / n + 0.6, z0 - k * 0.5 - 0.5), 1.3, 0.12, 1.0, 0.02);
  return S;
}
function pagodaChunk(lv) {
  const S = new Sink(); setSeed(75000);
  const P = at(new THREE.Matrix4(), 48, TOP, -140, 0, 0.04, 0);
  S.g('gravel').box(at(new THREE.Matrix4(), 48, TOP - 0.05, -138), 36, 0.1, 28);
  let y = 0, s = 7.0;
  S.g('stone').cbox(at(P, 0, 0.6, 0), s + 2.6, 1.2, s + 2.6, 0.05);
  y = 1.2;
  for (let f = 0; f < 5; f++) {
    const bh = f === 0 ? 4.0 : 2.8;
    S.g('redLacquer').box(at(P, 0, y + bh / 2, 0), s, bh, s);
    if (lv) {
      for (const q of [0, 1, 2, 3]) { const R = at(P, 0, 0, 0, 0, q * Math.PI / 2, 0); for (let k = -1; k <= 1; k++) { S.g('cedar').cbox(at(R, k * s / 3, y + bh / 2, s / 2 + 0.03), 0.18, bh, 0.12, 0.02); } S.g('white').box(at(R, 0, y + bh * 0.85, s / 2 + 0.02), s, 0.25, 0.02); for (let k = 0; k < 4; k++) S.g('cedar').cbox(at(R, -s / 2 + 0.6 + k * (s - 1.2) / 3, y + bh + 0.22, s / 2 + 0.35), 0.16, 0.16, 0.8, 0.02); }
      S.g('cedar').cbox(at(P, 0, y + bh + 0.06, 0), s + 0.6, 0.12, s + 0.6, 0.02);
    }
    S.g('cedar').cbox(at(P, 0, y + bh + 0.3, 0), s + 1.2, 0.36, s + 1.2, 0.03);
    const ry = y + bh + 0.5, over = 2.4 - f * 0.18, rise = 1.2;
    for (let q = 0; q < 4; q++) {
      const R = at(P, 0, 0, 0, 0, q * Math.PI / 2, 0);
      const Fq = at(R, 0, 0, s / 2, 0, 0, 0);
      const st = { tile: 'tile', tileTint: 0.0, wood: 'cedar' };
      const run = over + 0.3, a = Math.atan2(rise, run), len = Math.hypot(run, rise);
      S.g('roofslab').box(at(Fq, 0, ry + rise / 2, run / 2 - 0.3, a, 0, 0), s + 2 * over, 0.06, len);
      if (lv) {
        const Rt = new THREE.Matrix4().makeRotationX(a - 0.055);
        const wq = s + 2 * over;
        for (let x = -wq / 2 + 0.15; x < wq / 2 - 0.1; x += 0.265) {
          const lim = (run - Math.abs(x) + s / 2) ; // trim tiles toward the hip corners
          for (let t = 0.16, r = 0; t < len - 0.1; t += 0.235, r++) {
            const along = t * Math.cos(a); if (Math.abs(x) - s / 2 > run - along + 0.3) continue;
            const k = 0.66 + rr(-0.06, 0.06); S.i(r === 0 ? 'panEave' : 'pan', at(Fq, x, ry + t * Math.sin(a) + 0.04, run - 0.3 - along).multiply(Rt), new THREE.Color(k, k, k * 1.03).getHex());
          }
        }
        for (let x = -wq / 2; x < wq / 2; x += 0.3) S.g('cedar').cbox(at(Fq, x, ry - 0.08, run - 0.9, a, 0, 0), 0.07, 0.09, 1.3, 0.01);
        S.g('cedar').cbox(at(Fq, 0, ry - 0.02, run - 0.3), wq, 0.16, 0.06, 0.01);
        // hip ridge (隅棟) along the corner
        const hx = wq / 2, hl = Math.hypot(over + 0.3, rise) * 1.42;
        S.g('tile').cyl(at(Fq, hx - (over + 0.3) / 2, ry + rise / 2 + 0.1, (run - 0.3) / 2 - 0.15, 0, Math.PI / 4, Math.PI / 2 - a * 0.7), 0.08, 0.08, hl, 10);
      }
    }
    y = ry + rise + 0.15; s = s * 0.86;
  }
  S.g('tile').cbox(at(P, 0, y + 0.4, 0), s * 0.8, 0.8, s * 0.8, 0.05);
  for (let k = 0; k < 9; k++) { const r = 0.55 - k * 0.025; S.g('gold').cyl(at(P, 0, y + 1.2 + k * 0.85, 0), r, r, 0.18, 20); if (lv) S.g('gold').add(at(P, 0, y + 1.2 + k * 0.85, 0, Math.PI / 2, 0, 0), new THREE.TorusGeometry(r + 0.02, 0.025, 6, 24)); }
  S.g('gold').cyl(at(P, 0, y + 5.0, 0), 0.09, 0.09, 8.5, 10);
  if (lv) { const sp = new THREE.SphereGeometry(0.28, 16, 12); S.g('gold').add(at(P, 0, y + 9.4, 0), sp); sp.dispose(); for (let k = 0; k < 4; k++) S.g('gold').add(at(P, 0, y + 8.2, 0, 0, k * Math.PI / 2, Math.PI / 2), new THREE.TorusGeometry(0.45, 0.02, 5, 20, Math.PI)); }
  return S;
}

// ---------- ground + background town (always coarse) ----------
export function groundAndTown(footprints, keep) {
  const S = new Sink(); setSeed(76000);
  const Hg = (x, z) => (z < -109.5 && z > -124.6 && (x < 45 || x > 51)) ? H3b : (z <= -124.6 ? TOP : H(x, z));
  for (const [za, zb] of [[-170, CANAL.z0 - 0.6], [CANAL.z1 + 0.6, 122]]) {
    const nx = 110, nz = Math.ceil((zb - za) / 2); const g = new THREE.PlaneGeometry(220, zb - za, nx, nz); g.rotateX(-Math.PI / 2);
    const pa = g.attributes.position, ua = g.attributes.uv;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) + 10, z = pa.getZ(i) + (za + zb) / 2; pa.setX(i, x); pa.setZ(i, z); pa.setY(i, Hg(x, z) - 0.14); ua.setXY(i, x, z); }
    g.computeVertexNormals(); S.g('ground').add(new THREE.Matrix4(), g); g.dispose();
  }
  // background houses: coarse masses with roofs, wherever nothing else is
  const reserved = [...STREETS.filter(s => !s.west).map(s => ({ x0: s.x0 - 0.8, x1: s.x1 + 0.8, z0: s.z0 - 0.8, z1: s.z1 + 0.8 })), ...footprints, { x0: -80, x1: 110, z0: CANAL.z0 - 1.2, z1: CANAL.z1 + 1.2 }, { x0: 43, x1: 53, z0: -126, z1: -108 }, ...PLANT_RESERVED];
  const hit = r => reserved.some(q => r.x0 < q.x1 && r.x1 > q.x0 && r.z0 < q.z1 && r.z1 > q.z0);
  let count = 0; const cands = [];
  for (let z = -162; z < 118; z += 10.5) for (let x = -92; x < 106;) {
    const w = rr(5, 9), d = rr(8, 10);
    const r = { x0: x, x1: x + w, z0: z, z1: z + d };
    if (!hit(r)) {
      const y = Math.min(Hg(x, z), Hg(x + w, z + d)); const top = rr(4.4, 6.4); const rise = d / 2 * 0.45;
      cands.push({ x0: x, x1: x + w, z0: z, z1: z + d, y, top, rise });
      if ((keep && !keep.has(cands.length - 1)) || x < -85) { x += w + (chance(0.15) ? rr(1, 3) : 0.05); continue; } // west of x -85 is the new district now
      const flat = chance(0.12), alongZ = !flat && chance(0.4), rk = pick(['roofslab', 'roofslab', 'roofslabK']), wallK = pick(['plaster', 'plaster', 'stucco', 'plaster']);
      const tt = flat ? top + rr(1.5, 3.5) : top;
      S.g(flat ? 'concrete' : 'bgFacade').box(at(new THREE.Matrix4(), x + w / 2, y + tt / 2 - 0.3, z + d / 2), w - 0.1, tt + 0.6, d - 0.2);
      if (flat) { // small modern block: flat roof with a parapet, air-con units, a water tank
        S.g('concrete').box(at(new THREE.Matrix4(), x + w / 2, y + tt + 0.35, z + d / 2), w, 0.12, d - 0.1);
        for (let k = 0; k < 1 + Math.floor(rnd() * 3); k++) S.g('white').box(at(new THREE.Matrix4(), x + rr(1, w - 1), y + tt + 0.65, z + rr(1, d - 1)), 0.8, 0.55, 0.3);
        if (chance(0.5)) S.g('steel').cyl(at(new THREE.Matrix4(), x + rr(1.5, w - 1.5), y + tt + 1.1, z + rr(1.5, d - 1.5)), 0.6, 0.6, 1.3, 10);
      } else if (alongZ) { // ridge running north-south
        const a2 = Math.atan2(rise, w / 2 + 0.4), len2 = Math.hypot(rise, w / 2 + 0.4);
        for (const sd of [1, -1]) S.g(rk).box(at(new THREE.Matrix4(), x + w / 2 + sd * (w / 4 + 0.2), y + top + rise / 2 - 0.1, z + d / 2, 0, 0, -sd * a2), len2, 0.1, d + 0.3);
        S.g('tile').cbox(at(new THREE.Matrix4(), x + w / 2, y + top + rise - 0.05, z + d / 2), 0.3, 0.22, d + 0.3, 0.02);
      } else {
        const a = Math.atan2(rise, d / 2 + 0.6), len = Math.hypot(rise, d / 2 + 0.6);
        for (const sd of [1, -1]) S.g(rk).box(at(new THREE.Matrix4(), x + w / 2, y + top + rise / 2 - 0.1, z + d / 2 + sd * (d / 4 + 0.3), sd * a, 0, 0), w + 0.3, 0.1, len);
        S.g('tile').cbox(at(new THREE.Matrix4(), x + w / 2, y + top + rise - 0.05, z + d / 2), w + 0.3, 0.22, 0.3, 0.02);
      }
      if (!flat && chance(0.25)) S.g('white').box(at(new THREE.Matrix4(), x + rr(0.8, w - 0.8), y + top * 0.55, z + (chance(0.5) ? -0.35 : d + 0.15)), 0.75, 0.55, 0.28); // air-con unit on a wall
      if (chance(0.35)) { const gx = x + rr(1, w - 1), gz = z + d + 0.35; const g2 = new THREE.IcosahedronGeometry(rr(0.9, 1.6), 1); g2.scale(1, rr(0.8, 1.3), 1); S.g(chance(0.5) ? 'leaf' : 'leafD').add(at(new THREE.Matrix4(), gx, y + rr(1.2, 2.2), gz), g2); g2.dispose(); } // garden tree peeking between houses
      count++;
    }
    x += w + (chance(0.15) ? rr(1, 3) : 0.05);
  }
  S.count = count; S.cands = cands;
  return S;
}
