// mood.js — the six chosen visual directions, folded into the existing time / weather / mood controls.
//   time = dusk  -> S4 dusk warm light (low sun, long baked shadows, warm haze, bloom + halation)
//   time = night -> S6 night (bloom on lanterns / signs / light pools, blue grade, brighter ambient so the shrine reads)
//   weather = rain -> S5 wet streets (wet ground materials + screen-space highlight streaks + grey-blue grade)
//   mood = seijaku -> S2 quiet soft light (desaturated warm, low contrast, lifted blacks, per-material texture relief)
//   mood = mini    -> S8 diorama (tilt-shift + shallow depth of field, raised/narrow camera, saturated soft light)
//   mood = hard    -> S9 high contrast hard light (sun overhead, weak ambient, crisp shadows, contrasty grade)
// A mood can be combined with any time, weather, season and festival. With mood = none and noon/sunny/… nothing
// here is applied and the game draws directly with renderer.render() (the stock look).
import { THREE, matHooks } from './core.js';
import { POST0 } from './post.js';

// the extras loader (GLB kit) hands its materials over here once they exist; makeMood() fills in the sink
let matSink = null;
export function registerMats(list) { if (matSink) matSink(list); }

export const MOODS = {
  none: { label: '原樣' },
  seijaku: {
    label: '靜謐',
    sun: { i: 0.42, c: 0xfff1de }, envI: 1.04, exp: 1.0, fill: [0.30, 0.28, 0.245], indoor: 0.22, glow: 0.7,
    fog: { c: 0xd9d3c7, near: 22, far: 230 },
    mat: {
      desat: 0.14, desatFoliage: 0.04, tint: [1.04, 0.995, 0.90],
      rough: { all: 1.05, wood: 0.80, tatami: 0.90, ground: 0.95 },
      env: { all: 1.0, wood: 1.20, tatami: 1.10, ground: 1.05 },
      metal: { all: 0.85 },
      ns: { wood: 1.5, earth: 1.6, paper: 1.4, tatami: 1.7, ground: 1.3 },
      emis: { paper: 1.2 }, washi: true,
    },
    post: { exposure: 1.06, sat: 0.62, contrast: 0.84, lift: 0.085, gamma: 1.03, gain: [1.035, 1.0, 0.93], shT: [0.014, 0.012, 0.004], hiT: [0.026, 0.02, 0.0], tintAmt: 0.75, vig: 0.1, grain: 0.014, bloom: 0.18, bloomThr: 0.72 },
  },
  mini: {
    label: '微縮',
    sun: { i: 1.75, c: 0xfff3e2 }, envI: 1.12, exp: 1.1, fill: [0.25, 0.27, 0.33], indoor: 0.3, glow: 1.0,
    fog: { c: 0xd6dbe2, near: 30, far: 300 },
    post: { sat: 1.34, contrast: 1.05, tilt: 0.95, dof: 2.2, focus: 11, focusRange: 5, bloom: 0.22, bloomThr: 0.8, vig: 0.16, grain: 0.006, hiT: [0.02, 0.015, 0.0], tintAmt: 0.5, halation: 0.05 },
  },
  hard: {
    label: '硬光',
    sunDir: [0.16, 0.97, 0.19],
    sun: { i: 3.7, c: 0xfff6e6 }, envI: 0.4, exp: 1.0, fill: [0.045, 0.055, 0.085], indoor: 0.12, glow: 0.8,
    fog: { c: 0xc9d6e4, near: 90, far: 450 },
    post: { contrast: 1.24, pivot: 0.44, sat: 1.06, gain: [1.02, 1.0, 0.98], shT: [0.0, 0.004, 0.018], hiT: [0.02, 0.015, 0.0], tintAmt: 0.6, vig: 0.08, grain: 0.008 },
  },
};
export const MOOD_ORDER = ['none', 'seijaku', 'mini', 'hard'];
// diorama camera presets (Q ?minicam=0|1|2 or the 微縮視角 button): height offset, pitch tweak, field of view
export const MINI_CAMS = [
  { label: '標準', dy: 0.75, pitch: -0.075, fov: 50 },
  { label: '高處', dy: 1.6, pitch: -0.22, fov: 44 },
  { label: '低處', dy: 0.35, pitch: 0.02, fov: 56 },
];
const CAM0 = { dy: 0, pitch: 0, fov: 0 };

// S4: sun low and orange from the west, long baked shadows, warm haze
const DUSK = {
  sunDir: [0.78, 0.33, 0.53], sun: { i: 4.2, c: 0xff9a45 }, envI: 0.85, exp: 1.16, fill: [0.24, 0.17, 0.2], indoor: 0.6, glow: 1.3,
  fog: { c: 0xd58f6a, near: 26, far: 250 },
  post: { exposure: 1.06, sat: 1.14, contrast: 1.04, gain: [1.05, 0.985, 0.9], shT: [0.03, 0.006, 0.03], hiT: [0.05, 0.02, -0.02], tintAmt: 0.8, bloom: 0.36, bloomThr: 0.75, vig: 0.12, grain: 0.01, halation: 0.07 },
};
// S6: lanterns, signs and light pools bloom, blue night grade, ambient lifted so dark corners and the shrine still read
const NIGHT = {
  sun: { i: 0, c: 0x000000 }, envI: 0.95, exp: 1.22, fill: [0.045, 0.065, 0.13], indoor: 1.25, glow: 1.9,
  fog: { c: 0x111b2e, near: 26, far: 235 },
  post: { sat: 1.08, contrast: 1.05, gain: [0.97, 1.0, 1.07], shT: [0.0, 0.01, 0.03], hiT: [0.03, 0.015, 0.0], tintAmt: 0.8, bloom: 1.0, bloomThr: 0.5, vig: 0.2, grain: 0.022, halation: 0.05 },
};
// S5: wet streets — ground materials turn glossy and reflect the sky, highlights streak down the lower screen
const RAIN_MAT = {
  desat: 0.2, tint: [0.97, 1.0, 1.03],
  rough: { ground: 0.26, wood: 0.6 }, env: { ground: 1.8, wood: 1.35 }, metal: { ground: 1.15 },
};
const RAIN_DAY = {
  sun: { i: 0.32, c: 0xdfe6ee }, envI: 0.98, exp: 1.0, fill: [0.2, 0.23, 0.28], indoor: 0.3, glow: 1.1,
  fog: { c: 0x98a4ae, near: 20, far: 165 }, mat: RAIN_MAT,
  post: { exposure: 1.04, sat: 0.8, contrast: 1.03, gain: [0.965, 1.0, 1.045], shT: [0.0, 0.012, 0.03], hiT: [0.0, 0.01, 0.02], tintAmt: 0.85, wet: 0.62, vig: 0.1, grain: 0.012 },
};
const RAIN_WET = { mat: RAIN_MAT, post: { wet: 0.62 } }; // rain at dusk / night: keep the time's light, add the wet ground

// material families: MAT keys of the procedural town; GLB kit materials are matched by name instead
const GROUPS = {
  wood: new Set(['cedar', 'cedarNew', 'hinoki', 'dark', 'darkGrey', 'yakisugi', 'bengara']),
  earth: new Set(['clay', 'clayOchre', 'plaster', 'plasterGrey', 'stucco', 'painted', 'mortar', 'concrete']),
  paper: new Set(['paperGlow', 'paperDim']),
  tatami: new Set(['tatami']),
  ground: new Set(['stone', 'canal', 'slab', 'curb', 'gravel', 'ground', 'tile', 'tileNew', 'roofslab', 'roofslabB', 'roofslabK', 'roofslabD']),
  foliage: new Set(['foliage', 'lawn', 'grass', 'bark', 'bamboo', 'culm', 'culmDry']),
  metal: new Set(['metal', 'blackMetal', 'tin', 'rusty', 'steel', 'brass', 'gold', 'aluminum', 'redLacquer', 'blackLacquer']),
  glass: new Set(['glass', 'glassClear', 'water']),
};
const WASHI_KEYS = new Set(['paperGlow', 'paperDim']);

function mergeLook(dst, src) {
  for (const k of Object.keys(src)) {
    const v = src[k];
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const d = dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k]) ? dst[k] : (dst[k] = {});
      for (const k2 of Object.keys(v)) {
        const v2 = v[k2];
        if (v2 && typeof v2 === 'object' && !Array.isArray(v2)) Object.assign(d[k2] || (d[k2] = {}), v2);
        else d[k2] = v2;
      }
    } else dst[k] = Array.isArray(v) ? v.slice() : v;
  }
}
const same = (a, b) => Array.isArray(a) || Array.isArray(b) ? (Array.isArray(a) && Array.isArray(b) && a.every((v, i) => v === b[i])) : a === b;
function needsPost(p) { for (const k of Object.keys(POST0)) if (!same(p[k], POST0[k])) return true; return false; }

// paper fibre texture for the seijaku mood: soft mottling + thin fibres, near-white so it only modulates the paper colour
function makeWashi() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#f7f1e3'; g.fillRect(0, 0, 256, 256);
  let s = 20261; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, rad = 10 + r() * 34; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(214,199,170,${0.10 + r() * 0.10})`); gr.addColorStop(1, 'rgba(214,199,170,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, a = r() * Math.PI, L = 8 + r() * 26; g.strokeStyle = `rgba(190,170,138,${0.10 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function makeMood(ctx) {
  const { scene, renderer, SKY, MAT, SUN, bake, setSkyFill, setIndoorLight, setGlowScale, fogBase, fogForHeight, post, isPhone } = ctx;
  const SUN0 = SUN.clone();
  let id = 'none', camIdx = 0;
  let snap = null; // Map<material, {k, c, r, me, env, ns}>
  let bakedDir = SUN0.clone();
  let look = null, curPost = Object.assign({}, POST0), postOn = false, cam = CAM0, washi = null;
  const hsl = { h: 0, s: 0, l: 0 }, _dir = new THREE.Vector3();

  function addSnap(m, k) {
    if (!m || !m.isMeshStandardMaterial || snap.has(m)) return;
    snap.set(m, { k: k || null, c: m.color.clone(), r: m.roughness, me: m.metalness, env: m.envMapIntensity, ns: m.normalScale ? m.normalScale.clone() : new THREE.Vector2(1, 1) });
  }
  function snapshot() {
    if (snap) return;
    snap = new Map();
    for (const k of Object.keys(MAT)) { const m = MAT[k]; if (m && m.isMeshStandardMaterial && !GROUPS.glass.has(k)) addSnap(m, k); }
  }
  // GLB kit materials (extras.js) register themselves once they are built (through the module-level registerMats)
  matSink = list => { snapshot(); for (const m of list) addSnap(m, null); };
  function groupOf(m, o) {
    if (o.k) { for (const g in GROUPS) if (GROUPS[g].has(o.k)) return g; return 'other'; }
    const n = m.name || '';
    if (/wood/.test(n)) return 'wood';
    if (/plaster|stucco|wall|earth/.test(n)) return 'earth';
    if (/paper/.test(n)) return 'paper';
    if (/tatami/.test(n)) return 'tatami';
    if (/stone|paving|tile|roof|concrete|ground/.test(n)) return 'ground';
    if (/maple|pine|shrub|bamboo|rope|leaf/.test(n)) return 'foliage';
    if (/metal|iron|steel|copper|gold|bronze/.test(n)) return 'metal';
    return 'other';
  }
  const fac = (tbl, g, def = 1) => tbl ? (tbl[g] !== undefined ? tbl[g] : (tbl.all !== undefined ? tbl.all : def)) : def;

  function applyWashi(m) {
    if (!washi) washi = makeWashi();
    if (m.userData.moodMap === undefined) { m.userData.moodMap = m.map; m.userData.moodBump = m.bumpMap; m.userData.moodBs = m.bumpScale; }
    m.map = washi; m.bumpMap = washi; m.bumpScale = 0.02; m.needsUpdate = true;
  }
  function nsFactor(L, m, o) { return L.mat && L.mat.ns ? fac(L.mat.ns, groupOf(m, o)) : 1; }

  function applyMats(m, o, L) {
    const M = L.mat; if (!M) return;
    const g = groupOf(m, o);
    const desat = g === 'foliage' ? (M.desatFoliage !== undefined ? M.desatFoliage : (M.desat || 0)) : (M.desat || 0);
    if (desat) { m.color.getHSL(hsl, THREE.SRGBColorSpace); m.color.setHSL(hsl.h, hsl.s * (1 - desat), hsl.l, THREE.SRGBColorSpace); }
    if (M.tint) { m.color.r *= M.tint[0]; m.color.g *= M.tint[1]; m.color.b *= M.tint[2]; }
    if (M.rough) m.roughness = Math.min(1, Math.max(0.03, o.r * fac(M.rough, g)));
    if (M.env) m.envMapIntensity = o.env * fac(M.env, g);
    if (M.metal) m.metalness = Math.min(1, Math.max(0, o.me * fac(M.metal, g)));
    if (M.ns) m.normalScale.copy(o.ns).multiplyScalar(fac(M.ns, g));
    if (M.emis && g === 'paper') m.emissiveIntensity *= fac(M.emis, g);
    if (M.washi && o.k && WASHI_KEYS.has(o.k)) applyWashi(m);
  }

  function resolve() {
    const time = SKY.time, weather = SKY.weather, day = time === 'noon' || time === 'morning';
    const L = {};
    if (time === 'dusk') mergeLook(L, DUSK);
    else if (time === 'night') mergeLook(L, NIGHT);
    if (weather === 'rain') mergeLook(L, day ? RAIN_DAY : RAIN_WET);
    const M = MOODS[id];
    if (M && id !== 'none') {
      // a mood's own lighting (sun / fog / fill / glow) is written for daylight; at dusk and night the time look
      // keeps the sky and the mood only adds its materials and grade
      const m2 = Object.assign({}, M);
      if (!day) for (const k of ['sun', 'envI', 'exp', 'fill', 'indoor', 'fog', 'glow']) delete m2[k];
      mergeLook(L, m2);
    }
    L.post = Object.assign({}, POST0, L.post || {});
    L.cam = id === 'mini' ? MINI_CAMS[camIdx] : CAM0;
    return L;
  }

  // called by applyAll() before applySky(): undo everything the previous look changed on the materials
  function restore() {
    if (!snap) return;
    for (const [m, o] of snap) {
      m.color.copy(o.c); m.roughness = o.r; m.metalness = o.me; m.envMapIntensity = o.env;
      if (m.normalScale) m.normalScale.copy(o.ns);
      if (m.userData.moodMap !== undefined) { m.map = m.userData.moodMap; delete m.userData.moodMap; m.needsUpdate = true; }
      if (m.userData.moodBump !== undefined) { m.bumpMap = m.userData.moodBump; m.bumpScale = m.userData.moodBs; delete m.userData.moodBump; m.needsUpdate = true; }
    }
  }

  // addTown() calls this before the first bake so the shadows are baked with the look's sun direction
  function prepare() {
    const L = resolve();
    _dir.copy(L.sunDir ? new THREE.Vector3(L.sunDir[0], L.sunDir[1], L.sunDir[2]).normalize() : SUN0);
    SUN.copy(_dir); bakedDir.copy(_dir);
  }

  // called by applyAll() after the sky, night lights, fill and indoor light are set
  function apply() {
    snapshot();
    const L = look = resolve();
    const sunL = window.__sun;
    _dir.copy(L.sunDir ? new THREE.Vector3(L.sunDir[0], L.sunDir[1], L.sunDir[2]).normalize() : SUN0);
    SUN.copy(_dir); if (sunL) sunL.position.copy(SUN).multiplyScalar(100);
    if (bakedDir.distanceTo(_dir) > 0.02) {
      const t0 = performance.now();
      const ms = bake(renderer, scene, isPhone ? 1024 : 2048);
      bakedDir.copy(_dir);
      console.log('MOOD rebake ' + ms + ' ms (' + Math.round(performance.now() - t0) + ' wall)');
    }
    if (sunL && L.sun) { sunL.intensity = L.sun.i; sunL.color.set(L.sun.c); }
    if (L.envI !== undefined) scene.environmentIntensity = L.envI;
    if (L.exp !== undefined) renderer.toneMappingExposure = L.exp;
    if (L.fog) { scene.fog.color.set(L.fog.c); scene.fog.near = L.fog.near; scene.fog.far = L.fog.far; fogBase.near = L.fog.near; fogBase.far = L.fog.far; }
    if (L.fill) setSkyFill(L.fill[0], L.fill[1], L.fill[2]);
    if (L.indoor !== undefined) setIndoorLight(L.indoor);
    if (L.glow !== undefined) setGlowScale(L.glow);
    for (const [m, o] of snap) applyMats(m, o, L);
    curPost = L.post; postOn = needsPost(L.post); cam = L.cam;
    fogForHeight();
  }
  // after streamHiTextures swaps in a full-res normal map it resets normalScale to 1: put the mood's relief back
  function onHiTex(m) { if (look && look.mat && look.mat.ns && snap && snap.has(m)) { const o = snap.get(m); m.normalScale.copy(o.ns).multiplyScalar(nsFactor(look, m, o)); } }
  if (!matHooks.includes(onHiTex)) matHooks.push(onHiTex);

  return {
    init() { snapshot(); },
    onHiTex, restore, prepare, apply,
    get id() { return id; }, get postOn() { return postOn; }, get post() { return curPost; }, get cam() { return cam; }, get camIdx() { return camIdx; }, get look() { return look; },
    set(v) { if (MOODS[v]) id = v; },
    cycle() { id = MOOD_ORDER[(MOOD_ORDER.indexOf(id) + 1) % MOOD_ORDER.length]; },
    setCam(i) { if (i >= 0 && i < MINI_CAMS.length) camIdx = Math.round(i); },
    cycleCam() { camIdx = (camIdx + 1) % MINI_CAMS.length; },
    ui() {
      return {
        mood: '氛圍：' + MOODS[id].label, on: id !== 'none',
        mini: id === 'mini', miniText: '微縮視角：' + MINI_CAMS[camIdx].label,
      };
    },
  };
}
