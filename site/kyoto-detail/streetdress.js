// street dressing, everything instanced (a handful of draw calls for the whole town):
// paper lantern strings across the shopping streets (glow at night), のぼり banners in front of shops (sway in the
// wind), tea-house benches with red felt and a big red parasol, chalkboard menus, red fire-bucket stands, rain barrels.
import { THREE, MAT, setSeed, rnd, rr, chance, pick } from './core.js';
import { STREETS, H, streetAt } from './plan.js';
import { POLES, doorX } from './clutter.js';
import { patchBake } from './bake.js';
import { canvasText } from './signs.js';
import { addGlow } from './sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const DRESS_OBST = [];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UPV = V(0, 1, 0);
let flagMat = null;

// ---------- textures ----------
function lanternTex() { // white paper with ribs and 祭; each lantern is tinted red or cream per instance
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 10) { g.fillStyle = 'rgba(60,20,10,0.22)'; g.fillRect(0, y, 256, 2); }
  g.fillStyle = '#2a1a12'; canvasText(g, '祭', 'serif', 64, 128, 92); canvasText(g, '祭', 'serif', 192, 128, 92);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const FLAGS = [['甘味処', '#b52a22', '#fff'], ['抹茶', '#3d6b35', '#fff'], ['団子', '#f6efe2', '#b52a22'], ['わらび餅', '#e8c24a', '#3a2a1a'], ['名物', '#b52a22', '#fff'], ['京みやげ', '#2a4a7a', '#fff'], ['営業中', '#f6efe2', '#c22a1e'], ['生ビール', '#f0c418', '#b0201a'],
  ['焼き鳥', '#a8231b', '#fff'], ['手打ち蕎麦', '#24305a', '#fff'], ['おでん', '#f6efe2', '#1c1c1c'], ['ラーメン', '#c2261d', '#ffe27a'], ['珈琲', '#5a3a24', '#f3e6c8'], ['湯豆腐', '#f6efe2', '#24305a'], ['漬物', '#4a6a2a', '#fff'], ['かき氷', '#f6f6f2', '#2a5aa8']];
function flagAtlas() {
  const CW = 128, CH = 512, c = document.createElement('canvas'); c.width = CW * 16; c.height = CH; const g = c.getContext('2d');
  FLAGS.forEach(([txt, bg, fg], i) => {
    const x0 = i * CW; g.fillStyle = bg; g.fillRect(x0, 0, CW, CH);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0, 0, CW, 26); g.fillStyle = fg === '#fff' ? 'rgba(255,255,255,0.85)' : fg; g.fillRect(x0 + 6, 30, CW - 12, 4); g.fillRect(x0 + 6, CH - 34, CW - 12, 4);
    const n = [...txt].length, sz = Math.min(96, 400 / n);
    g.fillStyle = fg; canvasText(g, txt, 'serif', x0 + CW / 2, CH / 2 + 4, sz, true);
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(x0, 50 + k * 80, 5, 18); } // the loops along the pole side
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function chalkTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  const menus = [['本日のおすすめ', '湯豆腐 ¥1200', '抹茶 ¥700'], ['ランチ', '蕎麦 ¥900', '天ぷら ¥1400'], ['本日のおすすめ', '焼き鳥 ¥150', '生ビール ¥600'], ['甘味', 'わらび餅 ¥650', '団子 ¥300']];
  menus.forEach((m, i) => {
    const x0 = i * 256; g.fillStyle = '#1f2a24'; g.fillRect(x0, 0, 256, 256);
    for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(x0 + Math.random() * 256, Math.random() * 256, 3, 2); }
    g.fillStyle = 'rgba(250,240,200,0.92)'; canvasText(g, m[0], 'sans', x0 + 128, 50, 30);
    g.fillStyle = 'rgba(255,255,255,0.85)'; canvasText(g, m[1], 'sans', x0 + 128, 125, 26); canvasText(g, m[2], 'sans', x0 + 128, 185, 26);
    g.strokeStyle = 'rgba(255,190,200,0.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 + 40, 80); g.lineTo(x0 + 216, 80); g.stroke();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const PLATES = [['内科 小児科', '#f4f1e8', '#1d4f8a', '山田医院'], ['歯科', '#1d6a4a', '#fff', '白川歯科'], ['不動産', '#f4f1e8', '#b5281e', '空有'], ['月極駐車場', '#f0c418', '#1c1c1c', '空有'], ['学習塾', '#24305a', '#fff', '英会話教室'], ['整骨院', '#f4f1e8', '#3d6b35', 'この先'], ['クリーニング', '#2a5aa8', '#fff', '新聞販売店'], ['眼科', '#f4f1e8', '#6a2a7a', '灯油']];
function plateAtlas() { // 電柱広告: enamel ad plates strapped to the poles
  const CW = 128, CH = 384, c = document.createElement('canvas'); c.width = CW * 8; c.height = CH; const g = c.getContext('2d');
  PLATES.forEach(([a, bg, fg, b], i) => { const x0 = i * CW; g.fillStyle = bg; g.fillRect(x0, 0, CW, CH); g.fillStyle = fg; g.fillRect(x0 + 6, 6, CW - 12, 4); g.fillRect(x0 + 6, CH - 10, CW - 12, 4);
    const n = [...a.replace(' ', '')].length; canvasText(g, a.replace(' ', ''), 'sans', x0 + CW / 2, 30 + n * Math.min(44, 230 / n) / 2, Math.min(44, 230 / n), true);
    g.fillStyle = fg; g.globalAlpha = 0.85; const m = [...b].length; canvasText(g, b, 'sans', x0 + CW / 2, CH - 24 - m * 24 / 2 - 8, 24, true); g.globalAlpha = 1;
    for (let k = 0; k < 200; k++) { g.fillStyle = `rgba(90,60,30,${Math.random() * 0.12})`; g.fillRect(x0 + Math.random() * CW, Math.random() * CH, 2, 2); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// ---------- geometry ----------
function lathe(prof, seg = 14) { return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg); }
function lanternGeo() { const P = []; for (let k = 0; k <= 10; k++) { const t = k / 10; P.push([0.035 + 0.13 * Math.pow(Math.sin(Math.PI * t), 0.75), -0.21 + 0.42 * t]); } return lathe(P, 16); }
function capGeo() { const a = new THREE.CylinderGeometry(0.075, 0.08, 0.035, 12); a.translate(0, 0.225, 0); const b = new THREE.CylinderGeometry(0.08, 0.075, 0.035, 12); b.translate(0, -0.225, 0); const h = new THREE.TorusGeometry(0.02, 0.004, 4, 8); h.translate(0, 0.27, 0); return mergeGeometries([a, b, h].map(g => g.index ? g.toNonIndexed() : g)); }
function nonIdx(list) { return mergeGeometries(list.map(g => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); return q; })); }
function flagPoleGeo() { const p = new THREE.CylinderGeometry(0.014, 0.016, 2.36, 6); p.translate(0, 1.18, 0); const bar = new THREE.CylinderGeometry(0.01, 0.01, 0.5, 5); bar.rotateZ(Math.PI / 2); bar.translate(0.25, 2.26, 0); const base = new THREE.CylinderGeometry(0.15, 0.17, 0.07, 12); base.translate(0, 0.035, 0); return nonIdx([p, bar, base]); }
function flagClothGeo() { const g = new THREE.PlaneGeometry(0.46, 1.72, 2, 10); g.translate(0.25, 2.24 - 0.86, 0.004); return g; }
function benchGeo() { const parts = []; const top = new THREE.BoxGeometry(1.5, 0.05, 0.42); top.translate(0, 0.44, 0); parts.push(top); for (const sx of [-0.65, 0.65]) for (const sz of [-0.16, 0.16]) { const l = new THREE.BoxGeometry(0.05, 0.42, 0.05); l.translate(sx, 0.21, sz); parts.push(l); } const br = new THREE.BoxGeometry(1.3, 0.04, 0.03); br.translate(0, 0.16, 0); parts.push(br); return nonIdx(parts); }
function feltGeo() { const f = new THREE.BoxGeometry(1.56, 0.012, 0.48); f.translate(0, 0.472, 0); const s1 = new THREE.BoxGeometry(1.56, 0.16, 0.012); s1.translate(0, 0.4, 0.24); return nonIdx([f, s1]); }
function parasolGeo() { const c = new THREE.ConeGeometry(1.15, 0.42, 20, 1, true); c.translate(0, 2.2, 0); return c; }
function parasolPoleGeo() { const p = new THREE.CylinderGeometry(0.02, 0.022, 2.4, 6); p.translate(0, 1.2, 0); const parts = [p]; for (let k = 0; k < 20; k += 2) { const a = k / 20 * Math.PI * 2; const r = new THREE.CylinderGeometry(0.006, 0.006, 1.2, 3); r.translate(0, 0.6, 0); r.rotateZ(-(Math.PI / 2 - 0.36)); r.rotateY(a); r.translate(0, 2.0, 0); parts.push(r); } return nonIdx(parts); }
function aframeGeo() { const parts = []; for (const s of [-1, 1]) { const f = new THREE.BoxGeometry(0.52, 0.86, 0.03); f.translate(0, 0.43, 0); f.rotateX(s * 0.2); f.translate(0, 0, s * 0.09); parts.push(f); } return nonIdx(parts); }
function boardGeo() { const parts = []; for (const s of [-1, 1]) { const b = new THREE.PlaneGeometry(0.44, 0.44); b.translate(0, 0.5, 0.017); if (s < 0) b.rotateY(Math.PI); b.rotateX(s * 0.2); b.translate(0, 0, s * 0.09); parts.push(b.index ? b.toNonIndexed() : b); } return mergeGeometries(parts); }
function bucketsGeo() { const parts = []; const b = () => lathe([[0.1, 0], [0.13, 0.26], [0.135, 0.265]], 12); for (const [x, y] of [[-0.15, 0.45], [0.15, 0.45], [0, 0.73]]) { const q = b(); q.translate(x, y, 0); parts.push(q); } return nonIdx(parts); }
function bucketStandGeo() { const parts = []; const t = new THREE.BoxGeometry(0.62, 0.03, 0.3); t.translate(0, 0.44, 0); parts.push(t); const t2 = new THREE.BoxGeometry(0.34, 0.03, 0.3); t2.translate(0, 0.72, 0); parts.push(t2); for (const x of [-0.29, 0.29]) { const l = new THREE.BoxGeometry(0.025, 0.74, 0.025); l.translate(x, 0.37, 0.13); parts.push(l); const l2 = l.clone(); l2.translate(0, 0, -0.26); parts.push(l2); } return nonIdx(parts); }
function barrelGeo() { const P = []; for (let k = 0; k <= 8; k++) { const t = k / 8; P.push([0.3 + 0.03 * Math.sin(Math.PI * t), t * 0.72]); } const g = lathe(P, 18); return g; }
function bandsGeo() { const parts = []; for (const y of [0.12, 0.6]) { const t = new THREE.TorusGeometry(0.325, 0.012, 4, 20); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(t); } const w = new THREE.CircleGeometry(0.29, 16); w.rotateX(-Math.PI / 2); w.translate(0, 0.62, 0); parts.push(w); return nonIdx(parts); }
function meterGeo() { const parts = []; const b = new THREE.BoxGeometry(0.22, 0.3, 0.12); b.translate(0, 1.45, 0.06); parts.push(b); const w = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10); w.rotateX(Math.PI / 2); w.translate(0, 1.5, 0.125); parts.push(w); const g2 = new THREE.BoxGeometry(0.2, 0.24, 0.12); g2.translate(0.32, 1.0, 0.06); parts.push(g2); const pipe = new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6); pipe.translate(0.36, 0.45, 0.04); parts.push(pipe); return nonIdx(parts); }
function cratesGeo() { const parts = []; for (let k = 0; k < 3; k++) { const c = new THREE.BoxGeometry(0.46, 0.3, 0.34); c.translate(0, 0.15 + k * 0.31, 0); parts.push(c); for (let j = 0; j < 4; j++) { const r = new THREE.BoxGeometry(0.47, 0.02, 0.35); r.translate(0, 0.05 + k * 0.31 + j * 0.07, 0); parts.push(r); } } return nonIdx(parts); }
function umbStandGeo() { const parts = []; const c = new THREE.CylinderGeometry(0.13, 0.12, 0.5, 12, 1, true); c.translate(0, 0.25, 0); parts.push(c); for (let k = 0; k < 4; k++) { const a = k * 1.6, u = new THREE.CylinderGeometry(0.035, 0.012, 0.85, 7); u.translate(0, 0.42, 0); u.rotateZ(Math.cos(a) * 0.12); u.rotateX(Math.sin(a) * 0.12); u.translate(Math.cos(a) * 0.05, 0.15, Math.sin(a) * 0.05); parts.push(u); const hd = new THREE.TorusGeometry(0.04, 0.008, 4, 8, Math.PI); hd.translate(Math.cos(a) * 0.05 - 0.04, 0.98, Math.sin(a) * 0.05); parts.push(hd); } return nonIdx(parts); }
function plateGeo() { const g = new THREE.PlaneGeometry(0.32, 0.96); g.translate(0, 2.1, 0.205); return g; }
function strapGeo() { const parts = []; for (const y of [1.7, 2.5]) { const t = new THREE.TorusGeometry(0.2, 0.008, 3, 16); t.rotateX(Math.PI / 2); t.translate(0, y, 0); parts.push(t); } return nonIdx(parts); }
function catenary(a, b, sag, n = 10) { const pts = []; for (let k = 0; k <= n; k++) { const t = k / n; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); } return pts; }

// ---------- materials ----------
function std(o) { const m = new THREE.MeshStandardMaterial(o); patchBake(m); return m; }
function flagMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.9 });
  const u = { uTime: { value: 0 } }; m.userData.u = u;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = u.uTime;
    sh.vertexShader = 'attribute float fTile;\nuniform float uTime;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vec2( ( vMapUv.x + fTile ) / 16.0, vMapUv.y );')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  { float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.9; float k = clamp( ( position.x - 0.02 ) / 0.46, 0.0, 1.0 );
    transformed.z += k * ( 0.05 * sin( uTime * 2.1 + ph + position.y * 2.2 ) + 0.025 * sin( uTime * 4.3 + ph * 1.3 + position.y * 5.0 ) );
    transformed.x -= k * k * 0.015 * ( 1.0 + sin( uTime * 1.3 + ph ) ); }`);
  };
  m.customProgramCacheKey = () => 'flag';
  patchBake(m); return m;
}

export function makeStreetDress(plots) {
  setSeed(424242); DRESS_OBST.length = 0;
  const L = {}; const put = (k, M, col) => { (L[k] || (L[k] = [])).push([M.clone(), col]); };
  const flagTiles = [];
  const frame = (x, z, yaw) => { const y = H(x, z, true); return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(UPV, yaw), V(1, 1, 1)); };
  const edgeOK = (x, z) => { for (const h of STREETS) { if (h.contains || x < h.x0 || x > h.x1 || z < h.z0 || z > h.z1) continue; const along = h.x1 - h.x0 > h.z1 - h.z0; const d = along ? Math.min(z - h.z0, h.z1 - z) : Math.min(x - h.x0, h.x1 - x); if (d > 1.2) return false; } return true; }; // stays at the side of the street it stands in
  const loc = (p, lx, lz) => { const q = p.S.clone().addScaledVector(p.d, lx).addScaledVector(p.n, lz); return [q.x, q.z]; };
  const yawOf = p => Math.atan2(p.n.x, p.n.z); // local +z (frame) = into the street
  const tileFor = st => { const n = st.name || ''; const m = [[/甘味|小春|菓子/, [0, 2, 3]], [/茶寮|抹茶|月見/, [1, 0]], [/焼鳥/, [8, 7]], [/蕎麦/, [9]], [/おでん/, [10, 7]], [/麺|らーめん/, [11]], [/珈琲|喫茶|ソラ/, [12]], [/湯葉|豆腐/, [13, 4]], [/漬物/, [14, 4]], [/居酒屋|酒/, [7, 6]], [/寿司|天ぷら/, [6, 4]]]; for (const [re, t] of m) if (re.test(n)) return pick(t); return pick([4, 5, 6, 6, 5]); };
  for (const p of plots) {
    const st = p.style; if (!st || p.f.west && false) continue;
    const yaw = yawOf(p), w = p.w, dx = doorX(st, w);
    const [fx, fz] = loc(p, w / 2, 1.5); const sAt = streetAt(fx, fz); if (!sAt || sAt.stairs || sAt.riverbed) continue;
    const wide = (sAt.w || 6) >= 4 || sAt.plaza;
    if (st.setback > 0) continue;
    const away = dx > w / 2 ? Math.min(0.42, w / 2) : Math.max(w - 0.42, w / 2); // side of the front away from the door
    const freeX = x => { if (!(Math.abs(x - dx) > 1.05 && x > 0.25 && x < w - 0.25)) return false; const [bx, bz] = loc(p, x, -0.4); return !streetAt(bx, bz); }; // and only right in front of the house (not out on a corner)
    { // electricity and gas meters on the wall beside the door (most houses)
      const mx = dx + (dx > w / 2 ? -0.9 : 0.9); if (chance(0.7) && mx > 0.3 && mx < w - 0.6) { const [x, z] = loc(p, mx, 0.0); put('meter', frame(x, z, yaw), [0xd8d6cf, 0xbfc3c4, 0xe8e6e0][Math.floor(rnd() * 3)]); } }
    if (st.shop && /居酒屋|酒|焼鳥|おでん|BAR|スナック/.test(st.name || '')) { const cx = dx > w / 2 ? 0.45 : w - 0.45; const [x, z] = loc(p, cx, 0.3); if (edgeOK(x, z)) { put('crates', frame(x, z, yaw + rr(-0.2, 0.2)), [0x2f6fb8, 0xe0b020, 0xb8302a, 0x3a8a4a][Math.floor(rnd() * 4)]); DRESS_OBST.push({ x, z, r: 0.35, what: '啤酒箱' }); } }
    if (st.shop && chance(0.45)) { const ux = dx + (dx > w / 2 ? -0.75 : 0.75); const [x, z] = loc(p, ux, 0.32); if (ux > 0.3 && ux < w - 0.3 && edgeOK(x, z)) { put('umb', frame(x, z, yaw), [0xe8e8e4, 0x2a2a30, 0x8a2a2a, 0x2a4a7a][Math.floor(rnd() * 4)]); DRESS_OBST.push({ x, z, r: 0.2, what: '傘架' }); } }
    if (st.shop && !st.signs?.neon) {
      // のぼり banners
      if (wide && chance(0.75) && freeX(away)) {
        const nf = chance(0.35) ? 2 : 1; const t0 = tileFor(st);
        for (let k = 0; k < nf; k++) { const lx = away + (dx > w / 2 ? 1 : -1) * k * 0.62; if (!freeX(lx)) continue; const [x, z] = loc(p, lx, 0.42); if (!edgeOK(x, z)) continue; const M = frame(x, z, yaw + (chance(0.5) ? 1 : -1) * rr(0.6, 0.95)); put('flagPole', M); put('flagCloth', M); flagTiles.push(k ? tileFor(st) : t0); DRESS_OBST.push({ x, z, r: 0.2, what: 'のぼり' }); }
      }
      // tea benches with red felt and a parasol
      if (/茶寮|甘味|抹茶|小春|菓子|月見|団子/.test(st.name) && wide && w > 3.6) {
        const bx = dx > w / 2 ? Math.max(0.9, dx - 1.95) : Math.min(w - 0.9, dx + 1.95); if (freeX(bx) || Math.abs(bx - dx) > 1.05) {
          const [x, z] = loc(p, bx, 0.5); const M = frame(x, z, yaw); put('bench', M); put('felt', M);
          const [px, pz] = loc(p, bx + (dx > w / 2 ? -0.95 : 0.95), 0.75); const P = frame(px, pz, yaw + rr(0, 6)); put('parasol', P); put('parasolPole', P);
          DRESS_OBST.push({ x, z, r: 0.42, what: '長椅子' }, { x: px, z: pz, r: 0.2, what: '野点傘' });
        }
      }
      // chalkboard menus by eateries
      if (/喫茶|珈琲|居酒屋|焼鳥|おでん|蕎麦|麺|茶寮|甘味|天ぷら|寿司|酒/.test(st.name) && chance(0.7)) {
        const ax = dx + (dx > w / 2 ? -1.15 : 1.15); if (ax > 0.3 && ax < w - 0.3) { const [x, z] = loc(p, ax, 0.55); const M = frame(x, z, yaw + rr(-0.35, 0.35)); put('aframe', M); put('board', M, /焼鳥|居酒屋|酒/.test(st.name) ? 2 : /蕎麦|天ぷら|麺/.test(st.name) ? 1 : /甘味|菓子/.test(st.name) ? 3 : 0); DRESS_OBST.push({ x, z, r: 0.3, what: '黑板' }); }
      }
    } else if (!st.shop) {
      if (chance(0.16) && freeX(away)) { const [x, z] = loc(p, away, 0.22); if (!edgeOK(x, z)) continue; const M = frame(x, z, yaw); put('bucketStand', M); put('buckets', M); DRESS_OBST.push({ x, z, r: 0.35, what: '消防水桶' }); }
      else if (chance(0.1) && freeX(away)) { const [x, z] = loc(p, away, 0.36); if (!edgeOK(x, z)) continue; const M = frame(x, z, yaw); put('barrel', M); put('bands', M); DRESS_OBST.push({ x, z, r: 0.35, what: '水桶' }); }
    }
  }
  // ad plates on the utility poles (most of them), facing the street
  const plateTiles = []; let pk = 0;
  for (const q of POLES) { if (rnd() > 0.65) continue; const yaw = Math.atan2(q.next ? q.next.x - q.x : 1, q.next ? q.next.z - q.z : 0) + Math.PI / 2; const M = frame(q.x, q.z, yaw + (rnd() < 0.5 ? 0 : Math.PI)); put('plate', M); put('strap', M); plateTiles.push(pk++ % 8); }
  // paper lantern strings across the shopping streets
  const lanternPts = { R: [], W: [] }, wires = [];
  for (const id of ['S1', 'S2', 'S6', 'S5', 'K1W', 'K1E', 'S10', 'S16', 'S7', 'S12']) {
    const s = STREETS.find(q => q.id === id); if (!s) continue;
    const ax = s.x1 - s.x0 > s.z1 - s.z0 ? 'x' : 'z', L0 = ax === 'x' ? s.x0 : s.z0, L1 = ax === 'x' ? s.x1 : s.z1, c0 = ax === 'x' ? s.z0 : s.x0, c1 = ax === 'x' ? s.z1 : s.x1;
    const P = (al, cr) => ax === 'x' ? [al, cr] : [cr, al];
    for (let a = L0 + rr(5, 9); a < L1 - 4; a += rr(10, 15)) {
      const [mx, mz] = P(a, (c0 + c1) / 2); if (POLES.some(q => Math.hypot(q.x - mx, q.z - mz) < (c1 - c0) / 2 + 1.5)) continue;
      const other = streetAt(...P(a, c0 - 1.2)) || streetAt(...P(a, c1 + 1.2)); if (other && other !== s) continue; // not across a side-street opening
      const [ax0, az0] = P(a, c0 + 0.05), [ax1, az1] = P(a, c1 - 0.05); const hy = H(mx, mz, true) + 4.15;
      const A = V(ax0, hy, az0), B = V(ax1, hy, az1); const sag = 0.25 + (c1 - c0) * 0.03; const pts = catenary(A, B, sag); wires.push(pts);
      const n = Math.max(3, Math.round((c1 - c0 - 0.8) / 0.72)); const red = chance(0.5);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; const q = A.clone().lerp(B, t); q.y -= sag * 4 * t * (1 - t) + 0.29; ((k + (red ? 0 : 1)) % 2 ? lanternPts.W : lanternPts.R).push(q); }
    }
  }
  // ---------- build meshes ----------
  const G = new THREE.Group(); G.name = 'streetdress';
  const mk = (key, geo, mat, cols) => { const list = L[key]; if (!list || !list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([M, c], i) => { im.setMatrixAt(i, M); if (cols) im.setColorAt(i, new THREE.Color(cols(i, c))); }); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; G.add(im); return im; };
  const wood = MAT.cedarNew || MAT.dark, steel = MAT.steel, red = std({ color: 0xb8261d, roughness: 0.7 });
  // props that share a material go into one BatchedMesh each (one draw call per material)
  const batch = (mat, items) => { const list = items.filter(([k]) => L[k] && L[k].length); if (!list.length) return; const geos = list.map(([, g]) => { const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a); return q; });
    let nv = 0, ni = 0; list.forEach(([k], i) => { nv += geos[i].attributes.position.count; ni += L[k].length; });
    const bm = new THREE.BatchedMesh(ni, nv, 0, mat); list.forEach(([k], i) => { const gid = bm.addGeometry(geos[i]); for (const [M, c] of L[k]) { const id = bm.addInstance(gid); bm.setMatrixAt(id, M); if (typeof c === 'number') bm.setColorAt(id, new THREE.Color(c)); } }); bm.frustumCulled = false; bm.perObjectFrustumCulled = false; G.add(bm); };
  batch(wood, [['bench', benchGeo()], ['parasolPole', parasolPoleGeo()], ['barrel', barrelGeo()], ['aframe', aframeGeo()]]);
  batch(steel, [['flagPole', flagPoleGeo()], ['bucketStand', bucketStandGeo()]]);
  batch(red, [['felt', feltGeo()], ['buckets', bucketsGeo()]]);
  batch(std({ color: 0xffffff, roughness: 0.55 }), [['meter', meterGeo()], ['crates', cratesGeo()], ['umb', umbStandGeo()]]); // plastic things, coloured per instance
  { const pg = plateGeo(); pg.setAttribute('pTile', new THREE.InstancedBufferAttribute(new Float32Array(plateTiles), 1)); const pm = new THREE.MeshStandardMaterial({ map: plateAtlas(), roughness: 0.5, side: THREE.DoubleSide }); pm.onBeforeCompile = sh => { sh.vertexShader = 'attribute float pTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vec2( ( vMapUv.x + pTile ) / 8.0, vMapUv.y );'); }; pm.customProgramCacheKey = () => 'plate'; patchBake(pm); mk('plate', pg, pm); }
  flagMat = flagMaterial(flagAtlas());
  const fg = flagClothGeo(); fg.setAttribute('fTile', new THREE.InstancedBufferAttribute(new Float32Array(flagTiles), 1)); mk('flagCloth', fg, flagMat);
  mk('parasol', parasolGeo(), std({ color: 0xc0281e, roughness: 0.8, side: THREE.DoubleSide }));
  { const bg = boardGeo(); const tiles = new Float32Array((L.board || []).map(([, c]) => c || 0)); bg.setAttribute('bTile', new THREE.InstancedBufferAttribute(tiles, 1)); const bm = new THREE.MeshStandardMaterial({ map: chalkTex(), roughness: 0.95 }); bm.onBeforeCompile = sh => { sh.vertexShader = 'attribute float bTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = vec2( ( vMapUv.x + bTile ) / 4.0, vMapUv.y );'); }; bm.customProgramCacheKey = () => 'chalk'; patchBake(bm); mk('board', bg, bm); }
  // lanterns: one instanced mesh, red or cream by instance colour (also tints the glow), so they glow at night with
  // the other paper lanterns; caps, iron bands and the wires share one black batch
  const lt = lanternTex(); MAT.dressLantern = new THREE.MeshStandardMaterial({ map: lt, emissiveMap: lt, emissive: 0xffd2a0, emissiveIntensity: 0.25, roughness: 0.8 });
  MAT.dressLantern.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  #ifdef USE_INSTANCING_COLOR\n  totalEmissiveRadiance *= vColor;\n  #endif'); };
  MAT.dressLantern.customProgramCacheKey = () => 'dlant';
  addGlow(MAT.dressLantern); patchBake(MAT.dressLantern);
  const pts = [...lanternPts.R.map(q => [q, 0xd8452c]), ...lanternPts.W.map(q => [q, 0xf3ead6])], caps = [];
  if (pts.length) { const im = new THREE.InstancedMesh(lanternGeo(), MAT.dressLantern, pts.length); const c = new THREE.Color(); pts.forEach(([q, col], i) => { const M = new THREE.Matrix4().compose(q, new THREE.Quaternion().setFromAxisAngle(UPV, rnd() * 6), V(1, 1, 1)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(col)); caps.push([M]); }); im.frustumCulled = false; im.userData.lanterns = pts.map(p => p[1] === 0xd8452c ? 'R' : 'W'); G.add(im); G.userData.lanterns = im; }
  L.caps = caps; if (wires.length) { const tubes = wires.map(pts2 => { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), 12, 0.006, 3, false); const q = t.toNonIndexed(); q.deleteAttribute('uv'); return q; }); L.wires = [[new THREE.Matrix4()]]; L._wireGeo = mergeGeometries(tubes); }
  batch(MAT.blackLacquer, [['caps', capGeo()], ['bands', bandsGeo()], ['strap', strapGeo()], ...(L._wireGeo ? [['wires', L._wireGeo]] : [])]);
  G.userData.counts = { f0: (L.flagPole || []).slice(0, 3).map(([M]) => new THREE.Vector3().setFromMatrixPosition(M).toArray().map(v => v.toFixed(1)).join(',')), flags: flagTiles.length, lanterns: lanternPts.R.length + lanternPts.W.length, strings: wires.length, benches: (L.bench || []).length, boards: (L.board || []).length, buckets: (L.buckets || []).length, barrels: (L.barrel || []).length };
  return G;
}
export function updateDress(t) { if (flagMat) flagMat.userData.u.uTime.value = t; }
