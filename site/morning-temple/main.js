import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildAtlas } from './atlas.js';
import { Builder } from './build.js';
import { buildTemple } from './temple.js';

const $ = id => document.getElementById(id);
const say = t => { $('load').textContent = t; };
const tick = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));

async function main() {
  const canvas = $('c');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { say('這個瀏覽器開不了 WebGL：' + e.message); return; }
  const native = Math.min(window.devicePixelRatio || 1, 3);
  const qualities = [1, 1.5, 2, native].filter((v, i, a) => a.indexOf(v) === i && v <= native).sort((a, b) => a - b);
  let qi = qualities.indexOf(Math.min(2, native)); if (qi < 0) qi = qualities.length - 1;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 2000);
  const setSize = () => { renderer.setPixelRatio(qualities[qi]); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  setSize(); addEventListener('resize', setSize);
  scene.fog = new THREE.Fog(0xf3c9a8, 70, 260);

  say('正在畫彩繪、匾額和琉璃瓦…'); await tick();
  const t0 = performance.now();
  const atlas = buildAtlas();
  const tex = new THREE.CanvasTexture(atlas.canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const mats = {
    o: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide }),
    cut: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5 }),
    glass: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false }),
    line: new THREE.LineBasicMaterial({ color: 0x2a1a14, transparent: true, opacity: 0.4 }),
  };
  const tAtlas = performance.now() - t0;

  say('正在一片一片鋪瓦、雕龍…'); await tick();
  const b = new Builder(atlas.reg); b.edges = false;
  const info = buildTemple(b);
  const meshes = b.finish(mats);
  const st = b.stats();
  const tBuild = performance.now() - t0 - tAtlas;
  const world = new THREE.Group(); scene.add(world);
  meshes.forEach(m => world.add(m));

  // ---- 套上離線算好的暗角（AO）----
  say('正在套上烘焙好的暗角…'); await tick();
  const colorAttrs = meshes.filter(m => m.isMesh).map(m => m.geometry.attributes.color);
  const totalV = colorAttrs.reduce((a, c) => a + c.count, 0);
  const base = colorAttrs.map(c => c.array.slice());
  const baked = colorAttrs.map(c => c.array.slice());
  let aoOK = false, aoOn = true;
  try {
    const res = await fetch('./ao.bin');
    const ao = new Uint8Array(await res.arrayBuffer());
    if (ao.length === totalV) {
      let k = 0;
      for (const arr of baked) for (let i = 0; i < arr.length; i += 3, k++) { const f = 0.22 + 0.78 * Math.pow(ao[k] / 255, 1.25); arr[i] *= f; arr[i + 1] *= f; arr[i + 2] *= f; }
      aoOK = true;
    } else console.warn('ao length mismatch', ao.length, totalV);
  } catch (e) { console.warn('no ao', e); }
  const applyAO = () => colorAttrs.forEach((c, i) => { c.array.set(aoOn && aoOK ? baked[i] : base[i]); c.needsUpdate = true; });
  applyAO();

  // ---- 天空：黃昏漸層＋夕陽 ----
  {
    const g = new THREE.SphereGeometry(900, 32, 16), pos = g.attributes.position, col = [];
    const top = new THREE.Color(0x2c3e7a), mid = new THREE.Color(0xe98f7a), hor = new THREE.Color(0xffd3a1), low = new THREE.Color(0xf6b78f), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 900;
      if (y > 0.25) c.lerpColors(mid, top, Math.min(1, (y - 0.25) / 0.6)); else if (y > 0.02) c.lerpColors(hor, mid, (y - 0.02) / 0.23); else c.lerpColors(low, hor, Math.max(0, (y + 0.3) / 0.32));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
    const sun = new THREE.Mesh(new THREE.CircleGeometry(38, 40), new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false }));
    sun.position.set(-420, 90, -620); sun.lookAt(0, 0, 0); scene.add(sun);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(80, 40), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false, transparent: true, opacity: 0.35 }));
    halo.position.copy(sun.position).multiplyScalar(1.01); halo.lookAt(0, 0, 0); scene.add(halo);
  }
  // ---- 雲海（島下方一圈一圈的雲）----
  const r = atlas.reg.cloud;
  const cloudMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: true, alphaTest: 0.02 });
  const cloudGeo = new THREE.PlaneGeometry(1, 0.5);
  cloudGeo.setAttribute('uv', new THREE.Float32BufferAttribute([r.u0, r.v1, r.u1, r.v1, r.u0, r.v0, r.u1, r.v0], 2));
  const clouds = new THREE.Group(); scene.add(clouds);
  let sd = 7;
  const rand = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(cloudGeo, cloudMat);
    const a = rand() * Math.PI * 2, d = 22 + rand() * 110, s = 14 + rand() * 30;
    m.position.set(Math.cos(a) * d, -8 - rand() * 14 + (d > 80 ? -4 : 0), Math.sin(a) * d);
    m.scale.set(s, s, 1); m.userData.a = a; m.userData.d = d; m.userData.sp = 0.004 + rand() * 0.01;
    clouds.add(m);
  }
  // ---- 天燈 ----
  const skyR = atlas.reg.skyLantern;
  const slGeo = new THREE.CylinderGeometry(0.42, 0.3, 0.8, 12, 1, true);
  { const uv = slGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, skyR.u0 + uv.getX(i) * (skyR.u1 - skyR.u0), skyR.v0 + uv.getY(i) * (skyR.v1 - skyR.v0)); }
  const slMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff1a8 });
  const lanterns = [];
  for (let i = 0; i < 36; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(slGeo, slMat));
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), glowMat); f.position.y = -0.42; g.add(f);
    const a = rand() * Math.PI * 2, d = 18 + rand() * 50;
    g.userData = { a, d, y: -25 + rand() * 70, sp: 0.5 + rand() * 0.6, ph: rand() * 6 };
    scene.add(g); lanterns.push(g);
  }
  // ---- 香爐的煙 ----
  const smokeMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.35, color: 0xf2eee8 });
  const smokes = [];
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(cloudGeo, smokeMat.clone()); m.userData.t = i / 14; scene.add(m); smokes.push(m); }
  const [bx, by, bz] = info.burner;

  // ---- 鏡頭控制 ----
  const ctl = new OrbitControls(cam, canvas);
  ctl.enableDamping = true; ctl.dampingFactor = 0.08;
  ctl.minDistance = 4; ctl.maxDistance = 90; ctl.maxPolarAngle = 2.0;
  ctl.autoRotate = true; ctl.autoRotateSpeed = 0.55;
  ctl.target.set(0, 4.2, 1.5);
  cam.position.set(24, 11, 34);
  let idle = 0, auto = true;
  ctl.addEventListener('start', () => { idle = 0; ctl.autoRotate = false; $('hint').classList.add('gone'); fly = null; });
  ctl.addEventListener('end', () => { idle = 0; });

  // 景點：一鍵飛過去
  const views = [
    ['全景', [24, 11, 34], [0, 4.2, 1.5]],
    ['屋脊雙龍', [5, 14.5, 10], [0, 11.5, -1.2]],
    ['正門龍柱', [3.5, 3.2, 10.5], [0, 3.4, 3]],
    ['廟裡神像', [0.4, 2.4, 3.6], [0, 2.6, -5.6]],
    ['天公爐', [3.2, 2.6, 15.5], [0, 1.8, 11.5]],
    ['燕尾和斗拱', [-12, 8.5, 9.5], [-6, 7.2, 2]],
    ['浮島底下', [30, -16, 26], [0, -4, 0]],
  ];
  let vi = 0, fly = null;
  $('bN').onclick = () => {
    vi = (vi + 1) % views.length; const [name, p, t] = views[vi];
    fly = { t: 0, p0: cam.position.clone(), p1: new THREE.Vector3(...p), q0: ctl.target.clone(), q1: new THREE.Vector3(...t) };
    ctl.autoRotate = false; auto = false; $('bA').textContent = '自動旋轉 關';
    $('bN').textContent = '景點：' + name; $('hint').classList.add('gone');
  };
  $('bA').onclick = () => { auto = !auto; ctl.autoRotate = auto; idle = 0; $('bA').textContent = auto ? '自動旋轉 開' : '自動旋轉 關'; };
  $('bO').onclick = () => { aoOn = !aoOn; applyAO(); $('bO').textContent = aoOn ? '暗角 開' : '暗角 關'; };
  if (!aoOK) $('bO').textContent = '暗角（沒載到）';
  const qName = () => qualities[qi] === native && native > 2 ? `原生 ${native.toFixed(1)}x` : qualities[qi] + 'x';
  $('bQ').textContent = '畫質 ' + qName();
  $('bQ').onclick = () => { qi = (qi + 1) % qualities.length; setSize(); $('bQ').textContent = '畫質 ' + qName(); hist.length = 0; };
  $('bS').onclick = () => $('stats').classList.toggle('gone');
  $('bC').onclick = async () => {
    const txt = report();
    try { await navigator.clipboard.writeText(txt); toast('已複製，貼回給我就好'); }
    catch (e) { $('rep').value = txt; $('repbox').classList.remove('gone'); $('rep').select(); toast('請長按框框裡的文字複製'); }
  };
  $('repx').onclick = () => $('repbox').classList.add('gone');
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('gone'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.add('gone'), 2200); }

  // ---- 數據 ----
  const hist = []; let acc = 0, frames = 0, lastCalls = 0, lastTris = 0;
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  function report() {
    const h = hist.slice(-300), s = [...h].sort((a, b) => a - b);
    const avg = h.length ? 1000 / (h.reduce((a, b) => a + b, 0) / h.length) : 0;
    return [
      `晨光宮 v1 實測（${new Date().toLocaleString('zh-TW')}）`,
      `GPU：${gpu}`,
      `裝置：${navigator.userAgent}`,
      `畫質：${qName()}，繪圖解析度 ${renderer.domElement.width}x${renderer.domElement.height}，暗角 ${aoOK ? (aoOn ? '開' : '關') : '沒載到'}`,
      `最近約 5 秒：平均 ${avg.toFixed(1)} fps，p90 ${(s[Math.floor(s.length * 0.9)] || 0).toFixed(1)} ms，最慢一格 ${(s[s.length - 1] || 0).toFixed(1)} ms`,
      `畫面：每格 ${lastCalls} 次 draw call、${(lastTris / 10000).toFixed(1)} 萬三角形；模型 ${(st.tris / 10000).toFixed(1)} 萬三角形、${(totalV / 10000).toFixed(1)} 萬頂點`,
      `載入：畫貼圖 ${tAtlas.toFixed(0)} ms、建模 ${tBuild.toFixed(0)} ms`,
    ].join('\n');
  }

  // ---- 主迴圈 ----
  $('load').classList.add('gone'); $('hud').classList.remove('gone'); $('hint').classList.remove('gone');
  let last = performance.now(), time = 0;
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function loop(now) {
    const raw = now - last; last = now; const dt = Math.min(raw, 50) / 1000; time += dt;
    hist.push(raw); if (hist.length > 600) hist.shift();
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 2.2); const e = ease(fly.t);
      cam.position.lerpVectors(fly.p0, fly.p1, e); ctl.target.lerpVectors(fly.q0, fly.q1, e);
      if (fly.t >= 1) fly = null;
    }
    idle += dt; if (auto && !ctl.autoRotate && idle > 6 && !fly) ctl.autoRotate = true;
    ctl.update();
    for (const c of clouds.children) { c.userData.a += c.userData.sp * dt; c.position.x = Math.cos(c.userData.a) * c.userData.d; c.position.z = Math.sin(c.userData.a) * c.userData.d; c.quaternion.copy(cam.quaternion); }
    for (const l of lanterns) {
      const u = l.userData; u.y += u.sp * dt; if (u.y > 55) { u.y = -28; }
      l.position.set(Math.cos(u.a + time * 0.01) * u.d + Math.sin(time * 0.5 + u.ph) * 0.4, u.y, Math.sin(u.a + time * 0.01) * u.d);
      l.rotation.z = Math.sin(time * 0.8 + u.ph) * 0.08;
    }
    for (const m of smokes) {
      m.userData.t = (m.userData.t + dt * 0.09) % 1; const t = m.userData.t;
      m.position.set(bx + Math.sin(t * 6 + m.id) * 0.3 * t, by + t * 5, bz + Math.cos(t * 5 + m.id) * 0.3 * t);
      const s = 0.6 + t * 2.4; m.scale.set(s, s, 1); m.material.opacity = 0.32 * Math.sin(t * Math.PI); m.quaternion.copy(cam.quaternion);
    }
    renderer.render(scene, cam);
    lastCalls = renderer.info.render.calls; lastTris = renderer.info.render.triangles;
    acc += raw; frames++;
    if (acc > 500) {
      const fps = frames * 1000 / acc;
      $('fps').textContent = fps.toFixed(0); $('fps').style.color = fps > 50 ? '#7dffa0' : fps > 30 ? '#ffd166' : '#ff6b6b';
      $('sline').textContent = `${(acc / frames).toFixed(1)} ms・${lastCalls} 次繪製・${(lastTris / 10000).toFixed(1)} 萬面`;
      acc = 0; frames = 0;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__temple = { st, totalV, aoOK, tAtlas, tBuild };
}
main().catch(e => { console.error(e); say('出錯了：' + e.message); });
