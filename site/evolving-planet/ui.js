/* 畫面、操作、教學、存檔 */
{
'use strict';
const $ = id => document.getElementById(id), X = Sim, Q = Story, A = Art, V = A.View, { N, clamp } = X;
const el = (t, p, ...k) => { const e = document.createElement(t); for (const a in p || {}) a === 'on' ? e.onclick = p[a] : a === 'cls' ? e.className = p[a] : a === 'st' ? e.style.cssText = p[a] : e.setAttribute(a, p[a]); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
const px = (cv, k) => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.className = cv.className; c.style.width = cv.width * k + 'px'; c.style.height = cv.height * k + 'px'; return c; };
const KEY = 'evolving-planet-v1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let S = null, meta = { tut: {}, codex: [] }, speed = 1, tab = 'env', open = false, view = 'ground', sel = null, armed = null, acc = 0, last = 0, busy = false, dirtyTex = true, texT = 0, idle = 0, fx = [], shake = 0, crack = 0, toasts = [], frame = 0, panT = 0, flyTo = null, dbDoc = null, ready = false, nextEv = 0;
const isOpen = () => !$('modal').hidden;

/* ---- 精靈快取 ---- */
const cache = new Map();
function spr(sp, s, f) { const n = S.nations.find(q => q.sp === sp.id), e = n ? X.eraOf(n) : null, g = sp.g; const k = [S.seed, sp.id, s, f, e, g.plan, ...X.GK.map(q => Math.round(g[q] * 12)), Math.round(g.hue * 20)].join(); let c = cache.get(k); if (!c) { if (cache.size > 500) cache.clear(); c = A.creature(g, s, f, e); cache.set(k, c); } return c; }
function bld(e, cap, col, f) { const k = 'b' + [e, cap, col, f]; let c = cache.get(k); if (!c) cache.set(k, c = A.building(e, cap, col, f)); return c; }

/* ================= 星球上的演員 ================= */
let actors = [];
function cast() {
  const want = Math.min(26, 5 + S.species.length * 2), r = Math.random; actors = actors.filter(a => S.species.includes(a.sp) && a.sp.n[a.c] > .004 && r() > .04);
  const have = {}; for (const a of actors) have[a.sp.id] = (have[a.sp.id] || 0) + 1; const L = S.species.filter(s => s.pop > .3);
  for (let t = 0; t < 40 && actors.length < want && L.length; t++) { const sp = L[(r() * L.length) | 0]; if ((have[sp.id] || 0) >= (sp.pop > 60 ? 4 : sp.pop > 15 ? 3 : 2)) continue; let c = -1, b = 0; for (let k = 0; k < 40; k++) { const q = (r() * N) | 0, v = sp.n[q] * (.4 + r()); if (v > b && Math.abs(X.LAT[q]) < 1.2) { b = v; c = q; } } if (c < 0 || S.cities.some(z => X.cdist(z.c, c) < 1.4)) continue; const [la, lo] = V.ll(c); actors.push({ sp, c, la, lo, dx: r() < .5 ? 1 : -1, ph: (r() * 60) | 0, ox: (r() - .5) * .08, oy: (r() - .5) * .08 }); have[sp.id] = (have[sp.id] || 0) + 1; }
}


/* ================= 畫面 ================= */
const cv = $('cv'), ctx = cv.getContext('2d'); let stars = [], PXS = 2, seenSz = '', insT = 40, insB = 60;
function resize() { const b = $('stage').getBoundingClientRect(); if (!b.width || !b.height) return; const wide = b.width > 900, t = $('goal').offsetHeight + 14, u = (S && S.seeded ? $('hud').offsetHeight : 0) + 10; const k = [b.width | 0, b.height | 0, t, u].join(); if (k === seenSz) return; seenSz = k; PXS = wide ? 3 : 2; const w = Math.max(80, Math.ceil(b.width / PXS)), h = Math.max(80, Math.ceil(b.height / PXS)); cv.width = w; cv.height = h; insT = t / PXS | 0; insB = u / PXS | 0; V.size(w, h, insT, insB); stars = Array.from({ length: (w * h / 260) | 0 }, (_, i) => [X.hash3(i, 1, 2, 3) * w | 0, X.hash3(i, 5, 2, 3) * h | 0, X.hash3(i, 9, 2, 3)]); }
function draw() { resize(); if (view === 'ground' && S.seeded) { ctx.imageSmoothingEnabled = false; const I = Q.info(S), b = I.bad[0], md = armed ? null : I.com < 45 && b ? ic(b.k || b.p || 'bolt') : null; Ground.draw(ctx, cv.width, cv.height, S, I, frame, { top: insT, bottom: insB, spr, bld, temple: bld1('t', A.temple), move: speed > 0 && !calm && !hold(), mood: md, boss: S.st.ch < 5 && !Hunt.stars(S, S.st.ch, 5) ? HuntUI.boss(S.st.ch, 120) : null }); fx = fx.filter(f => ++f.t < 60); if (shake > 0) shake--; } else drawGlobe(); }
function drawGlobe() {
  const w = cv.width, h = cv.height, R = V.R; ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#150d1c'; ctx.fillRect(0, 0, w, h);
  for (const [x, y, k] of stars) { ctx.fillStyle = k > .93 ? '#f7cf4f' : k > .75 ? '#fdf0d8' : '#6b4a78'; if (calm || (frame + k * 900 | 0) % 160 > 8) { ctx.fillRect(x, y, 1, 1); if (k > .96) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } } }
  const mx = (w * .86) | 0, my = (h * .28) | 0; ctx.fillStyle = '#a8919c'; disc(mx, my, 8); ctx.fillStyle = '#e8d6c4'; disc(mx - 1, my - 1, 6); ctx.fillStyle = '#a8919c'; ctx.fillRect(mx - 3, my - 2, 3, 2); ctx.fillRect(mx + 1, my + 2, 2, 2);
  const sx = shake > 0 && !calm ? ((Math.random() * 5 - 2) | 0) : 0; ctx.save(); ctx.translate(sx, sx);
  const atm = S.winter > 5 ? '#8a7a80' : S.heat > 7 ? '#e8853f' : S.eff.oxy > 3 ? '#63c5dd' : '#c98a5a'; ctx.globalAlpha = .16; ctx.fillStyle = atm; disc(V.cx, V.cy, R + 7); ctx.globalAlpha = .3; disc(V.cx, V.cy, R + 3); ctx.globalAlpha = 1; disc(V.cx, V.cy, R + 1);
  if (dirtyTex || performance.now() - texT > 700) { A.paint(S, tab === 'civ' && open); texT = performance.now(); dirtyTex = false; }
  V.draw(ctx, frame * .02);
  const items = [];
  for (const c of S.cities) { const n = X.nat(S, c.n); if (!n) continue; const [la, lo] = V.ll(c.c), p = V.proj(la, lo); if (p.z < .12) continue; const e = X.eraOf(n); items.push({ y: p.y, d: () => { const b = bld(e, c.cap, n.color, (frame >> 4) & 1); put(b, p.x, p.y + 2); if (c.cap && n.temple && n.faith > 35) put(bld1('t', A.temple), p.x - 12, p.y + 4); if (c.cap && n.tw) put(bld1('w' + Math.floor(n.tower / 12), () => A.tower(n.tower / 100)), p.x + 13, p.y + 4); } }); }
  for (const a of actors) { if (speed && !calm) { a.lo += a.dx * .0011; if ((frame + a.ph) % 130 === 0) a.dx *= -1; } const p = V.proj(a.la + a.oy, a.lo + a.ox); if (p.z < .16) continue; items.push({ y: p.y, d: () => { const f = speed && !calm ? ((frame + a.ph) >> 4) & 1 : 0, big = R > 88 ? 24 : 20; const s = spr(a.sp, big, f); if (sel && sel.k === 'sp' && sel.id === a.sp.id) { ctx.fillStyle = '#f7cf4f'; ctx.fillRect(p.x - 2, p.y - big * .75 - 3 + ((frame >> 4) & 1), 4, 2); ctx.fillRect(p.x - 1, p.y - big * .75 - 1 + ((frame >> 4) & 1), 2, 1); } put(s, p.x, p.y + 4, a.dx < 0); a.sx = p.x; a.sy = p.y - big * .3; a.sf = frame; } }); }
  items.sort((a, b) => a.y - b.y).forEach(i => i.d());
  for (const p of S.prayers) { if (p.n !== S.favId) continue; const n = X.nat(S, p.n); if (!n) continue; const [la, lo] = V.ll(n.cap), q = V.proj(la, lo, .12); if (q.z < .1) continue; const x = q.x | 0, y = (q.y - 18 + ((frame >> 5) & 1)) | 0; ctx.fillStyle = '#0c0711'; ctx.fillRect(x - 8, y - 8, 16, 15); ctx.fillStyle = '#fdf0d8'; ctx.fillRect(x - 7, y - 7, 14, 13); ctx.fillRect(x - 1, y + 6, 3, 3); ctx.drawImage(ic(p.k), x - 6, y - 7); }
  if (S.seeded) { const I = Q.info(S), [la, lo] = V.ll(I.c), q = V.proj(la, lo, .06); if (q.z > .1) { const y = (q.y - 22 + ((frame >> 4) & 1) * 2) | 0, x = q.x | 0; ctx.fillStyle = '#0c0711'; ctx.fillRect(x - 6, y - 7, 13, 6); ctx.fillStyle = '#ff6547'; ctx.fillRect(x - 5, y - 6, 11, 4); for (let i = 0; i < 6; i++) ctx.fillRect(x - 5 + i, y - 2 + i, 11 - i * 2, 1); } }
  drawFx(); ctx.restore();
  if (crack > 0) { ctx.strokeStyle = '#fdf0d8'; ctx.globalAlpha = Math.min(1, crack / 60); ctx.beginPath(); for (let i = 0; i < 9; i++) { let x = w / 2, y = h / 2; ctx.moveTo(x, y); for (let j = 0; j < 5; j++) { const t = i * .7 + X.hash3(i, j, 1, 1) - .5; x += Math.cos(t) * w * .13; y += Math.sin(t) * w * .13; ctx.lineTo(x | 0, y | 0); } } ctx.stroke(); ctx.globalAlpha = 1; crack--; }
  if (shake > 0) shake--;
}

const ics = {}; const ic = k => ics[k] || (ics[k] = A.icon(k, 24)); const ones = {}; const bld1 = (k, f) => ones[k] || (ones[k] = f());
function put(c, x, y, flip) { x = Math.round(x - c.width / 2); y = Math.round(y - c.height); if (flip) { ctx.save(); ctx.translate(x + c.width, y); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0); ctx.restore(); } else ctx.drawImage(c, x, y); }
function disc(x, y, r) { for (let j = -r; j <= r; j++) { const k = Math.floor(Math.sqrt(r * r - j * j + r * .6)); ctx.fillRect(x - k, y + j, k * 2 + 1, 1); } }

/* ---- 特效 ---- */
const DUR = { cast: 80, nuke: 90, clash: 14, quake: 30, ark: 150, godshot: 90, answered: 60, born: 60, war: 40, civ: 60, tower: 40, dark: 40 };
function eat() { while (S.fx.length) { const f = S.fx.shift(); if (f.k === 'mile' || f.k === 'goal') continue; if (f.k === 'clash' && (speed > 3 || fx.length > 8)) continue; f.t = 0; fx.push(f); if (f.k === 'godshot') { shake = 50; crack = 150; } if (f.k === 'nuke') shake = 14; } if (toasts.length > 4) toasts.splice(0, toasts.length - 4); }
function drawFx() {
  fx = fx.filter(f => f.t < (DUR[f.k] || 40));
  for (const f of fx) { const t = f.t++, D = DUR[f.k] || 40, [la, lo] = V.ll(f.c || 0), p = V.proj(la, lo), x = p.x | 0, y = p.y | 0, k = f.k === 'cast' ? f.p : f.k; if (p.z < .05 && k !== 'godshot') continue; const q = t / D;
    if (k === 'rain') { ctx.fillStyle = '#fdf0d8'; disc(x - 8, y - 24, 5); disc(x, y - 27, 7); disc(x + 9, y - 24, 5); ctx.fillStyle = '#63c5dd'; for (let i = 0; i < 12; i++) ctx.fillRect(x - 13 + (i * 7) % 27, y - 18 + (t * 2 + i * 9) % 22, 1, 3); }
    else if (k === 'bolt') { if (t < 26 && t % 8 < 5) { ctx.fillStyle = '#f7cf4f'; let bx = x + 8; for (let j = 0; j < 44; j += 4) { ctx.fillRect(bx, y - 44 + j, 3, 5); bx += X.hash3(j, t >> 3, 1, 1) > .5 ? 2 : -3; } ctx.fillStyle = '#fff'; disc(x, y, 5); } }
    else if (k === 'meteor') { if (q < .35) { const z = 1 - q / .35; ctx.fillStyle = '#f7cf4f'; for (let i = 0; i < 9; i++) disc((x + z * 90 + i * 5) | 0, (y - z * 90 - i * 5) | 0, Math.max(1, 5 - i * .5) | 0); ctx.fillStyle = '#7a3a34'; disc((x + z * 90) | 0, (y - z * 90) | 0, 5); } else { const z = (q - .35) / .65; if (t === Math.ceil(D * .36)) shake = 26; ctx.fillStyle = z < .3 ? '#fff' : z < .6 ? '#f7cf4f' : '#ff6547'; ctx.globalAlpha = 1 - z; disc(x, y, (8 + z * 30) | 0); ctx.globalAlpha = 1; } }
    else if (k === 'nuke') { ctx.globalAlpha = Math.min(1, (1 - q) * 2); const r = Math.min(9, t * .5); ctx.fillStyle = '#ff6547'; ctx.fillRect(x - 3, y - r * 2, 6, r * 2); ctx.fillStyle = '#f0813a'; disc(x, (y - r * 2.4) | 0, r | 0); ctx.fillStyle = '#f7cf4f'; disc(x - 2, (y - r * 2.6) | 0, (r * .55) | 0); ctx.globalAlpha = 1; }
    else if (k === 'volcano') { for (let i = 0; i < 14; i++) { const a = i * 2.4, z = (t * 1.4 + i * 6) % 32; ctx.fillStyle = i % 3 ? '#ff6547' : '#f7cf4f'; ctx.fillRect((x + Math.cos(a) * z * .5) | 0, (y - 6 - z + z * z * .028) | 0, 2, 2); } }
    else if (k === 'aurora') { for (let i = 0; i < 46; i++) { const z = Math.sin(i * .28 + t * .08) * 5; ctx.fillStyle = ['#58b368', '#63c5dd', '#d765a4'][((i + t) >> 3) % 3]; ctx.globalAlpha = .55 * Math.sin(q * 3.14); ctx.fillRect(x - 46 + i * 2, y - 34 + z, 2, 18); } ctx.globalAlpha = 1; }
    else if (k === 'lift' || k === 'sink' || k === 'quake') { ctx.strokeStyle = k === 'sink' ? '#63c5dd' : '#e8c48a'; if (t % 6 < 4) { ctx.beginPath(); ctx.ellipse(x, y, 4 + q * 16, 2 + q * 9, 0, 0, 7); ctx.stroke(); } if (k !== 'quake' && t < 20) shake = Math.max(shake, 2); }
    else if (k === 'clash') { ctx.fillStyle = t % 4 < 2 ? '#fff' : '#ff6547'; ctx.fillRect(x - 3, y - 1, 7, 2); ctx.fillRect(x - 1, y - 3, 2, 7); }
    else if (k === 'ark') { const z = t * t * .012, X2 = (x + z * .15) | 0, Y2 = (y - 8 - z) | 0; ctx.fillStyle = '#fdf0d8'; ctx.fillRect(X2 - 2, Y2 - 8, 5, 11); ctx.fillRect(X2 - 1, Y2 - 10, 3, 2); ctx.fillStyle = '#ff6547'; ctx.fillRect(X2 - 4, Y2, 2, 4); ctx.fillRect(X2 + 3, Y2, 2, 4); for (let i = 0; i < 8; i++) { ctx.fillStyle = i < 3 ? '#f7cf4f' : '#f0813a'; ctx.fillRect(X2 - 1 + (i + t) % 3 - 1, Y2 + 4 + i * 2, 2, 2); } }
    else if (k === 'godshot') { ctx.fillStyle = t % 4 < 2 ? '#ff6547' : '#fff'; const z = Math.min(1, t / 25); for (let i = 0; i < 40 * z; i++) { const u = i / 40; ctx.fillRect((x + (cv.width / 2 - x) * u) | 0, (y + (cv.height * .5 - y) * u) | 0, 2 + u * 5, 2 + u * 5); } }
    else { ctx.fillStyle = k === 'answered' ? '#f7cf4f' : k === 'born' ? '#d765a4' : '#ff6547'; for (let i = 0; i < 8; i++) { const a = i * .785, z = 3 + q * 20; ctx.fillRect((x + Math.cos(a) * z) | 0, (y - 6 + Math.sin(a) * z) | 0, 2, 2); } }
  }
}

let toastT = 0; function showToast() { const b = $('toast'); if (isOpen()) return; if (toastT > 0) { toastT--; if (!toastT) b.replaceChildren(); return; } if (!toasts.length) return; const t = toasts.shift(), d = el('div', {}, el('span', {}, t.x)); if (t.bad) d.style.background = '#ff6547'; b.replaceChildren(d); toastT = 60 + t.x.length * 5; }
const say = (x, bad) => { if (x) toasts.push({ x, bad }); };

/* ================= 面板：章節到了才解鎖 ================= */
const TABS = [['hunt', '獵場', 'bolt', 0], ['body', '身體', 'life', 0], ['env', '環境', 'env', 0], ['world', '世界', 'book', 1], ['space', '宇宙', 'meteor', 4], ['pow', '神蹟', 'power', 1], ['sp', '物種', 'life', 1], ['civ', '國家', 'civ', 3], ['log', '史書', 'book', 1]], SUB = ['pow', 'sp', 'civ', 'log'], DC = { sun: '#f7cf4f', sea: '#3a7fcb', oxy: '#58b368', quake: '#f0813a', rad: '#d765a4' };
let lastSub = 'pow'; for (const [k, n, i] of TABS) $(SUB.includes(k) ? 'sub' : 'nav').append(el('button', { id: 'tab-' + k, on: () => { if (k === 'world') { if (open && SUB.includes(tab)) return shut(); return show(lastSub); } if (open && tab === k && !SUB.includes(k)) return shut(); show(k); } }, SUB.includes(k) ? null : A.icon(i, 24), n));
function show(k) { tab = k; if (SUB.includes(k)) lastSub = k; sel = null; armed = null; open = true; dirtyTex = true; $('sheet').hidden = false; $('app').className = 'open'; $('panel').dataset.t = ''; panel(true); $('panel').scrollTop = 0; top(); }
function shut() { open = false; $('app').className = ''; $('sheet').hidden = true; dirtyTex = true; top(); }
$('shut').onclick = shut;
/* 每個旋鈕到底影響什麼 */
const DW = { sun: '陽光決定整顆星球的溫度', sea: '海水決定陸地剩下多少', oxy: '氧氣夠多，陸地才長得出植物', quake: '地殼越活躍，土地越肥沃，但也會一直地震', rad: '輻射越高，其他物種變得越快' };
let sig = '';
function panel(force) {
  if (!open) return; const P = $('panel'); $('sheet').classList.toggle('full', ['space', 'hunt', 'body'].includes(tab)); $('sub').hidden = !SUB.includes(tab); $('ttl').textContent = SUB.includes(tab) ? '世界' : TABS.find(t => t[0] === tab)[1]; if (tab === 'hunt' || tab === 'body') { if (force || P.dataset.t !== tab) { P.dataset.t = tab; HuntUI[tab === 'hunt' ? 'map' : 'body'](P); } return; }
  if (sel && sel.k === 'sp' && !S.species.some(s => s.id === sel.id)) sel = null; if (sel && sel.k === 'na' && !X.nat(S, sel.id)) sel = null;
  if (tab === 'env') return envPanel(P, force); if (tab === 'pow') return powPanel(P, force); if (tab === 'space') { if (force || P.dataset.t !== 'space') spacePanel(P); return; }
  if (!force && P.matches(':active')) return; const y = P.scrollTop, act = document.activeElement && P.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  P.replaceChildren(...(tab === 'sp' ? spPanel() : tab === 'civ' ? civPanel() : logPanel()).filter(Boolean)); P.dataset.t = tab; P.scrollTop = y; if (act) { const q = P.querySelector(`[data-k="${act}"]`); if (q) q.focus({ preventScroll: true }); }
}
function envPanel(P, force) {
  if (P.dataset.t !== 'env' || force) { P.dataset.t = 'env'; P.replaceChildren(el('p', { cls: 'tip', id: 'envt' }), ...Object.keys(X.DIALS).map(k => { const D = X.DIALS[k], b = d => el('button', { id: `d-${k}-${d > 0 ? 'up' : 'dn'}`, 'aria-label': D.name + (d > 0 ? '加' : '減'), on: () => { if (S.jam && S.jam.d === k) { toasts.push({ x: `這個旋鈕被${S.jam.by}打壞了`, bad: 1 }); return; } X.setDial(S, k, S.dials[k] + d); envPanel(P); top(); } }, d > 0 ? '＋' : '－'); return el('div', { cls: 'dial', st: '--c:' + DC[k] }, A.icon(k, 28), el('div', {}, el('p', {}, el('span', { id: 'dn-' + k }), el('small', { id: 'dv-' + k })), el('small', {}, DW[k]), el('div', { cls: 'bar', id: 'db-' + k }, ...Array.from({ length: 10 }, () => el('i')), el('b'))), b(-1), b(1)); })); }
  let T = 0, a = 0; for (let i = 0; i < N; i++) { const w = Math.cos(X.LAT[i]); T += S.T[i] * w; a += w; } T /= a;
  $('envt').textContent = `平均 ${T.toFixed(0)}°C・陸地 ${Math.round(S.landFrac * 100)}%${S.heat > 1.5 ? `・工廠讓星球升溫 ${S.heat.toFixed(1)}°C` : ''}${S.winter > 2 ? `・塵埃讓星球降溫 ${S.winter.toFixed(0)}°C` : ''}`;
  for (const k in X.DIALS) { const v = S.dials[k], j = S.jam && S.jam.d === k; $('dn-' + k).textContent = X.DIALS[k].name + (j ? '（壞了）' : ''); $('dv-' + k).textContent = v < 3 ? X.DIALS[k].lo : v > 7 ? X.DIALS[k].hi : ''; const b = $('db-' + k); for (let i = 0; i < 10; i++) b.children[i].className = i < v ? 'f' : ''; b.children[10].style.left = S.eff[k] * 10 + '%'; $(`d-${k}-up`).disabled = v >= 10 || j; $(`d-${k}-dn`).disabled = v <= 0 || j; }
}

function powPanel(P, force) {
  if (P.dataset.t !== 'pow' || force) { P.dataset.t = 'pow'; P.replaceChildren(el('p', { cls: 'tip' }, '選一個神蹟，再點星球上的位置。橘色箭頭指的是你的子民。神力會自己慢慢回來，完成任務也會拿到'), el('div', { cls: 'list' }, ...Object.keys(X.POWERS).map(k => el('button', { cls: 'row', id: 'p-' + k, on: () => arm(k) }, A.icon(k, 36), el('div', {}, X.POWERS[k].name, ' ', el('small', {}, `神力 ${X.POWERS[k].cost}`), el('small', { st: 'display:block' }, X.POWERS[k].desc)))))); }
  for (const k in X.POWERS) $('p-' + k).disabled = S.power < X.POWERS[k].cost;
}
function arm(k) { armed = k; shut(); armed = k; view = 'globe'; const I = Q.info(S); fly(I.c); top(); }
const meter = (v, c, mid) => { const m = el('div', { cls: 'meter' + (mid ? ' mid' : '') }), i = el('i'); if (mid) { i.style.left = (v < 0 ? 50 + v / 2 : 50) + '%'; i.style.width = Math.abs(v) / 2 + '%'; } else { i.style.left = 0; i.style.width = clamp(v, 0, 100) + '%'; } i.style.background = c; m.append(i); return m; };
const amount = p => p > 120 ? '到處都是' : p > 40 ? '很多' : p > 10 ? '不少' : p > 2 ? '稀少' : '快滅絕';

function spPanel() {
  if (sel && sel.k === 'sp') { const s = S.species.find(q => q.id === sel.id), g = s.g; let m = 0, c = 0, T = 0, sea = 0, tot = 0; for (let i = 0; i < N; i++) { const v = s.n[i]; if (!v) continue; tot += v; T += S.T[i] * v; if (S.sea[i]) sea += v; if (v > m) { m = v; c = i; } } T /= tot || 1; sea /= tot || 1; const why = [];
    why.push(sea > .7 ? '住在海裡' : sea > .25 ? '海裡陸上都住' : '住在陸地'); why.push(s.carn ? '吃別的動物' : '吃植物和藻類'); const d = T - g.topt; why.push(Math.abs(d) < 5 ? `現在的 ${T.toFixed(0)}°C 剛剛好` : d > 0 ? `喜歡 ${g.topt.toFixed(0)}°C，現在太熱` : `喜歡 ${g.topt.toFixed(0)}°C，現在太冷`); if (g.wing > .45) why.push('能飛過大海'); if (g.brain > .4 && !s.civ) why.push(g.brain > .66 ? '差一點就會說話了，還需要手或更團結' : '腦袋正在變大'); if (s.civ) why.push('已經建立文明');
    return [el('div', { cls: 'head' }, px(spr(s, 40, 0), 2.4), el('div', {}, el('h2', {}, s.name), el('small', {}, `第 ${s.gen} 代分支${s.pname ? '，祖先是「' + s.pname + '」' : '，最初的生命'}`), el('p', {}, amount(s.pop)))), el('p', {}, why.join('。') + '。'), el('div', { cls: 'stats' }, ...X.GK.map(k => el('p', {}, el('span', {}, TR[k]), el('small', {}, Math.round(g[k] * 100) + ''), meter(g[k] * 100, A_col(g.hue))))), el('div', { cls: 'seg' }, el('button', { 'data-k': 'find', cls: 'hot', on: () => fly(c) }, '找到牠'), el('button', { 'data-k': 'back', on: () => { sel = null; panel(true); } }, '回列表'))]; }
  if (!S.species.length) return [el('p', { cls: 'tip' }, '海裡還沒有生命。')]; const mx = Math.max(...S.species.map(s => s.pop));
  return [el('p', { cls: 'tip' }, `現在活著 ${S.species.length} 種，誕生過 ${S.stats.born} 種，滅絕 ${S.stats.extinct} 種`), el('div', { cls: 'list' }, ...S.species.slice().sort((a, b) => b.pop - a.pop).map(s => el('button', { cls: 'row', 'data-k': 's' + s.id, on: () => { sel = { k: 'sp', id: s.id }; panel(true); $('panel').scrollTop = 0; } }, px(spr(s, 40, 0), 1.3), el('div', {}, s.name + (s.id === S.mineId ? '（你的子民）' : ''), ' ', el('small', {}, amount(s.pop)), meter(s.pop / mx * 100, A_col(s.g.hue))))))];
}

const A_col = h => { const c = A.hsl(h, .62, .6); return `rgb(${c})`; };
const faithTx = f => f > 60 ? '狂熱信徒' : f > 25 ? '相信你' : f > -20 ? '半信半疑' : f > -45 ? '不信神' : '想殺了你', faithC = f => f > 25 ? '#f7cf4f' : f > -20 ? '#c3abc0' : '#ff6547';
const flag = n => { const c = document.createElement('canvas'); c.width = 13; c.height = 11; const g = c.getContext('2d'); g.fillStyle = '#0c0711'; g.fillRect(0, 0, 13, 11); g.fillStyle = n.color; g.fillRect(1, 1, 11, 9); g.drawImage(A.glyphs(n.lang, n.la.slice(0, 2), 1, '#fff8e6'), 4, 3); return px(c, 4); };

function civPanel() {
  if (sel && sel.k === 'na') { const n = X.nat(S, sel.id), sp = X.spOf(S, n), kin = S.nations.filter(m => m !== n && m.lang.fam === n.lang.fam), G = (k) => el('span', {}, A.glyphs(n.lang, n.lang.w[k].la, 3, '#f7cf4f'), el('small', {}, `${n.lang.w[k].hz}＝${k === '神' ? '你' : k}`)), w = S.wars.find(w => w.a.includes(n.id) || w.b.includes(n.id));
    return [el('div', { cls: 'head' }, flag(n), el('div', {}, el('h2', {}, n.name), el('small', {}, `${X.GOV[n.gov]}・${X.ERAS[X.eraOf(n)]}時代・${n.spn}`)), sp ? px(spr(sp, 40, 0), 1.6) : null), el('p', {}, `對你的態度：${faithTx(n.faith)}`), meter(n.faith, faithC(n.faith), true), el('div', { cls: 'stats' }, ...[['人口', X.fmtPop(n.pop)], ['土地', n.cells + ' 格'], ['糧食', n.hab > .45 ? '充足' : n.hab > .22 ? '夠吃' : '不夠'], ['打過', n.wars + ' 場仗']].map(([a, b]) => el('p', {}, a, el('span', {}, b)))), w ? el('p', { cls: 'war' }, `正在打「${w.name}」`) : null, n.tw ? el('button', { cls: 'hot', st: 'width:100%;margin-top:8px', 'data-k': 'tw', on: () => { shut(); Q.push(S, { k: 'tower', n: n.id }); nextEv = 0; } }, `弒神塔完成 ${Math.min(99, n.tower | 0)}%，處理它`) : null, n.why && n.why.length && n.faith < 0 ? el('p', { cls: 'tip' }, '不信任你的原因：' + n.why.join('；')) : null,  el('h3', { st: 'margin-top:10px' }, '他們的文字'), el('div', { cls: 'words' }, ...['神', '水', '火', '家', '戰', '死', '光'].map(G)), el('p', { cls: 'tip' }, (n.lang.shift ? `從母語分家時，${n.lang.shift} 變了音。` : '這是一支古老的語言。') + (kin.length ? `和${kin.map(m => m.name).join('、')}同一個語系。` : '')), el('div', { cls: 'seg' }, el('button', { cls: 'hot', 'data-k': 'find', on: () => fly(n.cap) }, '去首都'), el('button', { 'data-k': 'back', on: () => { sel = null; panel(true); } }, '回列表'))]; }
  if (!S.nations.length) return [el('p', { cls: 'tip' }, S.ms.civ ? '文明都消失了。等下一個聰明的物種出現吧。' : '還沒有誰會說話。先讓生物長出大腦，再長出手，或變得很團結。')];
  return [...S.wars.map(w => el('p', { cls: 'war' }, `${w.name}：${w.a.map(i => X.nat(S, i)?.name).filter(Boolean).join('、')} 對 ${w.b.map(i => X.nat(S, i)?.name).filter(Boolean).join('、')}，已死 ${X.fmtPop(w.cas)}人`)), el('p', { cls: 'tip' }, `打過 ${S.stats.wars} 場戰爭，其中 ${S.stats.world} 次世界大戰，${S.stats.nukes} 顆核彈`), el('div', { cls: 'list' }, ...S.nations.slice().sort((a, b) => b.pop - a.pop).map(n => el('button', { cls: 'row', 'data-k': 'n' + n.id, on: () => { sel = { k: 'na', id: n.id }; panel(true); $('panel').scrollTop = 0; } }, flag(n), el('div', {}, n.name + (n.id === S.favId ? '（你的國家）' : ''), ' ', el('small', {}, `${X.ERAS[X.eraOf(n)]}・${X.fmtPop(n.pop)}人・${faithTx(n.faith)}`), meter(n.faith, faithC(n.faith), true)))))];
}

let logAll = false;
function logPanel() { const L = S.log.filter(l => logAll || l.i > 1).slice(-90).reverse(); return [el('div', { cls: 'seg' }, el('button', { 'data-k': 'la', on: () => { logAll = !logAll; panel(true); } }, logAll ? '只看大事' : '看全部')), ...(L.length ? L.map(l => el('button', { cls: 'log' + (l.i > 2 ? ' big' : ''), on: () => { if (l.c >= 0) fly(l.c); } }, el('small', {}, X.fmtYear(S, l.y)), l.x)) : [el('p', { cls: 'tip' }, '歷史還是空白的。')])]; }
function fly(c) { const [la, lo] = V.ll(c); flyTo = { lo, tl: clamp(la * -1, -.8, .8) * -1 }; idle = 0; }



/* ================= 任務列與子民狀態 ================= */
let hudK = '';
function top() {
  const st = S.st, C = Q.CH[st.ch], w = $('who'); $('nm').textContent = S.name; $('yr').textContent = (S.nations.length ? '' : '第 ') + X.fmtYear(S, S.year); $('pwn').textContent = S.power | 0; $('pwb').style.width = S.power + '%';
  for (const [k, , , c] of TABS) { $('tab-' + k).hidden = st.ch < c || (k === 'hunt' && !st.body) || (k === 'body' && !S.hunt.runs); $('tab-' + k).classList.toggle('on', open && (tab === k || (k === 'world' && SUB.includes(tab)))); }
  { const h = S.hunt, cp = Hunt.CAP[Math.min(4, st.ch)], g = Q.mine(S).g; $('tab-body').classList.toggle('dot', Object.keys(h.un).some(k => Hunt.lv(g, k) < cp && Hunt.cost(Hunt.lv(g, k)) <= h.dna)); }
  for (const b of $('spd').children) b.classList.toggle('on', +b.dataset.s === speed);
  $('hud').hidden = !S.seeded || !!armed; $('aim').hidden = !armed; $('vw').hidden = !S.seeded || !!armed; $('vw').textContent = view === 'ground' ? '看整顆星球' : '看子民'; if (armed) $('aimt').textContent = `${X.POWERS[armed].name}：點星球上的位置。橘色箭頭是你的子民`;
  if (C) { const it = Q.items(S), k = it.findIndex(i => !i.ok), cur = it[k]; $('gc').textContent = `第 ${st.ch + 1} 章 ${C.n}：${C.goal}`; $('gx').textContent = cur ? cur.x : '本章完成'; $('gp').style.width = (cur ? cur.p * 100 : 100) + '%'; $('gn').textContent = `${it.filter(i => i.ok).length}/${it.length}`; $('gbar').hidden = false; } else { $('gc').textContent = '故事完成'; $('gx').textContent = '這顆星球是你的了，自由地玩吧'; $('gbar').hidden = true; $('gn').textContent = ''; }
  if (!S.seeded) return; $('vw').style.bottom = $('hud').offsetHeight + 16 + 'px'; const I = Q.info(S), m = Q.mine(S), F = Q.fav(S), hk2 = [m.id, m.name, F ? F.id : 0, X.GK.map(q => Math.round((m.g[q] || 0) * 12)).join('')].join(); if (hk2 !== hudK) { hudK = hk2; $('me').replaceChildren(px(spr(m, 40, 0), 1.45)); }
  $('mn').textContent = F ? F.name : m.name; $('ms').textContent = F ? `${X.ERAS[X.eraOf(F)]}時代・${X.fmtPop(F.pop)}人` : `你的子民・${amount(m.pop)}`; $('cv1').textContent = I.com; $('cb').style.width = I.com + '%'; $('cb').style.background = I.com > 60 ? '#58b368' : I.com > 35 ? '#f7cf4f' : '#ff6547'; $('cr').textContent = I.bad[0] ? I.bad[0].s : '很舒服';
  const civ = !!F; $('el').textContent = civ ? '科技' : '進化能量'; const e = civ ? (F.tech % 1) * 100 : st.evo; $('evv').textContent = civ ? X.ERAS[X.eraOf(F)] : st.evo >= 200 ? `可進化 ${Math.floor(st.evo / 100)} 次` : (Math.min(100, st.evo) | 0) + '%'; $('eb').style.width = Math.min(100, e) + '%';
  $('fr').hidden = !civ; if (civ) { $('fv').textContent = faithTx(F.faith); $('fb').style.width = clamp((F.faith + 100) / 2, 2, 100) + '%'; $('fb').style.background = faithC(F.faith); }
  const rd = Q.evoReady(S); $('go').hidden = !st.body; $('ev').hidden = !rd && !!st.body; $('ev').disabled = !rd; $('ev').classList.toggle('glow', rd);
}
$('spd').onclick = e => { const b = e.target.closest('button'); if (b) { speed = +b.dataset.s; top(); } };
$('vw').onclick = () => { view = view === 'ground' ? 'globe' : 'ground'; if (view === 'globe') fly(Q.info(S).c); dirtyTex = true; top(); };
$('unaim').onclick = () => { armed = null; castHook = null; view = 'ground'; top(); };
$('ev').onclick = () => evolve(); $('go').onclick = () => show('hunt'); $('me').onclick = () => { show('sp'); sel = { k: 'sp', id: S.mineId }; if (S.st.ch >= 1) panel(true); };
$('crow').onclick = () => { const I = Q.info(S); modal(banner('me'), el('h2', {}, `舒適度 ${I.com}`), el('p', {}, '子民住得越舒服，數量越多，進化也越快。'), I.bad.length ? I.bad.map(b => el('p', { cls: 'box' }, b.x + '。' + (b.k ? `建議把「${X.DIALS[b.k].name}」調${b.dir > 0 ? '高' : '低'}` : b.p ? '建議用神蹟「降雨」' : ''))) : el('p', { cls: 'box' }, '溫度、食物都剛好，沒有問題。'), el('div', { cls: 'acts' }, I.bad.some(b => b.k || b.p) ? el('button', { cls: 'hot', on: () => { close(); act('comfort'); } }, '帶我去調') : null, el('button', { on: close }, '關閉'))); };

/* ================= 視窗與插圖 ================= */
function modal(...k) { $('modal').replaceChildren(el('div', {}, ...k)); $('modal').hidden = false; $('guide').hidden = true; }
const close = () => { $('modal').hidden = true; nextEv = performance.now() + 9000; };
const BG = { cold: ['#5b86ac', '#cfe2ec'], hot: ['#c4502f', '#f7b24f'], rock: ['#2a1638', '#8a3f4a'], war: ['#4a1626', '#c4502f'], tower: ['#2a1022', '#7a2438'], pray: ['#1d2450', '#7a5a9a'], ship: ['#0f0a1c', '#2c2350'], me: ['#2f7f94', '#a8d8b4'], sp: ['#6a2436', '#d8785a'], fav: ['#3f7f9a', '#f2d9a0'] };
function banner(k, c) {
  const W = 200, H = 78, b = document.createElement('canvas'); b.width = W; b.height = H; const g = b.getContext('2d'), h = (i, j) => X.hash3(i, j, 3, 8), [p, q] = (BG[k] || BG.me).map(A.hex), P = (s, x, y, z) => g.drawImage(s, x | 0, y | 0, s.width * (z || 1), s.height * (z || 1)); g.imageSmoothingEnabled = false;
  for (let i = 0; i < 8; i++) { const v = p.map((a, n) => a + (q[n] - a) * i / 7 | 0); g.fillStyle = `rgb(${v})`; g.fillRect(0, i * 10, W, 10); for (let x = i % 2; x < W; x += 2) g.fillRect(x, i * 10 - 1, 1, 1); } const me = S.seeded ? spr(Q.mine(S), 64, 0) : null, F = Q.fav(S), ground = z => { g.fillStyle = z; g.fillRect(0, H - 9, W, 9); };
  if (k === 'cold') { ground('#eef4f6'); if (me) P(me, 68, 10); g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) g.fillRect(h(i, 1) * W | 0, h(i, 2) * H | 0, 2, 2); }
  else if (k === 'hot') { g.fillStyle = '#ffe58a'; g.beginPath(); g.arc(160, 22, 30, 0, 7); g.fill(); ground('#a8683c'); if (me) P(me, 50, 10); }
  else if (k === 'rock') { ground('#3a2030'); if (me) P(me, 14, 12); for (let i = 0; i < 26; i++) { g.fillStyle = i < 8 ? '#f7cf4f' : '#f0813a'; g.fillRect(134 + i * 2.6 | 0, 38 - i * 1.5 | 0, 10 - i * .3, 10 - i * .3); } g.fillStyle = '#4b3942'; g.beginPath(); g.arc(134, 44, 12, 0, 7); g.fill(); g.fillStyle = '#7a5a5e'; g.fillRect(128, 38, 5, 4); }
  else if (k === 'war') { ground('#2a1018'); const e = F ? X.eraOf(F) : 2; P(bld(e, true, F ? F.color : '#3f8fd6', 0), 14, H - 48, 2); P(bld(e, true, '#e8503a', 0), 146, H - 48, 2); for (let i = 0; i < 30; i++) { g.fillStyle = i % 3 ? '#f0813a' : '#f7cf4f'; g.fillRect(74 + h(i, 1) * 54 | 0, 20 + h(i, 2) * 46 | 0, 3, 3); } }
  else if (k === 'tower') { ground('#1a0a14'); P(A.tower(1), 66, 0, 4); g.fillStyle = '#ff6547'; for (let i = 0; i < 9; i++) g.fillRect(122 + i * 8, 18 - i * 2, 4, 2); }
  else if (k === 'pray') { g.fillStyle = '#fff6d0'; for (let i = 0; i < 30; i++) g.fillRect(h(i, 1) * W | 0, h(i, 2) * 40 | 0, 1, 1); g.globalAlpha = .3; for (let y = 0; y < 70; y++) g.fillRect(100 - y * .5, y, y, 1); g.globalAlpha = 1; ground('#241a3a'); if (me) P(me, 68, 8); if (c && c.words && F) { const L = A.glyphs(F.lang, c.words.map(w => F.lang.w[w].la).join(''), 1, '#f7cf4f'); P(L, 136, 18, 2); } }
  else if (k === 'ship') { g.fillStyle = '#fff6d0'; for (let i = 0; i < 60; i++) g.fillRect(h(i, 1) * W | 0, h(i, 2) * H | 0, 1, 1); P(ship(), 70, 18, 3); }
  else if (k === 'sp') { ground('#4a1a2a'); const s = S.species.find(z => z.id === c.sp); if (s) { g.save(); g.translate(196, 0); g.scale(-1, 1); P(spr(s, 72, 0), 0, 2); g.restore(); } if (me) P(me, 8, 12); }
  else if (k === 'fav') { ground('#6a9a4c'); S.nations.slice(0, 4).forEach((n, i) => P(bld(1, true, n.color, 0), 8 + i * 48, H - 50, 2)); }
  else { ground(S.st.ch < 2 ? '#c4a074' : '#5a9a50'); if (me) P(spr(Q.mine(S), 76, 0), 62, -2); else { const z = A.creature({ size: .04, leg: 0, fin: 0, eye: 0, hue: .95, pat: .4 }, 70, 0); P(z, 65, 4); } }
  b.className = 'ban'; return b;
}
const ship = () => bld1('ship', () => { const c = document.createElement('canvas'); c.width = 22; c.height = 13; const g = c.getContext('2d'), r = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); }; r(3, 4, 14, 6, '#0c0711'); r(4, 3, 11, 8, '#0c0711'); r(5, 4, 11, 6, '#fdf0d8'); r(16, 5, 4, 4, '#fdf0d8'); r(5, 8, 13, 2, '#c3abc0'); r(12, 5, 4, 2, '#63c5dd'); r(3, 2, 5, 3, '#ff6547'); r(3, 9, 5, 3, '#ff6547'); r(0, 5, 4, 4, '#f7cf4f'); return c; });

/* 事件卡 */
function evCard(c) { if (!c || !c.o.length) return; modal(banner(c.art, c), el('h2', {}, c.t), el('p', {}, c.what), el('p', { cls: 'box' }, el('small', {}, '為什麼'), c.why), c.el ? el('p', { cls: 'box' }, el('small', {}, c.art === 'fav' ? '接下來' : '會怎樣'), c.el) : null, el('div', { cls: 'acts' }, c.o.map((o, i) => { const b = el('button', { cls: 'opt' + (i ? '' : ' hot'), on: () => { if (!Q.pay(S, o.cost)) return; const r = o.f(); close(); say(r); Q.fresh(S); dirtyTex = true; Ground.hop(); eat(); top(); panel(true); save(); } }, el('span', {}, o.label + (o.cost ? `（神力 ${o.cost}）` : '')), o.sub ? el('small', {}, S.power < o.cost ? '神力不夠' : o.sub) : null); b.disabled = S.power < o.cost || !!o.off; return b; }))); }
/* 章節介紹 */
function road(ch) { return el('div', { cls: 'road' }, Q.CH.map((c, i) => el('span', { cls: i < ch ? 'ok' : i === ch ? 'now' : '' }, c.n.replace('期', '')))); }
const UNL = { 1: '6 個新獵場，等級上限提高到 6。新分頁「世界」：施放神蹟、看其他物種。', 2: '6 個新獵場，等級上限提高到 8。', 3: '6 個新獵場，等級上限提高到 10。「世界」裡可以看各國對你的態度。', 4: '太空獵場。新分頁「宇宙」：駕駛商船做生意。' };
function foe(ch) { const c = banner(ch === 4 ? 'rock' : 'sp', {}), g = c.getContext('2d'); const b = A.creature(Hunt.BOSS[ch].g, 78, 0), s = HuntUI.boss(ch, 78); g.save(); g.translate(198, -2); g.scale(-1, 1); g.globalAlpha = .5; g.drawImage(s, -3, 3); g.globalAlpha = 1; g.drawImage(b, 0, 0); g.restore(); return c; }
function chapter(ch, cb) { const C = Q.CH[ch]; modal(road(ch), foe(ch), el('h2', {}, `第 ${ch + 1} 章：${C.n}`), el('p', { cls: 'big' }, C.goal), el('p', { cls: 'box' }, el('small', {}, '為什麼'), C.why), el('div', { cls: 'box' }, el('small', {}, '這一章要做的事'), ...C.items.map((i, n) => el('p', {}, `${n + 1}. ${i.x}`))), UNL[ch] ? el('p', { cls: 'box new' }, el('small', {}, '解鎖'), UNL[ch]) : null, el('button', { cls: 'hot', on: () => { close(); nextEv = performance.now() + 4000; if (cb) cb(); top(); } }, '開始')); }
/* 任務清單 */
$('goal').onclick = () => { const C = Q.CH[S.st.ch]; if (!C) return; const it = Q.items(S), cur = it.find(i => !i.ok); modal(road(S.st.ch), el('h2', {}, C.goal), el('p', {}, C.why), ...it.map(i => el('div', { cls: 'task' + (i.ok ? ' ok' : i === cur ? ' now' : '') }, el('b', {}, i.ok ? '完成' : Math.floor(i.p * 100) + '%'), el('div', {}, i.x, i.ok ? null : el('small', {}, i.how)))), el('div', { cls: 'acts' }, cur ? el('button', { cls: 'hot', on: () => { close(); act(cur.act); } }, '帶我去做') : null, el('button', { on: close }, '關閉'))); };
/* 進化 */
function evolve(cb) { if (!Q.evoReady(S)) return; const o = Q.options(S), m = Q.mine(S), done = k => { const r = Q.choose(S, k); hudK = ''; const now = Q.mine(S); modal(banner('me'), el('h2', {}, r.name), el('p', { cls: 'big' }, r.tx + '。'), el('p', { cls: 'box' }, k === 'dna' ? '到「身體」花掉它們吧。' : typeof k === 'string' ? `${Q.PART[k]} +2 級。${Hunt.PARTFX[k]}` : '身體定型後，以後長出的部位都會配合這個樣子。'), el('button', { cls: 'hot', on: () => { close(); view = 'ground'; Ground.hop(); top(); panel(true); save(); if (cb) cb(); } }, '看看牠們')); };
  if (o.body) return modal(el('h2', {}, '細胞要抱成什麼形狀？'), el('p', {}, '這是牠們的第一個身體，之後不能換。'), ...Q.PLANS.map(([n, d], i) => el('button', { cls: 'row', id: i ? '' : 'pick0', on: () => done(i) }, px(A.creature(Object.assign({}, m.g, { plan: i, size: .3, fin: .25, eye: .4 }), 40, 0), 1.5), el('div', {}, n, el('small', { st: 'display:block' }, d)))));
  modal(el('h2', {}, '讓環境怎麼變？'), el('p', {}, '你改變環境，適合的活下來，牠們就會長成那個樣子。'), ...o.k.map((k, i) => { if (k === 'dna') return el('button', { cls: 'row', id: i ? '' : 'pick0', on: () => done(k) }, px(A.icon('power', 24), 1.6), el('div', {}, '基因大爆發', el('small', { st: 'display:block' }, '得到 120 基因'))); const P = Q.PRESS[k]; return el('button', { cls: 'row', id: i ? '' : 'pick0', on: () => done(k) }, px(A.creature(Q.mutated(m.g, k), 40, 0), 1.6), el('div', {}, P.env, o.need.includes(k) ? el('em', {}, '任務需要') : null, el('small', { st: 'display:block' }, `${P.why}，所以${Q.GET(k)}。${Q.PART[k]}免費 +2 級（${Hunt.PARTFX[k]}）`))); }), el('button', { on: close }, '等一下再選')); }

/* ================= 手指教學：先說原因，再點 ================= */
const HAND = ['....kk.......', '...kwwk......', '...kwwk......', '...kwwk......', '...kwwkkk....', '...kwwkwwkk..', '...kwwkwwkwk.', '.kkkwwwwwkwwk', 'kwwkwwwwwwwwk', 'kwwwwwwwwwwwk', '.kwwwwwwwwwwk', '..kwwwwwwwwk.', '..kwwwwwwwwk.', '...kwwwwwwk..', '...kkkkkkkk..'];
{ const g = $('hand').getContext('2d'); HAND.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') { g.fillStyle = c === 'k' ? '#0c0711' : '#fff8e6'; g.fillRect(x, y, 1, 1); } })); }
let gq = [], castHook = null;
const hold = () => busy || HuntUI.on || isOpen() || (gq.length > 0 && S.seeded && !gq[0].run) || !!armed;
function guide(steps) { if (HuntUI.on) return; gq = steps.slice(); if (gq.length && gq[0].start) gq[0].start(); guideTick(); }
const step = () => { gq.shift(); if (gq[0] && gq[0].start) gq[0].start(); };
const box = e => { const b = e.getBoundingClientRect(); return b.width ? { x: b.left - 4, y: b.top - 4, w: b.width + 8, h: b.height + 8 } : null; };
const T = (id, say, why, done, o) => Object.assign({ t: () => box($(id)), say, why, done, id }, o || {});
const read = (id, say, why, o) => T(id, say, why, () => false, Object.assign({ read: 1 }, o || {}));
const P = (cell, say, why, done, o) => Object.assign({ t: () => { const c = cell(); if (c == null || c < 0) return null; const [la, lo] = V.ll(c), q = V.proj(la, lo); if (q.z < .6) { fly(c); return { wait: 1 }; } const b = $('stage').getBoundingClientRect(); return { x: b.left + q.x * PXS - 30, y: b.top + q.y * PXS - 30, w: 60, h: 60 }; }, say, why, done }, o || {});
const openTab = (k, why) => T('tab-' + k, `點「${TABS.find(t => t[0] === k)[1]}」`, why, () => open && tab === k);
const shutStep = why => T('shut', '關掉面板', why, () => !open);
$('ok').onclick = () => { step(); guideTick(); };
function guideTick() {
  while (gq.length && gq[0].done()) step(); const G = $('guide'); if (!gq.length || isOpen()) { G.hidden = true; return; } const s = gq[0], r = s.t(); if (!r) { gq = []; G.hidden = true; return; } if (r.wait) { G.hidden = true; return; }
  if (s.id) { const e = $(s.id), p = $('panel'); if (p.contains(e)) { const pr = p.getBoundingClientRect(); if (r.y < pr.top || r.y + r.h > pr.bottom) { e.scrollIntoView({ block: 'center' }); return; } } }
  G.hidden = false; const W = innerWidth, H = innerHeight, D = G.querySelectorAll('.d'), z = (e, x, y, w, h) => e.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`;
  z(D[0], 0, 0, W, r.y); z(D[1], 0, r.y + r.h, W, H - r.y - r.h); z(D[2], 0, r.y, r.x, r.h); z(D[3], r.x + r.w, r.y, W - r.x - r.w, r.h); z($('ring'), r.x, r.y, r.w, r.h); $('ring').style.pointerEvents = s.read || s.wait ? 'auto' : 'none';
  const h = $('hand'); h.hidden = !!(s.read || s.wait); h.style.left = clamp(r.x + r.w / 2 - 14, 0, W - 54) + 'px'; h.style.top = Math.min(H - 58, r.y + r.h / 2 + 2) + 'px'; $('ok').hidden = !s.read;
  const f = v => typeof v === 'function' ? v() : v || ''; for (const [i, v] of [['st', f(s.say)], ['sw', f(s.why)]]) if ($(i).textContent !== v) $(i).textContent = v; const b = $('say'), bw = b.offsetWidth, bh = b.offsetHeight; b.style.left = clamp(r.x + r.w / 2 - bw / 2, 12, Math.max(12, W - bw - 12)) + 'px'; b.style.top = (r.y - bh - 14 > 6 ? r.y - bh - 14 : Math.min(H - bh - 6, r.y + r.h + (s.read ? 14 : 66))) + 'px';
}
$('skip').onclick = () => { gq = []; $('guide').hidden = true; castHook = null; meta.tut.off = 1; say('好。隨時點上面的任務，就能看說明'); };
const need = (k, v, why) => { v = clamp(v, 0, 10); const up = v > S.dials[k]; return [openTab('env', why), T(`d-${k}-${up ? 'up' : 'dn'}`, () => `把${X.DIALS[k].name}調到 ${v}，現在是 ${S.dials[k]}`, DW[k] + '。', () => up ? S.dials[k] >= v : S.dials[k] <= v), shutStep('溫度和環境會慢慢變化，看看牠們的反應。')]; };
const castAt = (k, cell, why) => { S.power = Math.max(S.power, X.POWERS[k].cost); let done = false; return [openTab('pow', why), T('p-' + k, `選「${X.POWERS[k].name}」`, X.POWERS[k].desc, () => armed === k || done), P(cell, '點這裡施放', '橘色箭頭是你的子民。', () => done, { start: () => { castHook = q => { if (q === k) { done = true; castHook = null; } }; } })]; };
const quick = why => [T(speed >= 2 ? 's5' : 's2', '把時間調快', why, (s => () => speed > s || speed === 5)(speed))];
function act(a) {
  const I = Q.info(S), b = I.bad.find(b => b.k || b.p); if (open) shut();
  if (a === 'comfort') { if (!b) return speed === 5 ? say('現在很舒服，等牠們自己長大就好') : guide(quick('牠們現在很舒服，不需要調整，等數量和能量自己增加。')); if (b.p) { S.power = Math.max(S.power, 10); X.cast(S, 'rain', I.c); return say('你讓天空下了一場雨，植物會慢慢長回來'); } if (S.jam && S.jam.d === b.k) return say('這個旋鈕被打壞了，等它修好', 1); return guide(need(b.k, b.k === 'sun' ? S.dials.sun + b.dir * Math.max(1, Math.round(Math.abs(I.d) / 6)) : S.dials[b.k] + b.dir * 2, b.x + '。')); }
  if (a === 'hunt') { const c = Math.min(4, S.st.ch); let i = 0; while (i < 5 && Hunt.stars(S, c, i)) i++; HuntUI.setMap(c); return guide([T('tab-hunt', '點「獵場」', '親自去打獵，才會變強。', () => open && tab === 'hunt'), T('st-' + i, () => '挑戰這一關', '右邊的數字是建議戰力，綠色代表打得過。', () => HuntUI.on)]); } if (a === 'body') { if (!S.hunt.runs) return act('hunt'); return show('body'); }
  if (a === 'speed') return speed === 5 ? say('時間已經最快了，再等一下') : guide(quick('這件事會自己發生，等時間過去就好。'));
  if (a === 'evolve') return Q.evoReady(S) ? guide([T('ev', '點「進化」', '能量滿了，可以讓牠們改變。', () => isOpen())]) : I.com < 55 && b ? act('comfort') : guide([read('erow', `能量還差 ${100 - S.st.evo | 0}%`, `滿了才能進化。舒適度越高漲越快，現在是 ${I.com}。`), ...(speed < 5 ? quick('讓時間跑快一點，能量就會快點滿。') : [])]);
  if (a === 'oxy') return guide(need('oxy', 6, '植物需要空氣。氧氣太少，陸地永遠是石頭。')); if (a === 'fav') { Q.push(S, { k: 'fav' }); nextEv = 0; return; } if (a === 'wait') return say('他們需要幫忙時會跳出對話框，先把時間調快'); if (a === 'space') return show('space');
}
let sc = -1; const bestSea = () => { let b = -1, c = 0; for (let i = 0; i < N; i++) if (S.sea[i] && Math.abs(X.LAT[i]) < .6 && S.F[i] > b) { b = S.F[i]; c = i; } return c; }, seaCell = () => { if (sc < 0 || !S.sea[sc]) sc = bestSea(); return sc; };
/* 開場：每一步都說明為什麼 */
function opening() {
  view = 'globe'; guide([P(seaCell, '點這片海', '這裡是淺海，陽光照得到，最適合生命開始。', () => S.seeded)]);
}
function lesson1() { view = 'ground'; top(); const I = Q.info(S), v = S.dials.sun + Math.max(2, Math.round(Math.abs(I.d) / 5.8)); S.dials.sun; guide([
  read('hud', '這就是你的子民', '整個遊戲就是照顧牠們。牠們的後代會長大、上岸、蓋城市，最後飛上宇宙。'),
  read('crow', () => `舒適度只有 ${Q.info(S).com}`, () => (Q.info(S).bad[0] || { x: '海水太冷了' }).x + '。不舒服就長不多，也進化得慢。'),
  ...need('sun', Math.min(5, Math.max(4, v)), '你不能命令牠們，但可以改變環境。先讓海水變暖。'),
  T('crow', '看，舒適度正在上升', () => `現在是 ${Q.info(S).com}。海水要一點時間才會變暖。`, () => Q.info(S).com > 60, { read: 0, run: 1, wait: 1 }),
  read('erow', '這是進化能量', '滿了就能進化一次。牠們越舒服，漲得越快。第一次我先幫你裝滿。', { start: () => { S.st.evo = Math.max(S.st.evo, 100); top(); } }),
  T('ev', '點「進化」', '替牠們選第一個身體。', () => isOpen() || S.st.picks > 0)
]); }
/* 第二段：選好身體之後。中途離開也會重新出現 */
function lesson2() { view = 'ground'; if (open) shut(); top(); guide([
  read('goal', '不知道要做什麼，就看這裡', '這裡寫著這一章的目的和下一步，點它就會帶你去做。'),
  T('tab-hunt', '現在，親自去打獵', '光等著不會變強。你可以附身在牠們身上，去吃、去咬、去報仇。', () => open && tab === 'hunt'),
  read('st-5', '這就是仇人：巨噬王', '牠在最後一關等你。現在的你打不贏，先從第 1 關開始變強。'),
  T('st-0', '從第一關開始', '右邊是建議戰力，綠色就是打得過。', () => HuntUI.on)
]); }

/* ================= 宇宙 ================= */
let spSel = 0, flying = false; const G = Space.GOODS, GK = Space.GKEYS;
function globeIcon(p, s) { return bld1('pl' + S.seed + p.name + s, () => { const c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), r = s / 2 - 1; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = (x - r) / r, v = (y - r) / r, q = u * u + v * v; if (q > 1.02) continue; const n = X.sphereNoise(v, u * 1.4 + p.hue * 9, 2, 3, p.hue * 9999 | 0), l = u * -.5 + v * -.5 + Math.sqrt(Math.max(0, 1 - q)) * .7; g.fillStyle = q > .88 ? '#0c0711' : `rgb(${A.hsl(p.hue + (n > .5 ? .4 : 0), .5, clamp(.3 + l * .32, .16, .72))})`; g.fillRect(x, y, 1, 1); } return c; }); }
function spacePanel(P) {
  const sp = S.st.sp; P.dataset.t = 'space'; if (!sp) { P.replaceChildren(el('p', {}, '還沒有太空船。')); return; } const at = sp.pl[sp.at], p = sp.pl[spSel], here = spSel === sp.at, ld = Space.load(S), tip = Space.tip(S), re = () => { top(); spacePanel(P); save(); };
  const map = el('div', { cls: 'map' }, ...sp.pl.map((q, i) => el('button', { cls: 'pl' + (i === spSel ? ' on' : ''), id: 'pl-' + i, st: `left:${q.x * 100}%;top:${q.y * 100}%`, on: () => { spSel = i; spacePanel(P); } }, px(globeIcon(q, 22), 2), el('span', {}, (q.ally && i ? '盟・' : '') + q.name))), el('div', { id: 'ship', st: `left:${at.x * 100}%;top:${at.y * 100}%` }, px(ship(), 1.6)));
  const tt = !tip ? '' : tip.kind === 'buy' ? `在這裡買「${G[tip.k].n}」，載到${sp.pl[tip.i].name}賣，每箱大約賺 ${tip.each} 元。` : tip.kind === 'sell' ? tip.i === sp.at ? `就在這裡賣掉「${G[tip.k].n}」，每箱賺 ${tip.each} 元。` : `把「${G[tip.k].n}」載到${sp.pl[tip.i].name}賣，每箱大約賺 ${tip.each} 元。` : `這裡沒有划算的貨，先飛去${sp.pl[tip.i].name}進貨。`;
  const job = sp.job, jok = sp.at === job.i && (sp.cargo[job.k] || 0) >= job.n, allies = sp.pl.filter(q => q.ally).length;
  const goods = GK.map(k => { const have = sp.cargo[k] || 0, b = Space.price(S, spSel, k), s = Space.sellP(S, spSel, k), lo = p.mul[k] < .7, hi = p.mul[k] > 1.25; return el('div', { cls: 'good' }, el('i', { st: `background:${G[k].c}` }), el('div', {}, G[k].n, ' ', lo ? el('em', { cls: 'lo' }, '便宜') : hi ? el('em', {}, '高價收') : null, el('small', { st: 'display:block' }, here ? `買 ${b}・賣 ${s}${have ? `・有 ${have} 箱` : ''}` : `收 ${s} 元${have ? `・你有 ${have} 箱` : ''}`)), here ? el('button', { id: 'buy-' + k, on: () => { const n = Space.buy(S, k, 99); n ? say(`買了 ${n} 箱${G[k].n}`) : say(ld >= sp.cap ? '貨艙滿了' : '錢不夠', 1); re(); } }, '買滿') : null, here ? (() => { const x = el('button', { id: 'sell-' + k, on: () => { const r = Space.sell(S, k, 99); if (r) say(`賣掉 ${r.n} 箱，收到 ${r.got} 元（${r.gain >= 0 ? '賺' : '虧'} ${Math.abs(r.gain)}）${r.md ? `，友好度 +${r.md}` : ''}`, r.gain < 0); re(); } }, '賣光'); x.disabled = !have; return x; })() : null); });
  P.replaceChildren(...[el('div', { cls: 'cash' }, el('span', {}, el('small', {}, '錢'), ` ${sp.money}`), el('span', {}, el('small', {}, '貨艙'), ` ${ld}/${sp.cap}`), el('span', {}, el('small', {}, '盟友'), ` ${allies}/3`), el('span', {}, el('small', {}, '第'), ` ${sp.day} `, el('small', {}, '天'))), map, tt ? el('p', { cls: 'box' }, el('small', {}, '商人的建議'), tt) : null,
    el('div', { cls: 'head' }, px(A.creature(p.g, 40, 0, 6), 1.8), el('div', {}, el('h3', {}, p.name + (here ? '（你在這裡）' : '')), spSel ? el('small', {}, `居民${p.taste}・友好度 ${p.mood | 0}${p.ally ? '・盟友' : ''}`) : el('small', {}, '你的母星'), spSel ? meter(p.mood, '#f08fc0') : null)),
    !here ? el('button', { cls: 'hot', id: 'flygo', st: 'width:100%;margin-bottom:10px', on: () => fly2(spSel) }, `飛過去（${Space.dist(S, sp.at, spSel)} 天）`) : null,
    here && spSel && p.mood >= 70 && !p.ally ? el('button', { cls: 'hot', id: 'ally', st: 'width:100%;margin-bottom:10px', on: () => { p.ally = 1; say(`${p.name}和你結盟了！每天分紅 18 元，收購價也更高`); re(); } }, '結盟') : spSel && !p.ally ? el('p', { cls: 'tip' }, `友好度到 70 就能結盟。賣他們「高價收」的貨、完成委託都會增加。`) : null, here && spSel && p.mood < 70 && !p.ally ? (() => { const b = el('button', { st: 'width:100%;margin-bottom:10px', on: () => { sp.money -= 200; p.mood = Math.min(100, p.mood + 9); say(`${p.name}收下禮物，友好度 +9`); re(); } }, '送禮 200 元（友好度 +9）'); b.disabled = sp.money < 200; return b; })() : null, ...goods,
    el('div', { cls: 'box' }, el('small', {}, '委託'), `${sp.pl[job.i].name}想要 ${job.n} 箱「${G[job.k].n}」。報酬 ${job.pay + Math.round(job.n * G[job.k].b * 1.2)} 元，友好度 +24`, jok ? el('button', { cls: 'hot', st: 'width:100%;margin-top:8px', on: () => { const v = Space.job(S); if (v) say(`委託完成，收到 ${v} 元`); re(); } }, '交貨') : null),
    el('div', { cls: 'seg' }, ...Object.entries(Space.UP).filter(([k]) => k === 'cap1' ? sp.cap < 14 : k === 'cap2' ? sp.cap === 14 : !sp.shield).map(([k, u]) => { const b = el('button', { cls: 'opt', on: () => { Space.up(S, k); say(`裝上${u.x}：${u.d}`); re(); } }, el('span', {}, `${u.x} ${u.c} 元`), el('small', {}, u.d)); b.disabled = sp.money < u.c; return b; })),
    sp.gate ? null : (() => { const b = el('button', { cls: 'opt hot', st: 'width:100%', on: () => { sp.money -= 6000; sp.gate = 1; re(); } }, el('span', {}, '打開星門 6000 元'), el('small', {}, allies < 3 ? `還要 ${3 - allies} 個盟友` : '通往銀河中心')); b.disabled = sp.money < 6000 || allies < 3; return b; })()].filter(Boolean));
}
async function fly2(i) { if (flying) return; flying = true; const s = $('ship'), q = S.st.sp.pl[i]; $('flygo').disabled = true; if (!calm && s) { s.style.transition = 'left 1s steps(14),top 1s steps(14)'; s.style.left = q.x * 100 + '%'; s.style.top = q.y * 100 + '%'; await new Promise(r => setTimeout(r, 1050)); } const o = Space.go(S, i); flying = false; if (o.inc) say(`過了 ${o.d} 天，盟友分紅 ${o.inc} 元`); top(); if (open && tab === 'space') spacePanel($('panel')); if (o.ev) evCard(Space.ev(S, o.ev)); save(); }
function spaceLesson() { show('space'); const sp = S.st.sp; spSel = 0; spacePanel($('panel')); const t = Space.tip(S); if (!t || t.kind !== 'buy') return; const k = t.k, i = t.i; let bought = false; guide([
  read('ship', '這是你的商船', '每顆星球缺的東西不一樣。在便宜的地方買，到貴的地方賣，中間的差價就是你賺的。'),
  T('buy-' + k, `先買滿「${G[k].n}」`, `這裡一箱只要 ${Space.price(S, 0, k)} 元。`, () => (sp.cargo[k] || 0) > 0),
  T('pl-' + i, `點「${sp.pl[i].name}」`, `那裡一箱收 ${Space.sellP(S, i, k)} 元。`, () => spSel === i),
  T('flygo', '飛過去', '飛行會花幾天，價格每天都會變一點。', () => sp.at === i || flying, {}),
  T('ship', '', '', () => sp.at === i && !flying && !isOpen(), { t: () => ({ wait: 1 }) }),
  T('sell-' + k, `賣掉「${G[k].n}」`, '這就是你的第一筆生意。賣他們想要的東西，友好度也會上升。', () => !(sp.cargo[k] > 0)),
  read('goal', '接下來', '繼續賺錢，跟 3 顆星球結盟，然後打開通往銀河中心的星門。不知道買什麼就看「商人的建議」。')
]); }
function ending() { const HH = S.hunt; const st = S.stats, sp = S.st.sp; modal(road(5), banner('ship'), el('h2', {}, '你們到了銀河中心'), el('p', { cls: 'big' }, `從一顆被吞來吞去的細胞，到打倒吞星者的英雄。${Q.mine(S).name}的後代站在銀河中心，整片星空都記得他們的名字。`), el('div', { cls: 'nums' }, ...[[S.st.picks, '次進化'], [st.prayers, '次回應祈禱'], [sp.trips, '次遠航'], [HH.runs, '次出獵'], [Object.values(HH.clear).reduce((a, b) => a + b, 0) + '/90', '顆星星'], [Object.keys(HH.relic).length + '/20', '件寶物']].map(([a, b]) => el('div', {}, el('b', {}, String(a)), el('small', {}, b)))), el('div', { cls: 'acts' }, el('button', { cls: 'hot', on: () => leave(best()) }, '帶著一項特徵，去新星球重新開始'), el('button', { on: close }, '留下來：拿滿星星、蒐集寶物、挑戰無盡模式'))); }
const best = () => { const g = Q.mine(S).g; let b = 'fin', v = 0; for (const k of ['leg', 'wing', 'fin', 'eye', 'fur', 'shell', 'horn', 'hand']) if (g[k] > v) { v = g[k]; b = k; } return { gene: b, hue: g.hue }; };

/* ================= 觸控 ================= */
let dn = null;
cv.onpointerdown = e => { dn = { x: e.clientX, y: e.clientY, lo: V.lon, ti: V.tilt, m: 0 }; cv.setPointerCapture(e.pointerId); flyTo = null; };
cv.onpointermove = e => { if (!dn || (view === 'ground' && S.seeded)) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; if (Math.hypot(dx, dy) > 9) dn.m = 1; if (dn.m) { V.lon = dn.lo - dx / (V.R * PXS); V.tilt = clamp(dn.ti - dy / (V.R * PXS), -1, 1); idle = 0; } };
cv.onpointercancel = () => dn = null;
cv.onpointerup = e => { const d = dn; dn = null; if (!d || d.m) return; if (open) return shut(); const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / PXS, y = (e.clientY - b.top) / PXS; idle = 0;
  if (view === 'ground' && S.seeded) { const h = Ground.hits.slice().reverse().find(h => Math.hypot(h.x - x, h.y - y) < h.r); if (h) { if (h.me) h.a.hop = 16; else if (S.st.ch >= 1) { show('sp'); sel = { k: 'sp', id: h.id }; panel(true); } } return; }
  const c = V.pick(x, y); if (!S.seeded) { if (c >= 0) { if (S.sea[c]) { X.seedLife(S, c); S.mineId = S.species[0].id; Q.fresh(S); dirtyTex = true; cast(); eat(); save(); setTimeout(() => { view = 'ground'; top(); }, 700); top(); } else say('這裡是陸地。生命要從海裡開始'); } return; }
  if (armed) { if (c < 0) return; const k = armed; if (X.cast(S, k, c)) { dirtyTex = true; armed = null; Q.fresh(S); if (castHook) castHook(k); cast(); setTimeout(() => { if (!armed) { view = 'ground'; top(); } }, 1700); } else { say('神力不夠，等它慢慢回來', 1); armed = null; } top(); return; }
  let bd = 14, hit = null; for (const a of actors) if (a.sf === frame || a.sf === frame - 1) { const q = Math.hypot(a.sx - x, a.sy - y); if (q < bd) { bd = q; hit = { k: 'sp', id: a.sp.id }; } } for (const z of S.cities) { const [la, lo] = V.ll(z.c), p = V.proj(la, lo); if (p.z < .1) continue; const q = Math.hypot(p.x - x, p.y - 6 - y) - 2; if (q < bd) { bd = q; hit = { k: 'na', id: z.n }; } }
  if (hit && S.st.ch >= (hit.k === 'sp' ? 1 : 3)) { show(hit.k === 'sp' ? 'sp' : 'civ'); sel = hit; panel(true); } };
addEventListener('keydown', e => { if (e.target.closest('button') && e.key === ' ') return; if (e.key === ' ') { speed = speed ? 0 : 1; top(); } if (e.key === 'Escape' && open) shut(); if (e.key === 'ArrowLeft') V.lon -= .2; if (e.key === 'ArrowRight') V.lon += .2; });

/* ================= 星球選單、離線、存檔 ================= */
$('who').onclick = () => { const cx = meta.codex; modal(el('h2', {}, S.name), road(S.st.ch), el('div', { cls: 'nums' }, ...[[S.stats.born, '種生物誕生'], [S.stats.wars, '場戰爭'], [S.stats.prayers, '次回應祈禱']].map(([a, b]) => el('div', {}, el('b', {}, String(a)), el('small', {}, b)))), cx.length ? el('div', {}, el('h3', {}, '走過的星球'), ...cx.slice(-6).reverse().map(c => el('p', {}, el('small', {}, `${c.n}：${c.t}`)))) : null, el('div', { cls: 'acts' }, el('button', { cls: 'hot', on: close }, '回到星球'), S.st.ch < 5 ? el('button', { on: () => chapter(S.st.ch) }, '這一章在做什麼？') : el('button', { on: () => leave(best()) }, '帶一項特徵去新星球'), el('button', { on: () => modal(el('h2', {}, '重新開始？'), el('p', {}, `${S.name}會收進紀錄，不能再回來。`), el('div', { cls: 'acts' }, el('button', { cls: 'hot', on: close }, '留下來'), el('button', { on: () => { meta.tut = {}; leave(null); } }, '從一個細胞重新開始'))) }, '從頭開始'))); };
function leave(L) { meta.codex.push({ n: S.name, t: `${S.st.ch > 4 ? '到達銀河中心' : '停在' + Q.CH[S.st.ch].n}，${S.stats.born} 個物種，${S.stats.world} 次世界大戰` }); if (meta.codex.length > 30) meta.codex.shift(); close(); start(Q.init(X.create((Math.random() * 2 ** 32) >>> 0, L ? { legacy: { gene: L.gene, hue: L.hue } } : {}))); save(); }
async function away(ms) {
  const n = Math.min(17280, Math.floor(ms / 5000)); if (!S.seeded || n < 24 || busy) return; busy = true; gq = []; $('guide').hidden = true; if (open) shut();
  const st = S.st, a = { y: S.year, st: Object.assign({}, S.stats), t: S.t, fall: S.fallen, evo: st.evo, nx: st.next, tech: Q.fav(S) ? X.eraOf(Q.fav(S)) : 0 }, bar = el('i'), hr = ms / 36e5; st.next = 1e12; modal(el('h2', {}, '你不在的時候，星球沒有停'), el('p', { id: 'ay' }, '正在補上這段歷史'), el('div', { id: 'prog' }, bar));
  for (let i = 0; i < n;) { const t0 = performance.now(); while (i < n && performance.now() - t0 < 24) { X.tick(S); Q.tick(S); i++; } S.fx.length = 0; bar.style.width = i / n * 100 + '%'; $('ay').textContent = X.fmtYear(S, S.year); await new Promise(r => setTimeout(r)); }
  const gain = st.body ? Math.round(Hunt.idle(S) * Math.min(ms / 6e4, 720)) : 0; S.hunt.dna += gain; st.next = S.t + 300; st.q = st.q.filter(e => ['fav', 'fallen', 'lost', 'tower'].includes(e.k)).slice(-1); S.fx.length = 0; actors = []; cast(); dirtyTex = true; Q.fresh(S); const d = k => S.stats[k] - a.st[k], ev = S.log.filter(l => l.t > a.t && l.i > 1), big = ev.filter(l => l.i > 2).slice(-5), list = big.length > 2 ? big : ev.slice(-5), F = Q.fav(S);
  const nums = S.nations.length ? [[d('world'), '次世界大戰'], [d('wars') - d('world'), '場小戰爭'], [S.fallen - a.fall, '個國家滅亡']] : [[Math.floor(st.evo / 100), '次進化等你選'], [d('born'), '個新物種'], [d('extinct'), '個滅絕']], C = Q.CH[st.ch], cur = C && Q.items(S).find(i => !i.ok);
  modal(banner('me'), el('h2', {}, `你離開了 ${hr >= 1 ? Math.round(hr) + ' 小時' : Math.round(ms / 6e4) + ' 分鐘'}`), gain ? el('div', { cls: 'box dna' }, el('small', {}, '子民幫你收集的基因'), el('b', {}, `+${gain}`), el('span', {}, '到「身體」升級吧')) : null, el('div', { cls: 'nums' }, ...nums.map(([x, y]) => el('div', {}, el('b', {}, String(x)), el('small', {}, y)))), el('p', { cls: 'box' }, el('small', {}, '你的子民'), F ? `${F.name}現在是${X.ERAS[X.eraOf(F)]}時代，${faithTx(F.faith)}。` : `${Q.mine(S).name}，${amount(Q.mine(S).pop)}，舒適度 ${Q.info(S).com}。`), el('div', {}, ...list.map(l => el('p', { cls: 'log' + (l.i > 2 ? ' big' : '') }, el('small', {}, X.fmtYear(S, l.y)), l.x))), el('p', { cls: 'box' }, el('small', {}, '下一步'), cur ? cur.x : '這一章完成了'), el('button', { cls: 'hot', st: 'position:sticky;bottom:0', on: () => { close(); nextEv = performance.now() + 2500; top(); } }, '回去看看')); busy = false; save(); top();
}
let dbBusy = false, dbT = 0; const pack = () => ({ at: Date.now(), meta, s: X.save(S) });
function save(cloud) { if (!S || !ready || busy) return; const p = pack(); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {} if (dbDoc && !dbBusy && (cloud || Date.now() - dbT > 60000)) { dbBusy = true; dbT = Date.now(); Promise.resolve(dbDoc.set(p)).catch(() => {}).finally(() => dbBusy = false); } }
function start(s) { S = s; Hunt.init(S); actors = []; fx = []; toasts = []; sel = null; armed = null; sc = -1; castHook = null; gq = []; hudK = ''; seenSz = ''; dirtyTex = true; speed = 1; spSel = 0; open = false; $('app').className = ''; $('sheet').hidden = true; V.tilt = .15; V.lt = null; cast(); view = S.seeded ? 'ground' : 'globe'; if (!S.seeded) { const [, lo] = V.ll(seaCell()); V.lon = lo; } top(); resize(); if (!S.seeded) chapter(0, opening); }
function restore(p) { meta = Object.assign({ tut: {}, codex: [] }, p.meta); const s = X.load(p.s), was = !s.st || !s.hunt; if (!s.st) { Q.adopt(s); meta.tut = {}; } else if (!s.hunt) { const h = Hunt.init(s); h.dna = 80 + s.st.ch * 260; for (let c = 0; c < Math.min(5, s.st.ch); c++) for (const u of Hunt.UNLOCK[c]) if (u) h.un[u] = 1; if (s.st.picks) s.st.body = 1; s.st.offer = null; s.st.q = []; meta.tut = {}; } start(s); if (was && s.seeded) modal(road(s.st.ch), banner('me'), el('h2', {}, '遊戲大改版'), el('p', {}, '現在你可以親自操作子民去打獵：吃、咬、衝刺、升級、合體，一路打倒五個霸主。從頭玩才會看到完整的教學和故事。'), el('div', { cls: 'acts' }, el('button', { cls: 'hot', on: () => { meta.tut = {}; leave(null); } }, '從頭開始（建議）'), el('button', { on: () => chapter(S.st.ch) }, `用${s.name}接著玩`))); else away(Date.now() - p.at); }
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); save(true); } else if (hid) { const d = Date.now() - hid; hid = 0; last = 0; away(d); } });
addEventListener('pagehide', () => save(true)); setInterval(() => { if (!document.hidden) save(); }, 8000);

/* ================= 心跳 ================= */
function story() {
  if (!S.seeded || isOpen() || gq.length || armed || busy || flying || HuntUI.on ) return; const st = S.st;
  if (st.ch === 0 && !st.l1 && S.t > 4) { st.l1 = 1; if (!meta.tut.off) return lesson1(); }
  if (st.ch === 0 && st.body && !S.hunt.runs && !meta.tut.off && performance.now() > (story.w || 0)) { story.w = performance.now() + 15000; return lesson2(); }
  Q.items(S); if (st.just) { say(`任務完成：${st.just}。神力 +10`); st.just = null; }
  const from = st.ch, c = Q.advance(S); if (c) { if (open) shut(); view = 'ground'; hudK = ''; save(); if (c > 4) return ending(); return chapter(c, c === 4 ? spaceLesson : c === 1 ? () => guide([T('ev', '', '', () => true)]) : null); }
  if (st.q.length && performance.now() > nextEv && !(open && tab === 'space')) { const e = st.q.shift(), k = Q.card(S, e); if (k) { if (open) shut(); evCard(k); } }
}
function loop(t) {
  requestAnimationFrame(loop); if (!S || document.hidden) return; if (t - last < 30) return; const dt = Math.min(.12, (t - last) / 1000); last = t; frame++;
  if (HuntUI.on) { gq = []; $('guide').hidden = true; return; } if (S.st.body) S.hunt.dna += Hunt.idle(S) / 60 * dt;
  if (!hold() && S.seeded) { acc += dt * 8 * speed; const t0 = performance.now(); while (acc >= 1) { X.tick(S); Q.tick(S); acc--; if (performance.now() - t0 > 14) { acc = 0; break; } } }
  if (!dn) { idle++; if (flyTo) { let d = flyTo.lo - V.lon; d = ((d + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; V.lon += d * .16; V.tilt += (flyTo.tl - V.tilt) * .16; if (Math.abs(d) < .01 && Math.abs(flyTo.tl - V.tilt) < .02) flyTo = null; } else if (idle > 150 && !gq.length && !armed && !calm) V.lon += .0022; }
  if (frame % 24 === 0) cast(); eat(); draw(); showToast(); if (frame % 6 === 0) { top(); story(); } if (++panT % 30 === 0) panel(); guideTick();
}
HuntUI.api = { S: () => S, back() { last = 0; dirtyTex = true; hudK = ''; Q.fresh(S); if (open) { $('panel').dataset.t = ''; panel(true); } nextEv = performance.now() + 5000; top(); }, show, say, save, changed() { hudK = ''; Q.fresh(S); top(); } }; HuntUI.bind();
{ let p = null; try { p = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} const fresh = () => start(Q.init(X.create((Math.random() * 2 ** 32) >>> 0)));
  try { p ? restore(p) : fresh(); } catch (e) { console.error(e); fresh(); } ready = true; requestAnimationFrame(loop);
  (async () => { const c = window.claude; if (!c || !c.use) return; try { const [d, u] = await Promise.all([c.use('db'), c.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return; const doc = d.doc('data/users/' + id + '/planet'), s = await doc.get(); if (s.exists) { const q = s.data(), mine = p ? p.at : 0; if (q.at > mine + 30000 && (!S.seeded || p) && !busy) restore(JSON.parse(JSON.stringify(q))); } dbDoc = doc; } catch (e) { console.warn('雲端存檔不可用', e); } })();
  window.claude?.hot?.snapshot?.(() => { save(true); return {}; }); }
window.__g = { get S() { return S; }, away, X, Q, V, get gq() { return gq; }, set speed(v) { speed = v; }, set nextEv(v) { nextEv = v; } };
}
