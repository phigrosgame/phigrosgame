// time of day, weather, season, festival night. No lights are added: the sky picture that lights the scene (IBL)
// is swapped for a painted one, glowing materials (paper lanterns, windows, neon) get brighter at night,
// rain and snow are falling streaks around the camera, seasons retint leaves, roofs and ground.
import { THREE, MAT } from './core.js';

export const SKY = { time: 'noon', weather: 'sun', season: 'autumn', festival: false };
let R, scene, pm, base = {}, envCache = {}, fogCol = new THREE.Color();

// a painted equirect sky: vertical gradient, a sun or moon, soft clouds, stars at night
function paint(kind) {
  const W = 2048, Hh = 1024, c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
  const P = {
    morning: { top: '#6f9bd2', mid: '#c4d6ec', hor: '#f6d7c4', ground: '#8a8f86', sun: [0.27, 0.43, '#fff1d6', 60], cloud: 'rgba(255,236,224,0.55)', cloudLit: 'rgba(255,246,236,0.85)', cloudSh: 'rgba(170,175,200,0.6)' },
    dusk: { top: '#2f3b74', mid: '#b86a6e', hor: '#ffb066', ground: '#4a3c39', sun: [0.77, 0.47, '#ffd08a', 70], cloud: 'rgba(255,170,130,0.5)', cloudLit: 'rgba(255,190,120,0.9)', cloudSh: 'rgba(110,70,110,0.75)' },
    night: { top: '#050914', mid: '#0d1a33', hor: '#22324f', ground: '#0b0e14', moon: [0.6, 0.22], cloud: 'rgba(90,110,150,0.18)', cloudLit: 'rgba(120,135,170,0.35)', cloudSh: 'rgba(20,28,45,0.5)' },
    nightLight: { top: '#46598a', mid: '#5a6c96', hor: '#7d7a86', ground: '#3a3530', moon: [0.6, 0.22], cloud: 'rgba(150,165,200,0.3)' },
    rain: { top: '#8d969f', mid: '#a9b0b7', hor: '#bcc2c7', ground: '#5f6466', cloud: 'rgba(150,156,162,0.7)' },
    snow: { top: '#a9b4c0', mid: '#cfd6dd', hor: '#e3e7ea', ground: '#d8dde2', cloud: 'rgba(225,230,236,0.6)' },
  }[kind];
  const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, P.top); gr.addColorStop(0.36, P.mid); gr.addColorStop(0.5, P.hor); gr.addColorStop(0.52, P.ground); gr.addColorStop(1, P.ground);
  g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
  let s = 77; const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  if (kind === 'night') { for (let k = 0; k < 900; k++) { const y = r() * Hh * 0.47; g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.75 * (1 - y / Hh * 1.6)})`; const z = r() < 0.06 ? 1.6 : 0.8; g.fillRect(r() * W, y, z, z); } }
  // cumulus clouds: each one a cluster of puffs, shaded underside, lit top (toward the sun), smaller and flatter near the horizon
  const lit = P.cloudLit || P.cloud, sh = P.cloudSh || P.cloud, sunU = P.sun ? P.sun[0] : 0.5;
  for (let k = 0; k < (kind === 'night' ? 14 : 34); k++) {
    const cy = Hh * (0.1 + Math.pow(r(), 0.7) * 0.37), near = 1 - (cy / Hh - 0.1) / 0.37, cx = r() * W, cw = (40 + r() * 120) * (0.45 + near * 0.9), chh = cw * (0.28 + near * 0.18);
    const np = 7 + Math.floor(r() * 10), puffs = [];
    for (let q = 0; q < np; q++) { const px = cx + (r() - 0.5) * cw * 1.6, py = cy - Math.abs(r() - 0.3) * chh * 1.2, pr = chh * (0.35 + r() * 0.45) * (1 - Math.abs(px - cx) / (cw * 1.1)); if (pr > 2) puffs.push([px, py, pr]); }
    const towardSun = Math.sign(((sunU * W - cx) + W * 1.5) % W - W / 2) || 1;
    for (const [px, py, pr] of puffs) { const gr2 = g.createRadialGradient(px, py + pr * 0.25, pr * 0.1, px, py, pr); gr2.addColorStop(0, sh); gr2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr2; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill(); }
    for (const [px, py, pr] of puffs) { const ox = px + towardSun * pr * 0.2, oy = py - pr * 0.3; const gr3 = g.createRadialGradient(ox, oy, pr * 0.05, ox, oy, pr * 0.75); gr3.addColorStop(0, lit); gr3.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr3; g.beginPath(); g.arc(ox, oy, pr * 0.75, 0, Math.PI * 2); g.fill(); }
  }
  if (P.sun) { const [u, v, col, rad] = P.sun; const x = u * W, y = v * Hh, sg = g.createRadialGradient(x, y, 2, x, y, rad * 5); sg.addColorStop(0, col); sg.addColorStop(0.15, col); sg.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = sg; g.beginPath(); g.arc(x, y, rad * 5, 0, Math.PI * 2); g.fill(); }
  if (P.moon) { const x = P.moon[0] * W, y = P.moon[1] * Hh; const mg = g.createRadialGradient(x, y, 1, x, y, 80); mg.addColorStop(0, '#fffbe8'); mg.addColorStop(0.25, '#f2ecd2'); mg.addColorStop(0.3, 'rgba(180,190,220,0.25)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = mg; g.beginPath(); g.arc(x, y, 80, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function env(kind) { if (!envCache[kind]) { const t = paint(kind); envCache[kind] = { bg: t, env: pm.fromEquirectangular(kind === 'night' ? paint('nightLight') : t).texture }; } return envCache[kind]; }

export function initSky(renderer, sc) {
  R = renderer; scene = sc; pm = new THREE.PMREMGenerator(renderer);
  base = { env: scene.environment, bg: scene.background, fog: scene.fog.color.clone(), near: scene.fog.near, far: scene.fog.far, glow: MAT.paperGlow.emissiveIntensity, dim: MAT.paperDim.emissiveIntensity, exp: renderer.toneMappingExposure, cols: {} };
  for (const k of ['tile', 'roofslab', 'ground', 'lawn', 'grass', 'gravel', 'stone', 'slab', 'foliage']) if (MAT[k]) base.cols[k] = MAT[k].color.clone();
  precip.init(sc);
}
export function setBaseBg(t) { base.bg = t; }
// glowing materials: lanterns, paper windows, neon tubes, light boxes (anything with an emissive colour)
let glowMats = null;
export function addGlow(m) { const L = glowList(); if (!L.some(e => e[0] === m)) L.push([m, m.emissiveIntensity]); }
// scale every glowing material from its own base brightness (the mood system sets its own factor)
export function setGlowScale(k) { for (const [m, i] of glowList()) m.emissiveIntensity = i * k; }
function glowList() { if (glowMats) return glowMats; glowMats = []; for (const m of Object.values(MAT)) if (m && m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) glowMats.push([m, m.emissiveIntensity]); return glowMats; }

export function applySky(backdrop) {
  if (!R) return;
  const T = SKY.time, wet = SKY.weather === 'rain', snowy = SKY.weather === 'snow' || SKY.season === 'winter';
  let kind = T === 'noon' ? null : T;
  if (wet && T !== 'night') kind = 'rain'; if (SKY.weather === 'snow' && T !== 'night') kind = 'snow';
  if (kind) { const e = env(kind); scene.environment = e.env; scene.background = e.bg; } else { scene.environment = base.env; scene.background = base.bg; }
  const sun = window.__sun, overcast = wet || SKY.weather === 'snow';
  if (sun) { sun.intensity = overcast ? 0.25 : { noon: 2.2, morning: 1.4, dusk: 1.0, night: 0 }[T]; sun.color.set({ noon: 0xfff0d8, morning: 0xffe2c8, dusk: 0xffa070, night: 0x000000 }[T]); }
  scene.environmentIntensity = { noon: 1.0, morning: 0.85, dusk: 0.7, night: 0.55 }[T] * (wet ? 0.8 : 1) * (sun ? 0.78 : 1);
  scene.backgroundIntensity = T === 'night' ? 1.0 : 1.0;
  const fog = { noon: base.fog, morning: new THREE.Color(0xe8d8cc), dusk: new THREE.Color(0xb7847a), night: new THREE.Color(0x0c1424) }[T].clone();
  if (wet) fog.lerp(new THREE.Color(T === 'night' ? 0x101418 : 0xa6adb3), 0.7); if (SKY.weather === 'snow') fog.lerp(new THREE.Color(T === 'night' ? 0x1a2230 : 0xdfe4e8), 0.7);
  scene.fog.color.copy(fog); scene.fog.near = wet || SKY.weather === 'snow' ? 40 : base.near; scene.fog.far = wet || SKY.weather === 'snow' ? 230 : base.far;
  R.toneMappingExposure = { noon: 1.08, morning: 1.05, dusk: 1.08, night: 1.15 }[T];
  const gk = { noon: 1, morning: 1, dusk: 1.8, night: 2.4 }[T]; setGlowScale(gk);
  // wet streets are darker, snow whitens roofs and the ground, seasons tint the leaves
  const tint = (k, c) => { if (MAT[k] && base.cols[k]) MAT[k].color.copy(base.cols[k]).multiply(c); };
  const one = new THREE.Color(1, 1, 1), wetC = new THREE.Color(0.62, 0.64, 0.68), snowC = new THREE.Color(2.4, 2.45, 2.6);
  for (const k of ['stone', 'slab', 'gravel', 'ground']) tint(k, wet ? wetC : snowy ? snowC : one);
  for (const k of ['tile', 'roofslab']) tint(k, snowy ? new THREE.Color(2.2, 2.25, 2.4) : wet ? new THREE.Color(0.8, 0.82, 0.86) : one);
  for (const k of ['lawn', 'grass']) tint(k, snowy ? snowC : SKY.season === 'summer' ? new THREE.Color(0.85, 1.1, 0.8) : SKY.season === 'spring' ? new THREE.Color(0.95, 1.08, 0.85) : one);
  tint('foliage', { spring: new THREE.Color(1.5, 1.0, 1.12), summer: new THREE.Color(0.7, 1.0, 0.62), autumn: one, winter: new THREE.Color(0.9, 0.85, 0.8) }[SKY.season]);
  if (MAT.foliage) MAT.foliage.visible = SKY.season !== 'winter';
  if (backdrop) for (const m of backdrop.userData.mats || []) m.color.set({ noon: 0xffffff, morning: 0xffe8e0, dusk: 0xd99a88, night: 0x26304a }[T]).multiplyScalar(wet ? 0.85 : 1);
  precip.set(SKY.weather === 'rain' ? 'rain' : SKY.weather === 'snow' ? 'snow' : null);
}

// rain / snow: streaks in a box that follows the camera, drawn as one line-segment mesh
const precip = {
  mesh: null, mode: null, N: 2600, box: 24,
  init(sc) {
    const pos = new Float32Array(this.N * 6); this.p = new Float32Array(this.N * 3); this.v = new Float32Array(this.N);
    for (let i = 0; i < this.N; i++) { this.p[i * 3] = (Math.random() - 0.5) * this.box * 2; this.p[i * 3 + 1] = Math.random() * 18; this.p[i * 3 + 2] = (Math.random() - 0.5) * this.box * 2; this.v[i] = 0.7 + Math.random() * 0.6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8d2dc, transparent: true, opacity: 0.45, fog: true }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; sc.add(this.mesh);
  },
  set(m) { this.mode = m; if (this.mesh) { this.mesh.visible = !!m; this.mesh.material.color.set(m === 'snow' ? 0xffffff : 0xc8d2dc); this.mesh.material.opacity = m === 'snow' ? 0.9 : 0.45; } },
  update(dt, cam, t) {
    if (!this.mode) return; const snow = this.mode === 'snow', a = this.mesh.geometry.attributes.position.array, B = this.box;
    for (let i = 0; i < this.N; i++) {
      let x = this.p[i * 3], y = this.p[i * 3 + 1], z = this.p[i * 3 + 2];
      y -= (snow ? 1.2 : 11) * this.v[i] * dt; if (snow) { x += Math.sin(t * 0.8 + i) * 0.4 * dt; z += Math.cos(t * 0.6 + i * 1.3) * 0.3 * dt; }
      if (y < -2) y += 20; this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
      if (x > B) x -= 2 * B; if (x < -B) x += 2 * B; if (z > B) z -= 2 * B; if (z < -B) z += 2 * B; this.p[i * 3] = x; this.p[i * 3 + 2] = z;
      const wx = cam.x + x, wz = cam.z + z, wy = cam.y - 4 + y;
      const L = snow ? 0.05 : 0.45;
      a[i * 6] = wx; a[i * 6 + 1] = wy; a[i * 6 + 2] = wz; a[i * 6 + 3] = wx + (snow ? 0.03 : 0.04); a[i * 6 + 4] = wy + L; a[i * 6 + 5] = wz;
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  },
};
export function updateSky(dt, cam, t) { precip.update(dt, cam, t); fw.update(dt); }

// opening hours: what is open at each time of day
export function isOpen(role, name, time = SKY.time) {
  if (role === 'home') return true;
  const food = role === 'food' || /ラーメン|麺|焼鳥|居酒屋|おでん|BAR|スナック|寿司|天ぷら/.test(name || '');
  const cafe = role === 'cafe' || /茶寮|喫茶|珈琲|甘味/.test(name || '');
  if (time === 'night') return food || role === 'inn';
  if (time === 'morning') return cafe || /豆腐|湯葉|漬物|米|パン/.test(name || '') || role === 'inn';
  if (time === 'dusk') return true;
  return !/BAR|スナック|カラオケ/.test(name || '');
}

// fireworks for the festival night: bursts of sparks that rise, open and fade
const fw = {
  pts: null, n: 2400, live: [], t: 0, on: false,
  init(sc) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(this.n * 3); this.col = new Float32Array(this.n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.6, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, sizeAttenuation: true }));
    this.pts.frustumCulled = false; this.pts.visible = false; sc.add(this.pts); this.p = []; this.next = 0;
  },
  update(dt) {
    if (!this.pts || !this.on) return; this.t += dt;
    if (this.t > this.next) { this.next = this.t + 1.2 + Math.random() * 1.6; const c = new THREE.Color().setHSL(Math.random(), 0.9, 0.62), O = new THREE.Vector3(-118 + (Math.random() - 0.5) * 40, 70 + Math.random() * 30, -10 + (Math.random() - 0.5) * 80); for (let k = 0; k < 160; k++) { const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(14 + Math.random() * 4); this.p.push({ x: O.x, y: O.y, z: O.z, vx: d.x, vy: d.y, vz: d.z, life: 2.2 + Math.random() * 0.6, c }); } if (window.sfx) window.sfx('boom', O); }
    this.p = this.p.filter(q => (q.life -= dt) > 0).slice(-this.n);
    let i = 0; for (const q of this.p) { q.vy -= 4 * dt; q.vx *= 1 - dt * 0.9; q.vy *= 1 - dt * 0.9; q.vz *= 1 - dt * 0.9; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const f = Math.min(1, q.life / 1.2); this.pos.set([q.x, q.y, q.z], i * 3); this.col.set([q.c.r * f, q.c.g * f, q.c.b * f], i * 3); i++; }
    for (let k = i; k < this.n; k++) this.pos.set([0, -999, 0], k * 3);
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.color.needsUpdate = true;
  },
};
export function initFireworks(sc) { fw.init(sc); }
export function setFestival(on, group) { SKY.festival = on; fw.on = on; if (fw.pts) fw.pts.visible = on; if (group) group.visible = on; }
