/* 畫面、操作、選單、教學 */
{
'use strict';
const { M, ID, NM, RR, RXT, COD, CID, WEAPONS, VES, BOT, RELICS, MON, BIOME, HEROES } = DATA, { W, H, N } = ENGINE, { Game, RK, WK, PER, LAST } = GAME, { make, hex } = SPR;
const $ = i => document.getElementById(i), PX = 4, CW = W * PX, CH = H * PX;
const cv = $('cv'), cx = cv.getContext('2d'), fx = $('fx'), fc = fx.getContext('2d');
// ---- 存檔（只在這台裝置的瀏覽器）----
let sv = { known: [], best: 0, wins: 0, runs: 0, tut: 0, mute: 0, run: null, hero: 'app', mixHint: 0 };
try { sv = Object.assign(sv, JSON.parse(localStorage.getItem('wwfy1') || '{}')); } catch (e) {}
const store = () => { try { localStorage.setItem('wwfy1', JSON.stringify(sv)); } catch (e) {} };
const known = new Set(sv.known.filter(k => CID[k] !== undefined));
let g, sel = 0, demo = true, tut = null, paused = false, shake = 0, parts = [], nums = [], arcs = [], rings = [], floor = null;
// ---- 聲音 ----
let ac = null, nb = null, last = {};
function snd(type, v = 1) {
  if (!ac || sv.mute || demo) return; const t = ac.currentTime; if (last[type] && t - last[type] < .05) return; last[type] = t;
  const o = (f0, f1, d, w, vol) => { const a = ac.createOscillator(), q = ac.createGain(); a.type = w; a.frequency.setValueAtTime(f0, t); a.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); q.gain.setValueAtTime(vol * v, t); q.gain.exponentialRampToValueAtTime(.0008, t + d); a.connect(q).connect(ac.destination); a.start(t); a.stop(t + d); };
  const n = (f, d, vol, ty = 'lowpass') => { const a = ac.createBufferSource(), b = ac.createBiquadFilter(), q = ac.createGain(); a.buffer = nb; b.type = ty; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(80, t + d); q.gain.setValueAtTime(vol * v, t); q.gain.exponentialRampToValueAtTime(.0008, t + d); a.connect(b).connect(q).connect(ac.destination); a.start(t); a.stop(t + d); };
  if (type === 'boom') { n(1400, .55, .5); o(120, 30, .4, 'sine', .4); } else if (type === 'zap') { n(6000, .14, .14, 'highpass'); o(900, 180, .1, 'sawtooth', .05); } else if (type === 'shot') o(520, 240, .06, 'square', .018);
  else if (type === 'splash') { n(2600, .22, .2); o(500, 160, .12, 'sine', .08); } else if (type === 'throw') o(300, 620, .1, 'triangle', .07); else if (type === 'hurt') { o(220, 70, .2, 'square', .1); } else if (type === 'die') { o(420, 60, .16, 'square', .05); n(1800, .1, .08); }
  else if (type === 'new') { o(660, 662, .1, 'square', .04); setTimeout(() => { last.n2 = 0; snd('n2'); }, 90); } else if (type === 'n2') o(990, 992, .18, 'square', .04); else if (type === 'ui') o(440, 560, .05, 'square', .03); else if (type === 'win') { [523, 659, 784].forEach((f, k) => setTimeout(() => { last.w = 0; const a = ac.createOscillator(), q = ac.createGain(); a.type = 'square'; a.frequency.value = f; q.gain.setValueAtTime(.05, ac.currentTime); q.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .25); a.connect(q).connect(ac.destination); a.start(); a.stop(ac.currentTime + .25); }, k * 110)); }
}
addEventListener('pointerdown', () => { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) {} else if (ac.state === 'suspended') ac.resume(); }, true);
// ---- 地形繪製 ----
const img = cx.createImageData(CW, CH), buf = new Uint32Array(img.data.buffer), rnd = Math.random;
const NOI = new Int8Array(4096); for (let i = 0; i < 4096; i++) NOI[i] = (rnd() * 2 - 1) * 12;
const DITH = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const lc = document.createElement('canvas'), LW = 32, LH = 44; lc.width = LW; lc.height = LH; const lx = lc.getContext('2d'), li = lx.createImageData(LW, LH); const Lr = new Float32Array(LW * LH), Lg = new Float32Array(LW * LH), Lb = new Float32Array(LW * LH), tmp = new Float32Array(LW * LH);
function mkFloor() { camera(1);
  floor = new Uint8ClampedArray(CW * CH * 3); const c = g.biome().floor, T = 16;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const r = y / T | 0, xo = x + (r & 1) * 8, tx = xo / T | 0, h = ((tx * 73 ^ r * 151) * 2654435761 >>> 0) % 100, ex = xo % T, ey = y % T; let k = 1 + (h - 50) / 420 + NOI[(x * 7 + y * 131) & 4095] / 260; if (ex === 0 || ey === 0) k *= .68; else if (ey === 1 || ex === 1) k *= 1.12; if (h < 9 && (ex + ey * 2 + (ex >> 2)) % 11 === 0) k *= .75; const o = (y * CW + x) * 3; floor[o] = c[0] * k; floor[o + 1] = c[1] * k; floor[o + 2] = c[2] * k; }
}
function draw(t) {
  const w = g.w, { S, L, G, D, F, C, T, A } = w, bio = g.biome(), tk = w.t; Lr.fill(0); Lg.fill(0); Lb.fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, s = S[i], l = s ? 0 : L[i], ga = s ? 0 : G[i], fi = F[i], ch = C[i], lk = (y >> 1) * LW + (x >> 1); let em = 0, ec;
    const m = s ? M[s] : l ? M[l] : null; let al = 1, r0 = 0, g0 = 0, b0 = 0, mode = 0;
    if (s) { r0 = m.col[0]; g0 = m.col[1]; b0 = m.col[2]; if (s === 1) { r0 = bio.floor[0] * 1.55; g0 = bio.floor[1] * 1.5; b0 = bio.floor[2] * 1.6; } mode = 1; if (m.glow) { em = m.glow; ec = m.col; } }
    else if (l) { r0 = m.col[0]; g0 = m.col[1]; b0 = m.col[2]; al = m.ph === 'l' ? (m.glow ? .95 : .82) : .8; mode = m.ph === 'l' ? 2 : 3; if (m.glow) { em = m.glow; ec = m.col; } }
    const dn = y < H - 1 ? S[i + W] : 1, upS = y ? S[i - W] : 1; const front = mode === 1 && !dn, topE = mode === 1 && upS !== s;
    const eU = mode === 2 && y && L[i - W] !== l, eD = mode === 2 && L[i + W] !== l, eL = mode === 2 && L[i - 1] !== l, eR = mode === 2 && L[i + 1] !== l;
    const sh = !s && upS ? .55 : 1; const gm = ga ? M[ga].col : null, gd = ga ? Math.min(.62, .14 + D[i] / 300) : 0; if (ga && M[ga].glow) { em = Math.max(em, M[ga].glow * .6); ec = M[ga].col; }
    const frost = T[i] < -15 && !s;
    for (let py = 0; py < 4; py++) for (let px = 0; px < 4; px++) {
      const X = x * 4 + px, Y = y * 4 + py, o = Y * CW + X, f = o * 3; let r = floor[f], gg = floor[f + 1], b = floor[f + 2]; const nz = NOI[(X * 13 + Y * 197) & 4095];
      if (mode === 1) { let k = 1 + nz / 130; if (front) k *= py > 2 ? .38 : .56; else if (topE && py === 0) k *= 1.35; else if (S[i - 1] !== s && px === 0) k *= 1.16; else if (S[i + 1] !== s && px === 3) k *= .8; if (s === ID.wood && !front && Y % 6 === 0) k *= .7; if (s === 1 && !front && ((Y % 12 === 0) || (X + (Y / 12 | 0) * 7) % 14 === 0)) k *= .8; if ((s === ID.tnt || s === ID.tank || s === ID.oilb) && (X + Y) % 12 < 3) k *= 1.4; r = r0 * k; gg = g0 * k; b = b0 * k; }
      else {
        r *= sh; gg *= sh; b *= sh;
        if (mode === 2) { const cor = (eU && eL && py + px < 2) || (eU && eR && py + 3 - px < 2) || (eD && eL && 3 - py + px < 2) || (eD && eR && 6 - py - px < 2); if (!cor) { let k = 1 + (A[i] > 1 ? .06 : 0); if ((X * 3 + Y * 5 + (tk >> 3) * 2 + (NOI[(Y * 31 + (X >> 3)) & 4095])) % 37 === 0) k = 1.7; if (eU && py === 0) k *= 1.32; if (eD && py === 3) k *= .62; r += (r0 * k - r) * al; gg += (g0 * k - gg) * al; b += (b0 * k - b) * al; } }
        else if (mode === 3) { const z = (nz + 12) / 24; if (z < (l === ID.icef || l === ID.obs || l === ID.foam || l === ID.grass || l === ID.snow ? .97 : .72)) { const k = .82 + z * .5; r = r0 * k; gg = g0 * k; b = b0 * k; } }
      }
      if (fi) { const q = NOI[(X * 17 + Y * 71 + tk * 29) & 4095]; if (q > -7) { const h = q > 4; r = 255; gg = h ? 226 : 128; b = h ? 110 : 26; } }
      if (ga) { const q = DITH[((Y + (tk >> 4)) & 3) * 4 + (X & 3)]; const a2 = gd * (q < gd * 1.6 ? 1.15 : .55); r += (gm[0] - r) * a2; gg += (gm[1] - gg) * a2; b += (gm[2] - b) * a2; }
      if (frost) { r += (190 - r) * .22; gg += (230 - gg) * .22; b += (255 - b) * .22; }
      if (ch && NOI[(X * 23 + Y * 41 + tk * 67) & 4095] > 5) { r = 255; gg = 250; b = 170; }
      buf[o] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (gg > 255 ? 255 : gg) << 8 | (r > 255 ? 255 : r);
    }
    if (fi || T[i] > 300) { Lr[lk] += 1.5; Lg[lk] += .72; Lb[lk] += .2; } if (ch) { Lr[lk] += .9; Lg[lk] += .9; Lb[lk] += .7; } if (em) { const k = em / 220; Lr[lk] += ec[0] / 255 * k; Lg[lk] += ec[1] / 255 * k; Lb[lk] += ec[2] / 255 * k; }
  }
  cx.putImageData(img, 0, 0);
  // 實體（依 y 排序）
  const list = g.ents.slice(); if (!demo) list.push(g.p); list.sort((a, b) => a.y - b.y);
  for (const q of g.mines) cx.drawImage(make('mine', M[ID[q.f.m[0]]].col), q.x * 4 - 6 | 0, q.y * 4 - 6 | 0, 12, 12);
  for (const e of list) { cx.fillStyle = '#0006'; const sw = Math.max(4, e.r * 3.6) | 0; cx.fillRect(e.x * 4 - sw | 0, e.y * 4 + e.r * 2.4 | 0, sw * 2, 3); }
  for (const e of list) sprite(e, tk);
  if (g.m.orbit) for (let k = 0; k < g.m.orbit; k++) { const a = g.orbT + k / g.m.orbit * 6.283; cx.fillStyle = '#1a1422'; cx.fillRect((g.p.x + Math.cos(a) * 6) * 4 - 3 | 0, (g.p.y + Math.sin(a) * 6) * 4 - 3 | 0, 7, 7); cx.fillStyle = '#c8bcd8'; cx.fillRect((g.p.x + Math.cos(a) * 6) * 4 - 2 | 0, (g.p.y + Math.sin(a) * 6) * 4 - 2 | 0, 5, 5); }
  for (const s of g.shots) { const X = s.x * 4 | 0, Y = s.y * 4 | 0, z = s.own ? 2 : 3; if (!s.own) { cx.fillStyle = '#ff3850'; cx.fillRect(X - z - 1, Y - z - 1, z * 2 + 2, z * 2 + 2); } cx.fillStyle = `rgb(${s.col})`; cx.fillRect(X - z, Y - z, z * 2, z * 2); cx.fillStyle = '#fff'; cx.fillRect(X - 1, Y - 1, 2, 2); light(s.x, s.y, s.col, .5); }
  for (const q of g.fl) { const k = q.t / q.T, X = (q.x0 + (q.x - q.x0) * k) * 4, Y = (q.y0 + (q.y - q.y0) * k) * 4, z = Math.sin(k * 3.14) * 26; cx.fillStyle = '#0005'; cx.fillRect(X - 4 | 0, Y - 1 | 0, 8, 3); if (!q.own) { cx.strokeStyle = '#ff3850'; cx.strokeRect(q.x * 4 - 10 | 0, q.y * 4 - 10 | 0, 20, 20); } cx.save(); cx.translate(X | 0, Y - z | 0); cx.rotate(q.t * .5); cx.drawImage(flaskIcon(q.f), -8, -8); cx.restore(); }
  // 火苗、粒子
  for (let k = 0; k < 260; k++) { const i = rnd() * N | 0; if (F[i] && parts.length < 260) parts.push({ x: (i % W) * 4 + rnd() * 4, y: (i / W | 0) * 4, vx: (rnd() - .5) * .5, vy: -.7 - rnd(), l: 10 + rnd() * 8, c: rnd() < .5 ? '#ffd04a' : '#ff7a20', s: 2 }); }
  for (const p of parts) { p.x += p.vx; p.y += p.vy; if (p.g) p.vy += p.g; p.l--; cx.fillStyle = p.c; cx.fillRect(p.x | 0, p.y | 0, p.s, p.s); } parts = parts.filter(p => p.l > 0);
  for (const r of rings) { r.t++; const k = r.t / r.T; cx.strokeStyle = k < .3 ? '#fff' : r.c; cx.lineWidth = Math.max(1, 6 * (1 - k)); cx.beginPath(); cx.arc(r.x * 4, r.y * 4, r.r * 4 * (.35 + .65 * Math.sqrt(k)), 0, 7); if (k < .22 && r.fill) { cx.fillStyle = '#fff3c8'; cx.fill(); } else cx.stroke(); light(r.x, r.y, [255, 200, 120], 5 * (1 - k)); } rings = rings.filter(r => r.t < r.T);
  for (const a of arcs) { a.t--; cx.strokeStyle = a.t & 1 ? '#fff' : '#ffe85a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(a.x * 4, a.y * 4); for (let k = 1; k < 6; k++) cx.lineTo((a.x + (a.a - a.x) * k / 6 + rnd() * 2 - 1) * 4, (a.y + (a.b - a.y) * k / 6 + rnd() * 2 - 1) * 4); cx.lineTo(a.a * 4, a.b * 4); cx.stroke(); } arcs = arcs.filter(a => a.t > 0);
  if (!demo) light(g.p.x, g.p.y, [255, 226, 180], 2.6);
  // 光照
  for (let pass = 0; pass < 3; pass++) for (const q of [Lr, Lg, Lb]) { tmp.set(q); for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const i = y * LW + x; q[i] = tmp[i] * .36 + ((x ? tmp[i - 1] : 0) + (x < LW - 1 ? tmp[i + 1] : 0) + (y ? tmp[i - LW] : 0) + (y < LH - 1 ? tmp[i + LW] : 0)) * .165; } }
  const tn = bio.tint, d = li.data; for (let i = 0; i < LW * LH; i++) { d[i * 4] = Math.min(1, tn[0] + Lr[i] * 1.1) * 255; d[i * 4 + 1] = Math.min(1, tn[1] + Lg[i] * 1.1) * 255; d[i * 4 + 2] = Math.min(1, tn[2] + Lb[i] * 1.1) * 255; d[i * 4 + 3] = 255; }
  lx.putImageData(li, 0, 0); cx.imageSmoothingEnabled = true; cx.globalCompositeOperation = 'multiply'; cx.drawImage(lc, 0, 0, CW, CH);
  for (let i = 0; i < LW * LH; i++) { d[i * 4] = Math.min(110, Lr[i] * 46); d[i * 4 + 1] = Math.min(90, Lg[i] * 38); d[i * 4 + 2] = Math.min(100, Lb[i] * 42); } lx.putImageData(li, 0, 0); cx.globalCompositeOperation = 'lighter'; cx.drawImage(lc, 0, 0, CW, CH); cx.globalCompositeOperation = 'source-over'; cx.imageSmoothingEnabled = false;
  if (g.p.flash && !demo) { cx.fillStyle = 'rgba(255,40,60,.22)'; cx.fillRect(0, 0, CW, 8); cx.fillRect(0, CH - 8, CW, 8); cx.fillRect(0, 0, 8, CH); cx.fillRect(CW - 8, 0, 8, CH); }
}
function light(x, y, c, k) { const i = Math.max(0, Math.min(LH - 1, y >> 1)) * LW + Math.max(0, Math.min(LW - 1, x >> 1)); Lr[i] += c[0] / 255 * k; Lg[i] += c[1] / 255 * k; Lb[i] += c[2] / 255 * k; }
function sprite(e, tk) {
  const pl = e.player, X = e.x * 4, Y = e.y * 4; let shape = pl ? 'player' : e.d.shape, col = pl ? g.hero.col : e.d.pal, big = !pl && (e.d.boss || (e.affix && e.affix.big)); const mv = Math.hypot(e.vx, e.vy);
  const fl = e.st.frozen ? 2 : (pl ? e.flash > 2 : e.hurtT > 2) ? 1 : 0, im = make(shape, col, big, fl, e.affix ? e.affix.col : null); let z = big ? 32 : 16, sx = 1, sy = 1, up = 0;
  if (e.spawnT > 0) { cx.fillStyle = (e.spawnT >> 2) & 1 ? '#ff5a6a' : '#fff'; const s = (22 - Math.min(22, e.spawnT)) / 22 * 8 + 3; cx.fillRect(X - s | 0, Y | 0, s * 2, 2); cx.fillRect(X - 1 | 0, Y - s | 0, 2, s * 2); return; }
  if (e.small) z = 11; if (e.hop) { up = e.hop * 8; sy = 1 + e.hop * .15; } else if (mv > .1 && !(e.d && e.d.fly)) { up = Math.abs(Math.sin(tk * .35)) * 2; } else sy = 1 + Math.sin(tk * .1 + (e.ph || 0)) * .04; if (e.d && e.d.fly) up = 5 + Math.sin(tk * .15 + e.ph) * 2; if (e.st.float) up += 9; if (e.d && e.d.ai === 'bomb' && e.act) { sx = sy = 1.15 + (e.act & 3) * .06; }
  if (pl && e.inv > 0 && (e.inv >> 1) & 1) cx.globalAlpha = .5;
  cx.save(); cx.translate(X | 0, (Y + e.r * 2.6 - up) | 0); cx.scale(e.face * sx, sy); cx.drawImage(im, -z / 2, -z, z, z); cx.restore(); cx.globalAlpha = 1;
  const ty = Y - z - up + e.r * 2.6; if (e.coat && M[e.coat].ph === 'l') { cx.fillStyle = `rgb(${M[e.coat].col})`; for (let k = 0; k < 3; k++) cx.fillRect(X - 5 + k * 4 | 0, Y + e.r * 2.6 - up - 4 + ((tk >> 2) + k * 3) % 6 | 0, 2, 2); }
  if (e.st.burn > 0) { for (let k = 0; k < 3; k++) { cx.fillStyle = k & 1 ? '#ffd04a' : '#ff7a20'; cx.fillRect(X - 6 + rnd() * 12 | 0, Y - up - rnd() * z * .7 | 0, 3, 3); } light(e.x, e.y, [255, 140, 50], 1.2); }
  if (e.st.sleep > 0 && !pl) { cx.fillStyle = '#c8d0ff'; const o = (tk >> 3) % 4; cx.fillRect(X + 5 | 0, ty - o | 0, 4, 1); cx.fillRect(X + 7 | 0, ty + 1 - o | 0, 1, 1); cx.fillRect(X + 5 | 0, ty + 2 - o | 0, 4, 1); }
  if (!pl && !e.d.boss && e.hp < e.max) { const w2 = e.elite ? 18 : 12; cx.fillStyle = '#120c1a'; cx.fillRect(X - w2 / 2 - 1 | 0, ty - 5 | 0, w2 + 2, 4); cx.fillStyle = e.elite ? '#ffc83c' : '#f0505c'; cx.fillRect(X - w2 / 2 | 0, ty - 4 | 0, Math.max(1, w2 * e.hp / e.max) | 0, 2); }
  if (e.elite && rnd() < .1) parts.push({ x: X + rnd() * 14 - 7, y: Y, vx: 0, vy: -.5, l: 14, c: e.affix.col, s: 2 });
}
const ficon = {};
function flaskIcon(f) { const k = f.v + f.m.join(); if (ficon[k]) return ficon[k]; const sh = f.v === 'bottle' ? 'flask' : f.v; const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); f.m.forEach((id, i) => { const im = make(sh, M[ID[id]].col), a = i / f.m.length * 16 | 0, b = (i + 1) / f.m.length * 16 | 0; x.drawImage(im, a, 0, b - a, 16, a, 0, b - a, 16); }); return ficon[k] = c; }
function icon(o) {
  if (o.t === 'flask') return flaskIcon(o.f); if (o.t === 'weapon') return make('wand', WK[o.key].col); if (o.t === 'gold') return make('gem', '#f6c846');
  const e = RK[o.key].e, m = e.trail || e.kill || e.hurt || e.shot || (e.conv && e.conv[1]) || (e.drop && e.drop[0]); const sh = e.trail || e.spd || e.noslip ? 'boot' : e.kill || e.killheal || e.revive ? 'skull' : e.hurt || e.hp || e.regen || e.armor || e.res ? 'heart' : e.conv ? 'swap' : e.shot || e.multi || e.pierce || e.shotheat || e.shotzap || e.shotboom ? 'wand' : 'gem'; return make(sh, m ? M[ID[m]].col : ['', '#b8a8cc', '#5cb4f0', '#ffbc34'][RK[o.key].rar]);
}
const cp = c => { const q = document.createElement('canvas'); q.width = q.height = 16; q.getContext('2d').drawImage(c, 0, 0, 16, 16); return q; };
// ---- 高解析文字層 ----
let sc = 1, dpr = 1, SW = 1, SH = 1, camX = 0, camY = 0;
function camera(snap) { const w = CW * sc, h = CH * sc, f = (p, v, full) => full <= v ? (v - full) / 2 : Math.max(v - full, Math.min(0, v / 2 - p)); const x = f(demo ? w / 2 : g.p.x * 4 * sc, SW, w), y = f(demo ? h * .42 : (g.p.y - 6) * 4 * sc, SH, h), k = snap ? 1 : .16; camX += (x - camX) * k; camY += (y - camY) * k; $('wrap').style.transform = `translate(${camX.toFixed(1)}px,${camY.toFixed(1)}px)`; }
function size() { const st = $('stage'), a = st.clientWidth, b = st.clientHeight; sc = Math.max(Math.min(a / CW, b / CH), Math.min(a / 192, b / 240)); const w = Math.floor(CW * sc), h = Math.floor(CH * sc); $('wrap').style.width = w + 'px'; $('wrap').style.height = h + 'px'; SW = a; SH = b; const col = Math.max(Math.min(w, a), Math.min(a, 460)); $('top').style.maxWidth = $('bot').style.maxWidth = col + 'px'; dpr = Math.min(2, devicePixelRatio || 1); fx.width = w * dpr; fx.height = h * dpr; }
const NC = { heal: '#8cf0a0', info: '#d8d0e4', fire: '#ffa040', blast: '#ff7038', shock: '#ffec60', acid: '#c4f040', poison: '#d08cff', cold: '#a8ecff', holy: '#fff0a8', hit: '#ffffff', void: '#b880ff' };
function drawFx() {
  const k = sc * dpr * 4; fc.clearRect(0, 0, fx.width, fx.height); fc.textAlign = 'center'; fc.lineJoin = 'round';
  for (const n of nums) { n.t++; const s = Math.max(11, Math.min(24, (n.z || 13) + (typeof n.v === 'number' ? Math.sqrt(n.v) : 0))) * dpr; fc.font = `900 ${s}px "Noto Sans TC",sans-serif`; fc.globalAlpha = Math.min(1, (34 - n.t) / 10); const x = n.x * k, y = n.y * k - n.t * .9 * dpr - 6; fc.lineWidth = 4 * dpr; fc.strokeStyle = '#120c1a'; fc.strokeText(n.v, x, y); fc.fillStyle = NC[n.c] || '#fff'; fc.fillText(n.v, x, y); } fc.globalAlpha = 1; nums = nums.filter(n => n.t < 34);
  if (joy && joy.mv) { fc.save(); fc.translate(-camX * dpr, -camY * dpr); fc.strokeStyle = '#ffffff88'; fc.lineWidth = 3 * dpr; fc.beginPath(); fc.arc(joy.x0 * dpr, joy.y0 * dpr, 40 * dpr, 0, 7); fc.stroke(); fc.fillStyle = '#ffffffaa'; fc.beginPath(); const d = Math.hypot(joy.x - joy.x0, joy.y - joy.y0) || 1, q = Math.min(40, d); fc.arc((joy.x0 + (joy.x - joy.x0) / d * q) * dpr, (joy.y0 + (joy.y - joy.y0) / d * q) * dpr, 16 * dpr, 0, 7); fc.fill(); fc.restore(); }
  if (!demo) for (const e of g.ents) { const X = e.x * 4 * sc + camX, Y = e.y * 4 * sc + camY; if (X > 0 && Y > 0 && X < SW && Y < SH) continue; const x = (Math.max(16, Math.min(SW - 16, X)) - camX) * dpr, y = (Math.max(16, Math.min(SH - 16, Y)) - camY) * dpr, a = Math.atan2(Y - SH / 2, X - SW / 2), z = 9 * dpr; fc.fillStyle = e.d.boss ? '#ffc83c' : '#ff4a5c'; fc.beginPath(); fc.moveTo(x + Math.cos(a) * z, y + Math.sin(a) * z); fc.lineTo(x + Math.cos(a + 2.4) * z, y + Math.sin(a + 2.4) * z); fc.lineTo(x + Math.cos(a - 2.4) * z, y + Math.sin(a - 2.4) * z); fc.fill(); }
  if (hov && g.flasks[sel] && !demo && g.mode === 'fight') ringAt(hov.x, hov.y, VES[g.flasks[sel].v].r * g.m.rad || 2, '#ffffff66', k);
  if (tut && tut.ring) { const [x, y, r] = tut.ring; ringAt(x, y, r + Math.sin(Date.now() / 180) * .6, '#ffe04a', k, 4); }
}
function ringAt(x, y, r, c, k, w) { fc.strokeStyle = c; fc.lineWidth = (w || 2) * dpr; fc.beginPath(); fc.arc(x * k, y * k, r * k, 0, 7); fc.stroke(); }
// ---- 事件 ----
const FQ = []; let fShow = 0;
function events() {
  for (const e of g.ev) {
    if (e.k === 'num') { if (nums.length < 30) nums.push({ x: e.x, y: e.y, v: e.v, c: e.c, t: 0 }); }
    else if (e.k === 'boom') { rings.push({ x: e.x, y: e.y, r: e.r, t: 0, T: 12, c: '#ff8a2a', fill: 1 }); shake = Math.min(9, shake + e.r * .7); burst(e.x, e.y, Math.min(26, e.r * 3), ['#ffd04a', '#ff7a20', '#5a4a58'], 2.4); snd('boom', Math.min(1, .3 + e.r / 12)); }
    else if (e.k === 'zap') { if (e.n > 2) snd('zap', .8); } else if (e.k === 'bolt') { arcs.push(Object.assign({ t: 6 }, e)); snd('zap', .5); } else if (e.k === 'splash') { burst(e.x, e.y, 14, e.m.map(m => `rgb(${M[ID[m]].col})`).concat('#e8f4ff'), 1.8); snd('splash'); }
    else if (e.k === 'spray') snd('splash'); else if (e.k === 'ring') snd('splash'); else if (e.k === 'throw') snd('throw'); else if (e.k === 'shot') snd('shot'); else if (e.k === 'brk') burst(e.x, e.y, 3, [`rgb(${M[e.m].col})`], 1.2);
    else if (e.k === 'die') { burst(e.x, e.y, e.e.d.boss ? 60 : 12, [e.e.d.pal, '#fff'], 2); snd('die'); if (e.e.d.boss) shake = 12; } else if (e.k === 'phurt') { if (e.n > 3) { shake = Math.min(8, shake + 3); snd('hurt'); } if (e.n >= 1) nums.push({ x: g.p.x, y: g.p.y - 3, v: '-' + Math.max(1, Math.round(e.n)), c: 'blast', t: 0, z: 15 }); }
    else if (e.k === 'morph') { rings.push({ x: e.x, y: e.y, r: 4, t: 0, T: 10, c: '#ff5ad0' }); } else if (e.k === 'new' && !demo) { FQ.push(e.c); if (!tut) { sv.known = [...known]; store(); } } else if (e.k === 'rx' && rnd() < .3) burst(e.x, e.y, 2, ['#fff'], 1);
    else if (e.k === 'chain' && !demo) { const c = $('chain'); c.style.opacity = 1; c.innerHTML = `<small>連鎖</small>${e.n}`; c.t = 50; } else if (e.k === 'chainEnd' && !demo) say(`連鎖 ${e.n}！+${e.g} 金幣`); else if (e.k === 'say' && !demo) say(e.t); else if (e.k === 'clear' && !demo) { say('房間清空！'); snd('win'); }
    else if (e.k === 'reward' && !demo) setTimeout(reward, 120); else if (e.k === 'dead' && !demo) setTimeout(() => over(e, false), 900); else if (e.k === 'win' && !demo) setTimeout(() => over(e, true), 700);
  } g.ev.length = 0;
}
function burst(x, y, n, cs, v) { for (let k = 0; k < n && parts.length < 300; k++) { const a = rnd() * 6.3, s = rnd() * v; parts.push({ x: x * 4, y: y * 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .6, g: .06, l: 12 + rnd() * 16, c: cs[rnd() * cs.length | 0], s: rnd() < .4 ? 3 : 2 }); } }
let sayT = 0; function say(t) { $('say').textContent = t; $('say').style.opacity = 1; sayT = 70; }
const dot = id => { const d = document.createElement('i'); d.className = 'dot'; d.style.background = `rgb(${M[id].col})`; return d; };
function banner() { if (fShow > 0 && --fShow > 0) return; const b = $('ban'); if (b.firstChild) b.firstChild.remove(); if (!FQ.length) return; const c = COD[FQ.shift()], d = document.createElement('div'); if (FQ.length > 4) FQ.splice(0, FQ.length - 4); d.className = 'found'; const q = document.createElement('span'); q.className = 'dots'; if (c.a) q.append(dot(c.a)); if (c.b) q.append(dot(c.b)); const t = document.createElement('span'); t.innerHTML = `<b>新發現：${c.name}</b><small>${c.desc}</small>`; d.append(q, t); b.append(d); fShow = 62; snd('new'); }
// ---- 介面 ----
let lastSlot = '';
function hud() {
  const p = g.p; $('hp').firstChild.style.transform = `scaleX(${Math.max(0, p.hp / p.max)})`; $('hp').lastChild.textContent = `${Math.max(0, Math.ceil(p.hp))} / ${p.max}`; $('gold').textContent = g.gold + ' 金'; $('where').textContent = tut ? '教學' : `${g.biome().name} ${g.room + 1}/${LAST}`;
  const k = g.flasks.map(f => f.v + f.m).join('|') + sel; if (k !== lastSlot) { lastSlot = k; const b = $('bot'); b.textContent = ''; for (let i = 0; i < 4; i++) { const f = g.flasks[i], q = document.createElement('button'); q.className = 'slot' + (i === sel && f ? ' on' : '') + (f ? '' : ' empty'); q.setAttribute('aria-label', f ? fname(f) : '空格'); if (f) { q.append(cp(flaskIcon(f))); const s = document.createElement('span'); s.textContent = f.m.map(m => M[ID[m]].name).join('+'); q.append(s, document.createElement('i')); q.onpointerdown = ev => { ev.preventDefault(); if (tut && tut.want !== undefined && tut.want !== i) return; sel = i; snd('ui'); if (tut && tut.want === i) tut.next(); }; } else { const s = document.createElement('span'); s.textContent = '空格'; q.append(s); } b.append(q); } }
  g.flasks.forEach((f, i) => { const s = $('bot').children[i], c = s && s.querySelector('i'); if (c) c.style.height = f.cd > 0 ? f.cd / (f.cdM || 1) * 100 + '%' : '0'; });
  const bs = g.ents.find(e => e.d.boss); $('boss').style.display = bs && !demo ? 'block' : 'none'; if (bs) { $('boss').firstChild.style.transform = `scaleX(${Math.max(0, bs.hp / bs.max)})`; $('boss').lastChild.textContent = bs.d.name; } $('ban').style.top = bs ? '50px' : '8px';
  const c = $('chain'); if (c.t > 0 && --c.t === 0) c.style.opacity = 0; if (sayT > 0 && --sayT === 0) $('say').style.opacity = 0;
}
const fname = f => f.m.map(m => M[ID[m]].name).join('＋') + VES[f.v].name;
function traits(id) { const m = M[id], a = []; if (m.boom) a.push('遇火爆炸'); else if (m.flam === -999) a.push('落地就燒'); else if (m.flam) a.push('會燃燒'); if (m.live) a.push('自己會放電'); else if (m.cond) a.push('導電'); if (m.hot) a.push('超高溫'); if (m.temp < 0) a.push('冰冷'); if (m.dmg && !m.hot) a.push({ acid: '腐蝕', poison: '有毒', holy: '聖光傷害', fire: '灼熱', hit: '割傷', void: '吞噬一切' }[m.tag]); if (m.stick) a.push('黏住腳'); if (m.slip) a.push('很滑'); if (m.heal) a.push('回血'); if (m.anti) a.push('碰到任何東西就炸'); if (m.douse) a.push('滅火'); if (m.st) a.push({ laugh: '讓人亂跑', blind: '遮住視線', haste: '加速', mutate: '把怪物變成別種', sleep: '催眠', fear: '嚇跑怪物', sneeze: '打噴嚏亂彈', float: '浮起來' }[m.st]); if (m.setI) a.push('會慢慢變硬'); if (m.ph === 's') a.push('變成障礙物'); if (m.temp > 0 && !m.hot) a.push('升溫'); return a.filter(Boolean); }
function combos(f) { const out = [], hv = new Set(); g.flasks.forEach(q => { if (q !== f) q.m.forEach(x => hv.add(x)); }); f.m.forEach((x, i) => { for (const y of [...hv, ...f.m.slice(i + 1)]) { if (x === y) continue; const r = RXT[ID[x] * NM + ID[y]]; if (r && RR[r - 1].p > 0) { const q = RR[r - 1], kn = known.has('r' + q.a + '_' + q.b); out.push(kn ? `和${M[ID[y]].name}：${q.name}` : `和${M[ID[y]].name}會起反應（還沒發現）`); } else { const a = M[ID[x]], b = M[ID[y]], hot = z => z.flam === -999 || z.hot; if ((hot(a) && b.flam > 0) || (hot(b) && a.flam > 0)) out.push(`和${b.name}：${a.boom || b.boom ? '會爆炸' : '會大火'}`); else if ((a.live && b.cond) || (b.live && a.cond)) out.push(`和${b.name}：整灘帶電`); } } }); return out.slice(0, 3); }
function info(o) {
  if (o.t === 'flask') { const f = o.f; return { n: fname(f), d: VES[f.v].desc + '。' + f.m.map(m => M[ID[m]].name + '：' + (traits(ID[m]).join('、') || '單獨沒什麼用，要搭別的')).join('；'), u: combos(f), rar: o.rar, tag: '投擲' }; }
  if (o.t === 'relic') return { n: RK[o.key].name, d: RK[o.key].desc, u: [], rar: RK[o.key].rar, tag: '遺物' }; if (o.t === 'weapon') return { n: WK[o.key].name, d: (o.key === g.weapon ? '' : `換掉${WK[g.weapon].name}。`) + WK[o.key].desc, u: [], rar: 2, tag: '武器' }; return { n: o.n + ' 金幣', d: '', u: [], rar: 1, tag: '' };
}
function card(o, fn, price) { const i = info(o), b = document.createElement('button'); b.className = 'card r' + i.rar; b.append(cp(icon(o))); const s = document.createElement('span'); s.innerHTML = `${price ? `<i class="price" style="font-style:normal">${price} 金</i>` : ''}<b>${i.n}</b><em>${i.tag ? i.tag + '｜' : ''}${i.d}</em>` + i.u.map(q => `<u>${q}</u>`).join(''); b.append(s); if (price && g.gold < price) b.disabled = true; b.onclick = () => { snd('ui'); fn(b); }; return b; }
const btn = (t, fn, c) => { const b = document.createElement('button'); b.className = 'go ' + (c || ''); b.textContent = t; b.onclick = () => { snd('ui'); fn(); }; return b; };
function ov(...els) { const o = $('ov'); o.textContent = ''; if (!els.length) { o.classList.remove('on'); return; } const d = document.createElement('div'); d.append(...els.filter(Boolean)); o.append(d); o.classList.add('on'); o.scrollTop = 0; }
const h = (t, s) => { const d = document.createElement('div'); d.innerHTML = `<h2>${t}</h2><p class="dim">${s || ''}</p>`; return d; };
function reward() { sv.known = [...known]; store(); const r = g.rewards(); const show = () => ov(h(g.kind === 'boss' ? '頭目倒下！' : '選一個帶走', '點一張卡片'), ...r.map(o => card(o, () => pick(o, show, doors))), btn(`都不要，拿 15 金幣`, () => { g.gold += 15; doors(); }, 'b')); show(); }
function pick(o, back, done) {
  if (o.t !== 'flask') { g.take(o); return done(); } if (g.flasks.length < 4) { const can = g.flasks.length > 1 && sv.mixHint; if (!can) { g.take(o); sel = g.flasks.length - 1; sv.mixHint = 1; return done(); } }
  const els = [h('放到哪裡？', '混在一起的瓶子，一次會灑出兩三種材質')]; if (g.flasks.length < 4) els.push(btn('放進空格', () => { g.take(o); done(); }));
  g.flasks.forEach((f, i) => { const d = document.createElement('div'); d.style.marginBottom = '12px'; const c = card({ t: 'flask', f, rar: 1 }, () => {}); c.style.margin = 0; const row = document.createElement('div'); row.className = 'row'; const canMix = f.m.length < 3 && o.f.m.some(m => !f.m.includes(m)); if (canMix) row.append(btn('混進這瓶', () => { g.take(o, i, 1); done(); })); if (g.flasks.length >= 4) row.append(btn('換掉它', () => { g.take(o, i); done(); }, canMix ? 'b' : '')); d.append(c, row); els.push(d); });
  els.push(btn('返回', back, 'b')); ov(...els);
}
const DOOR = { fight: ['普通房', '打三波怪，拿獎勵', 'skull', '#b8a8cc'], elite: ['精英房', '怪物帶詞綴，獎勵更稀有', 'skull', '#ffbc34'], spring: ['泉水', '先回復 40% 生命，再進下一間', 'heart', '#6ce0a0'], shop: ['商店', '花金幣買東西，再進下一間', 'gem', '#f6c846'], lab: ['混合實驗室', '把兩個瓶子合成一瓶，再進下一間', 'flask', '#e060d0'], boss: ['頭目', '只有這條路', 'eye', '#f05060'] };
function doors() { g.heal(8); const ds = g.doors(); ov(h('下一扇門', `生命 ${Math.ceil(g.p.hp)} / ${g.p.max}，金幣 ${g.gold}`), ...ds.map(k => { const q = DOOR[k], b = document.createElement('button'); b.className = 'card'; b.append(cp(make(q[2], q[3]))); const s = document.createElement('span'); s.innerHTML = `<b>${q[0]}</b><em>${q[1]}</em>`; b.append(s); b.onclick = () => { snd('ui'); go(k); }; return b; })); }
function go(k) { if (k === 'spring') { g.heal(g.p.max * .4); g.ev.length = 0; next('fight'); say('喝了泉水，舒服多了'); } else if (k === 'shop') shop(); else if (k === 'lab') lab(); else next(k); }
function shop() { const it = [g.genFlask(), g.genRelic(), g.genRelic(), g.genWeapon()].filter(o => o.t !== 'gold').map(o => ({ o, p: 25 + info(o).rar * 25 })); let hl = 0; const show = () => { const hb = btn(`喝治療藥水，回 35 生命（30 金）`, () => { if (g.gold >= 30) { g.gold -= 30; hl = 1; g.heal(35); g.ev.length = 0; show(); } }, 'b'); hb.disabled = hl || g.gold < 30; if (hb.disabled) hb.style.opacity = .4; ov(h('商店', `你有 ${g.gold} 金幣，生命 ${Math.ceil(g.p.hp)} / ${g.p.max}`), ...it.map((x, i) => card(x.o, () => pick(x.o, show, () => { g.gold -= x.p; it.splice(i, 1); show(); }), x.p)), hb, btn('離開，進下一間', () => next('fight'))); }; show(); }
function lab() {
  let a = -1; const show = () => { const els = [h('混合實驗室', a < 0 ? '先點第一個瓶子（保留它的容器）' : '再點要倒進去的瓶子。一瓶最多三種材質')]; g.flasks.forEach((f, i) => { const c = card({ t: 'flask', f, rar: i === a ? 3 : 1 }, () => { if (a < 0) { a = i; return show(); } if (a === i) { a = -1; return show(); } if (g.flasks[a].m.length >= 3) return; g.take({ t: 'flask', f }, a, 1); g.flasks.splice(i, 1); sel = 0; next('fight'); say('合成完成！'); }); if (i === a) c.style.boxShadow = 'inset 0 0 0 3px var(--fire)'; els.push(c); }); els.push(btn('不混了，進下一間', () => next('fight'), 'b')); ov(...els); }; show();
}
function next(k) { ov(); g.room++; g.enter(k); mkFloor(); sel = Math.min(sel, g.flasks.length - 1); sv.run = g.save(); sv.known = [...known]; store(); if (k === 'boss') say(g.ents[0].d.name + ' 登場'); parts = []; nums = []; }
function over(e, win) {
  sv.run = null; sv.runs++; sv.known = [...known]; if (win) sv.wins++; const old = sv.best; sv.best = Math.max(sv.best, win ? LAST : g.room + 1); store(); const unl = HEROES.filter(q => q.need > known.size - g.newFound.length && q.need <= known.size); const n = document.createElement('div'); n.className = 'nums'; n.innerHTML = [[win ? LAST : g.room + 1, '到達房間'], [g.stat.best, '最高連鎖'], [g.newFound.length, '新發現'], [g.kills, '擊倒'], [Math.round(g.stat.self), '自己害的傷害'], [g.stat.booms, '爆炸次數']].map(q => `<div><b>${q[0]}</b>${q[1]}</div>`).join('');
  ov(h(win ? '通關！' : e.own ? '自作自受' : '你倒下了', win ? '出題者交了白卷。整座地牢都是你的實驗室。' : `死因：${e.own ? '你自己引發的' : ''}${e.why}`), n, unl.length ? h('', `解鎖新角色：<b style="color:var(--r3)">${unl.map(u => u.name).join('、')}</b>`) : null, sv.best > old && old ? h('', '新紀錄！') : null, btn('再來一局', () => begin(g.hero.key)), btn('回標題', title, 'b'));
}
let ctab = '反應';
function codex(back) { const gs = ['反應', '爆炸', '燃燒', '導電', '溫度', '惡搞']; const tb = document.createElement('div'); tb.className = 'tabs'; gs.forEach(q => { const b = document.createElement('button'); const l = COD.filter(c => c.grp === q); b.textContent = `${q} ${l.filter(c => known.has(c.id)).length}/${l.length}`; if (q === ctab) b.className = 'on'; b.onclick = () => { ctab = q; codex(back); }; tb.append(b); }); const d = document.createElement('div'); d.id = 'cod'; COD.filter(c => c.grp === ctab).forEach(c => { const k = known.has(c.id), e = document.createElement('div'); if (!k) e.className = 'q'; const s = document.createElement('span'); s.className = 'dots'; if (c.a) s.append(dot(c.a)); if (c.b && k) s.append(dot(c.b)); e.append(s); const t = document.createElement('span'); t.innerHTML = k ? `<b>${c.name}</b>${c.b && c.grp === '反應' ? M[c.a].name + '＋' + M[c.b].name + '。' : ''}${c.desc}` : `<b>？？？</b>${c.a ? '線索：' + M[c.a].name : ''}`; e.append(t); d.append(e); }); ov(h('反應圖鑑', `已發現 ${known.size} / ${COD.length}。發現越多，解鎖越多角色`), btn('關閉', back, 'b'), tb, d); }
function menu() {
  if (demo || tut || $('ov').classList.contains('on')) return; paused = true; const rl = g.relics.map(k => card({ t: 'relic', key: k }, () => {})); const mu = btn(sv.mute ? '打開聲音' : '關掉聲音', () => { sv.mute = sv.mute ? 0 : 1; store(); menu2(); }, 'b'); const menu2 = () => { ov(); paused = false; menu(); };
  const r = document.createElement('div'); r.className = 'row'; r.append(btn('反應圖鑑', () => codex(menu2), 'b'), mu, btn('放棄這局', () => { paused = false; sv.run = null; store(); title(); }, 'b'));
  ov(h('暫停', '拖曳畫面移動，點地面丟出選中的瓶子。武器會自動攻擊。電腦：WASD 移動，滑鼠點擊丟，1–4 換瓶'), btn('繼續', () => { ov(); paused = false; }), r, h('', '目前的裝備'), card({ t: 'weapon', key: g.weapon }, () => {}), ...g.flasks.map(f => card({ t: 'flask', f, rar: 1 }, () => {})), ...rl);
}
$('pause').onclick = menu;
// ---- 操作：拖＝走，點＝丟 ----
let joy = null, hov = null; const keys = {}; const locS = e => { const r = $('stage').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; const loc = e => { const r = $('wrap').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
$('stage').addEventListener('pointerdown', e => { if (demo || e.target.closest('button') || g.mode !== 'fight' || paused) return; e.preventDefault(); const [x, y] = loc(e); if (e.pointerType === 'mouse') { toss(x, y); return; } const [u, v] = locS(e); if (!joy) joy = { id: e.pointerId, x0: u, y0: v, x: u, y: v, t: Date.now(), mv: 0 }; else toss(x, y); });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const [x, y] = loc(e); hov = { x: x / sc / 4, y: y / sc / 4 }; } if (!joy || e.pointerId !== joy.id) return; [joy.x, joy.y] = locS(e); const dx = joy.x - joy.x0, dy = joy.y - joy.y0, d = Math.hypot(dx, dy); if (d > 12) joy.mv = 1; if (joy.mv) { const k = Math.min(1, d / 34) / (d || 1); g.in.mx = dx * k; g.in.my = dy * k; if (d > 60) { joy.x0 = joy.x - dx / d * 60; joy.y0 = joy.y - dy / d * 60; } } });
const end = e => { if (!joy || e.pointerId !== joy.id) return; if (!joy.mv && Date.now() - joy.t < 450 && e.type === 'pointerup') toss(joy.x0 - camX, joy.y0 - camY); joy = null; g.in.mx = g.in.my = 0; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
function toss(px, py) { let x = px / sc / 4, y = py / sc / 4; if (tut) { if (!tut.aim) return; const [a, b] = tut.aim; if (Math.hypot(a - x, b - y) > 15) return; x = a; y = b; if (g.throwAt(sel, x, y)) tut.next(); return; } if (!g.throwAt(sel, x, y)) { const s = $('bot').children[sel]; if (s) { s.classList.remove('no'); void s.offsetWidth; s.classList.add('no'); } } }
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; if (e.key >= '1' && e.key <= '4' && g.flasks[e.key - 1] && !demo) { const i = e.key - 1; if (tut && tut.want !== undefined && tut.want !== i) return; sel = i; if (tut && tut.want === i) tut.next(); } if (e.key === 'Escape') { if (paused) { ov(); paused = false; } else menu(); } }); addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
function kb() { if (joy) return; const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); g.in.mx = x; g.in.my = y; }
document.addEventListener('visibilitychange', () => { if (document.hidden && !demo) menu(); });
// ---- 教學：手指示範 ----
{ const c = $('hand').getContext('2d'), p = ['....oo..........', '...oWWo.........', '...oWWo.........', '...oWWo.........', '...oWWooo.......', '...oWWoWWoo.....', '...oWWoWWoWoo...', '.ooooWWWWWoWWo..', 'oWWooWWWWWWWWo..', 'oWWWoWWWWWWWWo..', '.oWWWWWWWWWWWo..', '..oWWWWWWWWWWo..', '..oWWWWWWWWWo...', '...oWWWWWWWWo...', '....oWWWWWWo....', '....oooooooo....']; p.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.') { c.fillStyle = q === 'o' ? '#1a1222' : '#fff'; c.fillRect(x, y, 1, 1); } })); }
function tutorial() {
  demo = false; $('title').classList.remove('on'); ov(); g = new Game(7, 'app', known); g.flasks = [{ v: 'bottle', m: ['fire'], cd: 0 }]; g.enter('tut'); mkFloor(); sel = 0; $('skip').style.display = 'block'; const w = g.w, sleepers = (k, x, y) => { for (const [a, b] of [[-5, 0], [5, 1], [0, -4]]) { const e = g.spawn(k, x + a, y + b); e.spawnT = 6; e.hp = e.max = 16; e.trail = 0; } };
  const steps = [
    { tip: '按住畫面往上拖，走進黃圈', ring: [32, 62, 5], hand: 'drag', done: () => Math.hypot(g.p.x - 32, g.p.y - 62) < 5 },
    { in: () => { w.disk(32, 40, 9, ID.oil, 2, 0); sleepers('slime', 32, 40); }, tip: '怪物睡在油裡，點那灘油丟火', aim: [32, 40], ring: [32, 40, 10], hand: 'tap' },
    { tip: '油會燒，火會蔓延！', done: () => (!g.ents.length && tut.t > 80) || tut.t > 170, out: () => g.ents.slice().forEach(e => g.die(e, 'fire', 1)) },
    { in: () => { for (let i = 0; i < N; i++) { w.F[i] = 0; w.T[i] = 20; if (w.L[i]) w.L[i] = 0; } w.disk(32, 39, 10, ID.water, 2, 0); sleepers('rat', 32, 39); g.flasks.push({ v: 'bottle', m: ['thunder'], cd: 0 }); }, tip: '這次是水。先點下面的雷瓶', want: 1, hand: 'slot' },
    { tip: '點那灘水，把雷丟進去', aim: [32, 39], ring: [32, 39, 10], hand: 'tap' },
    { tip: '水會導電，整灘一起觸電！', done: () => (!g.ents.length && tut.t > 80) || tut.t > 170, out: () => g.ents.slice().forEach(e => g.die(e, 'shock', 1)) },
    { tip: '重要：火和電也會傷到你，丟遠一點。平常木杖會自動攻擊，你專心走位和丟瓶子。點這裡開始冒險', tap: 1, hand: 'tip' },
  ]; let i = -1; tut = { t: 0, next() { const o = steps[i]; if (o && o.out) o.out(); i++; const s = steps[i]; this.t = 0; if (!s) return endTut(); if (s.in) s.in(); this.aim = s.aim; this.want = s.want; this.ring = s.ring; this.s = s; $('tip').style.display = 'block'; $('tip').textContent = s.tip; }, tick() { this.t++; g.p.hp = g.p.max; g.ents.forEach(e => { if (e.spawnT <= 0) { e.st.stun = 9; } }); if (this.s.done && this.s.done()) this.next(); hand(this.s); } }; tut.next();
}
$('tip').onclick = () => { if (tut && tut.s.tap) tut.next(); }; $('skip').onclick = () => endTut();
function endTut() { tut = null; $('tip').style.display = 'none'; $('skip').style.display = 'none'; $('hand').style.display = 'none'; sv.tut = 1; store(); FQ.length = 0; begin(sv.hero); }
function hand(s) { const el = $('hand'), a = $('app').getBoundingClientRect(), w = $('wrap').getBoundingClientRect(), ph = (Date.now() % 1400) / 1400; if (!s.hand) { el.style.display = 'none'; return; } let x, y, z = 1; if (s.hand === 'drag') { const k = Math.min(1, Math.max(0, (ph - .15) / .6)); x = w.left + w.width * .5; y = w.top + w.height * (.88 - .2 * k); if (joy && joy.mv) { el.style.display = 'none'; return; } } else if (s.hand === 'tap') { x = w.left + s.aim[0] * 4 * sc; y = w.top + s.aim[1] * 4 * sc; z = ph < .3 ? .82 : 1; } else if (s.hand === 'slot') { const r = $('bot').children[1].getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height * .4; z = ph < .3 ? .82 : 1; } else { const r = $('tip').getBoundingClientRect(); x = r.left + r.width * .5; y = r.top + r.height * .92; z = ph < .3 ? .82 : 1; } el.style.display = 'block'; el.style.transform = `translate(${x - a.left}px,${y - a.top}px) scale(${z})`; }
// ---- 標題 ----
function logo() { const c = $('logo'), t = document.createElement('canvas'), w = 124, hh = 60; t.width = w; t.height = hh; const x = t.getContext('2d', { willReadFrequently: true }); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 28px "Noto Sans TC",sans-serif'; x.fillText('萬物反應', w / 2, 27); x.fillText('地牢', w / 2, 56); const d = x.getImageData(0, 0, w, hh).data; c.width = w; c.height = hh + 3; const q = c.getContext('2d'); const on = (a, b) => a >= 0 && b >= 0 && a < w && b < hh && d[(b * w + a) * 4 + 3] > 110; for (let y = 0; y < hh; y++) for (let a = 0; a < w; a++) if (on(a, y)) { q.fillStyle = '#0b0810'; q.fillRect(a - 1, y, 3, 4); } for (let y = 0; y < hh; y++) for (let a = 0; a < w; a++) if (on(a, y)) { const k = (y < 30 ? y / 28 : (y - 30) / 28) + NOI[(a * 7 + y * 31) & 4095] / 90; q.fillStyle = !on(a, y - 1) ? '#fff6d8' : k < .45 ? '#ffd24a' : k < .72 ? '#ff9a2e' : '#f0502c'; q.fillRect(a, y, 1, 1); } }
let demoT = 0, demoB = 0;
function demoRoom() { g = new Game(Date.now() & 65535, 'app', new Set()); g.room = [0, 4, 8, 12, 16][demoB++ % 5]; g.enter('fight'); g.w.S[79 * W + 32] = 0; g.p.inv = 1e9; mkFloor(); demoT = 0; }
function title() { demo = true; tut = null; paused = false; ov(); FQ.length = 0; fShow = 1; banner(); $('chain').style.opacity = 0; $('title').classList.add('on'); demoB = 0; demoRoom(); const hs = $('heroes'); hs.textContent = ''; if (HEROES.find(q => q.key === sv.hero).need > known.size) sv.hero = 'app'; const pickH = q => { const lk = q.need > known.size; $('hd').innerHTML = lk ? `<b>${q.name}</b>：發現 ${q.need} 種反應後解鎖（目前 ${known.size}）` : `<b>${q.name}</b>：${q.desc}`; [...hs.children].forEach((b, i) => b.classList.toggle('on', HEROES[i] === q)); if (!lk) { sv.hero = q.key; store(); } $('start').disabled = lk; $('start').style.opacity = lk ? .4 : 1; }; HEROES.forEach(q => { const b = document.createElement('button'); if (q.need > known.size) b.className = 'lock'; b.append(cp(make('player', q.col))); const s = document.createElement('div'); s.textContent = q.name; b.append(s); b.onclick = () => { snd('ui'); pickH(q); }; hs.append(b); }); pickH(HEROES.find(q => q.key === sv.hero)); $('cont').hidden = !sv.run; $('cont').textContent = sv.run ? `繼續上次的冒險（第 ${sv.run.room + 1} 房）` : ''; $('start').className = sv.run ? 'go b' : 'go'; $('start').textContent = sv.run ? '放棄舊的，重新開始' : '進入地牢'; $('bcod').textContent = `反應圖鑑 ${known.size}/${COD.length}`; }
function begin(k) { demo = false; paused = false; $('title').classList.remove('on'); ov(); g = new Game(Date.now() >>> 0, k, known); g.enter('fight'); mkFloor(); sel = 0; parts = []; nums = []; sv.run = g.save(); store(); say(g.biome().name); }
$('start').onclick = () => sv.tut ? begin(sv.hero) : tutorial(); $('btut').onclick = tutorial; $('bcod').onclick = () => codex(() => ov());
$('cont').onclick = () => { const s = sv.run; demo = false; $('title').classList.remove('on'); g = new Game(Date.now() >>> 0, s.hero, known); g.load(s); g.enter(s.kind === 'tut' ? 'fight' : s.kind); mkFloor(); sel = 0; };
// ---- 主迴圈：模擬固定每秒 30 次 ----
let acc = 0, prev = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(100, t - prev); prev = t; if (paused) return; acc += dt; let n = 0, did = 0;
  while (acc >= 33.3 && n++ < 3) { acc -= 33.3; did = 1; if (!demo) kb(); g.p.x0 = g.p.x; if (demo) { demoT++; g.p.x = 32; g.p.y = 83; g.p.inv = 99; g.p.hp = 100; g.weapon = 'stick'; if (demoT % 26 === 0) { const k = Object.keys(BOT), m = k[rnd() * k.length | 0]; const e = g.ents.length && rnd() < .5 ? g.ents[rnd() * g.ents.length | 0] : { x: 8 + rnd() * 48, y: 24 + rnd() * 30 }; g.fl.push({ x0: rnd() * 64, y0: 0, x: e.x, y: e.y, t: 0, T: 18, f: { v: 'bottle', m: [m] }, R: 4, n: 1, own: 1 }); } if (demoT > 620 || g.mode !== 'fight') demoRoom(); }
    g.step(); if (tut) tut.tick(); events(); if (!demo) { banner(); hud(); } }
  if (acc > 100) acc = 0; if (!did) return; camera(); draw(t); drawFx(); if (shake > .3) { cv.style.transform = `translate(${(rnd() - .5) * shake}px,${(rnd() - .5) * shake}px)`; shake *= .82; } else if (shake) { cv.style.transform = ''; shake = 0; }
}
addEventListener('resize', size); new ResizeObserver(size).observe($('stage')); size(); title(); hud(); logo(); if (document.fonts) document.fonts.load('900 28px "Noto Sans TC"', '萬物反應地牢').then(logo).catch(() => {});
window.__t = { get g() { return g; }, get tut() { return tut; }, known, reward, doors, shop, lab, begin, next, menu, codex, pick, sv };
requestAnimationFrame(frame);
}
