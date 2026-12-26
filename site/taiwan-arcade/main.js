import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const T0 = performance.now();
const SHOT = location.search.includes('shot');
const $ = id => document.getElementById(id);
const isPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);
const NATIVE = window.devicePixelRatio || 1;
const resLevels = [1, Math.min(NATIVE, 1.5), Math.min(NATIVE, 2), NATIVE];
let resIdx = isPhone ? 1 : 2;
let seed = 4421;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
const pick = a => a[Math.floor(rnd() * a.length)];
const chance = p => rnd() < p;
const rr = (a, b) => a + rnd() * (b - a);

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(resLevels[resIdx]);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0xc4cdd4);
scene.fog = new THREE.Fog(FOG, 60, 300);
scene.background = FOG.clone();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 600);
camera.rotation.order = 'YXZ';

// ---------- layout ----------
const ROAD = 4.0;        // half road width
const SL = 4.45;         // street line: outer edge of the arcade
const AD = 3.6;          // arcade depth
const L = 180;           // street length
const UP = new THREE.Vector3(0, 1, 0);

// ---------- textures / materials ----------
const texLoader = new THREE.TextureLoader();
const texCache = {};
const hiQueue = []; let hiDone = 0, hiTotal = 0;
function tex(name, s, srgb) {
  const k = name + s; if (texCache[k]) return texCache[k];
  const t = texLoader.load(`./tex/lo/${name}_${s}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  hiQueue.push({ t, url: `./tex/${name}_${s}.jpg` }); hiTotal++;
  return texCache[k] = t;
}
// swap the small first-look textures for the full ones, a few at a time, so you can walk in at once
function upgradeTextures() {
  return new Promise(res => {
    const il = new THREE.ImageLoader(); let active = 0;
    const next = () => {
      if (!hiQueue.length) { if (!active) res(); return; }
      const it = hiQueue.shift(); active++;
      il.load(it.url, img => { it.t.image = img; it.t.needsUpdate = true; hiDone++; active--; stream(hiDone < hiTotal ? `畫質提升中… ${hiDone}/${hiTotal}` : ''); next(); }, undefined, () => { hiDone++; active--; next(); });
    };
    for (let k = 0; k < 4; k++) next();
  });
}
function pbr(name, color, extra) {
  return new THREE.MeshStandardMaterial(Object.assign({ map: tex(name, 'diff', true), normalMap: tex(name, 'nor'), roughnessMap: tex(name, 'rough'), aoMap: tex(name, 'ao'), color: color || 0xffffff, roughness: 1 }, extra || {}));
}
const MAT = {};
const FACADES = [['long_white_tiles', 0xffffff], ['long_white_tiles', 0xf4dcd2], ['long_white_tiles', 0xdcece0], ['long_white_tiles', 0xf4e6c6], ['long_white_tiles', 0xd8e2ee], ['long_white_tiles', 0xe8e0d8], ['long_white_tiles', 0xf0e2b8], ['square_tiled_wall', 0xffffff], ['square_tiled_wall', 0xe8d4c4], ['rounded_square_tiled_wall', 0xffffff], ['rounded_square_tiled_wall', 0xf0e4d8], ['rectangular_facade_tiles', 0xffffff], ['rectangular_facade_tiles', 0xe0e8e4], ['rectangular_facade_tiles_02', 0xffffff], ['square_tiles_03', 0xffffff], ['concrete_wall_006', 0xe6e0d6]];
const FLOORS = [['terrazzo_tiles', 0xffffff], ['marble_mosaic_tiles', 0xffffff], ['anti_skid_tiles', 0xffffff], ['interior_tiles', 0xffffff], ['floor_tiles_06', 0xffffff], ['square_tiles', 0xffffff], ['large_grey_tiles', 0xffffff]];
const std = (o) => new THREE.MeshStandardMaterial(o);
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
let SIGN = null;
const FONT = '"Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei","Heiti TC",sans-serif';
const VSIGNS = ['牙醫診所', '當舖', '眼鏡行', '五金行', '中藥行', '補習班', '美容院', '自助餐', '鍋燒意麵', '電器行', '手機維修', '腳底按摩', '早餐店', '藥局', '冷氣空調', '銀樓', '麵包店', '機車行', '鞋店', '茶行', '內科診所', '小吃部', '書局', '文具行', 'KTV', '旅社', '水電行', '刻印', '鎖匙', '照相館', '洗衣店', '汽車百貨'];
const HSIGNS = [['大同電器行', '冷氣 冰箱 洗衣機'], ['阿美早餐店', '蛋餅 漢堡 奶茶'], ['巷口豆漿店', '燒餅 油條 飯糰'], ['老王牛肉麵', '紅燒 清燉 半筋半肉'], ['金興五金', '水電材料 工具'], ['福記肉圓', '創立於民國五十八年'], ['新光眼鏡', '驗光 配鏡 隱形眼鏡'], ['大明補習班', '國中 高中 數理英文'], ['好彩頭彩券行', '刮刮樂 樂透'], ['長春中藥房', '科學中藥 藥膳'], ['美美髮廊', '洗剪燙染'], ['順發機車行', '修理 保養 輪胎'], ['慈愛牙醫診所', '週日休診'], ['日日便利店', '冷氣開放'], ['阿婆冰店', '剉冰 豆花 愛玉'], ['鼎香小吃', '滷肉飯 貢丸湯'], ['建成文具', '影印 傳真'], ['三元百貨', '日用品 批發'], ['萬福銀樓', '金飾 鑽石 收購'], ['天天洗衣', '乾洗 修改'], ['宏記鐘錶', '修理 電池'], ['正宗蚵仔煎', '蝦仁煎 花枝羹'], ['信義藥局', '健保特約'], ['黑輪米血', '關東煮'], ['合興雜貨', '米 油 醬料'], ['大眾汽機車', '考照 驗車'], ['國華麵包', '每日現烤'], ['祥發茶行', '凍頂烏龍 高山茶'], ['佳佳鞋店', '布鞋 拖鞋 雨鞋'], ['華南水電', '抽水馬達 熱水器'], ['皇冠KTV', '包廂 歡唱'], ['正好吃自助餐', '便當 外帶']];
const PAL = [['#c8241c', '#fff6d8', '#ffd23a'], ['#ffffff', '#c8241c', '#c8241c'], ['#1f4fa0', '#ffffff', '#ffffff'], ['#ffd23a', '#c8241c', '#c8241c'], ['#1a7a4a', '#ffffff', '#ffe9a0'], ['#202020', '#ffd23a', '#ffd23a'], ['#f4f0e0', '#1f4fa0', '#1f4fa0'], ['#e86a1a', '#ffffff', '#ffffff']];
function makeSigns() {
  const S = 2048, VW = 128, VH = 512, HW = 512, HH = 128;
  const t = canvasTex(S, S, (g) => {
    g.fillStyle = '#888'; g.fillRect(0, 0, S, S);
    VSIGNS.forEach((txt, i) => {
      const x = (i % 16) * VW, y = Math.floor(i / 16) * VH, [bg, fg, bd] = PAL[i % PAL.length];
      g.fillStyle = bd; g.fillRect(x, y, VW, VH); g.fillStyle = bg; g.fillRect(x + 7, y + 7, VW - 14, VH - 14);
      const ch = [...txt], s = Math.min(96, (VH - 50) / ch.length);
      g.fillStyle = fg; g.font = `900 ${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const y0 = y + VH / 2 - s * ch.length / 2;
      ch.forEach((c, k) => g.fillText(c, x + VW / 2, y0 + s * (k + 0.5)));
    });
    HSIGNS.forEach(([txt, sub], i) => {
      const x = (i % 4) * HW, y = 1024 + Math.floor(i / 4) * HH, [bg, fg, bd] = PAL[(i * 3 + 1) % PAL.length];
      g.fillStyle = bd; g.fillRect(x, y, HW, HH); g.fillStyle = bg; g.fillRect(x + 6, y + 6, HW - 12, HH - 12);
      const s = Math.min(70, 440 / [...txt].length);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `900 ${s}px ${FONT}`; g.fillText(txt, x + HW / 2, y + 52);
      g.font = `600 20px ${FONT}`; g.fillText(sub, x + HW / 2, y + 106);
    });
  });
  const uv = (x, y, w, h) => { const u0 = x / S, u1 = (x + w) / S, v0 = 1 - (y + h) / S, v1 = 1 - y / S; return [u0, v0, u1, v0, u1, v1, u0, v1]; };
  return { tex: t, v: i => uv((i % 16) * VW + 2, Math.floor(i / 16) * VH + 2, VW - 4, VH - 4), h: i => uv((i % 4) * HW + 2, 1024 + Math.floor(i / 4) * HH + 2, HW - 4, HH - 4) };
}
function goodsTex() {
  return canvasTex(512, 512, (g) => {
    const cols = ['#d23a2a', '#f0c030', '#2a6ad0', '#30a050', '#f4f4f0', '#e87a20', '#8a3aa0', '#20a0b0', '#c0c0c0', '#603820', '#f080a0'];
    g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 4; r++) {
      const y0 = r * 128; g.fillStyle = '#d8d8d4'; g.fillRect(0, y0 + 118, 512, 10);
      let x = 2; while (x < 510) { const w = 14 + Math.random() * 40, h = 40 + Math.random() * 70; g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.fillRect(x, y0 + 118 - h, w - 3, h); g.fillStyle = '#ffffff55'; g.fillRect(x + 3, y0 + 118 - h + 6, (w - 3) * 0.5, h * 0.25); x += w; }
    }
  });
}
function clothTex() { return canvasTex(512, 64, (g) => { const c = ['#f2efe8', '#7aa0c8', '#d96a5a', '#e8c85a', '#5a8a6a', '#f0b8c8', '#404858', '#b0b8c0']; c.forEach((k, i) => { g.fillStyle = k; g.fillRect(i * 64, 0, 64, 64); }); }); }
function initMats() {
  FACADES.forEach(([n, c], i) => { MAT['f' + i] = pbr(n, c); });
  FLOORS.forEach(([n, c], i) => { MAT['fl' + i] = pbr(n, c); });
  MAT.col = pbr('granite_tile', 0xffffff);
  MAT.side = pbr('concrete_wall_006', 0xc8c2b8);
  MAT.ceil = std({ color: 0xe9e7e1, normalMap: tex('grey_plaster_02', 'nor'), roughness: 0.85 });
  MAT.shutter = pbr('painted_metal_shutter', 0xdadede);
  MAT.shutterG = pbr('painted_metal_shutter', 0xa2bcac);
  MAT.road = pbr('clean_asphalt', 0x9c9c9c);
  MAT.curb = pbr('concrete_floor_02', 0xd8d4cc);
  MAT.concrete = MAT.curb;
  MAT.corr = pbr('corrugated_iron', 0x7d9fbf); MAT.corrG = pbr('corrugated_iron', 0x86ad92); MAT.corrW = pbr('corrugated_iron', 0xd8d8d0);
  MAT.inwall = std({ color: 0xf2f0ea, emissive: 0x9c9a94, normalMap: tex('grey_plaster_02', 'nor'), roughness: 0.9 });
  MAT.infloor = std({ map: tex('interior_tiles', 'diff', true), emissive: 0x5a5650, emissiveMap: tex('interior_tiles', 'diff', true), roughness: 0.5 });
  MAT.tube = new THREE.MeshBasicMaterial({ color: 0xffffff });
  MAT.alu = std({ color: 0xc4c8cc, roughness: 0.35, metalness: 0.85 });
  MAT.steel = std({ color: 0xdde0e3, roughness: 0.22, metalness: 1 });
  MAT.glass = std({ color: 0x26323a, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.78 });
  MAT.shopglass = std({ color: 0x9ab0b8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false });
  MAT.dark = new THREE.MeshBasicMaterial({ color: 0x15171a });
  MAT.iron = std({ color: 0x2a2d30, roughness: 0.6, metalness: 0.6 });
  MAT.ironW = std({ color: 0xd6d6cf, roughness: 0.5, metalness: 0.3 });
  MAT.ironG = std({ color: 0x5d7a6a, roughness: 0.55, metalness: 0.4 });
  MAT.wire = new THREE.MeshBasicMaterial({ color: 0x1e1e1e });
  MAT.metal = MAT.steel; MAT.metalbox = MAT.iron;
  MAT.paintR = std({ color: 0xb3261e, roughness: 0.8 }); MAT.paintY = std({ color: 0xd9a81e, roughness: 0.8 }); MAT.paintW = std({ color: 0xe6e6de, roughness: 0.8 });
  MAT.pvc = std({ color: 0x9aa0a4, roughness: 0.6 });
  MAT.rubber = std({ color: 0x161616, roughness: 0.9 });
  MAT.chrome = std({ color: 0xcfd3d6, roughness: 0.2, metalness: 1 });
  MAT.lampW = new THREE.MeshBasicMaterial({ color: 0xfff6e0 }); MAT.lampR = new THREE.MeshBasicMaterial({ color: 0xc0201a });
  MAT.acbody = std({ color: 0xe4e2da, roughness: 0.5 });
  MAT.counter = std({ color: 0x8a6a4a, roughness: 0.6 });
  MAT.tabletop = std({ color: 0xece9e0, roughness: 0.4 });
  MAT.redp = std({ color: 0xc8261e, roughness: 0.45 });
  MAT.blueTank = std({ color: 0x3a6db0, roughness: 0.4 });
  MAT.hose = std({ color: 0x2f7a3a, roughness: 0.5 });
  const gt = goodsTex(); MAT.goods = std({ map: gt, emissive: 0x6a6a6a, emissiveMap: gt, roughness: 0.6 });
  const ct = clothTex(); MAT.cloth = std({ map: ct, roughness: 1, side: THREE.DoubleSide });
  SIGN = makeSigns(); MAT.sign = std({ map: SIGN.tex, emissive: 0xffffff, emissiveMap: SIGN.tex, emissiveIntensity: 0.55, roughness: 0.4 });
  SCMATS = [0xf2f2ee, 0xc0221c, 0x1e3e7a, 0x1a1a1a, 0xa8acb0, 0x8ec9b8, 0xe8c23a, 0x6a2a6a, 0xf2f2ee, 0x1a1a1a].map(c => std({ color: c, roughness: 0.28, metalness: 0.15 }));
}
let SCMATS = [];

// ---------- geometry builder (world-scaled uvs, merged per material) ----------
// Faces you can never see are left out when the meshes are built: a face is dropped if no spot you can
// walk or fly to is in front of it, or if the space right in front of it is filled by another solid block.
const NON_SOLID = new Set(['glass', 'shopglass', 'dark', 'cloth', 'iron', 'ironW', 'ironG', 'tube', 'pvc', 'wire', 'paintR', 'paintW', 'paintY', 'tabletop', 'water', 'sign', 'alu', 'lampW', 'lampR', 'paper', 'paperDim', 'noren', 'metal', 'metalbox', 'bronze', 'metalgold', 'lantern']);
const SOLIDS = [], SGRID = new Map(), SCELL = 4;
const CULL = { faces: 0, cut: 0, ms: 0 };
let REGION = null;
const _q = new THREE.Vector3(), _l = new THREE.Vector3();
function addSolid(b) {
  const inv = b.M.clone().invert(), hx = b.sx / 2, hy = b.sy / 2, hz = b.sz / 2;
  const mn = new THREE.Vector3(1e9, 1e9, 1e9), mx = new THREE.Vector3(-1e9, -1e9, -1e9);
  for (const a of [-1, 1]) for (const c of [-1, 1]) for (const d of [-1, 1]) { _q.set(a * hx, c * hy, d * hz).applyMatrix4(b.M); mn.min(_q); mx.max(_q); }
  const s = { inv, hx: hx - 1e-4, hy: hy - 1e-4, hz: hz - 1e-4, mn, mx }, id = SOLIDS.push(s) - 1;
  for (let i = Math.floor(mn.x / SCELL); i <= Math.floor(mx.x / SCELL); i++) for (let k = Math.floor(mn.z / SCELL); k <= Math.floor(mx.z / SCELL); k++) {
    const key = i * 100003 + k; let c = SGRID.get(key); if (!c) SGRID.set(key, c = []); c.push(id);
  }
}
function inSolid(p) {
  const c = SGRID.get(Math.floor(p.x / SCELL) * 100003 + Math.floor(p.z / SCELL)); if (!c) return false;
  for (const id of c) {
    const s = SOLIDS[id];
    if (p.x < s.mn.x || p.x > s.mx.x || p.y < s.mn.y || p.y > s.mx.y || p.z < s.mn.z || p.z > s.mx.z) continue;
    _l.copy(p).applyMatrix4(s.inv);
    if (Math.abs(_l.x) < s.hx && Math.abs(_l.y) < s.hy && Math.abs(_l.z) < s.hz) return true;
  }
  return false;
}
function faceSeen(c, n, corners) {
  const d0 = n.x * c.x + n.y * c.y + n.z * c.z + 0.01;
  let ok = false;
  for (const R of REGION) { if ((n.x > 0 ? R[1] : R[0]) * n.x + (n.y > 0 ? R[3] : R[2]) * n.y + (n.z > 0 ? R[5] : R[4]) * n.z > d0) { ok = true; break; } }
  if (!ok) return false;
  _q.copy(c).addScaledVector(n, 0.03); if (!inSolid(_q)) return true;
  for (const p of corners) { _q.copy(p).lerp(c, 0.12).addScaledVector(n, 0.03); if (!inSolid(_q)) return true; }
  return false;
}
class Geo {
  constructor(k) { this.key = (k || '').split('|')[0]; this.p = []; this.n = []; this.u = []; this.i = []; this.boxes = []; }
  box(M, sx, sy, sz, tile = 1, skip = 0) {
    const b = { M: M.clone(), sx, sy, sz, tile, skip, uo: this.uo, vo: this.vo };
    this.boxes.push(b);
    if (!NON_SOLID.has(this.key) && Math.min(sx, sy, sz) >= 0.06) addSolid(b);
  }
  emit() {
    const t0 = performance.now();
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3(), cw = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (const b of this.boxes) {
      const { M, sx, sy, sz, tile, skip } = b, hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const F = [
        [[1, 0, 0], [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]], sz, sy],
        [[-1, 0, 0], [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]], sz, sy],
        [[0, 1, 0], [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]], sx, sz],
        [[0, -1, 0], [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]], sx, sz],
        [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], sx, sy],
        [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]], sx, sy],
      ];
      const nm = new THREE.Matrix3().getNormalMatrix(M);
      for (let k = 0; k < 6; k++) {
        if (skip & (1 << k)) continue;
        const f = F[k]; CULL.faces++;
        n.set(...f[0]).applyMatrix3(nm).normalize();
        c.set(0, 0, 0); f[1].forEach((q, j) => { cw[j].set(...q).applyMatrix4(M); c.add(cw[j]); }); c.multiplyScalar(0.25);
        if (!faceKeep(c, n, cw)) { CULL.cut++; continue; }
        const o = this.p.length / 3, uw = f[2] / tile, vh = f[3] / tile;
        const uvs = [[0, 0], [uw, 0], [uw, vh], [0, vh]];
        for (let j = 0; j < 4; j++) { this.p.push(cw[j].x, cw[j].y, cw[j].z); this.n.push(n.x, n.y, n.z); this.u.push(uvs[j][0] + b.uo, uvs[j][1] + b.vo); }
        this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    this.boxes = [];
    CULL.ms += performance.now() - t0;
  }
  quad(a, b, c, d, uvs) {
    const o = this.p.length / 3; const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    for (const q of [a, b, c, d]) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); }
    this.u.push(...uvs); this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  mesh(mat) {
    this.emit();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); scene.add(m); return m;
  }
}
// where you can be: walking area (and flying above it) plus every viewpoint button
function setRegion(boxes) {
  const top = 2.3; WALK_BOXES = boxes;
  REGION = boxes.map(b => [b[0], b[1], 0.3, top, b[2], b[3]]);
  for (const s of spots) REGION.push([s.p[0] - 0.5, s.p[0] + 0.5, s.p[1] - 0.5, s.p[1] + 0.5, s.p[2] - 0.5, s.p[2] + 0.5]);
  FLY_TOP = top;
}
let FLY_TOP = 2.3, WALK_BOXES = [];
function flyOK(p) { return (walkable(p.x, p.z) && p.y <= FLY_TOP) || spots.some(s => s.fly && Math.hypot(p.x - s.p[0], p.y - s.p[1], p.z - s.p[2]) < 4); }
// ---------- what you can see from where you walk (worked out offline, saved in vis.bin) ----------
const BAKEVIS = location.search.includes('bakevis');
const VIS = { F: 0, T: 0, fb: null, tb: null };
let FACE_I = 0, TILE_I = 0;
const BAKE = { faces: [], tiles: [], keepT: [] };
async function loadVis() {
  if (BAKEVIS) return;
  try { const r = await fetch('./vis.bin'); if (!r.ok) return; const buf = await r.arrayBuffer(); const h = new Uint32Array(buf, 0, 2); VIS.F = h[0]; VIS.T = h[1]; VIS.fb = new Uint8Array(buf, 8, Math.ceil(VIS.F / 8)); VIS.tb = new Uint8Array(buf, 8 + Math.ceil(VIS.F / 8), Math.ceil(VIS.T / 8)); } catch (e) { }
}
const bit = (b, i) => (b[i >> 3] >> (i & 7)) & 1;
function quickSeen(c, n, corners) {
  const d0 = n.x * c.x + n.y * c.y + n.z * c.z + 0.01;
  let ok = false;
  for (const R of REGION) { if ((n.x > 0 ? R[1] : R[0]) * n.x + (n.y > 0 ? R[3] : R[2]) * n.y + (n.z > 0 ? R[5] : R[4]) * n.z > d0) { ok = true; break; } }
  if (!ok || !corners) return ok;
  _q.copy(c).addScaledVector(n, 0.03); if (!inSolid(_q)) return true;
  for (const p of corners) { _q.copy(p).lerp(c, 0.12).addScaledVector(n, 0.03); if (!inSolid(_q)) return true; }
  return false;
}
function faceKeep(c, n, corners) {
  const i = FACE_I++;
  if (VIS.fb) return !bit(VIS.fb, i);
  if (!REGION) return true;
  const ok = quickSeen(c, n, corners);
  if (ok && BAKEVIS) BAKE.faces.push({ i, c: c.clone(), n: n.clone() });
  return ok;
}
function tilesKeep(list) {
  return list.filter(m => {
    const i = TILE_I++;
    if (VIS.tb) return !bit(VIS.tb, i);
    if (m.eave) { if (BAKEVIS) BAKE.keepT.push(i); return true; }
    if (!REGION) return true;
    const c = new THREE.Vector3().setFromMatrixPosition(m), n = new THREE.Vector3(m.elements[4], m.elements[5], m.elements[6]).normalize();
    const ok = quickSeen(c, n, null);
    if (ok && BAKEVIS) BAKE.tiles.push({ i, c, n });
    return ok;
  });
}
let _stamp = 0;
const _la = new THREE.Vector3(), _lb = new THREE.Vector3();
function segHits(a, b, s) {
  if (Math.max(a.x, b.x) < s.mn.x || Math.min(a.x, b.x) > s.mx.x || Math.max(a.y, b.y) < s.mn.y || Math.min(a.y, b.y) > s.mx.y || Math.max(a.z, b.z) < s.mn.z || Math.min(a.z, b.z) > s.mx.z) return false;
  _la.copy(a).applyMatrix4(s.inv); _lb.copy(b).applyMatrix4(s.inv);
  let t0 = 0, t1 = 1; const h = [s.hx, s.hy, s.hz], A = [_la.x, _la.y, _la.z], D = [_lb.x - _la.x, _lb.y - _la.y, _lb.z - _la.z];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(D[k]) < 1e-9) { if (A[k] < -h[k] || A[k] > h[k]) return false; continue; }
    let u = (-h[k] - A[k]) / D[k], v = (h[k] - A[k]) / D[k]; if (u > v) { const w = u; u = v; v = w; }
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return true;
}
function segFree(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.0)); _stamp++;
  for (let s = 0; s <= steps; s++) {
    const x = a.x + dx * s / steps, z = a.z + dz * s / steps;
    const cell = SGRID.get(Math.floor(x / SCELL) * 100003 + Math.floor(z / SCELL)); if (!cell) continue;
    for (const id of cell) { const S = SOLIDS[id]; if (S.st === _stamp) continue; S.st = _stamp; if (segHits(a, b, S)) return false; }
  }
  return true;
}
function bakeVis(walkBoxes) {
  const t0 = performance.now();
  const VP = [];
  for (const [x0, x1, z0, z1] of walkBoxes) for (let x = x0 + 0.5; x <= x1 - 0.5; x += 2) for (const fz of [0.08, 0.5, 0.92]) for (const y of [1.1, 2.1]) VP.push(new THREE.Vector3(x, y, z0 + (z1 - z0) * fz));
  for (const s of spots) VP.push(new THREE.Vector3(...s.p));
  VP.sort((a, b) => a.x - b.x);
  const xs = VP.map(v => v.x);
  const lower = x => { let lo = 0, hi = xs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (xs[m] < x) lo = m + 1; else hi = m; } return lo; };
  const a = new THREE.Vector3();
  const seen = (c, n, off) => {
    a.copy(c).addScaledVector(n, off);
    const front = v => n.x * (v.x - c.x) + n.y * (v.y - c.y) + n.z * (v.z - c.z) > 0;
    let i = lower(c.x), j = i - 1, tested = 0;
    while ((i < VP.length || j >= 0) && tested < 28) {
      for (const k of [i, j]) { if (k < 0 || k >= VP.length) continue; const v = VP[k]; if (!front(v)) continue; tested++; if (segFree(a, v)) return true; }
      i++; j--;
    }
    for (let r = 0; r < 14; r++) { const v = VP[(r * 7919 + Math.floor(c.x * 13) + 1e6) % VP.length]; if (front(v) && segFree(a, v)) return true; }
    return false;
  };
  const fb = new Uint8Array(Math.ceil(FACE_I / 8)).fill(255), tb = new Uint8Array(Math.ceil(TILE_I / 8)).fill(255);
  const clr = (b, i) => { b[i >> 3] &= ~(1 << (i & 7)); };
  let vf = 0, vt = 0;
  for (const f of BAKE.faces) if (seen(f.c, f.n, 0.03)) { clr(fb, f.i); vf++; }
  for (const t of BAKE.tiles) if (seen(t.c, t.n, 0.15)) { clr(tb, t.i); vt++; }
  for (const i of BAKE.keepT) clr(tb, i);
  const out = new Uint8Array(8 + fb.length + tb.length); new Uint32Array(out.buffer, 0, 2).set([FACE_I, TILE_I]); out.set(fb, 8); out.set(tb, 8 + fb.length);
  window.__visStats = { faces: FACE_I, faceCand: BAKE.faces.length, faceSeen: vf, tiles: TILE_I, tileCand: BAKE.tiles.length, tileSeen: vt, vp: VP.length, ms: Math.round(performance.now() - t0) };
  let s = ''; for (let k = 0; k < out.length; k++) s += String.fromCharCode(out[k]); window.__vis = btoa(s);
}

Geo.prototype.uo = 0; Geo.prototype.vo = 0;
const G = {}; const geo = k => G[k] || (G[k] = new Geo(k));
const CELL = (x, z) => Math.floor(x / 60) + ':' + (z < -12 ? 'a' : z > 12 ? 'c' : 'b');
const geoAt = (k, x, z) => geo(k + '|' + CELL(x, z));
const tris = () => Object.values(G).reduce((a, g) => a + g.i.length / 3, 0);

// ---------- instanced pieces ----------
const INST = {}; // key -> {geom, mat, list:[]}
function inst(key, geom, mat) { return INST[key] || (INST[key] = { geom, mat, list: [] }); }
function roundTileGeom() {
  // 丸瓦: half cylinder, axis along local z (down-slope), radius 0.075, length 0.3
  const g = new THREE.CylinderGeometry(0.075, 0.075, 0.31, 12, 1, true, -Math.PI / 2, Math.PI);
  g.rotateX(-Math.PI / 2);
  return g;
}
function lanternGeom() {
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(0.16 * Math.sin(Math.PI * (0.12 + 0.76 * t)) + 0.02, -0.22 + 0.44 * t)); }
  return new THREE.LatheGeometry(pts, 24);
}

// ---------- house builder ----------
function frameOf(S, d, nrm) { const m = new THREE.Matrix4().makeBasis(d, UP, nrm); m.setPosition(S); return m; }
const tmp = new THREE.Matrix4();
function B(H, key, x, y, z, sx, sy, sz, tile, rot) {
  const m = H.M.clone().multiply(tmp.makeTranslation(x, y, z));
  if (rot) m.multiply(new THREE.Matrix4().makeRotationFromEuler(rot));
  geoAt(key, m.elements[12], m.elements[14]).box(m, sx, sy, sz, tile || 1);
}
const LP = (H, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(H.M);
function wallHoles(H, key, w, y0, y1, holes, tile, z = -0.1, t = 0.2) {
  holes = holes.slice().sort((a, b) => a.x0 - b.x0);
  let x = 0;
  const seg = (xa, xb, ya, yb) => { if (xb - xa > 0.005 && yb - ya > 0.005) B(H, key, (xa + xb) / 2, (ya + yb) / 2, z, xb - xa, yb - ya, t, tile); };
  for (const h of holes) { seg(x, h.x0, y0, y1); seg(h.x0, h.x1, y0, h.yb); seg(h.x0, h.x1, h.yt, y1); x = h.x1; }
  seg(x, w, y0, y1);
}
const acSpots = [], arcadeSpots = [], eateries = [], tables = [];
let signCount = 0, scooterCount = 0;
function quadL(H, key, a, b, c, d, uvs) { const p = LP(H, ...a); geoAt(key, p.x, p.z).quad(p, LP(H, ...b), LP(H, ...c), LP(H, ...d), uvs); }
function vSign(H, x, y0, sh, wid = 0.8, yj = 0, lean = 0) {
  const S = { M: H.M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y0, 0)).multiply(new THREE.Matrix4().makeRotationY(yj)).multiply(new THREE.Matrix4().makeRotationZ(lean)) };
  const i = Math.floor(rnd() * VSIGNS.length), z0 = 0.14, z1 = 0.14 + wid, uv = SIGN.v(i), th = rr(0.16, 0.26);
  B(S, 'alu', 0, sh / 2, (z0 + z1) / 2, th, sh, z1 - z0, 1);
  quadL(S, 'sign', [th / 2 + 0.005, 0, z1], [th / 2 + 0.005, 0, z0], [th / 2 + 0.005, sh, z0], [th / 2 + 0.005, sh, z1], uv);
  quadL(S, 'sign', [-th / 2 - 0.005, 0, z0], [-th / 2 - 0.005, 0, z1], [-th / 2 - 0.005, sh, z1], [-th / 2 - 0.005, sh, z0], uv);
  for (const yy of [0.4, sh - 0.4]) B(S, 'iron', 0, yy, 0.07, 0.06, 0.06, 0.16);
  signCount++;
}
function hSign(H, x0, x1, y0, y1, tilt = 0, zo = 0) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2, hh = (y1 - y0) / 2;
  const S = { M: H.M.clone().multiply(new THREE.Matrix4().makeTranslation(cx, cy, zo)).multiply(new THREE.Matrix4().makeRotationX(tilt)) };
  const i = Math.floor(rnd() * HSIGNS.length), z = 0.2;
  B(S, 'alu', 0, 0, 0.11, 2 * hw, 2 * hh, 0.16, 1);
  quadL(S, 'sign', [-hw, -hh, z], [hw, -hh, z], [hw, hh, z], [-hw, hh, z], SIGN.h(i));
  signCount++;
}
function cageBox(H, x0, x1, y0, y1, zb, zf, key) {
  const bw = 0.018, sides = zf - zb > 0.06;
  B(H, key, (x0 + x1) / 2, y0, zf, x1 - x0, 0.035, 0.035); B(H, key, (x0 + x1) / 2, y1, zf, x1 - x0, 0.035, 0.035);
  for (const x of [x0, x1]) B(H, key, x, (y0 + y1) / 2, zf, 0.035, y1 - y0, 0.035);
  const n = Math.max(2, Math.round((x1 - x0) / 0.11));
  for (let k = 1; k < n; k++) B(H, key, x0 + k * (x1 - x0) / n, (y0 + y1) / 2, zf, bw, y1 - y0, bw);
  for (const t of [0.34, 0.67]) B(H, key, (x0 + x1) / 2, y0 + (y1 - y0) * t, zf, x1 - x0, 0.022, 0.022);
  if (!sides) return;
  for (const x of [x0, x1]) {
    for (const y of [y0, y1]) B(H, key, x, y, (zb + zf) / 2, 0.03, 0.03, zf - zb);
    const m = Math.max(1, Math.round((zf - zb) / 0.11));
    for (let k = 1; k < m; k++) B(H, key, x, (y0 + y1) / 2, zb + k * (zf - zb) / m, bw, y1 - y0, bw);
  }
  for (let x = x0 + 0.15; x < x1 - 0.05; x += 0.22) B(H, key, x, y1, (zb + zf) / 2, 0.02, 0.02, zf - zb);
  B(H, key, (x0 + x1) / 2, y0 - 0.01, (zb + zf) / 2, x1 - x0, 0.015, zf - zb);
}
function win(H, cx, y, ww, wh, cage) {
  B(H, 'dark', cx, y, -0.55, ww, wh, 0.02);
  B(H, 'glass', cx, y, -0.14, ww - 0.06, wh - 0.06, 0.02);
  for (const s of [-1, 1]) B(H, 'alu', cx + s * (ww / 2 - 0.025), y, -0.12, 0.05, wh, 0.06);
  for (const s of [-1, 1]) B(H, 'alu', cx, y + s * (wh / 2 - 0.025), -0.12, ww, 0.05, 0.06);
  B(H, 'alu', cx + rr(-0.15, 0.15), y, -0.11, 0.045, wh, 0.05);
  B(H, 'curb', cx, y - wh / 2 - 0.035, 0.04, ww + 0.12, 0.07, 0.16, 1);
  if (cage) cageBox(H, cx - ww / 2 - 0.08, cx + ww / 2 + 0.08, y - wh / 2 - 0.1, y + wh / 2 + 0.14, 0, rr(0.32, 0.48), cage);
}
function windowAC(H, x, y) {
  B(H, 'acbody', x, y, 0.12, 0.62, 0.42, 0.56, 0.5);
  for (let k = 0; k < 7; k++) B(H, 'iron', x, y - 0.17 + k * 0.055, 0.405, 0.56, 0.02, 0.02);
  B(H, 'iron', x - 0.2, y - 0.24, 0.25, 0.04, 0.06, 0.3); B(H, 'iron', x + 0.2, y - 0.24, 0.25, 0.04, 0.06, 0.3);
}
function waterTank(H, x, z, blue) {
  const P = H.M.clone().multiply(tmp.makeTranslation(x, H.top + 0.12, z));
  const S = { M: P };
  for (const a of [-1, 1]) for (const b of [-1, 1]) B(S, 'iron', a * 0.45, 0.5, b * 0.45, 0.05, 1.0, 0.05);
  for (const b of [-1, 1]) { B(S, 'iron', 0, 1.0, b * 0.45, 0.95, 0.05, 0.05); B(S, 'iron', b * 0.45, 1.0, 0, 0.05, 0.05, 0.95); }
  B(S, 'iron', 0, 0.35, 0.45, 0.95, 0.04, 0.04);
  inst(blue ? 'tankB' : 'tankS', TANK, blue ? MAT.blueTank : MAT.steel).list.push(P.clone().multiply(tmp.makeTranslation(0, 1.03, 0)));
  B(S, 'pvc', 0.4, 0.5, -0.5, 0.06, 1.0, 0.06);
}
let TANK = null;
function tankGeom() {
  const p = [[0, 0], [0.5, 0], [0.56, 0.06]]; for (let k = 0; k < 4; k++) { const y = 0.1 + k * 0.33; p.push([0.56, y], [0.585, y + 0.02], [0.585, y + 0.05], [0.56, y + 0.07]); }
  p.push([0.56, 1.42], [0.45, 1.55], [0.25, 1.62], [0.12, 1.64], [0.12, 1.72], [0, 1.72]);
  return new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), 28);
}
function shed(H, w, D) {
  const k = pick(['corr', 'corrG', 'corrW', 'corr']); const h = 2.5, z0 = -rr(1.2, 2.5), z1 = -D + 0.6;
  const y = H.top + 0.12;
  B(H, k, w / 2, y + h / 2, (z0 + z1) / 2, w - 0.3, h, z0 - z1, 1.1);
  B(H, k, w / 2, y + h + 0.12, (z0 + z1) / 2, w - 0.1, 0.06, z0 - z1 + 0.5, 1.1, new THREE.Euler(0.05, 0, 0));
  B(H, 'alu', w / 2, y + 1.4, z0 + 0.01, 1.2, 1.0, 0.04); B(H, 'glass', w / 2, y + 1.4, z0 + 0.03, 1.1, 0.9, 0.02);
}
function colAt(H, x) {
  B(H, H.colKey, x, H.gh / 2, -0.25, 0.5, H.gh, 0.5, 2);
  B(H, 'curb', x, 0.1, -0.25, 0.56, 0.2, 0.56, 1);
}
let houseNo = 0;
function house(S, d, nrm, w, floors) {
  const H = { M: frameOf(S, d, nrm), w, d, nrm };
  houseNo++;
  const fh = rr(2.95, 3.45), gh = rr(3.6, 4.3), D = 13;
  const fk = 'f' + Math.floor(rnd() * FACADES.length);
  const flk = 'fl' + Math.floor(rnd() * FLOORS.length);
  const fl = rr(0.08, 0.38);
  const top = gh + (floors - 1) * fh;
  Object.assign(H, { gh, top, fk, fl, colKey: chance(0.45) ? 'col' : fk });
  const cageKey = pick(['iron', 'iron', 'ironW', 'ironG']);
  // structure
  B(H, 'side', w / 2, (gh + top) / 2, -D / 2 - 0.25, w - 0.02, top - gh, D - 0.5, 2);
  B(H, 'curb', w / 2, top + 0.06, -D / 2, w, 0.12, D, 2);
  // arcade
  B(H, flk, w / 2, fl / 2, -AD / 2, w, fl, AD, 0.8);
  colAt(H, 0);
  B(H, 'ceil', w / 2, gh - 0.05, -AD / 2, w, 0.1, AD, 2);
  B(H, fk, w / 2, gh - 0.35, -0.2, w, 0.5, 0.4, 2);
  B(H, 'tube', w / 2, gh - 0.12, -AD / 2, 1.2, 0.035, 0.035);
  // shop front
  let type = pick(['shop', 'shop', 'eatery', 'closed', 'closed', 'glass', 'glass']);
  if (houseNo === 6) type = 'eatery';
  const oh = 3.0, zf = -AD;
  for (const s of [0.175, w - 0.175]) B(H, fk, s, gh / 2, zf - 0.1, 0.35, gh, 0.2, 2);
  B(H, fk, w / 2, (fl + oh + gh) / 2, zf - 0.1, w, gh - fl - oh, 0.2, 2);
  if (type === 'closed') {
    B(H, chance(0.6) ? 'shutter' : 'shutterG', w / 2, fl + oh / 2, zf - 0.02, w - 0.7, oh, 0.04, 2);
    B(H, 'shutter', w / 2, fl + oh + 0.1, zf + 0.12, w - 0.6, 0.35, 0.3, 1);
  } else {
    const RD = 6, z0 = zf, y = fl;
    B(H, 'shutter', w / 2, y + oh - 0.18, z0 + 0.15, w - 0.6, 0.36, 0.3, 1);
    B(H, 'infloor', w / 2, y - 0.02, z0 - RD / 2, w - 0.7, 0.04, RD, 1.5);
    B(H, 'inwall', w / 2, y + oh + 0.05, z0 - RD / 2, w - 0.7, 0.1, RD, 2);
    for (const s of [0.4, w - 0.4]) B(H, 'inwall', s, y + oh / 2, z0 - RD / 2, 0.1, oh, RD, 2);
    B(H, 'inwall', w / 2, y + oh / 2, z0 - RD, w - 0.7, oh, 0.1, 2);
    for (let k = 0; k < 3; k++) B(H, 'tube', w / 2, y + oh - 0.03, z0 - 1 - k * 1.8, 0.05, 0.04, 1.2);
    if (type === 'shop') {
      for (const s of [0.78, w - 0.78]) B(H, 'goods', s, y + 1.0, z0 - RD / 2 - 0.4, 0.6, 2.0, RD - 1.6, 1);
      if (w > 4.4) B(H, 'goods', w / 2, y + 0.7, z0 - RD / 2 - 0.3, 0.7, 1.4, RD - 2.8, 1);
      B(H, 'goods', w / 2, y + 1.1, z0 - RD + 0.35, w - 1.4, 2.2, 0.5, 1);
      B(H, 'counter', 0.95, y + 0.48, z0 - 0.9, 0.7, 0.95, 1.4, 1);
      arcadeSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(rr(0.8, w - 0.8), fl, -AD + 0.5)), kind: pick(['crate', 'crate', 'gallon', 'box', 'basket']) });
    } else if (type === 'glass') {
      B(H, 'shopglass', w / 2, y + oh / 2, z0 + 0.02, w - 0.7, oh, 0.03);
      for (const xx of [0.36, w / 2 - 0.45, w / 2 + 0.45, w - 0.36]) B(H, 'alu', xx, y + oh / 2, z0 + 0.03, 0.05, oh, 0.06);
      B(H, 'alu', w / 2, y + 2.3, z0 + 0.03, w - 0.7, 0.05, 0.06);
      B(H, 'counter', w / 2, y + 0.55, z0 - RD + 1.4, w - 1.8, 1.1, 0.6, 1);
      B(H, 'goods', w / 2, y + 1.4, z0 - RD + 0.3, w - 1.6, 1.8, 0.4, 1);
      arcadeSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(0.75, fl, -AD + 0.35)), kind: 'plant' });
    } else { // eatery
      B(H, 'steel', w / 2 - 0.2, y + 0.45, z0 + 0.55, w - 1.4, 0.9, 0.7, 1);
      B(H, 'steel', w / 2 - 0.2, y + 1.45, z0 + 0.4, w - 1.4, 0.04, 0.4, 1);
      for (let k = 0; k < 3; k++) inst('pot', POT, MAT.steel).list.push(H.M.clone().multiply(tmp.makeTranslation(0.9 + k * (w - 2.2) / 2, y + 0.9, z0 + 0.55)));
      B(H, 'counter', w / 2, y + 0.4, z0 - 3, w - 1.2, 0.8, 0.5, 1);
      hSignAt(H, w / 2 - 0.2, y + 2.25, z0 + 0.2, w - 1.4);
      eateries.push({ M: H.M.clone(), w, nrm });
      arcadeSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(w - 0.55, fl, -AD + 0.6)), kind: 'lpg' });
      for (let t = 0; t < (w > 4.6 ? 2 : 1); t++) tables.push({ H: { M: H.M.clone(), fl }, x: 1.1 + t * 1.9 + rr(-0.2, 0.2), z: -1.6 + rr(-0.3, 0.3), r: rr(-0.4, 0.4) });
    }
  }
  // arcade life: scooters, clutter, plants
  if (chance(0.45)) { const yaw = Math.atan2(-d.z, d.x); for (let k = 0; k < (chance(0.4) ? 2 : 1); k++) placeScooter(LP(H, rr(0.9, w - 0.9), fl, -rr(0.7, 1.4)), yaw + (chance(0.5) ? 0 : Math.PI) + rr(-0.35, 0.35)); }
  const nc = Math.floor(rnd() * 4);
  for (let k = 0; k < nc; k++) arcadeSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(rr(0.5, w - 0.5), fl, -rr(0.3, AD - 0.4))), kind: pick(['plant', 'plant', 'trash', 'stool', 'power', 'crate', 'box', 'gallon', 'basket']) });
  if (chance(0.2)) { const n = 3 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) arcadeSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(0.5 + k * (w - 1) / n + rr(-0.1, 0.1), fl, -AD + 0.35 + rr(-0.05, 0.1))), kind: 'plant' }); }
  if (chance(0.18)) inst('hose', HOSE, MAT.hose).list.push(H.M.clone().multiply(tmp.makeTranslation(0.0, 1.0, -0.52)).multiply(new THREE.Matrix4().makeRotationY(rr(-0.2, 0.2))));
  // upper facade can sit back or stick out a little
  const zo = pick([0, 0, 0, 0, -0.3, -0.2, 0.22, 0.15]);
  if (zo) { H.M = H.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, zo)); if (zo > 0) B(H, fk, w / 2, gh + 0.06, -zo / 2, w, 0.12, zo + 0.02, 2); }
  const ph = rr(0.5, 1.4);
  B(H, fk, w / 2, top + ph / 2, -0.1, w, ph, 0.2, 2);
  B(H, 'curb', w / 2, top + ph + 0.02, -0.1, w + 0.04, 0.06, 0.26, 1);
  // horizontal sign above the arcade: uneven sizes, heights and tilts
  if (chance(0.85)) { const sw = (w - 0.3) * rr(0.55, 1), x0 = 0.15 + rr(0, w - 0.3 - sw), y0 = gh + rr(-0.05, 0.25), sh = Math.min(rr(0.6, 1.05), gh + 1.0 - y0); hSign(H, x0, x0 + sw, y0, y0 + sh, rr(-0.14, 0.03), rr(0, 0.18)); }
  if (chance(0.12) && floors > 3) { const sw = rr(2.5, w - 0.4), x0 = rr(0.2, w - 0.2 - sw); hSign(H, x0, x0 + sw, top + ph + 0.4, top + ph + 0.4 + sw / 3.2, 0, -0.2); for (const xx of [x0 + 0.3, x0 + sw - 0.3]) B(H, 'iron', xx, top + ph / 2 + 0.3, -0.35, 0.06, ph + 0.6, 0.06); }
  // upper floors
  for (let f = 1; f < floors; f++) {
    const y0 = gh + (f - 1) * fh;
    B(H, 'curb', w / 2, y0 + fh, 0.04, w, 0.1, 0.12, 1);
    if (chance(0.28)) { // recessed balcony enclosed by an iron cage
      const bd = 1.1;
      for (const s of [0.08, w - 0.08]) B(H, fk, s, y0 + fh / 2, -bd / 2, 0.16, fh, bd, 2);
      B(H, fk, w / 2, y0 + fh - 0.12, -bd / 2, w, 0.24, bd, 2);
      B(H, 'curb', w / 2, y0 + 0.05, -bd / 2, w, 0.1, bd, 1);
      B(H, fk, w / 2, y0 + 0.5, -0.06, w - 0.32, 1.0, 0.12, 2);
      B(H, fk, w / 2, y0 + fh / 2, -bd - 0.1, w, fh, 0.2, 2);
      B(H, 'dark', w / 2, y0 + 1.2, -bd + 0.02, w - 1.2, 2.2, 0.02); B(H, 'glass', w / 2, y0 + 1.2, -bd + 0.05, w - 1.2, 2.2, 0.02);
      for (const xx of [0.6, w / 2, w - 0.6]) B(H, 'alu', xx, y0 + 1.2, -bd + 0.07, 0.05, 2.2, 0.05);
      B(H, 'alu', w / 2, y0 + 2.3, -bd + 0.07, w - 1.2, 0.05, 0.05);
      cageBox(H, 0.16, w - 0.16, y0 + 1.0, y0 + fh - 0.24, 0.0, 0.06, cageKey);
      B(H, 'alu', w / 2, y0 + fh - 0.45, -0.6, w - 0.4, 0.025, 0.025);
      const n = 3 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) { const cw = rr(0.3, 0.6), ch = rr(0.45, 0.8); Geo.prototype.uo = Math.floor(rnd() * 8) / 8 + 0.01; B(H, 'cloth', 0.4 + (k + 0.5) * (w - 0.8) / n, y0 + fh - 0.47 - ch / 2, -0.6 + rr(-0.05, 0.05), cw, ch, 0.01, 8); Geo.prototype.uo = 0; }
      if (chance(0.5)) arcadeSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(rr(0.6, w - 0.6), y0 + 0.1, -0.6)), kind: 'plant' });
      continue;
    }
    const n = w < 4.6 ? 1 : 2, wh = 1.5, cy = y0 + 1.05 + wh / 2;
    const ww = n === 1 ? Math.min(2.4, w - 1.5) : Math.min(1.7, (w - 1.8) / 2);
    const holes = [];
    const cage = chance(0.68) ? cageKey : null;
    for (let k = 0; k < n; k++) {
      const cx = n === 1 ? w / 2 + 0.2 : w / 2 + (k ? 1 : -1) * (ww / 2 + 0.25) + 0.1;
      holes.push({ x0: cx - ww / 2, x1: cx + ww / 2, yb: cy - wh / 2, yt: cy + wh / 2 });
      win(H, cx, cy, ww, wh, cage);
    }
    wallHoles(H, fk, w, y0, y0 + fh, holes, 2);
    const r = rnd();
    if (r < 0.35) windowAC(H, chance(0.6) ? w - 0.5 : 0.55, y0 + rr(0.45, 0.75));
    else if (r < 0.65) acSpots.push({ M: H.M.clone().multiply(tmp.makeTranslation(chance(0.65) ? w - 0.55 : 0.6, y0 + rr(0.15, 0.4), 0.3)), rust: chance(0.35) });
  }
  if (chance(0.55)) B(H, 'pvc', w - 0.1, (gh + top) / 2, 0.06, 0.09, top - gh + 1, 0.09);
  // vertical sign
  if (chance(0.75) && floors > 2) { const y0 = gh + rr(0.9, 1.8), sh = Math.min(top - y0 - 0.2, rr(1.8, 6.5)); if (sh > 1.4) vSign(H, chance(0.7) ? 0.32 : w - 0.3, y0, sh, rr(0.5, 1.15), rr(-0.07, 0.07), rr(-0.035, 0.035)); }
  if (chance(0.22) && floors > 3) { const y0 = gh + rr(2, 4), sh = Math.min(top - y0 - 0.2, rr(1.5, 3)); if (sh > 1.2) vSign(H, w - 0.3, y0, sh, rr(0.45, 0.8), rr(-0.08, 0.08), rr(-0.04, 0.04)); }
  // roof top
  const r = rnd();
  if (r < 0.38) shed(H, w, D);
  if (r > 0.25 || chance(0.4)) waterTank(H, rr(1, w - 1), -rr(D * 0.55, D - 1.2), chance(0.35));
  if (chance(0.3)) B(H, 'iron', rr(0.5, w - 0.5), top + 2.2, -1.5, 0.03, 4, 0.03);
  return H;
}
function hSignAt(H, cx, cy, z, sw) {
  const i = Math.floor(rnd() * HSIGNS.length), sh = sw / 4;
  B(H, 'alu', cx, cy, z - 0.05, sw, sh, 0.06, 1);
  quadL(H, 'sign', [cx - sw / 2, cy - sh / 2, z], [cx + sw / 2, cy - sh / 2, z], [cx + sw / 2, cy + sh / 2, z], [cx - sw / 2, cy + sh / 2, z], SIGN.h(i));
}
// ---------- scooter (built once, instanced) ----------
let SC = null, POT = null, STOOL = null, HOSE = null;
function scooterGeoms() {
  const ni = g => g.index ? g.toNonIndexed() : g;
  const ex = (draw, depth, bev = 0.03) => { const sh = new THREE.Shape(); draw(sh); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 5, curveSegments: 12 }); g.translate(0, 0, -depth / 2); return ni(g); };
  const at = (g, x, y, z) => { g.translate(x, y, z); return ni(g); };
  const body = [
    ex(s => { s.moveTo(-0.20, 0.30); s.lineTo(0.30, 0.30); s.lineTo(0.30, 0.37); s.lineTo(-0.10, 0.38); s.quadraticCurveTo(-0.22, 0.40, -0.28, 0.58); s.quadraticCurveTo(-0.32, 0.71, -0.45, 0.72); s.lineTo(-0.88, 0.74); s.quadraticCurveTo(-1.0, 0.74, -0.99, 0.62); s.quadraticCurveTo(-0.97, 0.48, -0.84, 0.40); s.quadraticCurveTo(-0.62, 0.32, -0.20, 0.30); }, 0.34, 0.05),
    ex(s => { s.moveTo(0.27, 0.30); s.lineTo(0.42, 0.30); s.quadraticCurveTo(0.56, 0.42, 0.61, 0.70); s.quadraticCurveTo(0.65, 0.92, 0.60, 1.0); s.quadraticCurveTo(0.52, 1.02, 0.47, 0.95); s.quadraticCurveTo(0.40, 0.66, 0.30, 0.45); s.lineTo(0.27, 0.30); }, 0.4, 0.04),
    ex(s => { s.moveTo(0.42, 0.97); s.lineTo(0.64, 0.97); s.quadraticCurveTo(0.74, 1.02, 0.70, 1.09); s.quadraticCurveTo(0.60, 1.15, 0.46, 1.12); s.quadraticCurveTo(0.40, 1.05, 0.42, 0.97); }, 0.24, 0.035),
    ex(s => { s.moveTo(0.50, 0.38); s.quadraticCurveTo(0.67, 0.52, 0.88, 0.37); s.lineTo(0.86, 0.33); s.quadraticCurveTo(0.67, 0.46, 0.53, 0.34); s.lineTo(0.50, 0.38); }, 0.13, 0.015),
  ];
  const black = [], chrome = [];
  for (const x of [0.67, -0.62]) {
    black.push(at(new THREE.TorusGeometry(0.175, 0.062, 14, 36), x, 0.24, 0));
    chrome.push(at(new THREE.CylinderGeometry(0.125, 0.125, 0.09, 28).rotateX(Math.PI / 2), x, 0.24, 0));
    for (let k = 0; k < 5; k++) chrome.push(at(new THREE.BoxGeometry(0.02, 0.24, 0.02).rotateZ(k * Math.PI / 5), x, 0.24, 0.05));
  }
  chrome.push(at(new THREE.CylinderGeometry(0.11, 0.11, 0.012, 24).rotateX(Math.PI / 2), 0.67, 0.24, -0.07));
  black.push(ex(s => { s.moveTo(-0.97, 0.74); s.lineTo(-0.30, 0.72); s.quadraticCurveTo(-0.24, 0.76, -0.30, 0.82); s.quadraticCurveTo(-0.45, 0.86, -0.60, 0.86); s.quadraticCurveTo(-0.80, 0.90, -0.94, 0.86); s.quadraticCurveTo(-1.01, 0.82, -0.97, 0.74); }, 0.28, 0.05));
  black.push(at(new THREE.BoxGeometry(0.5, 0.012, 0.3), 0.04, 0.385, 0));
  for (const s of [-1, 1]) {
    black.push(at(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 12).rotateX(Math.PI / 2), 0.52, 1.07, s * 0.3));
    chrome.push(at(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 6).rotateZ(0.12).rotateX(-s * 0.25), 0.5, 1.19, s * 0.25));
    black.push(at(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 16).rotateZ(Math.PI / 2).scale(1, 1, 1.5), 0.49, 1.3, s * 0.29));
    black.push(at(new THREE.BoxGeometry(0.05, 0.04, 0.06), 0.6, 0.93, s * 0.2));
  }
  chrome.push(at(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 10).rotateX(Math.PI / 2), 0.52, 1.07, 0));
  chrome.push(at(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 12).rotateZ(0.12), 0.63, 0.6, 0.07));
  chrome.push(at(new THREE.CylinderGeometry(0.026, 0.026, 0.72, 12).rotateZ(0.12), 0.63, 0.6, -0.07));
  chrome.push(at(new THREE.CylinderGeometry(0.042, 0.034, 0.52, 16).rotateZ(Math.PI / 2 - 0.15), -0.68, 0.33, -0.2));
  chrome.push(at(new THREE.TorusGeometry(0.15, 0.013, 8, 20, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), -0.86, 0.87, 0));
  chrome.push(at(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6).rotateX(0.9), -0.3, 0.16, -0.15));
  const lamp = [at(new THREE.SphereGeometry(0.05, 16, 10).scale(0.6, 1, 1.5), 0.715, 1.05, 0), at(new THREE.BoxGeometry(0.01, 0.12, 0.2), -1.0, 0.5, 0)];
  const tail = [at(new THREE.BoxGeometry(0.04, 0.05, 0.2), -0.99, 0.64, 0)];
  SC = { body: mergeGeometries(body), black: mergeGeometries(black), chrome: mergeGeometries(chrome), lamp: mergeGeometries(lamp), tail: mergeGeometries(tail) };
  POT = new THREE.CylinderGeometry(0.17, 0.15, 0.24, 18);
  POT.translate(0, 0.12, 0);
  const sp = [[0, 0.452], [0.12, 0.452], [0.142, 0.447], [0.152, 0.435], [0.152, 0.418], [0.142, 0.41], [0.15, 0.36], [0.158, 0.25], [0.166, 0.12], [0.174, 0.03], [0.182, 0.015], [0.18, 0.0], [0.165, 0.0], [0.158, 0.02], [0.15, 0.12], [0.142, 0.25], [0.134, 0.36], [0.126, 0.405], [0, 0.405]];
  STOOL = new THREE.LatheGeometry(sp.map(p => new THREE.Vector2(p[0], p[1])), 36);
  HOSE = mergeGeometries([0, 1, 2, 3, 4].map(k => ni(new THREE.TorusGeometry(0.2 + k * 0.012, 0.014, 6, 28).translate(0, 0, k * 0.02))));
  TANK = tankGeom();
}
function placeScooter(p, yaw) {
  const M = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(rr(0.03, 0.08))); M.setPosition(p);
  const ci = Math.floor(rnd() * SCMATS.length);
  inst('sc:body:' + ci, SC.body, SCMATS[ci]).list.push(M);
  inst('sc:black', SC.black, MAT.rubber).list.push(M); inst('sc:chrome', SC.chrome, MAT.chrome).list.push(M);
  inst('sc:lamp', SC.lamp, MAT.lampW).list.push(M); inst('sc:tail', SC.tail, MAT.lampR).list.push(M);
  scooterCount++;
}
// ---------- background apartment blocks ----------
function bgBlock(S, d, nrm, w, floors) {
  const H = { M: frameOf(S, d, nrm), w }; const fh = 3.0, top = floors * fh, fk = 'f' + Math.floor(rnd() * FACADES.length);
  B(H, fk, w / 2, top / 2, -6, w, top, 12, 2);
  const n = Math.max(1, Math.floor(w / 2.6)), cage = pick(['iron', 'ironW', 'ironG']);
  for (let f = 0; f < floors; f++) {
    B(H, 'curb', w / 2, f * fh, 0.05, w, 0.1, 0.1, 1);
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5) * w / n; B(H, 'dark', x, f * fh + 1.6, 0.015, 1.5, 1.3, 0.03);
      if (f > 0 && chance(0.4)) { B(H, cage, x, f * fh + 1.6, 0.3, 1.6, 0.03, 0.3); B(H, cage, x, f * fh + 0.9, 0.3, 1.6, 0.03, 0.3); for (let b = 0; b < 8; b++) B(H, cage, x - 0.75 + b * 0.214, f * fh + 1.25, 0.45, 0.02, 0.7, 0.02); }
      else if (chance(0.25)) B(H, 'acbody', x + 0.95, f * fh + 0.8, 0.2, 0.6, 0.4, 0.4, 0.5);
    }
  }
  B(H, fk, w / 2, top + 0.5, -0.1, w, 1.0, 0.2, 2);
  H.top = top;
  for (let k = 0; k < Math.floor(w / 5); k++) waterTank(H, 1.5 + k * 4, -rr(3, 9), chance(0.4));
}

// ---------- props / poles / wires ----------
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const LIB = {}, META = {};
async function loadKit(path) {
  const meta = await (await fetch(path.replace('.glb', '.json'))).json();
  const g = await new Promise((res, rej) => loader.load(path, res, undefined, rej));
  g.scene.updateMatrixWorld(true);
  const lib = {};
  for (const c of g.scene.children) { const parts = []; c.traverse(m => { if (m.isMesh) parts.push({ geom: m.geometry, mat: m.material, local: m.matrixWorld.clone() }); }); lib[c.name] = parts; }
  LIB[path] = lib; META[path] = meta; return lib;
}
const metaCache = new Map();
function metaM(file, name) { const k = file + '|' + name; let m = metaCache.get(k); if (!m) { const d = META[file][name]; m = new THREE.Matrix4().compose(new THREE.Vector3(...d.t), new THREE.Quaternion(...d.r), new THREE.Vector3(...d.s)); metaCache.set(k, m); } return m; }
let totalInstances = 0;
const EXPECT = { exterior_aircon_unit: 0.6, plastic_monobloc_chair_01: 0.8, metal_stool_01: 0.5, plastic_crate_02: 0.3, small_lpg_tank: 0.6, trashbag: 0.5, cardboard_box_01: 0.35, chinese_stool: 0.45, wicker_basket_01: 0.35, plastic_bottle_gallon: 0.33, power_box_01: 1.2, water_manhole_cover: 0.06, utility_box_01: 1.1, metal_trash_can: 0.9, potted_plant_01: 1.1, potted_plant_02: 0.8, potted_plant_04: 0.5 };
function placeProp(file, names, pos, yaw, scale = 1) {
  const meta = META[file]; if (!meta) return;
  names = (names || Object.keys(meta)).filter(n => meta[n] && LIB[file][n]);
  if (!names.length) return;
  const ref = names[0];
  const inv = new THREE.Matrix4().copy(metaM(file, ref)).invert();
  const box = new THREE.Box3();
  for (const nm of names) { const m = inv.clone().multiply(metaM(file, nm)); for (const pt of LIB[file][nm]) { pt.geom.computeBoundingBox(); box.union(pt.geom.boundingBox.clone().applyMatrix4(m.clone().multiply(pt.local))); } }
  const c = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
  const hgt = box.max.y - box.min.y, key = file.split('/').pop().replace('.glb', '');
  const want = EXPECT[key];
  if (want && (hgt > want * 1.8 || hgt < want * 0.45)) scale *= want / hgt;
  const P = new THREE.Matrix4().makeRotationY(yaw).setPosition(pos).multiply(new THREE.Matrix4().makeScale(scale, scale, scale)).multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
  for (const nm of names) {
    const m = P.clone().multiply(inv).multiply(metaM(file, nm));
    for (const pt of LIB[file][nm]) inst('p:' + pt.geom.uuid, pt.geom, pt.mat).list.push(m.clone().multiply(pt.local));
  }
}
// near-and-in-view detail: small things are drawn only when close, whole street blocks are skipped when out of view
const LODS = [];
const DETAIL = { iron: 70, ironW: 70, ironG: 70, cloth: 55, goods: 60, alu: 75, tube: 70, pvc: 80, acbody: 80, counter: 50, tabletop: 50, steel: 70, infloor: 70, inwall: 80, hose: 50 };
const _sp = new THREE.Sphere();
function updateLOD() { for (const l of LODS) { const g = l.o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); _sp.copy(l.o.isInstancedMesh && l.o.boundingSphere ? l.o.boundingSphere : g.boundingSphere); l.o.visible = camera.position.distanceTo(_sp.center) - _sp.radius < l.far; } }
function buildInstances() {
  for (const k in INST) {
    const it = INST[k]; if (!it.list.length || it.built) continue;
    const cells = new Map();
    for (const m of it.list) { const c = Math.floor(m.elements[12] / 90) + ':' + (m.elements[14] < -12 ? 'a' : m.elements[14] > 12 ? 'c' : 'b'); if (!cells.has(c)) cells.set(c, []); cells.get(c).push(m); }
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(it.geom, it.mat, list.length);
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.computeBoundingSphere(); scene.add(im);
      const far = k.startsWith('p:') ? 60 : k.startsWith('sc:') ? 95 : k === 'stool' || k === 'pot' || k === 'hose' ? 50 : 0;
      if (far) LODS.push({ o: im, far });
    }
    it.built = true; totalInstances += it.list.length;
  }
}
// ---------- baked light and wear (computed once at load, no lights or shadows at run time) ----------
const BK = { x0: -45, x1: L + 45, z0: -62, z1: 62, W: 2048, H: 1024 };
const SUN = new THREE.Vector3(0.5, 0.9, 0.22).normalize();
const BKU = { bkAO0: { value: null }, bkAO1: { value: null }, bkSH0: { value: null }, bkSH1: { value: null }, bkB: { value: new THREE.Vector4(BK.x0, BK.z1, 1 / (BK.x1 - BK.x0), 1 / (BK.z1 - BK.z0)) }, grimeMap: { value: null } };
const GRIME = new Map();
function grimeTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024);
  const R = (a, b) => a + Math.random() * (b - a);
  const wrap = (fn) => { for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) fn(dx, dy); };
  for (let i = 0; i < 70; i++) { const x = R(0, 1024), y = R(0, 1024), r = R(30, 190), a = R(0.08, 0.3); wrap((dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(${R(55, 95) | 0},${R(48, 80) | 0},${R(40, 62) | 0},${a})`); gr.addColorStop(1, 'rgba(80,70,60,0)'); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); }); }
  for (let i = 0; i < 260; i++) { const x = R(0, 1024), y = R(0, 1024), len = R(40, 520), w = R(1, 10), a = R(0.18, 0.55); wrap((dx, dy) => { const gr = g.createLinearGradient(0, y + dy, 0, y + dy + len); gr.addColorStop(0, `rgba(52,45,38,${a})`); gr.addColorStop(0.25, `rgba(60,52,44,${a * 0.7})`); gr.addColorStop(1, 'rgba(60,52,44,0)'); g.fillStyle = gr; g.fillRect(x + dx, y + dy, w, len); }); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(40,36,32,${R(0.05, 0.25)})`; g.fillRect(R(0, 1024), R(0, 1024), R(1, 3), R(1, 3)); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const BK_V = 'varying vec3 vBkP;\nvarying vec3 vBkN;\n';
const BK_F = `varying vec3 vBkP;
varying vec3 vBkN;
uniform sampler2D bkAO0; uniform sampler2D bkAO1; uniform sampler2D bkSH0; uniform sampler2D bkSH1; uniform sampler2D grimeMap;
uniform vec4 bkB; uniform float grimeAmt; uniform float rustAmt;
float bkLayer(vec4 a, vec4 b, float y) {
  if (y < 1.5) return mix(a.x, a.y, clamp((y - 0.3) / 1.2, 0.0, 1.0));
  if (y < 3.0) return mix(a.y, a.z, (y - 1.5) / 1.5);
  if (y < 5.0) return mix(a.z, a.w, (y - 3.0) / 2.0);
  if (y < 8.0) return mix(a.w, b.x, (y - 5.0) / 3.0);
  if (y < 12.0) return mix(b.x, b.y, (y - 8.0) / 4.0);
  if (y < 17.0) return mix(b.y, b.z, (y - 12.0) / 5.0);
  return mix(b.z, b.w, clamp((y - 17.0) / 8.0, 0.0, 1.0));
}
float bkHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bkNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bkHash(i), bkHash(i + vec2(1, 0)), f.x), mix(bkHash(i + vec2(0, 1)), bkHash(i + vec2(1, 1)), f.x), f.y); }
`;
function patchMat(m, grime = 0, rust = 0) {
  if (!m || !m.isMeshStandardMaterial || m.userData.bk) return; m.userData.bk = true;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, BKU); sh.uniforms.grimeAmt = { value: grime }; sh.uniforms.rustAmt = { value: rust };
    sh.vertexShader = BK_V + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vec4 bkw = vec4(transformed, 1.0);
  vec3 bkn = objectNormal;
  #ifdef USE_INSTANCING
  bkw = instanceMatrix * bkw; bkn = mat3(instanceMatrix) * bkn;
  #endif
  bkw = modelMatrix * bkw; vBkP = bkw.xyz; vBkN = normalize(mat3(modelMatrix) * bkn);`);
    sh.fragmentShader = BK_F + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  if (grimeAmt > 0.0) {
    vec3 gn = abs(normalize(vBkN));
    vec2 guv = gn.y > 0.7 ? vBkP.xz * 0.23 : vec2((gn.z > gn.x ? vBkP.x : vBkP.z) * 0.29, vBkP.y * 0.21);
    vec3 gc = texture2D(grimeMap, guv).rgb;
    float big = bkNoise(vec2(vBkP.x + vBkP.z * 0.7, vBkP.y * 0.8) * 0.35) * 0.7 + bkNoise((vBkP.xz + vBkP.y) * 1.7) * 0.3;
    float amt = grimeAmt * (0.35 + big);
    diffuseColor.rgb *= mix(vec3(1.0), gc, clamp(amt, 0.0, 1.0));
    if (gn.y < 0.7) diffuseColor.rgb *= 1.0 - 0.25 * grimeAmt * (1.0 - smoothstep(0.0, 0.7, vBkP.y));
    if (rustAmt > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.40, 0.21, 0.09), rustAmt * smoothstep(0.55, 0.85, big + (1.0 - gc.r) * 0.8));
  }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  {
    vec3 bn = normalize(vBkN);
    vec2 bp = vBkP.xz + bn.xz * 0.35;
    vec2 buv = vec2((bp.x - bkB.x) * bkB.z, (bkB.y - bp.y) * bkB.w);
    float by = vBkP.y + 0.05;
    float bAO = 0.42 + 0.58 * bkLayer(texture2D(bkAO0, buv), texture2D(bkAO1, buv), by);
    float bSH = bkLayer(texture2D(bkSH0, buv), texture2D(bkSH1, buv), by);
    reflectedLight.indirectDiffuse *= bAO; reflectedLight.indirectSpecular *= mix(1.0, bAO, 0.8);
    reflectedLight.directDiffuse *= bSH; reflectedLight.directSpecular *= bSH;
  }`);
  };
  m.customProgramCacheKey = () => 'bk1';
  m.needsUpdate = true;
}
function patchAll() {
  scene.traverse(o => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { const g = GRIME.get(m) || [0, 0]; patchMat(m, g[0], g[1]); } });
}
function setGrime() {
  BKU.grimeMap.value = grimeTex();
  const S = (k, g, r = 0) => { if (MAT[k]) GRIME.set(MAT[k], [g, r]); };
  for (const k in MAT) { if (k[0] === 'f' && /^f\d/.test(k)) S(k, 0.75); if (/^fl\d/.test(k)) S(k, 0.45); }
  S('side', 0.85); S('col', 0.55); S('curb', 0.7); S('ceil', 0.45); S('shutter', 0.65, 0.25); S('shutterG', 0.65, 0.3); S('road', 0.5); S('alu', 0.35);
  S('steel', 0.15); S('corr', 0.7, 0.55); S('corrG', 0.7, 0.55); S('corrW', 0.7, 0.6); S('iron', 0.6, 0.55); S('ironW', 0.7, 0.6); S('ironG', 0.6, 0.55);
  S('pvc', 0.55); S('acbody', 0.55, 0.2); S('sign', 0.3); S('paintR', 0.6); S('paintW', 0.6); S('paintY', 0.6); S('tabletop', 0.25); S('counter', 0.3); S('blueTank', 0.35);
  for (const m of SCMATS) GRIME.set(m, [0.2, 0]);
}
function bake() {
  const t0 = performance.now();
  const cx = (BK.x0 + BK.x1) / 2, cz = (BK.z0 + BK.z1) / 2, hx = (BK.x1 - BK.x0) / 2, hz = (BK.z1 - BK.z0) / 2;
  const cam = new THREE.OrthographicCamera(-hx, hx, hz, -hz, 0, 250);
  cam.position.set(cx, 200, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const hm = new THREE.WebGLRenderTarget(BK.W, BK.H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const bg = scene.background, fog = scene.fog;
  scene.background = null; scene.fog = null; scene.overrideMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  renderer.setRenderTarget(hm); renderer.setClearColor(0xffffff, 1); renderer.clear(); renderer.render(scene, cam);
  scene.overrideMaterial = null; scene.background = bg; scene.fog = fog;
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: { hm: { value: hm.texture }, B: { value: BKU.bkB.value }, Y: { value: new THREE.Vector4() }, mode: { value: 0 }, sun: { value: SUN } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `#include <packing>
uniform sampler2D hm; uniform vec4 B; uniform vec4 Y; uniform int mode; uniform vec3 sun; varying vec2 vUv;
float H(vec2 uv) { return 200.0 - unpackRGBAToDepth(texture2D(hm, uv)) * 250.0; }
vec2 off(vec2 o) { return vec2(o.x * B.z, -o.y * B.w); }
float ao(float y) {
  float s = 0.0;
  for (int d = 0; d < 8; d++) { float a = float(d) * 0.785398 + 0.2; vec2 dir = vec2(cos(a), sin(a));
    for (int k = 0; k < 4; k++) { float r = 0.6 * pow(2.2, float(k)); float h = H(vUv + off(dir * r)); s += clamp(1.0 - (h - y) / (r * 1.3), 0.0, 1.0); } }
  float cover = H(vUv) > y + 0.4 ? 0.6 : 1.0;
  return s / 32.0 * cover;
}
float sh(float y) {
  if (H(vUv) > y + 0.4) return 0.0;
  vec2 lh = normalize(sun.xz); float te = sun.y / length(sun.xz); float occ = 0.0; float t = 0.2;
  for (int k = 0; k < 44; k++) { float h = H(vUv + off(lh * t)); occ = max(occ, smoothstep(0.0, 0.2 + t * 0.03, h - (y + t * te))); t = t * 1.1 + 0.06; if (t > 70.0) break; }
  return 1.0 - occ;
}
void main() { gl_FragColor = mode == 0 ? vec4(ao(Y.x), ao(Y.y), ao(Y.z), ao(Y.w)) : vec4(sh(Y.x), sh(Y.y), sh(Y.z), sh(Y.w)); }`,
  });
  const qs = new THREE.Scene(); qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const out = [];
  for (const [mode, ys] of [[0, [0.3, 1.5, 3, 5]], [0, [8, 12, 17, 25]], [1, [0.3, 1.5, 3, 5]], [1, [8, 12, 17, 25]]]) {
    const rt = new THREE.WebGLRenderTarget(BK.W, BK.H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    mat.uniforms.mode.value = mode; mat.uniforms.Y.value.set(...ys);
    renderer.setRenderTarget(rt); renderer.render(qs, quadCam); out.push(rt.texture); (window.__bkRT = window.__bkRT || []).push(rt);
  }
  renderer.setRenderTarget(null);
  [BKU.bkAO0.value, BKU.bkAO1.value, BKU.bkSH0.value, BKU.bkSH1.value] = out;
  if (SHOT) window.__hm = hm; else hm.dispose(); mat.dispose();
  const sunL = new THREE.DirectionalLight(0xfff0d8, 3.4); sunL.position.copy(SUN).multiplyScalar(100); scene.add(sunL);
  loadInfo.bake = Math.round(performance.now() - t0);
}

// ---------- city plan ----------
const houses = [];
const CX0 = L, CX1 = L + 10; // cross street
function pickFloors() { const r = rnd(); return r < 0.14 ? 3 : r < 0.5 ? 4 : r < 0.78 ? 5 : r < 0.9 ? 6 : r < 0.96 ? 7 : 8 + Math.floor(rnd() * 3); }
function row(S, d, nrm, len) {
  let m = 0, last = null;
  while (m < len - 0.5) {
    let w = Math.min(len - m, chance(0.12) ? rr(6, 8.5) : rr(3.4, 5.8)); if (len - m - w < 3.2) w = len - m;
    last = house(S.clone().addScaledVector(d, m), d.clone(), nrm.clone(), w, pickFloors());
    houses.push(last); m += w;
  }
  if (last) colAt(last, last.w);
}
const wireGeos = [];
function wire(a, b, sag, r = 0.012) {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const p = new THREE.Vector3().lerpVectors(a, b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  wireGeos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, r, 4, false));
}
function tpole(x, z) {
  inst('pole', POLE, MAT.concrete).list.push(new THREE.Matrix4().makeTranslation(x, 0, z));
  const H = { M: new THREE.Matrix4().makeTranslation(x, 0, z) };
  B(H, 'iron', 0, 8.6, 0, 0.1, 0.1, 1.9); B(H, 'iron', 0, 7.9, 0, 0.08, 0.08, 1.3);
  for (const k of [-0.8, 0, 0.8]) B(H, 'ironW', 0, 8.72, k, 0.06, 0.12, 0.06);
  if (chance(0.6)) inst('xfmr', XFMR, MAT.pvc).list.push(new THREE.Matrix4().makeTranslation(x + 0.4, 6.9, z));
  B(H, 'iron', 0, 6.6, 0, 0.5, 0.06, 0.06);
  return x;
}
let POLE = null, XFMR = null;
function buildLane() {
  POLE = new THREE.CylinderGeometry(0.12, 0.18, 9.6, 12); POLE.translate(0, 4.8, 0);
  XFMR = new THREE.CylinderGeometry(0.28, 0.28, 0.9, 14);
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  row(new THREE.Vector3(-10, 0, -SL), X, Z, L + 10);
  row(new THREE.Vector3(L, 0, SL), X.clone().negate(), Z.clone().negate(), L + 10);
  row(new THREE.Vector3(CX1 + SL, 0, -34), Z, X.clone().negate(), 68);
  row(new THREE.Vector3(-10 - SL, 0, 34), Z.clone().negate(), X, 68);
  // roads, gutters, paint
  const G0 = (k, x, y, z, sx, sy, sz, t) => geo(k).box(new THREE.Matrix4().makeTranslation(x, y, z), sx, sy, sz, t);
  G0('road', (CX1 - 10 - SL) / 2, -0.05, 0, CX1 + 10 + SL + 0.1, 0.1, 2 * SL + 0.02, 2);
  G0('road', (CX0 + CX1) / 2 + SL / 2, -0.05, 0, CX1 - CX0 + SL, 0.1, 68, 2);
  G0('road', -10 - SL / 2, -0.05, 0, SL, 0.1, 68, 2);
  G0('side', L / 2, -0.2, 0, L + 120, 0.1, 140, 4);
  for (const s of [-1, 1]) {
    G0('curb', (L - 10) / 2, 0.03, s * (ROAD + SL) / 2, L + 10, 0.06, SL - ROAD, 1);
    G0('paintR', (L - 10) / 2, 0.004, s * (ROAD - 0.12), L + 10, 0.01, 0.1, 1);
    G0('paintW', (L - 10) / 2, 0.004, s * (ROAD - 2.0), L + 10, 0.01, 0.1, 1);
    for (let x = -8; x < L; x += 3) G0('paintW', x, 0.004, s * (ROAD - 1.06), 0.1, 0.01, 1.9, 1);
    for (let x = -6; x < L; x += 2.6) G0('iron', x, 0.065, s * (ROAD + SL) / 2, 0.5, 0.01, 0.3, 1);
  }
  for (let x = -8; x < L - 2; x += 6) G0('paintW', x, 0.004, 0, 3, 0.01, 0.12, 1);
  for (let k = 0; k < 8; k++) G0('paintW', L - 2.5, 0.004, -ROAD + 0.5 + k, 2.6, 0.01, 0.5, 1);
  for (let k = 0; k < 8; k++) G0('paintW', CX1 + 1.5, 0.004, -ROAD + 0.5 + k, 2.6, 0.01, 0.5, 1);
  G0('paintW', L - 4.2, 0.004, -ROAD / 2, 0.3, 0.01, ROAD, 1);
  // scooters parked in the bays by the curb
  for (const s of [-1, 1]) {
    let x = -7, run = 0;
    while (x < L - 4) {
      if (run <= 0) { if (chance(0.5)) { x += rr(1.2, 7); } run = 2 + Math.floor(rnd() * 11); }
      const back = chance(0.35);
      if (!chance(0.12)) placeScooter(new THREE.Vector3(x + rr(-0.12, 0.12), 0, s * (ROAD - 1.05 + rr(-0.25, 0.2))), (s < 0 ? -Math.PI / 2 : Math.PI / 2) + (back ? Math.PI : 0) + rr(-0.3, 0.3));
      x += rr(0.66, 0.95); run--;
    }
  }
  // power poles and cables
  const poles = []; for (let x = 4; x < L - 4; x += 30) poles.push(tpole(x, ROAD + 0.25));
  for (let i = 0; i + 1 < poles.length; i++) {
    for (const k of [-0.8, 0, 0.8]) wire(new THREE.Vector3(poles[i], 8.74, ROAD + 0.25 + k), new THREE.Vector3(poles[i + 1], 8.74, ROAD + 0.25 + k), 0.45);
    for (const k of [0, 0.05, 0.1]) wire(new THREE.Vector3(poles[i], 6.6, ROAD + 0.1 + k), new THREE.Vector3(poles[i + 1], 6.6, ROAD + 0.1 + k), 0.5, 0.02);
  }
  for (const x of poles) for (let k = 0; k < 3; k++) {
    const side = chance(0.5) ? -1 : 1; const tx = x + rr(-8, 8);
    wire(new THREE.Vector3(x, 6.6, ROAD + 0.2), new THREE.Vector3(tx, rr(5.2, 6.4), side * (SL + 0.05)), 0.3);
  }
  // background apartment blocks
  for (const s of [-1, 1]) {
    let x = -18;
    while (x < L + 22) {
      const w = rr(9, 18), z = s * (SL + 15 + rr(0, 4));
      const d = s < 0 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-1, 0, 0), S = s < 0 ? new THREE.Vector3(x, 0, z) : new THREE.Vector3(x + w, 0, z);
      bgBlock(S, d, new THREE.Vector3(0, 0, -s), w, 6 + Math.floor(rnd() * 7));
      x += w + rr(0, 2);
    }
  }
  for (let z = -30; z < 30; z += 14) bgBlock(new THREE.Vector3(CX1 + SL + 16, 0, z), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0), 13, 8 + Math.floor(rnd() * 6));
  for (let z = 30; z > -30; z -= 14) bgBlock(new THREE.Vector3(-10 - SL - 16, 0, z), new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), 13, 8 + Math.floor(rnd() * 6));
  // eatery tables in the arcade
  for (const t of tables) {
    const H = t.H, y = H.fl;
    B(H, 'tabletop', t.x, y + 0.72, t.z, 0.75, 0.03, 0.75, 1, new THREE.Euler(0, t.r, 0));
    for (const a of [-1, 1]) for (const b of [-1, 1]) B(H, 'alu', t.x + a * 0.32, y + 0.36, t.z + b * 0.32, 0.03, 0.72, 0.03);
    for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + rr(-0.3, 0.3); inst('stool', STOOL, MAT.redp).list.push(H.M.clone().multiply(tmp.makeTranslation(t.x + Math.cos(ang) * rr(0.55, 0.75), y, t.z + Math.sin(ang) * rr(0.55, 0.75)))); }
  }
  const e = eateries[0];
  if (e) { const p = LP(e, e.w / 2 + 1.0, 1.55, -0.5); spots[2].p = [p.x, p.y, p.z]; const n = e.nrm; spots[2].yaw = Math.atan2(n.x, n.z) + 0.35; }
}
function buildMaterialsMeshes() {
  setRegion([[-10, CX1, -(SL + AD - 0.45), SL + AD - 0.45], [CX0, CX1 + SL + AD - 0.5, -33, 33]]);
  for (const k in G) { const mk = k.split('|')[0]; const m = G[k].mesh(MAT[mk] || MAT.curb); if (DETAIL[mk]) LODS.push({ o: m, far: DETAIL[mk] }); }
  if (wireGeos.length) { const m = new THREE.Mesh(mergeGeometries(wireGeos), MAT.wire); scene.add(m); }
  buildInstances();
}
function buildProps() {
  const F = n => './props/' + n + '.glb';
  const yawOf = M => Math.atan2(M.elements[8], M.elements[10]);
  for (const s of acSpots) placeProp(F('exterior_aircon_unit'), [s.rust ? 'exterior_aircon_unit_rusted' : 'exterior_aircon_unit'], new THREE.Vector3().setFromMatrixPosition(s.M), yawOf(s.M));
  for (const s of arcadeSpots) {
    const p = new THREE.Vector3().setFromMatrixPosition(s.M), y = yawOf(s.M) + rr(-0.3, 0.3);
    if (s.kind === 'crate') { placeProp(F('plastic_crate_02'), null, p, y); if (chance(0.5)) placeProp(F('plastic_crate_02'), null, p.clone().add(new THREE.Vector3(0, 0.3, 0)), y + rr(-0.2, 0.2)); }
    else if (s.kind === 'gallon') { for (let k = 0; k < 3; k++) placeProp(F('plastic_bottle_gallon'), null, p.clone().add(new THREE.Vector3(rr(-0.3, 0.3), 0, rr(-0.2, 0.2))), rr(0, 6)); }
    else if (s.kind === 'box') { placeProp(F('cardboard_box_01'), null, p, y); placeProp(F('cardboard_box_01'), null, p.clone().add(new THREE.Vector3(0.4, 0, 0.1)), y + 0.4); }
    else if (s.kind === 'basket') placeProp(F('wicker_basket_01'), null, p, y);
    else if (s.kind === 'plant') { const r = rnd(); placeProp(F(r < 0.06 ? 'potted_plant_01' : r < 0.3 ? 'potted_plant_02' : 'potted_plant_04'), null, p, rr(0, 6)); }
    else if (s.kind === 'trash') placeProp(F('trashbag'), null, p, rr(0, 6));
    else if (s.kind === 'stool') placeProp(F(pick(['chinese_stool', 'metal_stool_01', 'plastic_monobloc_chair_01'])), null, p, rr(0, 6));
    else if (s.kind === 'power') placeProp(F('power_box_01'), null, p, y);
    else if (s.kind === 'lpg') placeProp(F('small_lpg_tank'), null, p, rr(0, 6));
  }
  for (let x = 6; x < L - 4; x += rr(14, 26)) placeProp(F('water_manhole_cover'), null, new THREE.Vector3(x, 0.0, rr(-1.5, 1.5)), rr(0, 6));
  for (let x = 12; x < L; x += rr(20, 35)) { const s = chance(0.5) ? -1 : 1; placeProp(F(chance(0.5) ? 'metal_trash_can' : 'utility_box_01'), chance(0.5) ? null : null, new THREE.Vector3(x, 0.06, s * (ROAD + 0.22)), s < 0 ? 0 : Math.PI); }
  buildInstances();
}

// ---------- environment ----------
const pmrem = new THREE.PMREMGenerator(renderer);
function loadHDR(p) { return new Promise((res, rej) => new RGBELoader().load(p, res, undefined, rej)); }

// ---------- controls ----------
const pos = new THREE.Vector3(-7, 1.65, 0);
let yaw = -Math.PI / 2, pitch = 0.08, fly = false;
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; }); addEventListener('keyup', e => { keys[e.code] = false; });
let joy = { x: 0, y: 0, id: null };
const joyEl = $('joy'), joyKnob = joyEl.firstChild;
joyEl.addEventListener('pointerdown', e => { joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); hideHint(); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) joyMove(e); });
const joyEnd = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; } };
joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
function joyMove(e) { const r = joyEl.getBoundingClientRect(); let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } joy.x = dx; joy.y = dy; joyKnob.style.transform = `translate(${dx * 35}px,${dy * 35}px)`; }
let look = null;
renderer.domElement.addEventListener('pointerdown', e => { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; renderer.domElement.setPointerCapture(e.pointerId); hideHint(); flyTo = null; });
renderer.domElement.addEventListener('pointermove', e => { if (!look || e.pointerId !== look.id) return; const k = 0.0042; yaw -= (e.clientX - look.x) * k; pitch -= (e.clientY - look.y) * k; pitch = Math.max(-1.45, Math.min(1.45, pitch)); look.x = e.clientX; look.y = e.clientY; });
renderer.domElement.addEventListener('pointerup', () => { look = null; });
let hintOn = true; function hideHint() { if (hintOn) { hintOn = false; $('hint').style.opacity = 0; } }
function walkable(x, z) { return (x > -10 && x < CX1 && Math.abs(z) < SL + AD - 0.45) || (x > CX0 && x < CX1 + SL + AD - 0.5 && Math.abs(z) < 33); }
function groundAt(x) { return 0; }

// ---------- spots ----------
const spots = [
  { n: '街口', p: [-7, 1.65, 0], yaw: -Math.PI / 2, pitch: 0.08 },
  { n: '騎樓下', p: [12, 1.6, -(SL + 1.7)], yaw: -Math.PI / 2, pitch: 0.02 },
  { n: '小吃攤', p: [20, 1.55, -(SL + 0.5)], yaw: 0.35, pitch: -0.05 },
  { n: '抬頭看招牌', p: [55, 1.6, 1.2], yaw: -Math.PI / 2 + 0.3, pitch: 0.45 },
  { n: '機車停車格', p: [36, 1.5, 0.8], yaw: -2.3, pitch: -0.18 },
  { n: '十字路口', p: [L - 7, 1.65, 2.2], yaw: -Math.PI / 2 - 0.35, pitch: 0.12 },
  { n: '屋頂水塔', p: [40, 19, 0], yaw: -Math.PI / 2, pitch: -0.22, fly: true },
  { n: '高處俯瞰', p: [-28, 46, 0], yaw: -Math.PI / 2, pitch: -0.6, fly: true },
];
let flyTo = null;
for (const s of spots) {
  const b = document.createElement('button'); b.textContent = s.n;
  b.onclick = () => { if (s.fly !== fly) toggleFly(); flyTo = { t: 0, p0: pos.clone(), p1: new THREE.Vector3(...s.p), y0: yaw, y1: s.yaw, q0: pitch, q1: s.pitch }; newSeg('景點 ' + s.n); hideHint(); };
  $('spots').appendChild(b);
}
function toggleFly() { fly = !fly; $('bFly').textContent = fly ? '飛行' : '走路'; $('bFly').classList.toggle('on', fly); if (!fly) { if (!walkable(pos.x, pos.z)) pos.set(-7, 1.65, 0); pos.y = groundAt(pos.x) + 1.6; } }
$('bFly').onclick = toggleFly;
// ---------- fly speed + auto tour ----------
let FLYSPD = 1, tour = null;
const mkBtn = (id, txt) => { const b = document.createElement('button'); b.id = id; b.textContent = txt; $('ui').appendChild(b); return b; };
const SPDS = [1, 2, 4, 8];
const bSpd = mkBtn('bSpd', '飛行速度 ×1');
bSpd.onclick = () => { FLYSPD = SPDS[(SPDS.indexOf(FLYSPD) + 1) % SPDS.length]; bSpd.textContent = '飛行速度 ×' + FLYSPD; };
const bTour = mkBtn('bTour', '自動導覽');
function tourStop() { if (!tour) return; clearTimeout(tour.timer); tour = null; bTour.textContent = '自動導覽'; bTour.classList.remove('on'); }
function tourStep() { if (!tour) return; const btns = [...$('spots').children]; if (!btns.length) return tourStop(); btns[tour.i % btns.length].click(); tour.i++; tour.timer = setTimeout(tourStep, 4500); }
bTour.onclick = () => { if (tour) return tourStop(); tour = { i: 0, timer: 0 }; bTour.textContent = '停止導覽'; bTour.classList.add('on'); tourStep(); };
renderer.domElement.addEventListener('pointerdown', tourStop);
addEventListener('keydown', e => { if (!/^F\d/.test(e.code)) tourStop(); });


// ---------- UI + stats ----------
function resLabel() { $('bRes').textContent = '解析度 ' + resLevels[resIdx].toFixed(2) + 'x'; }
$('bRes').onclick = () => { resIdx = (resIdx + 1) % resLevels.length; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); newSeg('換解析度'); };
resLabel();
let showStats = true;
$('bStat').onclick = e => { showStats = !showStats; $('stats').style.display = showStats ? '' : 'none'; e.target.classList.toggle('on', showStats); };
const credits = `透天厝是照台灣老街的樣子一棟棟蓋出來的：騎樓和柱子、每家不同的磨石子和止滑磚地板、二丁掛磁磚外牆、鋁窗和凸出來的鐵窗、陽台鐵窗裡晾衣服、窗型冷氣和分離式冷氣、直立和橫式招牌、鐵捲門、店裡的日光燈和貨架、屋頂的不鏽鋼水塔和鐵皮加蓋、電線桿和一路牽過去的電線、路邊停滿機車。表面全部是 Poly Haven 的真實照片材質（CC0），沒有光線追蹤。v2 多了：高低、寬窄、外牆前後不齊，招牌大小角度各不同，機車亂停，騎樓雜物，牆面雨水流痕和髒污、鐵窗鐵皮生鏽；陰影和角落暗部在載入時算一次畫進畫面（烘焙光影），之後不再計算。

照片材質：Long White Tiles、Rectangular Facade Tiles 01、02、Square Tiled Wall、Rounded Square Tiled Wall、Square Tiles、Square Tiles 03、Terrazzo Tiles、Marble Mosaic Tiles、Anti Skid Tiles、Interior Tiles、Large Grey Tiles、Granite Tile、Floor Tiles 06、Painted Metal Shutter、Clean Asphalt、Corrugated Iron、Grey Plaster 02、Concrete Floor 02、Concrete Wall 006
照片掃描小物（Poly Haven，CC0）：Exterior Aircon Unit、Plastic Monobloc Chair 01、Metal Stool 01、Plastic Crate 02、Small LPG Tank、Trashbag、Cardboard Box 01、Chinese Stool、Wicker Basket 01、Plastic Bottle Gallon、Power Box 01、Water Manhole Cover、Utility Box 01、Metal Trash Can、Potted Plant 01、02、04
機車、水塔、招牌、鐵窗是程式蓋的；招牌上的店名都是編的。
天空：Kloofendal 48d Partly Cloudy（Pure Sky），環境光：Urban Street 01`;
$('bCred').onclick = () => { const p = $('panel'); if (p.style.display === 'block') { p.style.display = 'none'; return; } p.innerHTML = '<b>素材來源</b><pre>' + credits + '</pre>'; p.style.display = 'block'; };
$('panel').onclick = () => { $('panel').style.display = 'none'; };
const frames = []; const segs = []; let seg = null;
let gpu = ''; try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { }
function newSeg(why) { if (seg && seg.f.length) segs.push(seg); seg = { label: `${resLevels[resIdx].toFixed(2)}x${fly ? '／飛行' : ''}`, why, f: [], tris: 0, calls: 0 }; }
function segStats(sg) { const s = [...sg.f].sort((a, b) => a - b); const n = s.length; if (!n) return null; const sum = s.reduce((a, b) => a + b, 0); return { n, dur: sum / 1000, fps: n / (sum / 1000), p90: s[Math.floor(n * 0.9)], low: 1000 / s[Math.min(n - 1, Math.floor(n * 0.99))], tris: sg.tris / n, calls: sg.calls / n }; }
const loadInfo = {};
let totalTris = 0;
function report() {
  const all = [...segs, seg].filter(x => x && x.f.length);
  const lines = all.map((sg, k) => { const st = segStats(sg); if (!st || st.dur < 1.5) return null; return `${k + 1}. ${sg.label}（${sg.why}）${st.dur.toFixed(0)} 秒：平均 ${st.fps.toFixed(1)} fps，p90 ${st.p90.toFixed(1)} ms，最差 1% ${st.low.toFixed(1)} fps，畫面中 ${(st.tris / 1e6).toFixed(2)}M 面，${st.calls.toFixed(0)} calls`; }).filter(Boolean);
  const tot = all.reduce((a, sg) => { a.n += sg.f.length; a.ms += sg.f.reduce((x, y) => x + y, 0); return a; }, { n: 0, ms: 0 });
  const i = renderer.info;
  return `台灣騎樓街 v2 實測
GPU：${gpu}
畫面：${innerWidth}x${innerHeight} DPR ${NATIVE.toFixed(2)}，現在渲染 ${resLevels[resIdx].toFixed(2)}x
場景：街長 ${L} 公尺加一個十字路口，${houses.length} 棟透天厝，${scooterCount} 台機車，${signCount} 塊招牌，${totalInstances.toLocaleString()} 個重複物件，總共 ${(totalTris / 1e6).toFixed(1)}M 面
整段：${(tot.ms / 1000).toFixed(0)} 秒，平均 ${tot.ms ? (tot.n / (tot.ms / 1000)).toFixed(1) : '-'} fps
分段（每換一次設定或景點就開新的一段）：
${lines.join('\n') || '（還不到 2 秒）'}
現在：畫面中 ${(i.render.triangles / 1e6).toFixed(2)}M 面，${i.render.calls} calls
看不到而省掉的面：${CULL.cut.toLocaleString()} / ${CULL.faces.toLocaleString()} 個方塊面（檢查花 ${Math.round(CULL.ms)} ms）
載入：可以走 ${loadInfo.first || '-'} ms（其中算光影 ${loadInfo.bake || '-'} ms），天空 ${loadInfo.sky || '-'} ms，小物 ${loadInfo.props || '-'} ms，全部高畫質 ${loadInfo.hi || '-'} ms
UA：${navigator.userAgent}`;
}
$('bCopy').onclick = async () => { const txt = report(); try { await navigator.clipboard.writeText(txt); $('bCopy').textContent = '已複製'; } catch (e) { const p = $('panel'); p.innerHTML = '<b>長按選取複製</b><pre>' + txt + '</pre>'; p.style.display = 'block'; } setTimeout(() => $('bCopy').textContent = '複製報告', 1500); };
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// ---------- boot ----------
let ready = false;
const stream = t => { $('stream').textContent = t; $('stream').style.display = t ? '' : 'none'; };
const propFiles = ['exterior_aircon_unit', 'plastic_monobloc_chair_01', 'metal_stool_01', 'plastic_crate_02', 'small_lpg_tank', 'trashbag', 'cardboard_box_01', 'chinese_stool', 'wicker_basket_01', 'plastic_bottle_gallon', 'power_box_01', 'water_manhole_cover', 'utility_box_01', 'metal_trash_can', 'potted_plant_01', 'potted_plant_02', 'potted_plant_04'];
(async () => {
  try {
    const envP = Promise.all([loadHDR('./env/urban_street_01_1k.hdr'), loadHDR('./env/kloofendal_48d_partly_cloudy_puresky_2k.hdr')]);
    $('lt').textContent = '蓋透天厝中…';
    await new Promise(r => setTimeout(r, 30));
    initMats(); scooterGeoms();
    await loadVis();
    buildLane();
    buildMaterialsMeshes();
    if (BAKEVIS) { bakeVis(WALK_BOXES); return; }
    $('lt').textContent = '計算光影…';
    await new Promise(r => setTimeout(r, 30));
    setGrime(); bake(); patchAll();
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
    scene.background = new THREE.Color(0xb9c8d6);
    envP.then(([envT, skyT]) => {
      envT.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pmrem.fromEquirectangular(envT).texture; scene.environmentIntensity = 0.85; envT.dispose();
      skyT.mapping = THREE.EquirectangularReflectionMapping; scene.background = skyT; scene.backgroundIntensity = 1.0; loadInfo.sky = Math.round(performance.now() - T0);
    });
    updateLOD();
    ready = true; loadInfo.first = Math.round(performance.now() - T0);
    $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
    stream('載入小物…');
    let done = 0;
    const hiP = upgradeTextures().then(() => { loadInfo.hi = Math.round(performance.now() - T0); });
    await Promise.all(propFiles.map(f => loadKit('./props/' + f + '.glb').then(() => { done++; if (hiDone >= hiTotal) stream(`載入小物… ${done}/${propFiles.length}`); })));
    buildProps(); patchAll(); updateLOD(); loadInfo.props = Math.round(performance.now() - T0);
    if (SHOT) { await hiP; await envP; await new Promise(r => setTimeout(r, 500)); }
    scene.traverse(o => { if (o.isInstancedMesh) totalTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * o.count; else if (o.isMesh) totalTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    stream('');
    window.__ready = true;
  } catch (e) { console.error(e); if ($('lt')) $('lt').textContent = '載入失敗：' + (e && e.message || e); stream('載入失敗：' + (e && e.message || e)); }
})();

// ---------- loop ----------
let last = performance.now(), statT = 0, lodT = 0;
const fwd = new THREE.Vector3(), rgt = new THREE.Vector3();
function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
renderer.setAnimationLoop(SHOT ? null : () => {
  const now = performance.now(); const dt = Math.min(0.1, (now - last) / 1000); const rawDt = now - last; last = now;
  if (!ready) return;
  if (flyTo) {
    flyTo.t = Math.min(1, flyTo.t + dt / 1.6); const k = ease(flyTo.t);
    pos.lerpVectors(flyTo.p0, flyTo.p1, k);
    let dy = flyTo.y1 - flyTo.y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    yaw = flyTo.y0 + dy * k; pitch = flyTo.q0 + (flyTo.q1 - flyTo.q0) * k; if (flyTo.t >= 1) flyTo = null;
  } else {
    let mx = joy.x, mz = joy.y;
    if (keys.KeyW || keys.ArrowUp) mz -= 1; if (keys.KeyS || keys.ArrowDown) mz += 1; if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 9 : 3.4) * (fly ? 2.2 * FLYSPD : 1);
    if (mx || mz) {
      if (fly) fwd.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); else fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      rgt.set(Math.cos(yaw), 0, -Math.sin(yaw));
      const step = new THREE.Vector3().addScaledVector(fwd, -mz * sp * dt).addScaledVector(rgt, mx * sp * dt);
      if (fly) { pos.add(step); pos.y = Math.max(0.5, pos.y); }
      else {
        if (walkable(pos.x + step.x, pos.z + step.z)) { pos.x += step.x; pos.z += step.z; } else if (walkable(pos.x + step.x, pos.z)) pos.x += step.x; else if (walkable(pos.x, pos.z + step.z)) pos.z += step.z;
        pos.y += (groundAt(pos.x) + 1.6 - pos.y) * Math.min(1, dt * 12);
      }
    }
  }
  camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0);
  renderer.render(scene, camera);
  frames.push(rawDt); if (frames.length > 300) frames.shift();
  if (!seg) newSeg('開始');
  if (rawDt < 1000) { seg.f.push(rawDt); seg.tris += renderer.info.render.triangles; seg.calls += renderer.info.render.calls; }
  statT += rawDt; lodT += rawDt; if (lodT > 250) { lodT = 0; updateLOD(); }
  if (showStats && statT > 500) { statT = 0; const s = frames.slice(-60); const a = s.reduce((x, y) => x + y, 0) / s.length; $('stats').textContent = `${(1000 / a).toFixed(0)} fps\n${(renderer.info.render.triangles / 1e6).toFixed(2)} M 面\n${renderer.info.render.calls} calls`; }
});
window.__app = { scene, camera, renderer, report, spots, setView(p, y, q) { flyTo = null; pos.set(...p); yaw = y; pitch = q; camera.position.copy(pos); updateLOD(); camera.rotation.set(pitch, yaw, 0); } };
