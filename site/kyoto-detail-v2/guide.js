// minimap (top right) that opens into a full map with a shop guide, the stamp rally and the hidden-cat hunt,
// and photo mode (hides the controls, lets you tilt and zoom, saves a picture).
import { STREETS } from './plan.js';
import { RIVER } from './west.js';

const $ = id => document.getElementById(id);
let mini, miniG, big, bigG, plots = [], shops = [], goTo = null;
export const QUEST = { stamps: {}, cats: {}, zukan: { shop: {}, place: {}, animal: {}, food: {}, omikuji: {} }, photos: 0 };
export const STAMPS = [
  { id: 'wagashi', n: '和菓子店', x: -3.6, z: 28.2 }, { id: 'ramen', n: '拉麵店', x: 5.5, z: -28 }, { id: 'shrine', n: '小森神社', x: -42, z: -5 },
  { id: 'bridge', n: '鴨川橋', x: -118, z: -45 }, { id: 'temple', n: '清水山 本堂', x: -210, z: -76 }, { id: 'market', n: '市場', x: 17, z: 56 },
];
try { Object.assign(QUEST, JSON.parse(localStorage.getItem('kyoto-quest') || '{}')); } catch (e) { }
for (const k of ['shop', 'place', 'animal', 'food', 'omikuji']) { QUEST.zukan = QUEST.zukan || {}; QUEST.zukan[k] = QUEST.zukan[k] || {}; }
const save = () => { try { localStorage.setItem('kyoto-quest', JSON.stringify(QUEST)); } catch (e) { } };

export function initGuide(allPlots, shopList, go) {
  plots = allPlots; shops = shopList; goTo = go;
  mini = document.createElement('canvas'); mini.id = 'mini'; mini.width = 180; mini.height = 180; document.body.appendChild(mini); miniG = mini.getContext('2d');
  const q = document.createElement('div'); q.id = 'quest'; document.body.appendChild(q);
  big = document.createElement('div'); big.id = 'bigmap'; big.innerHTML = '<canvas width="900" height="900"></canvas><div id="shoplist"></div><button id="bigClose">關閉</button>'; document.body.appendChild(big); bigG = big.querySelector('canvas').getContext('2d');
  mini.onclick = () => openBig(); $('bigClose').onclick = () => { big.style.display = 'none'; };
  const pop = document.createElement('div'); pop.id = 'stampPop'; document.body.appendChild(pop);
  updateQuestText();
}
const ROLE_COL = { food: '#e0703a', cafe: '#b07a3a', retail: '#3a7ab0', inn: '#7a3ab0', barber: '#3ab07a', ramen: '#c0392b', wagashi: '#d35480' };
function drawMap(g, W, cx, cz, R, yaw, full) {
  const s = W / (2 * R), X = x => (x - cx) * s + W / 2, Z = z => (z - cz) * s + W / 2;
  g.fillStyle = '#d9d2bf'; g.fillRect(0, 0, W, W);
  g.fillStyle = '#7fa8c9'; g.fillRect(X(RIVER.x0), Z(-120), (RIVER.x1 - RIVER.x0) * s, 190 * s); g.fillRect(X(-70), Z(10.5), 145 * s, 3 * s); // river, canal
  g.fillStyle = '#9db97a'; g.fillRect(X(-35), Z(-84), 23 * s, 24 * s); g.fillRect(X(-140), Z(-80), 7 * s, 120 * s);
  g.fillStyle = '#f4efe2';
  for (const st of STREETS) { if (st.poly) { g.strokeStyle = '#f4efe2'; g.lineWidth = st.pw * s; g.lineCap = 'round'; g.beginPath(); st.poly.forEach(([x, z], i) => i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))); g.stroke(); continue; } g.fillRect(X(st.x0), Z(st.z0), (st.x1 - st.x0) * s, (st.z1 - st.z0) * s); }
  g.fillStyle = '#8a8170';
  for (const p of plots) { const b = p.S.clone().addScaledVector(p.n, -p.depth), e = p.E.clone().addScaledVector(p.n, -p.depth); g.beginPath(); g.moveTo(X(p.S.x), Z(p.S.z)); g.lineTo(X(p.E.x), Z(p.E.z)); g.lineTo(X(e.x), Z(e.z)); g.lineTo(X(b.x), Z(b.z)); g.closePath(); g.fill(); }
  for (const sh of shops) { g.fillStyle = ROLE_COL[sh.role] || '#333'; g.beginPath(); g.arc(X(sh.x), Z(sh.z), full ? 5 : 2.6, 0, 6.3); g.fill(); }
  for (const st of STAMPS) { g.strokeStyle = QUEST.stamps[st.id] ? '#c0392b' : '#555'; g.lineWidth = 2; g.beginPath(); g.arc(X(st.x), Z(st.z), full ? 9 : 4.5, 0, 6.3); g.stroke(); if (full) { g.fillStyle = '#222'; g.font = '15px JDSans, sans-serif'; g.fillText((QUEST.stamps[st.id] ? '✓ ' : '印 ') + st.n, X(st.x) + 11, Z(st.z) + 5); } }
  if (full) { g.fillStyle = '#333'; g.font = 'bold 16px JDSans, sans-serif'; for (const [t, x, z] of [['鴨川', -118, 0], ['清水山', -209, -60], ['五重塔', 48, -138], ['市場', 17, 50], ['公園', -24, -72]]) g.fillText(t, X(x) - 16, Z(z)); }
  return { X, Z };
}
let mt = 0;
export function updateGuide(dt, pos, yaw) {
  if (!mini) return; mt += dt; if (mt < 0.2) return; mt = 0;
  const { X, Z } = drawMap(miniG, 180, pos.x, pos.z, 70, yaw, false);
  miniG.save(); miniG.translate(X(pos.x), Z(pos.z)); miniG.rotate(-yaw); miniG.fillStyle = '#c0392b'; miniG.beginPath(); miniG.moveTo(0, -9); miniG.lineTo(6, 6); miniG.lineTo(0, 3); miniG.lineTo(-6, 6); miniG.closePath(); miniG.fill(); miniG.restore();
  // stamps: walk up to the place
  for (const st of STAMPS) if (!QUEST.stamps[st.id] && Math.hypot(pos.x - st.x, pos.z - st.z) < 4.5) { QUEST.stamps[st.id] = true; save(); stampPop(st.n); updateQuestText(); }
}
export function foundCat(i) { if (QUEST.cats[i]) return; QUEST.cats[i] = true; save(); stampPop('找到第 ' + Object.keys(QUEST.cats).length + ' 隻貓', true); updateQuestText(); }
let nCats = 7; export function setCatCount(n) { nCats = n; updateQuestText(); }
function updateQuestText() { const q = $('quest'); if (q) { const z = QUEST.zukan, n = Object.values(z).reduce((a, o) => a + Object.keys(o).length, 0); q.innerHTML = `印章 ${Object.keys(QUEST.stamps).length}/${STAMPS.length}　找貓 ${Object.keys(QUEST.cats).length}/${nCats}　<u>圖鑑 ${n}</u>`; q.onclick = openZukan; } }
// 圖鑑: everything you have found, by kind
const ZK = [['shop', '去過的店'], ['place', '去過的景點'], ['animal', '遇到的動物'], ['food', '吃過的'], ['omikuji', '抽到的籤']];
export function collect(kind, name) { const z = QUEST.zukan[kind]; if (!z || z[name]) return; z[name] = Date.now(); save(); updateQuestText(); const p = $('stampPop'); if (p) { p.innerHTML = `<div class="seal">鑑</div><b>${name}</b><small>記進圖鑑：${ZK.find(k => k[0] === kind)[1]}</small>`; p.style.display = 'block'; clearTimeout(collect.t); collect.t = setTimeout(() => p.style.display = 'none', 2200); } }
function openZukan() {
  let d = $('zukan'); if (!d) { d = document.createElement('div'); d.id = 'zukan'; document.body.appendChild(d); }
  const shopsAll = shops.filter(s => s.name).length;
  d.innerHTML = '<h3>圖鑑</h3>' + ZK.map(([k, t]) => { const e = Object.keys(QUEST.zukan[k]); const tot = k === 'shop' ? `／${shopsAll}` : k === 'food' ? '／9' : k === 'omikuji' ? '／6' : k === 'animal' ? '／3' : k === 'place' ? '／18' : ''; return `<section><b>${t} ${e.length}${tot}</b><div>${e.length ? e.map(n => `<span>${n}</span>`).join('') : '<i>還沒有</i>'}</div></section>`; }).join('') + `<section><b>拍的照片 ${QUEST.photos || 0} 張</b><div><i>最新幾張掛在旅館房間的牆上</i></div></section><button id="zkClose">關閉</button>`;
  d.style.display = 'block'; $('zkClose').onclick = () => d.style.display = 'none';
}
export function openZukanUI() { openZukan(); }
export function closeZukanUI() { const d = $('zukan'); if (d) d.style.display = 'none'; }
export function notePhoto() { QUEST.photos = (QUEST.photos || 0) + 1; save(); }
function stampPop(text, cat) { const p = $('stampPop'); p.innerHTML = cat ? `<div class="seal">貓</div><b>${text}</b>` : `<div class="seal">${text.slice(0, 2)}</div><b>${text}</b><small>蓋到印章了</small>`; p.style.display = 'block'; clearTimeout(stampPop.t); stampPop.t = setTimeout(() => p.style.display = 'none', 2400); if (window.sfx) window.sfx('stamp'); }
function openBig() {
  big.style.display = 'block'; const c = { x: -60, z: -25 };
  const { X, Z } = drawMap(bigG, 900, c.x, c.z, 175, 0, true);
  const list = $('shoplist'); list.innerHTML = '<b>店家導覽</b>' + shops.filter(s => s.name).sort((a, b) => a.role.localeCompare(b.role)).map((s, i) => `<div data-i="${shops.indexOf(s)}"><i style="background:${ROLE_COL[s.role]}"></i>${s.name}<small>${s.roleName}${s.open === false ? '・準備中' : ''}</small></div>`).join('');
  list.querySelectorAll('div[data-i]').forEach(d => d.onclick = () => { const s = shops[+d.dataset.i]; big.style.display = 'none'; goTo && goTo(s); });
  bigG.canvas.onclick = e => { const r = bigG.canvas.getBoundingClientRect(), u = (e.clientX - r.left) / r.width * 900, v = (e.clientY - r.top) / r.height * 900; let best = null, bd = 30; for (const s of shops) { const d = Math.hypot(X(s.x) - u, Z(s.z) - v); if (d < bd) { bd = d; best = s; } } if (best) { big.style.display = 'none'; goTo && goTo(best); } };
}
// photo mode
export const PHOTO = { on: false, fov: 62, roll: 0 };
export function togglePhoto(on) {
  PHOTO.on = on ?? !PHOTO.on; document.body.classList.toggle('photo', PHOTO.on);
  const bar = $('photobar'); if (bar) bar.style.display = PHOTO.on ? 'flex' : 'none';
}
