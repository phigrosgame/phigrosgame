import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HorizontalBlurShader } from 'three/addons/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/addons/shaders/VerticalBlurShader.js';

const T0 = performance.now();
const $ = id => document.getElementById(id);
const isPhone = /Android|iPhone|iPad/i.test(navigator.userAgent);
const NATIVE = window.devicePixelRatio || 1;
const resLevels = [Math.min(NATIVE, 1.5), Math.min(NATIVE, 2), NATIVE];
let resIdx = isPhone ? 1 : 2;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(resLevels[resIdx]);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.02, 50);
camera.position.set(1.3, 0.8, 1.45);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0.12, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 0.22;
controls.maxDistance = 4.5;
controls.maxPolarAngle = 1.52;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.45;
controls.screenSpacePanning = true;
let idleT = 0, userRot = true;
controls.addEventListener('start', () => { controls.autoRotate = false; idleT = 0; fly = null; });

// ---------- background (studio sweep) ----------
function makeBg(top, mid, bottom) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 512;
  const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const bgs = [
  { name: '淺', tex: makeBg('#e9e4dd', '#d8d1c8', '#c4bbb0'), shadow: 0.55 },
  { name: '深', tex: makeBg('#3a332e', '#25201d', '#171412'), shadow: 0.85 },
  { name: '暖', tex: makeBg('#e8d3bc', '#c9a888', '#a7835f'), shadow: 0.6 },
];
let bgIdx = 0;
scene.background = bgs[0].tex;

// ---------- environment (real-photo HDRIs, Poly Haven CC0) ----------
const envs = [
  { name: '皇家廣場', file: 'royal_esplanade_1k.hdr', rot: 0 },
  { name: '威尼斯夕陽', file: 'venice_sunset_1k.hdr', rot: 0 },
  { name: '採石場', file: 'quarry_01_1k.hdr', rot: 0 },
  { name: '海邊日出', file: 'blouberg_sunrise_2_1k.hdr', rot: 0 },
];
let envIdx = 0;
const pmrem = new THREE.PMREMGenerator(renderer);
const envCache = {};
const rgbe = new RGBELoader();
function loadEnv(i) {
  if (envCache[i]) return Promise.resolve(envCache[i]);
  return new Promise((res, rej) => rgbe.load('./env/' + envs[i].file, t => {
    t.mapping = THREE.EquirectangularReflectionMapping;
    const rt = pmrem.fromEquirectangular(t); t.dispose();
    envCache[i] = rt.texture; res(rt.texture);
  }, undefined, rej));
}

// ---------- models ----------
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);
const items = [
  { key: 'chess', file: 'ABeautifulGame.glb', pos: [0, 0, 0], rotY: 0.0 },
  { key: 'lamp', file: 'StainedGlassLamp.glb', pos: [-0.56, 0, -0.42], rotY: 0.4 },
  { key: 'dish', file: 'IridescentDishWithOlives.glb', pos: [0.6, 0, -0.1], rotY: -0.5 },
  { key: 'cup', file: 'DiffuseTransmissionTeacup.glb', pos: [0.46, 0, 0.42], rotY: -0.9 },
  { key: 'orange', file: 'MandarinOrange.glb', pos: [-0.44, 0, 0.42], rotY: 0.7, rotX: Math.PI / 2, fit: 0.11 },
  { key: 'vase', file: 'GlassVaseFlowers.glb', pos: [0.22, 0, -0.5], rotY: 0.3 },
];
const SIZES = {"ABeautifulGame.glb": 8338016, "DiffuseTransmissionTeacup.glb": 378068, "GlassVaseFlowers.glb": 200760, "IridescentDishWithOlives.glb": 514336, "MandarinOrange.glb": 688612, "StainedGlassLamp.glb": 3991580};
const progress = {};
for (const it of items) progress[it.key] = [0, SIZES[it.file] || 1];
function setProgress() {
  let l = 0, t = 0;
  for (const k in progress) { l += progress[k][0]; t += progress[k][1]; }
  const p = t ? l / t : 0;
  if (!$('bar')) return;
  $('bar').firstChild.style.width = (p * 100).toFixed(1) + '%';
  $('lt').textContent = '載入模型中… ' + (l / 1048576).toFixed(1) + ' / ' + (t / 1048576).toFixed(1) + ' MB';
}
function loadModel(it) {
  return new Promise((res, rej) => loader.load('./models/' + it.file, g => res(g), e => {
    progress[it.key][0] = Math.min(e.loaded, progress[it.key][1]); setProgress();
  }, rej));
}
const root = new THREE.Group(); scene.add(root);
const placed = {};
function place(it, g) {
  const o = g.scene;
  o.traverse(m => {
    if (m.isMesh) {
      m.frustumCulled = true;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mt of mats) { if (mt.map) mt.map.anisotropy = 8; if (mt.normalMap) mt.normalMap.anisotropy = 4; }
    }
  });
  const holder = new THREE.Group();
  if (it.rotX) o.rotation.x += it.rotX;
  holder.add(o);
  o.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(o, true);
  if (it.fit) {
    const s = box.getSize(new THREE.Vector3());
    o.scale.multiplyScalar(it.fit / Math.max(s.x, s.y, s.z));
    o.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(o, true);
  }
  const c = box.getCenter(new THREE.Vector3());
  o.position.x -= c.x; o.position.z -= c.z; o.position.y -= box.min.y;
  holder.position.set(...it.pos);
  holder.rotation.y = it.rotY;
  root.add(holder);
  placed[it.key] = holder;
}

// ---------- contact shadow (rendered once, from below) ----------
const SH = { w: 2.6, h: 2.6, res: 1024, blur: 1.1, height: 0.45 };
let shadowPlane, shadowMat;
function bakeContactShadow() {
  const rt = new THREE.WebGLRenderTarget(SH.res, SH.res); rt.texture.generateMipmaps = false;
  const rtB = new THREE.WebGLRenderTarget(SH.res, SH.res); rtB.texture.generateMipmaps = false;
  const cam = new THREE.OrthographicCamera(-SH.w / 2, SH.w / 2, SH.h / 2, -SH.h / 2, 0, SH.height);
  cam.rotation.x = Math.PI / 2; cam.position.y = 0.0005;
  const depthMat = new THREE.MeshDepthMaterial();
  depthMat.onBeforeCompile = sh => {
    sh.uniforms.darkness = { value: 1.25 };
    sh.fragmentShader = 'uniform float darkness;\n' + sh.fragmentShader.replace(
      'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
      'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );');
  };
  depthMat.depthTest = false; depthMat.depthWrite = false; depthMat.side = THREE.DoubleSide;
  const hb = new THREE.ShaderMaterial(HorizontalBlurShader); hb.depthTest = false;
  const vb = new THREE.ShaderMaterial(VerticalBlurShader); vb.depthTest = false;
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(SH.w, SH.h).rotateX(Math.PI / 2), hb);
  quad.visible = false; quad.position.y = 0.1; scene.add(quad);
  const oldBg = scene.background, oldEnv = scene.environment;
  scene.background = null; scene.environment = null;
  scene.overrideMaterial = depthMat;
  const oldClear = renderer.getClearAlpha(); renderer.setClearAlpha(0);
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
  scene.overrideMaterial = null;
  const blur = (amount) => {
    quad.visible = true;
    quad.material = hb; hb.uniforms.tDiffuse.value = rt.texture; hb.uniforms.h.value = amount / 256;
    renderer.setRenderTarget(rtB); renderer.render(quad, cam);
    quad.material = vb; vb.uniforms.tDiffuse.value = rtB.texture; vb.uniforms.v.value = amount / 256;
    renderer.setRenderTarget(rt); renderer.render(quad, cam);
    quad.visible = false;
  };
  blur(SH.blur); blur(SH.blur * 0.4); blur(SH.blur * 0.2);
  renderer.setRenderTarget(null); renderer.setClearAlpha(oldClear);
  scene.background = oldBg; scene.environment = oldEnv;
  scene.remove(quad);
  shadowMat = new THREE.MeshBasicMaterial({ map: rt.texture, opacity: bgs[bgIdx].shadow, depthWrite: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(SH.w, SH.h).rotateX(Math.PI / 2), shadowMat);
  shadowPlane.scale.y = -1; shadowPlane.position.y = 0.0004; shadowPlane.renderOrder = -1;
  scene.add(shadowPlane);
  window.__shadowRT = rt;
  rtB.dispose();
}

// ---------- viewpoints ----------
const spots = [
  { n: '全景', p: [1.3, 0.8, 1.45], t: [0, 0.12, 0] },
  { n: '棋盤平視', p: [0.05, 0.075, 0.62], t: [0, 0.06, 0.05] },
  { n: '國王特寫', p: [-0.12, 0.2, -0.05], t: [-0.03, 0.09, -0.22] },
  { n: '彩繪玻璃燈', p: [-0.2, 0.55, 0.05], t: [-0.56, 0.42, -0.42] },
  { n: '橄欖玻璃罩', p: [0.9, 0.32, 0.33], t: [0.6, 0.12, -0.1] },
  { n: '茶杯', p: [0.66, 0.17, 0.7], t: [0.46, 0.04, 0.42] },
  { n: '剝開的橘子', p: [-0.32, 0.18, 0.66], t: [-0.44, 0.03, 0.42] },
  { n: '花瓶', p: [0.32, 0.2, -0.18], t: [0.22, 0.1, -0.5] },
  { n: '俯視', p: [0.01, 2.6, 0.02], t: [0, 0, 0] },
];
let fly = null;
for (const s of spots) {
  const b = document.createElement('button'); b.textContent = s.n;
  b.onclick = () => {
    controls.autoRotate = false; idleT = 0; newSeg('景點 ' + s.n);
    fly = { t: 0, p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...s.p), t1: new THREE.Vector3(...s.t) };
  };
  $('spots').appendChild(b);
}

// ---------- UI ----------
$('bRot').onclick = e => { userRot = !userRot; controls.autoRotate = userRot; e.target.classList.toggle('on', userRot); };
$('bEnv').onclick = async () => {
  envIdx = (envIdx + 1) % envs.length;
  $('bEnv').textContent = '環境：' + envs[envIdx].name + '…';
  scene.environment = await loadEnv(envIdx);
  newSeg('換環境');
  $('bEnv').textContent = '環境：' + envs[envIdx].name;
};
$('bBg').onclick = () => {
  bgIdx = (bgIdx + 1) % bgs.length; scene.background = bgs[bgIdx].tex; newSeg('換背景');
  if (shadowMat) shadowMat.opacity = bgs[bgIdx].shadow;
  $('bBg').textContent = '背景：' + bgs[bgIdx].name;
  document.body.style.background = ['#d9d3cb', '#1d1917', '#c4a585'][bgIdx];
};
function resLabel() { $('bRes').textContent = '解析度 ' + resLevels[resIdx].toFixed(2) + 'x'; }
$('bRes').onclick = () => { resIdx = (resIdx + 1) % resLevels.length; renderer.setPixelRatio(resLevels[resIdx]); renderer.setSize(innerWidth, innerHeight); resLabel(); frames.length = 0; newSeg('換解析度'); };
resLabel();
let showStats = true;
$('bStat').onclick = e => { showStats = !showStats; $('stats').style.display = showStats ? '' : 'none'; e.target.classList.toggle('on', showStats); };
const credits = `本場景全部使用真實拍攝或照片級的公開授權素材，沒有任何光線追蹤。

模型（Khronos glTF Sample Assets）
・A Beautiful Game（西洋棋組）：ASWF / MaterialX Project 2020，glTF 轉換 Ed Mackey 2022，CC BY 4.0
・Stained Glass Lamp（彩繪玻璃燈）：Wayfair 2021，CC BY 4.0
・Iridescent Dish With Olives（橄欖玻璃盤）：Wayfair 2020，CC BY 4.0
・Diffuse Transmission Teacup（茶杯）：公有領域 CC0
・Mandarin Orange（橘子）：zamdreamer 2015、Wayfair 2023，CC BY 4.0
・Glass Vase Flowers（玻璃花瓶）：公有領域 CC0

環境照片（Poly Haven，CC0，經 three.js 範例取得）
・royal_esplanade、venice_sunset、quarry_01、blouberg_sunrise_2

貼圖已壓成 WebP、網格用 meshopt 壓縮，面數未刪減。`;
$('bCred').onclick = () => { const p = $('panel'); if (p.dataset.k === 'c' && p.style.display === 'block') { p.style.display = 'none'; return; } p.dataset.k = 'c'; p.innerHTML = '<b>素材來源</b><pre>' + credits + '</pre>'; p.style.display = 'block'; };
$('panel').onclick = () => { $('panel').style.display = 'none'; };

// ---------- stats ----------
const frames = [];
const segs = []; let seg = null;
function segLabel() { return `${envs[envIdx].name}／背景${bgs[bgIdx].name}／${resLevels[resIdx].toFixed(2)}x`; }
function newSeg(why) {
  if (seg && seg.f.length) segs.push(seg);
  seg = { label: segLabel(), why, t0: performance.now(), f: [], tris: 0, calls: 0 };
}
function segStats(sg) {
  const s = [...sg.f].sort((a, b) => a - b); const n = s.length; if (!n) return null;
  const sum = s.reduce((a, b) => a + b, 0);
  return { n, dur: sum / 1000, fps: n / (sum / 1000), p90: s[Math.floor(n * 0.9)], low: 1000 / s[Math.min(n - 1, Math.floor(n * 0.99))], tris: sg.tris / n, calls: sg.calls / n };
}
let last = performance.now(), statT = 0, loadInfo = {};
let gpu = '';
try { const gl = renderer.getContext(); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); } catch (e) { }
function report() {
  const s = frames.slice(-300).sort((a, b) => a - b);
  const avg = s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0;
  const p90 = s.length ? s[Math.floor(s.length * 0.9)] : 0;
  const i = renderer.info;
  const all = [...segs, seg].filter(x => x && x.f.length);
  const lines = all.map((sg, k) => { const st = segStats(sg); if (!st || st.dur < 1.5) return null;
    return `${k + 1}. ${sg.label}（${sg.why}）${st.dur.toFixed(0)} 秒：平均 ${st.fps.toFixed(1)} fps，p90 ${st.p90.toFixed(1)} ms，最差 1% ${st.low.toFixed(1)} fps，${(st.tris / 1e6).toFixed(2)}M 面，${st.calls.toFixed(0)} calls`; }).filter(Boolean);
  const tot = all.reduce((a, sg) => { a.n += sg.f.length; a.ms += sg.f.reduce((x, y) => x + y, 0); return a; }, { n: 0, ms: 0 });
  return `午後棋局 v2 實測
GPU：${gpu}
畫面：${innerWidth}x${innerHeight} DPR ${NATIVE.toFixed(2)}，現在渲染 ${resLevels[resIdx].toFixed(2)}x
整段：${(tot.ms / 1000).toFixed(0)} 秒，平均 ${tot.ms ? (tot.n / (tot.ms / 1000)).toFixed(1) : '-'} fps
分段（每換一次設定或景點就開新的一段）：
${lines.join('\n') || '（還不到 2 秒）'}
最近 300 幀：${avg ? (1000 / avg).toFixed(1) : '-'} fps（p90 ${p90.toFixed(1)} ms）
三角形：${i.render.triangles.toLocaleString()}　draw calls：${i.render.calls}
貼圖：${i.memory.textures}　幾何：${i.memory.geometries}
環境：${envs[envIdx].name}　背景：${bgs[bgIdx].name}
載入：棋盤 ${loadInfo.chess || '-'} ms，全部模型 ${loadInfo.models || '-'} ms，環境 ${loadInfo.env || '-'} ms，首幀 ${loadInfo.first || '-'} ms
UA：${navigator.userAgent}`;
}
$('bCopy').onclick = async () => {
  const txt = report();
  try { await navigator.clipboard.writeText(txt); $('bCopy').textContent = '已複製'; }
  catch (e) { const p = $('panel'); p.dataset.k = 'r'; p.innerHTML = '<b>長按選取複製</b><pre>' + txt + '</pre>'; p.style.display = 'block'; }
  setTimeout(() => $('bCopy').textContent = '複製報告', 1500);
};

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- go ----------
let ready = false;
(async () => {
  try {
    const tE = performance.now();
    const envP = loadEnv(0).then(t => { loadInfo.env = Math.round(performance.now() - tE); return t; });
    const restP = items.slice(1).map(it => loadModel(it).then(g => ({ it, g })));
    const first = await loadModel(items[0]);
    progress[items[0].key][0] = progress[items[0].key][1];
    place(items[0], first);
    loadInfo.chess = Math.round(performance.now() - T0);
    scene.environment = await envP;
    ready = true;
    loadInfo.first = Math.round(performance.now() - T0);
    $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 700);
    $('lt').textContent = '';
    await Promise.all(restP.map(pr => pr.then(({ it, g }) => { place(it, g); })));
    loadInfo.models = Math.round(performance.now() - T0);
    bakeContactShadow();
    window.__ready = true;
  } catch (e) {
    $('lt').textContent = '載入失敗：' + (e && e.message || e);
    console.error(e);
  }
})();

function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
renderer.setAnimationLoop(() => {
  const now = performance.now(); const dt = now - last; last = now;
  if (!ready) return;
  if (fly) {
    fly.t = Math.min(1, fly.t + dt / 1600); const k = ease(fly.t);
    camera.position.lerpVectors(fly.p0, fly.p1, k);
    controls.target.lerpVectors(fly.t0, fly.t1, k);
    if (fly.t >= 1) fly = null;
  } else if (!controls.autoRotate && userRot) {
    idleT += dt; if (idleT > 8000) controls.autoRotate = true;
  }
  controls.update();
  renderer.render(scene, camera);
  frames.push(dt); if (frames.length > 300) frames.shift();
  if (!seg) newSeg('開始');
  if (dt < 1000) { seg.f.push(dt); seg.tris += renderer.info.render.triangles; seg.calls += renderer.info.render.calls; }
  statT += dt;
  if (showStats && statT > 500) {
    statT = 0;
    const s = frames.slice(-60); const a = s.reduce((x, y) => x + y, 0) / s.length;
    $('stats').textContent = `${(1000 / a).toFixed(0)} fps\n${(renderer.info.render.triangles / 1e6).toFixed(2)} M 面\n${renderer.info.render.calls} calls`;
  }
});
window.__app = { scene, camera, controls, renderer, report, spots, placed };
