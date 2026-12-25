// 挖到底 — screens, buttons, the pointing finger, sound and saving.
{
'use strict';
const { World, LAYERS, CREW, W, SKY, clamp, MILE } = Dig, $ = id => document.getElementById(id), KEY = 'dig-to-the-end-1';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const UNIT = [[1e4, '萬'], [1e8, '億'], [1e12, '兆'], [1e16, '京'], [1e20, '垓'], [1e24, '秭'], [1e28, '穰']];
const big = n => { if (n < 1e4) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toLocaleString('en-US'); let u = UNIT[0]; for (const q of UNIT) if (n >= q[0]) u = q; const v = n / u[0]; return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + u[1]; };
const short = n => n < 10 ? String(Math.round(n * 10) / 10) : n < 1e3 ? String(Math.floor(n)) : n < 1e6 ? (n / 1e3).toFixed(n < 1e4 ? 1 : 0) + 'K' : n < 1e9 ? (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + 'M' : n < 1e12 ? (n / 1e9).toFixed(n < 1e10 ? 1 : 0) + 'B' : (n / 1e12).toFixed(n < 1e13 ? 1 : 0) + 'T';
let w, view, last = 0, acc = 0, tab = 'crew', times = 1, saved = null, tut = { taps: 0 }, seenKind = {}, paused = false, speed = 1;
try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }

// ---------------------------------------------------------------- sound: soft digging, coins that climb a scale, slow music
const Snd = { on: true, ctx: null, n: 0, last: {}, step: 0,
  start() { if (this.ctx || !this.on) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { const c = this.ctx = new C(); this.out = c.createGain(); this.out.gain.value = 1.6; const lim = c.createDynamicsCompressor(); this.out.connect(lim); lim.connect(c.destination); this.fx = c.createGain(); this.fx.gain.value = 0.55; this.fx.connect(this.out); this.mu = c.createGain(); this.mu.gain.value = 0.34; this.mu.connect(this.out);
      const len = c.sampleRate * 2.4 | 0, ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; } this.rv = c.createConvolver(); this.rv.buffer = ir; const g = c.createGain(); g.gain.value = 0.5; this.rv.connect(g); g.connect(this.out); this.mu.connect(this.rv);
      const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.nb = nb; this.next = c.currentTime + 0.2; } catch (e) { this.ctx = null; } },
  can(k, gap) { if (!this.ctx || !this.on || this.ctx.state !== 'running') return false; const t = this.ctx.currentTime; if (t - (this.last[k] || -1) < gap) return false; this.last[k] = t; return true; },
  tone(f, t, len, v, type = 'sine', to = this.fx, f2) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.03); return g; },
  noise(t, len, v, f, q = 1, type = 'bandpass', f2) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), b = c.createBiquadFilter(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b); b.connect(g); g.connect(this.fx); s.start(t, Math.random() * 0.8, len + 0.03); },
  dig(m) { if (this.can('dig', 0.07)) { const h = m === 2 || m >= 10 ? 1500 : 720; this.noise(this.ctx.currentTime, 0.05 + Math.random() * 0.03, 0.16, h * (0.8 + Math.random() * 0.5), 1.4); } },
  coin() { if (this.can('coin', 0.09)) { const s = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]; this.n = (this.n + 1) % s.length; this.tone(880 * 2 ** (s[this.n] / 12), this.ctx.currentTime, 0.16, 0.07, 'triangle'); } },
  boom(r) { if (this.can('boom', 0.09)) { const t = this.ctx.currentTime; this.tone(120, t, 0.34, Math.min(0.5, 0.16 + r * 0.02), 'sine', this.fx, 34); this.noise(t, 0.26, 0.2, 900, 0.6, 'lowpass', 120); } },
  thud() { if (this.can('thud', 0.12)) { const t = this.ctx.currentTime; this.tone(90, t, 0.24, 0.32, 'sine', this.fx, 38); this.noise(t, 0.12, 0.12, 420, 0.7, 'lowpass'); } },
  clink() { if (this.can('clink', 0.11)) this.tone(1900 + Math.random() * 900, this.ctx.currentTime, 0.07, 0.035, 'triangle'); },
  buy() { if (this.can('buy', 0.05)) { const t = this.ctx.currentTime; this.tone(520, t, 0.1, 0.16, 'triangle'); this.tone(780, t + 0.06, 0.16, 0.16, 'triangle'); } },
  no() { if (this.can('no', 0.12)) this.tone(170, this.ctx.currentTime, 0.12, 0.12, 'triangle', this.fx, 130); },
  mile() { if (this.can('mile', 0.1)) [0, 4, 7, 12].forEach((s, i) => this.tone(523 * 2 ** (s / 12), this.ctx.currentTime + i * 0.07, 0.3, 0.13, 'triangle')); },
  nug() { if (this.can('nug', 0.1)) [0, 4, 7, 11, 14, 19].forEach((s, i) => this.tone(1046 * 2 ** (s / 12), this.ctx.currentTime + i * 0.045, 0.22, 0.09, 'triangle')); },
  found(b) { if (!this.can('found', 0.2)) return; const t = this.ctx.currentTime; (b ? [0, 4, 7, 12, 16, 19, 24] : [0, 7, 12, 16]).forEach((s, i) => { this.tone(392 * 2 ** (s / 12), t + i * 0.085, 0.6, 0.15, 'triangle'); this.tone(784 * 2 ** (s / 12), t + i * 0.085, 0.4, 0.05, 'sine', this.mu); }); },
  layer() { if (!this.can('layer', 0.5)) return; const t = this.ctx.currentTime; this.tone(70, t, 1.4, 0.5, 'sine', this.fx, 26); this.noise(t, 1.1, 0.34, 1400, 0.5, 'lowpass', 90); [0, 7, 12, 19].forEach((s, i) => this.tone(262 * 2 ** (s / 12), t + 0.5 + i * 0.14, 1.4, 0.14, 'triangle', this.mu)); },
  tick() { // two bars at a time of quiet generated music, a different mode for every layer
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const c = this.ctx; if (this.next < c.currentTime - 1) this.next = c.currentTime + 0.1;
    while (this.next < c.currentTime + 0.5) {
      const L = w ? w.cur : 0, sc = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 5, 7, 9], [0, 2, 4, 7, 11], [0, 1, 5, 7, 8], [0, 2, 4, 6, 9], [0, 3, 5, 6, 10], [0, 2, 3, 7, 9], [0, 4, 6, 7, 11], [0, 2, 4, 7, 9]][L], root = [130.8, 116.5, 146.8, 138.6, 130.8, 110, 98, 123.5, 146.8, 130.8][L], ch = [[0, 2, 4], [3, 0, 2], [2, 4, 1], [1, 3, 0]][(this.step >> 4) & 3], s = this.step & 15, t = this.next, f = (d, o) => root * 2 ** ((sc[((d % 5) + 5) % 5] + 12 * (o + Math.floor(d / 5))) / 12);
      if (s === 0) for (const d of ch) { const g = c.createGain(), o1 = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 760; o1.type = 'triangle'; o2.type = 'sawtooth'; o1.frequency.value = f(d, 0); o2.frequency.value = f(d, 0) * 1.004; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 1.1); g.gain.linearRampToValueAtTime(0.0001, t + 4.4); o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.mu); o1.start(t); o2.start(t); o1.stop(t + 4.5); o2.stop(t + 4.5); }
      if (s === 0 || s === 10) this.tone(f(ch[0], -1), t, 0.9, 0.3, 'sine', this.mu);
      const r = Math.abs(Math.sin(this.step * 12.9898 + L * 4.1) * 43758.5453) % 1; if (r < (s % 4 === 0 ? 0.7 : s % 2 ? 0.16 : 0.42)) this.tone(f(ch[(r * 97 | 0) % 3] + ((r * 31 | 0) % 3 === 0 ? 1 : 0), r > 0.3 ? 2 : 1), t, 0.9, 0.12, 'triangle', this.mu);
      this.next += 0.21; this.step++;
    } } };

// ---------------------------------------------------------------- pictures as elements
const pic = (s, k = 2, dark) => { const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; const x = c.getContext('2d'), im = x.createImageData(s.w, s.h), d = new Uint32Array(im.data.buffer); for (let i = 0; i < d.length; i++) d[i] = s.px[i] ? dark ? 0xff241a1e : (s.px[i] | 0xff000000) >>> 0 : 0; x.putImageData(im, 0, 0); c.style.width = s.w * k + 'px'; c.style.height = s.h * k + 'px'; return c; };
const holeSpr = (() => { const s = new Art.Spr(27, 27); s.glow().ring(13.5, 13.5, 10, 2.4, '#b06af0').ring(13.5, 13.5, 7.6, 1.4, '#ffd8a0'); s.glow(0).ell(13.5, 13.5, 6.4, 6.4, '#120818', 0); return s.bake(false); })();
const beamSpr = (() => { const s = new Art.Spr(27, 27); s.box(8, 2, 11, 8, '#c8d0dc', 1.5, 2).box(0, 4, 8, 4, '#4a7ac0', 1).box(19, 4, 8, 4, '#4a7ac0', 1); s.glow().box(12, 11, 3, 14, '#ff6a5a', 0).box(13, 11, 1, 14, '#ffffff', 0); s.ell(13.5, 25, 6, 1.6, '#ffb08a', 0); return s.bake(); })();
const ICON = [SPR.dw[0][0][1], SPR.mole[0][1], SPR.gob[0][1], SPR.drill[0], SPR.golem[0][1], SPR.worm[0][1], beamSpr, SPR.dragon[0][1], holeSpr], ICONK = [4, 3.4, 3.6, 2.4, 1.9, 2.8, 1.9, 1.2, 1.9];

// ---------------------------------------------------------------- the crew list
const rows = [];
function buildCrew() {
  const box = $('crew'); box.textContent = ''; rows.length = 0;
  CREW.forEach((c, i) => {
    const r = el('div', 'row'); r.id = 'row' + i; const ic = el('div', 'ic'); ic.append(pic(ICON[i], ICONK[i])); const mid = el('div', 'mid'), nm = el('div', 'nm', `<b>${c.name}</b><i></i>`), ds = el('div', 'ds'), br = el('div', 'br', '<u></u><span></span>'); mid.append(nm, ds, br); const b = el('button', 'buy', '<span></span><b></b>'); b.id = 'buy' + i; r.append(ic, mid, b); box.prepend(r); rows.push({ r, ic, n: nm.lastChild, nm: nm.firstChild, ds, u: br.firstChild, bt: br.lastChild, b, l: b.firstChild, p: b.lastChild, k: '' });
    let hold; const go = () => { if (w.buy(i, qty(i))) { Snd.buy(); r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit'); if (!seenKind[i]) { seenKind[i] = 1; if (i) toast(`${c.name}加入！<small>${c.does}</small>`, ICON[i], ICONK[i]); } draw(true); } else Snd.no(); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); Snd.start(); go(); clearInterval(hold); hold = setTimeout(() => { hold = setInterval(go, 110); }, 380); }); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(t, () => { clearTimeout(hold); clearInterval(hold); }); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}
const qty = i => { if (times > 0) return times; const n = w.next(i) - w.count[i]; return n > 0 ? n : 1; };
const set = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } }, cls = (e, c, v) => { if (e['_' + c] !== v) { e['_' + c] = v; e.classList.toggle(c, v); } };
let dt0 = 0;
function draw(force) {
  if (!force && performance.now() - dt0 < 120) return; dt0 = performance.now();
  set($('money'), big(w.money)); set($('rate'), `每秒 +${big(w.rate)}`);
  const l = w.layers[w.cur], total = l.plate - l.body, done = clamp((w.front - l.body) / total, 0, 1), left = Math.max(0, Math.round((l.plate - w.front) * 1.6)), atPlate = w.bare;
  set($('lname'), `第 ${w.cur + 1} 層　${LAYERS[w.cur].name}`); cls($('goal'), 'wall', atPlate || l.hp < l.max * 0.98);
  if (l.hp < l.max * 0.995 || atPlate) { set($('gtxt'), w.cur === 9 ? '最後一塊岩盤！' : '敲破岩盤！'); $('gbar').style.width = (1 - l.hp / l.max) * 100 + '%'; } else { set($('gtxt'), `離岩盤 ${left} 公尺`); $('gbar').style.width = done * 100 + '%'; }
  const tr = (w.cur + (l.hp < l.max * 0.995 ? 0.92 : done * 0.9)) / 10; $('drill').style.top = tr * 100 + '%';
  document.querySelectorAll('#globe i').forEach((e, i) => { cls(e, 'on', i < w.cur); cls(e, 'now', i === w.cur); });
  if (tab === 'crew') CREW.forEach((c, i) => {
    const R = rows[i], n = w.count[i], show = i === 0 || n > 0 || w.count[i - 1] > 0 || w.earned > c.cost * 0.25, peek = !show && rows[i - 1].k === 's', k = show ? 's' : peek ? 'q' : 'h';
    if (R.k !== k) { R.k = k; R.r.className = 'row ' + k; } if (k === 'h') return; const m = qty(i), p = w.price(i, m);
    set(R.nm, k === 'q' ? '下一個幫手 ？？？' : c.name); set(R.n, n ? '×' + n : ''); set(R.ds, k === 'q' ? '更厲害的東西' : n ? `挖力 ${big(w.powOf(i))}` : c.does); const nx = w.next(i), pv = [0, ...MILE].filter(q => q <= n).pop() || 0; R.u.style.width = nx ? (n - pv) / (nx - pv) * 100 + '%' : '100%'; set(R.bt, !n ? '' : nx ? `再 ${nx - n} 個，全部變兩倍強` : '已經是最強');
    set(R.l, n ? times === 1 ? '再叫一個' : `叫 ${m} 個` : '叫來'); set(R.p, big(p)); cls(R.b, 'ok', w.money >= p); const near = w.money < p && w.money > p * 0.4; R.b.style.setProperty('--f', w.money >= p ? '100%' : clamp(w.money / p, 0, 1) * 100 + '%'); cls(R.b, 'near', near);
  });
  const f = w.objs.reduce((s, o) => s + (w.found[o.key] ? 1 : 0), 0); set($('mcount'), `${f}/${w.objs.length}`);
}

// ---------------------------------------------------------------- the museum
function buildMuseum() {
  const box = $('museum'); box.textContent = ''; const got = w.objs.filter(o => w.found[o.key]).length;
  box.append(el('p', 'mhead', `挖到 <b>${got}</b> 件，現在全隊挖力 <b>×${big(w.bonus())}</b>`)); const say = el('p', 'msay', got ? '點一件看看。' : '還是空的。挖出來的東西會擺在這裡。');
  box.append(say);
  LAYERS.forEach((L, i) => { const sec = el('div', 'shelf' + (i > w.cur && !w.planet ? ' far' : '')); sec.append(el('h3', '', i <= w.cur || w.planet ? L.name : '還沒挖到的地方')); const g = el('div', 'items'); w.objs.filter(o => o.layer === i).forEach(o => { const s = Art.get(o.key), k = Math.min(1.5, 66 / Math.max(s.w * (o.big ? 0.55 : 1), s.h)), have = w.found[o.key]; const b = el('button', 'item' + (o.big ? ' big' : '') + (have ? ' have' : '')); b.append(pic(s, k, !have)); b.setAttribute('aria-label', have ? o.name : '還沒找到'); b.onclick = () => { g.parentNode.parentNode.querySelectorAll('.sel').forEach(e => e.classList.remove('sel')); b.classList.add('sel'); say.innerHTML = have ? `<b>${o.name}</b>　${o.line}<br><span>${o.big ? '全隊挖力 ×1.5' : '全隊挖力 +12%'}</span>` : '<b>？？？</b>　還埋在' + (i <= w.cur ? L.name : '很下面') + '。'; Snd.clink(); }; g.append(b); }); sec.append(g); box.append(sec); });
}
function show(t) { tab = t; $('crew').hidden = t !== 'crew'; $('museum').hidden = t !== 'museum'; $('qty').hidden = t !== 'crew'; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === t)); $('sheet').classList.toggle('tall', t === 'museum'); if (t === 'museum') { tutor('museum'); buildMuseum(); $('mdot').hidden = true; } else draw(true); $('body').scrollTop = 0; }

// ---------------------------------------------------------------- things popping up
let tq = [], tb = false;
function toast(h, s, k) { tq.push([h, s, k]); if (!tb) nextToast(); }
function nextToast() { const q = tq.shift(); if (!q) { tb = false; return; } tb = true; const t = $('toast'); t.textContent = ''; if (q[1]) { const i = el('div', 'ti'); i.append(pic(q[1], Math.min(q[2] || 2, 46 / Math.max(q[1].w, q[1].h)))); t.append(i); } t.append(el('div', 'tt', q[0])); t.classList.add('on'); setTimeout(() => { t.classList.remove('on'); setTimeout(nextToast, 260); }, tq.length > 1 ? 1300 : 2300); }
let askObj = null, askT = 0;
function ask(o) {
  if (askObj && !askObj.state) { o.asked = 0; return; } askObj = o; askT = performance.now(); const box = $('ask'); box.textContent = ''; box.append(el('p', '', '露出一角了！<b>你猜是什麼？</b>')); const g = el('div', 'opts'), L = [o.name, ...o.wrong].sort(() => Math.random() - 0.5);
  L.forEach((n, i) => { const b = el('button', '', n); b.id = 'opt' + i; b.onclick = () => { o.guess = n; Snd.buy(); box.textContent = ''; box.append(el('p', 'bet', `你猜「<b>${n}</b>」。挖開就知道，猜對錢變三倍`)); tutor('guess'); setTimeout(() => { if (askObj === o) { box.classList.remove('on'); askObj = null; } }, 1900); }; g.append(b); }); box.append(g); box.classList.add('on');
}
function found(f) {
  const o = f.o, s = Art.get(o.key); if (askObj === o) { $('ask').classList.remove('on'); askObj = null; } Snd.found(o.big); if (navigator.vibrate) try { navigator.vibrate(o.big ? [20, 40, 40] : 18); } catch (e) { /* fine */ }
  $('mdot').hidden = false; const gain = `<span class="c">+${big(f.v)}</span>`, hit = o.guess ? f.ok ? '<em class="yes">猜對了！錢 ×3</em>' : `<em class="nope">你猜${o.guess}，差一點</em>` : '';
  if (!o.big) { toast(`<b>${o.name}</b><small>${o.line}</small>${hit}<small>${gain}　全隊挖力 +12%</small>`, s, 2); return; }
  const c = $('card'); c.textContent = ''; const st = el('div', 'stage'); st.append(el('div', 'rays'), pic(s, Math.min(2.6, 270 / s.w, 210 / s.h))); c.append(el('p', 'k', '整個挖出來了！'), st, el('h2', '', o.name), el('p', 'ln', o.line)); if (hit) c.append(el('p', 'ht', hit)); c.append(el('p', 'gn', `${gain}　<b>${f.first ? '全隊挖力 ×1.5' : '收藏又多一件，挖力更強'}</b>`)); const b = el('button', 'ok', '放進博物館'); b.id = 'cardok'; c.append(b); const close = () => { $('over').classList.remove('on'); clearTimeout(c._t); }; b.onclick = close; $('over').classList.add('on'); clearTimeout(c._t); c._t = setTimeout(close, 9000);
}
function banner(a, b) { const e = $('ban'); e.innerHTML = `<small>${a}</small><b>${b}</b>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function modal(h, label, fn) { const c = $('card'); clearTimeout(c._t); c.textContent = ''; c.append(...h); const b = el('button', 'ok', label); b.id = 'cardok'; b.onclick = () => { $('over').classList.remove('on'); fn && fn(); }; c.append(b); $('over').classList.add('on'); }
function ending() {
  const s = Art.get('egg'), st = el('div', 'stage'); st.append(el('div', 'rays'), pic(s, 1.7)); const mins = Math.max(1, Math.round(w.time / 60));
  setTimeout(() => modal([el('p', 'k', '挖穿了！'), st, el('h2', '', w.planet ? '又挖穿一顆' : '地球被你挖穿了'), el('p', 'ln', `花了 ${mins} 分鐘，挖掉 ${big(w.dug)} 粒土。蛋殼裂開，有東西載著你飛走了。`), el('p', 'gn', '<b>下一顆星球更硬，但全隊力量變 3 倍</b>')], '飛到下一顆星球', () => { const o = w; w = new World(o.seed + 1, o.planet + 1); w.found = o.found; w.stars = o.stars + 2; w._p = 0; view.planet(w.planet); view.cam = 0; seenKind = {}; buildCrew(); show('crew'); draw(true); save(); banner('新的星球', `第 ${w.planet + 1} 顆`); }), 1500);
}

// ---------------------------------------------------------------- the pointing finger teaches by doing
// The first tip whose moment has come is shown. A tip goes away for good once the player has done it.
const have = i => w.count[i], can = i => w.money >= w.price(i);
const TIPS = [
  { id: 'tap', t: () => '點地面，挖！', when: () => true, ok: () => tut.taps >= 5 },
  { id: 'ask', t: () => '有東西露出一角！猜猜看，猜錯沒關係', el: 'opt1', wait: 0.7, when: () => askObj && !askObj.guess, ok: () => tut.guess },
  { id: 'first', t: () => '錢夠了！點這裡，叫一個小矮人', el: 'buy0', when: () => can(0), ok: () => have(0) > 0 },
  { id: 'nug', t: () => '亮亮的金塊！點它', at: () => w.nug, when: () => w.nug && have(0) > 1 && (w.nug.y - view.cam) * view.scale < size.h - 30, ok: () => tut.nug },
  { id: 'save', t: () => '繼續點，存錢叫幫手', when: () => true, ok: () => have(0) > 0 },
  ...CREW.map((c, i) => ({ id: 'new' + i, t: () => `新幫手！${c.name}，${c.does}`, el: 'buy' + i, when: () => i > 0 && can(i), ok: () => i === 0 || have(i) > 0 })),
  { id: 'more', t: () => have(0) < 2 ? '他會自己一直挖。再叫一個！' : have(0) < 6 ? '人越多挖越快，再來！' : `再 ${10 - have(0)} 個，全部變兩倍強`, el: 'buy0', when: () => can(0), ok: () => have(0) >= 10 },
  { id: 'goal', t: () => '目標：把這層挖開，敲破底下的岩盤', el: 'goal', hold: 4.5, when: () => have(0) >= 2, ok: () => false },
  { id: 'museum', t: () => '挖到的東西都放在博物館', el: 'tab-museum', hold: 7, when: () => Object.keys(w.found).length > 1 && have(0) >= 5, ok: () => tut.museum }
];
function tutor(ev) { if (ev === 'tap') tut.taps = (tut.taps || 0) + 1; if (ev === 'guess') tut.guess = 1; if (ev === 'museum') tut.museum = 1; }
function teach(dt) {
  const f = $('finger'), h = $('hint'), off = () => { if (!f.hidden) f.hidden = h.hidden = true; }; let s = null; const done = tut.done || (tut.done = {});
  for (const q of TIPS) { if (done[q.id]) continue; if (q.ok()) { done[q.id] = 1; continue; } if (q.when()) { s = q; break; } }
  if (!s || $('over').classList.contains('on') || tab !== 'crew') { tut.now = null; return off(); }
  if (tut.now !== s.id) { tut.now = s.id; tut.t = 0; } tut.t += dt; if (tut.t < (s.wait || 0.25)) return off(); if (s.hold && (s.shown = (s.shown || 0) + dt) > s.hold) { done[s.id] = 1; return off(); }
  const R = $('app').getBoundingClientRect(), bd = $('body').getBoundingClientRect(); let x, y, below = false;
  if (s.el) { const e = $(s.el); if (!e) return off(); const b = e.getBoundingClientRect(); if (/^buy/.test(s.el) && (b.top < bd.top - 8 || b.bottom > bd.bottom + 24)) { if (!tut.scr) { tut.scr = 1; e.parentNode.scrollIntoView({ block: 'nearest' }); setTimeout(() => { tut.scr = 0; }, 600); } return off(); } below = s.el === 'goal'; x = b.left + b.width * (below ? 0.5 : 0.6) - R.left; y = b.top + b.height * (below ? 0.9 : 0.55) - R.top; } else if (s.at) { const q = s.at(); below = false; x = q.x * view.scale; y = (q.y - view.cam) * view.scale; } else { below = true; x = R.width * 0.46; y = (w.front - view.cam) * view.scale + 2; }
  f.hidden = h.hidden = false; f.style.transform = `translate(${x}px,${y}px)`; set(h, s.t()); h.style.top = (below ? y + 92 : y - 58) + 'px'; h.style.left = clamp(x, 132, R.width - 132) + 'px';
}

// ---------------------------------------------------------------- touch
function input() {
  const cv = $('cv'), P = new Map(); const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / view.scale, (e.clientY - r.top) / view.scale + view.cam]; };
  const hit = p => { const q = p.p, had = w.nug; w.tap(q[0], q[1]); if (had && !w.nug) tut.nug = 1; tutor('tap'); Snd.dig(1); Snd.coin(); };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); Snd.start(); const p = { p: at(e), y: e.clientY, x: e.clientX, m: 0, c: view.cam }; P.set(e.pointerId, p); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } hit(p); p.t = setInterval(() => { if (!p.m) hit(p); }, 150); });
  cv.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dy = e.clientY - p.y, dx = e.clientX - p.x; if (!p.m && Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.6) { p.m = 1; p.y = e.clientY; p.c = view.cam; } if (p.m) { view.look = clamp(p.c - (e.clientY - p.y) / view.scale, SKY - 66, w.front - view.vh * 0.35); view.hold = 3.5; } else p.p = at(e); });
  for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { const p = P.get(e.pointerId); if (p) { clearInterval(p.t); P.delete(e.pointerId); } });
  addEventListener('keydown', e => { if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); Snd.start(); w.tap(20 + Math.random() * 140, w.front); tutor('tap'); } });
}
// ---------------------------------------------------------------- saving
function save() { if (!w) return; const s = w.save(); s.at = Date.now(); s.tut = { taps: tut.taps, guess: tut.guess, museum: tut.museum, nug: tut.nug, done: tut.done }; s.seen = seenKind; s.snd = Snd.on; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked: play on */ } saved = s; }
function boot(s) {
  if (s && s.v === 1) { try { w = World.load(s); tut = Object.assign({ taps: 0 }, s.tut); seenKind = s.seen || {}; Snd.on = s.snd !== false; } catch (e) { console.error(e); w = null; } } if (!w) w = new World(1 + (Math.random() * 1e6 | 0));
  w._p = w.power(); view.planet(w.planet); buildCrew(); show('crew'); $('snd').setAttribute('aria-pressed', Snd.on); const away = s && s.at ? (Date.now() - s.at) / 1000 : 0;
  if (away > 90 && w.rate > 0) { const sec = Math.min(away, 8 * 3600), v = w.rate * sec * 0.5; w.gain(v); w.acc -= v; const h = Math.floor(sec / 3600), m = Math.max(1, Math.round(sec % 3600 / 60)); modal([el('p', 'k', '你不在的時候'), el('h2', '', `他們挖了 ${h ? h + ' 小時 ' : ''}${m} 分鐘`), el('p', 'gn', `<span class="c">+${big(v)}</span>`)], '收下'); }
}
// ---------------------------------------------------------------- the loop
function size() { const a = $('app').getBoundingClientRect(), sh = $('sheet').getBoundingClientRect(), h = Math.max(220, (tab === 'museum' ? size.h || a.height * 0.6 : sh.top - a.top)); size.h = h; const cv = $('cv'); cv.style.height = h + 'px'; view.size(a.width, h, Math.min(3, window.devicePixelRatio || 1)); }
function handle() {
  for (const f of w.fx) switch (f.t) { case 'chip': Snd.dig(f.m & 255); break; case 'coin': Snd.coin(); break; case 'boom': Snd.boom(f.r); break; case 'slam': Snd.thud(); break; case 'spark': Snd.clink(); break; case 'nug': Snd.nug(); break; case 'mile': Snd.mile(); toast(`<b>${CREW[f.i].name}變兩倍強！</b><small>${w.count[f.i]} 個了</small>`, ICON[f.i], ICONK[f.i]); break; case 'ask': ask(f.o); break; case 'found': found(f); break; case 'layer': Snd.layer(); banner(`第 ${f.i + 1} 層`, LAYERS[f.i].name); save(); break; case 'through': Snd.layer(); ending(); break; }
  view.events(w, { short }); w.fx.length = 0;
}
let slow = 0;
function frame(now) {
  requestAnimationFrame(frame); if (paused) return; const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; acc += dt * speed; let n = 0; while (acc >= 1 / 60 && n < 6 * speed) { w.step(); acc -= 1 / 60; n++; } if (n >= 6 * speed) acc = 0; handle();
  if (view.look !== null) { view.hold -= dt; if (view.hold <= 0) view.look = null; } const t0 = performance.now(); view.draw(w, dt); slow = slow * 0.95 + (performance.now() - t0) * 0.05; draw(); teach(dt); Snd.tick(); if (askObj && askObj.state) { $('ask').classList.remove('on'); askObj = null; }
}
function init() {
  const start = data => {
    if (data && data.v === 1) saved = data; try { view = new View($('cv')); } catch (e) { console.error(e); const c = $('cv').cloneNode(); $('cv').replaceWith(c); c.getContext = (g => k => k === 'webgl' ? null : g.call(c, k))(c.getContext); view = new View(c); }
    view.still = matchMedia('(prefers-reduced-motion: reduce)').matches; for (let i = 0; i < 10; i++) $('globe').insertBefore(el('i'), $('drill')); boot(saved); input(); size(); new ResizeObserver(size).observe($('app')); addEventListener('resize', size);
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { Snd.start(); show(b.dataset.t); });
    document.querySelectorAll('#qty button').forEach(b => b.onclick = () => { times = +b.dataset.n; document.querySelectorAll('#qty button').forEach(q => q.setAttribute('aria-pressed', q === b)); draw(true); });
    $('snd').onclick = () => { Snd.on = !Snd.on; $('snd').setAttribute('aria-pressed', Snd.on); if (Snd.on) Snd.start(); else if (Snd.ctx) Snd.ctx.suspend(); save(); }; $('full').onclick = () => { const d = document; try { d.fullscreenElement ? d.exitFullscreen() : $('app').requestFullscreen().catch(() => { $('full').hidden = true; }); } catch (e) { $('full').hidden = true; } }; if (!$('app').requestFullscreen) $('full').hidden = true;
    setInterval(save, 9000); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (Snd.ctx) Snd.ctx.suspend(); } else { last = performance.now(); if (Snd.ctx && Snd.on) Snd.ctx.resume(); const a = saved && (Date.now() - saved.at) / 1000; if (a > 90 && w.rate > 0) { const v = w.rate * Math.min(a, 28800) * 0.5; w.gain(v); w.acc -= v; toast(`<b>你不在的時候</b><small>他們挖到 <span class="c">+${big(v)}</span></small>`); } } });
    window.claude?.hot?.snapshot?.(() => { const s = w.save(); s.at = Date.now(); s.tut = tut; s.seen = seenKind; s.snd = Snd.on; return s; }); $('load').remove(); requestAnimationFrame(t => { last = t; frame(t); });
  };
  const go = () => window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data); (document.fonts?.ready || Promise.resolve()).then(go, go);
}
window.__dig = { get w() { return w; }, get view() { return view; }, set speed(v) { speed = v; }, set paused(v) { paused = v; }, get slow() { return slow; }, draw, handle, get tut() { return tut; }, show, found, ask, size, Snd, save };
init();
}
