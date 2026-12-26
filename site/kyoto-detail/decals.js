// ground decals: stains, moss along the walls, cracks, puddles, fallen leaves, worn road paint (止まれ), chalk
// drawings on the plazas. All drawn into one painted atlas; one instanced mesh (puddles glossy, leaves by season, all in its shader), so the whole
// town's ground dirt costs one draw call. Each decal is a flat quad laid on the street surface, tilted to its slope.
import { THREE } from './core.js';
import { STREETS, H, streetAt } from './plan.js';
import { patchBake } from './bake.js';
import { canvasText } from './signs.js';

const N = 4, CW = 512, CS = 256; // 4x4 cells of 512 px (drawn in 256-unit coordinates, scaled up)
export const DT = { STAIN: 0, STAIN2: 1, RUST: 2, MOSS: 3, MOSSLINE: 4, LEAF_R: 5, LEAF_B: 6, LEAF_Y: 7, PUDDLE: 8, PUDDLE2: 9, CRACK: 10, TOMARE: 11, PAINT: 12, HOPSCOTCH: 13, CHALK: 14, GRIME: 15 };

let sd = 90210; const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }; const rr = (a, b) => a + (b - a) * r();

function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = N * CW; const g = c.getContext('2d');
  const cell = (t, fn) => { const ox = (t % N) * CW, oy = Math.floor(t / N) * CW; g.save(); g.beginPath(); g.rect(ox, oy, CW, CW); g.clip(); g.translate(ox, oy); g.scale(CW / CS, CW / CS); fn(); g.restore(); };
  const grain = (n, a0, a1) => { g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < n; k++) { g.fillStyle = `rgba(0,0,0,${rr(a0, a1)})`; g.beginPath(); g.arc(r() * CS, r() * CS, rr(0.6, 3), 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  const specks = (n, col) => { for (let k = 0; k < n; k++) { const ang = r() * 6.3, d = Math.pow(r(), 0.8) * 90; g.fillStyle = col.replace('A', rr(0.1, 0.5)); g.beginPath(); g.arc(128 + Math.cos(ang) * d, 128 + Math.sin(ang) * d, rr(0.5, 2.2), 0, 7); g.fill(); } };
  const blob = (x, y, rad, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(0.55, col.replace('A', a * 0.6)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
  const splat = (col, a, n, spread, size) => { for (let k = 0; k < n; k++) { const ang = r() * 6.3, d = Math.pow(r(), 0.7) * spread; blob(128 + Math.cos(ang) * d, 128 + Math.sin(ang) * d, size * rr(0.4, 1), col, a * rr(0.5, 1)); } };
  cell(DT.STAIN, () => { splat('rgba(34,30,26,A)', 0.75, 46, 70, 40); specks(500, 'rgba(15,12,10,A)'); grain(1800, 0.2, 0.8); });
  cell(DT.STAIN2, () => { splat('rgba(48,40,30,A)', 0.65, 36, 80, 36); specks(400, 'rgba(20,16,12,A)'); grain(1500, 0.2, 0.8); g.strokeStyle = 'rgba(20,18,15,0.25)'; g.lineWidth = 6; g.beginPath(); g.arc(128, 128, 72, 0, 7); g.stroke(); });
  cell(DT.RUST, () => { splat('rgba(110,62,30,A)', 0.4, 26, 50, 40); for (let k = 0; k < 12; k++) { g.strokeStyle = `rgba(90,50,25,${rr(0.1, 0.3)})`; g.lineWidth = rr(2, 6); const x = rr(70, 190); g.beginPath(); g.moveTo(x, 110); g.lineTo(x + rr(-8, 8), rr(180, 250)); g.stroke(); } });
  const moss = (w, h) => { for (let k = 0; k < 420; k++) { const x = 128 + (r() - 0.5) * w * Math.sqrt(r()) * 2, y = 128 + (r() - 0.5) * h * Math.sqrt(r()) * 2; const col = r() < 0.4 ? `rgba(${58 + r() * 24 | 0},${74 + r() * 26 | 0},${30 + r() * 14 | 0},A)` : `rgba(${38 + r() * 16 | 0},${50 + r() * 16 | 0},${26 + r() * 10 | 0},A)`; blob(x, y, rr(3, 11), col, rr(0.6, 1)); } for (let k = 0; k < 900; k++) { const x = 128 + (r() - 0.5) * w * 2 * Math.sqrt(r()), y = 128 + (r() - 0.5) * h * 2 * Math.sqrt(r()); g.fillStyle = r() < 0.5 ? 'rgba(90,110,45,0.7)' : 'rgba(25,32,18,0.6)'; g.fillRect(x, y, 1.2, 1.2); } grain(1200, 0.3, 0.9); };
  cell(DT.MOSS, () => moss(90, 90));
  cell(DT.MOSSLINE, () => moss(40, 122));
  const leaf = (x, y, s, rot, col, maple) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; g.beginPath(); if (maple) { for (let k = 0; k <= 14; k++) { const a = -Math.PI / 2 + k / 14 * Math.PI * 2, rad = (k % 2 ? 0.42 : 1) * s; g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); } } else g.ellipse(0, 0, s * 0.45, s, 0, 0, 7); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,30,10,0.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -s * 0.8); g.lineTo(0, s * 0.9); g.stroke(); g.restore(); };
  const leaves = (cols, maple, n) => { for (let k = 0; k < n; k++) { const ang = r() * 6.3, d = Math.pow(r(), 0.6) * 112; leaf(128 + Math.cos(ang) * d, 128 + Math.sin(ang) * d, rr(7, 13), r() * 6.3, cols[r() * cols.length | 0], maple); } };
  cell(DT.LEAF_R, () => leaves(['#b8321c', '#cf4a1e', '#9c2818', '#e0742a', '#a8501c'], true, 46));
  cell(DT.LEAF_B, () => leaves(['#7a5434', '#8e6a3e', '#5e4228', '#a07a46', '#6b6a32'], false, 52));
  cell(DT.LEAF_Y, () => leaves(['#e0b02a', '#d49a20', '#c8a63a', '#e8c64a'], true, 40));
  const puddle = (sx, sy) => { g.save(); g.translate(128, 128); g.scale(sx, sy); for (let k = 0; k < 9; k++) blob(rr(-40, 40), rr(-30, 30), rr(40, 70), 'rgba(28,32,36,A)', 0.55); g.restore(); };
  cell(DT.PUDDLE, () => puddle(1, 1));
  cell(DT.PUDDLE2, () => puddle(1.5, 0.55));
  cell(DT.CRACK, () => { g.strokeStyle = 'rgba(20,18,16,0.75)'; g.lineCap = 'round'; const br = (x, y, a, len, w, d) => { if (d > 4 || w < 0.6) return; let px = x, py = y; g.lineWidth = w; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 6; k++) { a += rr(-0.5, 0.5); px += Math.cos(a) * len / 6; py += Math.sin(a) * len / 6; g.lineTo(px, py); } g.stroke(); br(px, py, a + rr(-0.8, 0.8), len * 0.6, w * 0.7, d + 1); if (r() < 0.6) br(px, py, a + rr(-1.2, 1.2), len * 0.5, w * 0.6, d + 1); }; br(20, 128, 0, 120, 3.5, 0); br(128, 120, 1.4, 70, 2.5, 1); });
  const worn = () => { grain(2200, 0.2, 0.95); };
  cell(DT.TOMARE, () => { g.fillStyle = 'rgba(236,234,226,0.92)'; canvasText(g, '止まれ', 'sans', 128, 128, 66, true, 1.9, 1.25); worn(); });
  cell(DT.PAINT, () => { g.fillStyle = 'rgba(236,234,226,0.9)'; g.fillRect(0, 96, 256, 64); worn(); });
  cell(DT.HOPSCOTCH, () => { g.strokeStyle = 'rgba(240,240,236,0.75)'; g.lineWidth = 4; const sq = (x, y) => g.strokeRect(x, y, 48, 48); [[104, 200], [104, 152], [80, 104], [128, 104], [104, 56], [80, 8], [128, 8]].forEach(([x, y]) => sq(x, y)); g.fillStyle = 'rgba(240,200,210,0.75)'; g.font = '28px sans-serif'; g.textAlign = 'center'; [1, 2, 3, 4, 5, 6, 7].forEach((n, k) => { const p = [[128, 236], [128, 188], [104, 140], [152, 140], [128, 92], [104, 44], [152, 44]][k]; g.fillText(n, p[0], p[1]); }); worn(); });
  cell(DT.CHALK, () => { g.lineWidth = 5; g.strokeStyle = 'rgba(250,210,120,0.8)'; g.beginPath(); g.arc(90, 90, 34, 0, 7); g.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; g.beginPath(); g.moveTo(90 + Math.cos(a) * 44, 90 + Math.sin(a) * 44); g.lineTo(90 + Math.cos(a) * 62, 90 + Math.sin(a) * 62); g.stroke(); } g.strokeStyle = 'rgba(160,210,250,0.8)'; g.beginPath(); g.ellipse(170, 180, 46, 30, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(140, 160); g.lineTo(150, 136); g.lineTo(162, 154); g.moveTo(180, 154); g.lineTo(192, 136); g.lineTo(200, 160); g.stroke(); g.fillStyle = 'rgba(160,210,250,0.8)'; g.beginPath(); g.arc(156, 176, 4, 0, 7); g.arc(184, 176, 4, 0, 7); g.fill(); worn(); });
  cell(DT.GRIME, () => { for (let k = 0; k < 18; k++) blob(rr(20, 236), 128 + rr(-18, 18), rr(20, 40), 'rgba(25,22,20,A)', 0.35); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; return t;
}

const DU = { uLeaf: { value: 1 }, uWet: { value: 0.75 }, uWetR: { value: 0.12 } };
function decalMat(map) { // one material for all decals: puddles get low roughness, leaves fade out by season (one draw call)
  const m = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, DU);
    sh.vertexShader = 'attribute float dTile;\nvarying float vTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
  vTile = dTile; vMapUv = vMapUv * ${1 / N} + vec2( mod( dTile, ${N}.0 ), ${N - 1}.0 - floor( dTile / ${N}.0 ) ) * ${1 / N};`);
    sh.fragmentShader = 'varying float vTile;\nuniform float uLeaf; uniform float uWet; uniform float uWetR;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n  { bool lf = vTile > 4.5 && vTile < 7.5; bool wt = vTile > 7.5 && vTile < 9.5; diffuseColor.a *= lf ? uLeaf : wt ? uWet : 1.0; }')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  if ( vTile > 7.5 && vTile < 9.5 ) roughnessFactor = uWetR;');
  };
  m.customProgramCacheKey = () => 'decal1';
  patchBake(m);
  return m;
}

// per street: the long axis and the across range
function axisOf(s) { const ax = s.plaza ? 'z' : (s.x1 - s.x0 > s.z1 - s.z0 ? 'x' : 'z'); return { ax, L0: ax === 'x' ? s.x0 : s.z0, L1: ax === 'x' ? s.x1 : s.z1, c0: ax === 'x' ? s.z0 : s.x0, c1: ax === 'x' ? s.z1 : s.x1 }; }

export function makeDecals(trees = []) {
  const map = atlas();
  const lists = { matte: [], wet: [], leaf: [] };
  // add(list, tile, x, z, sizeAlong, sizeAcross, yaw, tint)
  const add = (list, tile, x, z, w, d, yaw, tint = 1) => { if (!isFinite(x) || !isFinite(z)) return; lists[list].push([tile, x, z, w, d, yaw, tint]); };
  for (const s of STREETS) {
    if (s.top || s.custom && !s.temple && !s.poly || s.stairs || s.riverbed) continue;
    if (s.poly) { // winding slope: stains, moss on both edges, leaves
      for (const [a, b, , l] of s.seg) for (let t = 0; t < l; t += rr(1.5, 3.5)) {
        const u = t / l, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, yaw = Math.atan2(dx, dz);
        const side = r() < 0.5 ? -1 : 1, off = side * (s.pw / 2 - 0.25);
        if (r() < 0.6) add('matte', DT.MOSSLINE, x - dz * off, z + dx * off, rr(1, 2), rr(0.35, 0.6), yaw);
        if (r() < 0.4) add('matte', r() < 0.5 ? DT.STAIN : DT.STAIN2, x + rr(-1.5, 1.5) * -dz, z + rr(-1.5, 1.5) * dx, rr(0.6, 1.4), rr(0.6, 1.4), r() * 6.3);
        if (r() < 0.5) add('leaf', r() < 0.6 ? DT.LEAF_R : DT.LEAF_B, x + rr(-2, 2) * -dz, z + rr(-2, 2) * dx, rr(0.8, 1.6), rr(0.8, 1.6), r() * 6.3);
      }
      continue;
    }
    const { ax, L0, L1, c0, c1 } = axisOf(s), len = L1 - L0, wid = c1 - c0;
    const P = (along, cross) => ax === 'x' ? [along, cross] : [cross, along];
    const yawA = ax === 'x' ? Math.PI / 2 : 0; // decal 'along' direction = street axis
    const n = k => Math.round(len * k * (s.plaza || s.temple || s.shrine ? wid / 5 : 1));
    for (let k = 0; k < n(0.6); k++) { const [x, z] = P(rr(L0, L1), rr(c0 + 0.3, c1 - 0.3)); const t = [DT.STAIN, DT.STAIN2, DT.STAIN, DT.RUST][r() * 4 | 0]; const sz = rr(0.6, 1.8); add('matte', t, x, z, sz, sz * rr(0.7, 1.3), r() * 6.3, rr(0.7, 1.1)); }
    if (!s.plaza) for (let a = L0 + rr(0, 2); a < L1; a += rr(1.6, s.w && s.w <= 3 ? 3 : 5.5)) for (const cc of [c0 + 0.18, c1 - 0.18]) if (r() < 0.75) { const [x, z] = P(a, cc + (cc < (c0 + c1) / 2 ? 0.05 : -0.05)); add('matte', DT.MOSSLINE, x, z, rr(1.2, 2.6), rr(0.45, 0.8), yawA, rr(0.8, 1.15)); }
    if (!s.plaza) for (let a = L0 + rr(0, 3); a < L1; a += rr(2.5, 7)) { const cc = r() < 0.5 ? c0 + 0.35 : c1 - 0.35; const [x, z] = P(a, cc); add('leaf', [DT.LEAF_R, DT.LEAF_B, DT.LEAF_B, DT.LEAF_Y][r() * 4 | 0], x, z, rr(0.8, 1.8), rr(0.5, 0.9), yawA + rr(-0.4, 0.4)); }
    for (let k = 0; k < n(0.05); k++) { const [x, z] = P(rr(L0, L1), r() < 0.6 ? (r() < 0.5 ? c0 + 0.6 : c1 - 0.6) : rr(c0 + 0.5, c1 - 0.5)); const t = r() < 0.5 ? DT.PUDDLE : DT.PUDDLE2; add('wet', t, x, z, rr(0.7, 1.8), rr(0.5, 1.1), yawA + rr(-0.3, 0.3)); }
    for (let k = 0; k < n(0.1); k++) { const [x, z] = P(rr(L0, L1), rr(c0 + 0.3, c1 - 0.3)); add('matte', DT.CRACK, x, z, rr(0.8, 1.6), rr(0.5, 1.0), r() * 6.3, rr(0.8, 1.1)); }
    if (!s.plaza && wid >= 3) for (let k = 0; k < n(0.03); k++) { const [x, z] = P(rr(L0, L1), (c0 + c1) / 2 + rr(-0.6, 0.6)); add('matte', DT.GRIME, x, z, rr(2, 4), rr(0.6, 1), yawA); }
    if (s.plaza || s.park) for (let k = 0; k < (s.market ? 2 : 3); k++) { const [x, z] = P(rr(L0 + 2, L1 - 2), rr(c0 + 2, c1 - 2)); add('matte', r() < 0.5 ? DT.HOPSCOTCH : DT.CHALK, x, z, r() < 0.5 ? 1.6 : 1.3, 1.6, r() * 6.3); }
    if (s.shrine || s.temple || s.park) for (let k = 0; k < n(0.25); k++) { const [x, z] = P(rr(L0, L1), rr(c0, c1)); add('leaf', [DT.LEAF_R, DT.LEAF_B, DT.LEAF_Y][r() * 3 | 0], x, z, rr(0.8, 1.8), rr(0.8, 1.8), r() * 6.3); }
    if (!s.plaza && !s.park && !s.shrine && !s.temple && wid >= 2 && wid <= 8) for (const end of [0, 1]) { // 止まれ before a junction
      const ea = end ? L1 : L0, dir = end ? 1 : -1; const [ox, oz] = P(ea + dir * 1.2, (c0 + c1) / 2); const o = streetAt(ox, oz); if (!o || o === s || o.plaza) continue;
      const lane = wid >= 4.5 ? (c0 + c1) / 2 + (end ? -1 : 1) * wid * 0.22 : (c0 + c1) / 2;
      const yaw = (ax === 'x' ? (end ? Math.PI / 2 : -Math.PI / 2) : (end ? 0 : Math.PI));
      const [tx, tz] = P(ea - dir * 3.0, lane); add('matte', DT.TOMARE, tx, tz, Math.min(2.4, wid * 0.42), 1.1, yaw + Math.PI);
      const [lx, lz] = P(ea - dir * 1.3, lane); add('matte', DT.PAINT, lx, lz, 1.2, wid >= 4.5 ? wid / 2 - 0.2 : wid * 0.85, yaw);
    }
  }
  for (const t of trees) { const nl = Math.round(6 + t.r * 3); for (let k = 0; k < nl; k++) { const a = r() * 6.3, d = Math.sqrt(r()) * t.r * 1.4; const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (!streetAt(x, z)) continue; add('leaf', t.kind || DT.LEAF_R, x, z, rr(0.6, 1.4), rr(0.6, 1.4), r() * 6.3); } }
  const group = new THREE.Group(); group.name = 'decals';
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const meshes = {};
  const all = [...lists.matte, ...lists.wet, ...lists.leaf];
  { const gk = geo.clone(); const tiles = new Float32Array(all.length);
    const mesh = new THREE.InstancedMesh(gk, decalMat(map), all.length);
    all.forEach(([tile, x, z, w, d, yaw, tint], i) => {
      const y = H(x, z, true), ex = 0.3; const gx = (H(x + ex, z, true) - H(x - ex, z, true)) / (2 * ex), gz = (H(x, z + ex, true) - H(x, z - ex, true)) / (2 * ex);
      const nrm = v.set(-gx, 1, -gz).normalize(); const qa = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm); q.setFromEuler(e.set(0, yaw, 0)); qa.multiply(q);
      m4.compose(new THREE.Vector3(x, y + 0.012 + i * 1e-6, z), qa, sc.set(d, 1, w)); mesh.setMatrixAt(i, m4); tiles[i] = tile; mesh.setColorAt(i, col.setScalar(tint));
    });
    gk.setAttribute('dTile', new THREE.InstancedBufferAttribute(tiles, 1));
    mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    group.add(mesh); meshes.all = mesh; }
  group.userData.meshes = meshes; group.userData.count = lists.matte.length + lists.wet.length + lists.leaf.length;
  return group;
}
// seasons and weather: leaves only in autumn (a few in winter), puddles darker and glossier in the rain
export function setDecalWeather(group, season, weather) {
  DU.uLeaf.value = season === 'autumn' ? 1 : season === 'winter' ? 0.45 : 0;
  DU.uWet.value = weather === 'rain' ? 1 : weather === 'snow' ? 0.4 : 0.75; DU.uWetR.value = weather === 'rain' ? 0.04 : 0.12;
}
