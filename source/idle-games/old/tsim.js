// a robot mayor. node tcal.js cal  -> sets every price from what the city earns at the wanted minute; node tcal.js -> plays with the prices in the file
const fs = require('fs'), T = require('./towndata.js'), { TY, ORDER, ZONE, OPENS, CITY, Eco, GW, HANDS, NEED } = T, CAL = process.argv[2] === 'cal', LOG = process.argv.includes('log'), SLOW = process.argv.includes('slow'), GREEDY = SLOW || process.argv.includes('greedy'); let nextAct = 0;
const IDLE = process.argv.includes('idle');
const e = new Eco(), line = (x, z) => z % 3 === 2 || x === 18 || (x === 17 && z < 12) || x === 4 || (x === 27 && z < 22) || (x === 8 && z < 9); let acts = 0; const log = [], built = {};
const act = r => { if (r) acts++; return r; };
const spotsOf = new Map(); let ver = -1; const spots = k => { if (ver !== e.ver) { spotsOf.clear(); ver = e.ver; } let a = spotsOf.get(k); if (!a) { a = e.spots(k); if (TY[k] && !TY[k].s) a = a.map(q => { const c = e.tile[q[1] * GW + q[0]]; if (k !== 'fac' && c === 'o') q[2] -= 3; if (k !== 'farm' && c === 'f') q[2] -= 2; return q; }); a.sort((p, q) => q[2] - p[2]); spotsOf.set(k, a); } return a; };
const M = () => e.mul;
function think(t) {
  const I = Math.max(0.35, e.base), left = spots('house').length; let best = null, bv = Infinity; const see = (v, f, n, c) => { if (GREEDY) { if (c > e.money) return; v *= 0.5 + Math.random(); } if (v < bv) { bv = v; best = [f, n]; } };
  if (left < 7) { const r = e.spots('road').filter(([x, z]) => line(x, z)); if (r.length) { const [x, z] = r[Math.random() * r.length | 0]; if (e.money >= e.price('road')) { act(e.place('road', x, z)); return; } } }
  for (const p of e.plots) if (e.canPlot(p) && (left < 12 || e.landCost() < I * 25)) { if (e.money >= e.landCost()) { act(e.buyPlot(p)); return; } if (left < 4 && e.landCost() < I * (GREEDY ? 12 : 40)) return; }
  const w = e.want(), old = k => 1; void old;
  for (const k of ORDER) { if (!e.has(k)) continue; const y = TY[k], a = spots(k); if (!a.length) continue; const s = a[0], c = e.price(k);
    if (y.s) { if (y.all) { see(c / (e.base * y.all) * 0.5, () => e.place(k, s[0], s[1]), k, c); continue; } const lim = y.w > 1 ? 14 : k === 'tree' ? 3 : 7; if (s[2] < lim) continue; see(c / I * lim / s[2] * 2, () => e.place(k, s[0], s[1]), k, c); }
    else { if (e.room(y.g) < 1) continue; const p = Math.max(1, s[2]); let L = 1, tot = c; while (L < 5 && p >= NEED[L + 1]) { tot += e.pr[k] * 5 * Math.pow(4.4, L - 1); L++; } const g = e.un[k] * p * Math.pow(3, L - 1) * e.mulOf(k) * M(), newer = ZONE.filter(q => TY[q].g === y.g && e.has(q)).pop(); see((tot + I * 2) / Math.max(g, k === 'house' ? I * 0.05 : I * 0.01) * (1.4 - w[y.g]) * (k === newer ? 0.6 : 1), () => e.place(k, s[0], s[1]), k, c); } }
  for (const b of e.list) if (e.ready(b)) { const c = e.lvCost(b), g = TY[b.t].s ? e.base * 0.03 : e.inc(b) * 2; see(c / Math.max(g, b.t === 'house' ? I * 0.02 : 0), () => e.grow(b), 'lv', c); }
  for (const k of ZONE) for (let j = 0; j < 4; j++) if (e.bOpen(k, j) && e.upg[k][j] < T.BMAX) { let s = 0; for (const b of e.list) if (b.t === k) s += e.inc(b); see(e.bCost(k, j) / Math.max(s * T.BUP / (1 + T.BUP * e.upg[k][j]), k === 'house' ? I * 0.02 : 0), () => e.buyB(k, j), 'better', e.bCost(k, j)); }
  CITY.forEach((c, i) => { if (e.cOpen(i) && e.city[c[0]] < c[3]) see(e.cCost(i) / (e.base * c[4]), () => e.buyC(i), 'city', e.cCost(i)); });
  for (const h of HANDS.slice(0, 2)) if (e.hand[h[0]] < h[3] && e.handCost(h) < e.money * 0.2) { e.buyHand(h); return; }
  if (left < 3 && Math.random() < 0.3) { const k = ['hotel', 'office', 'fac', 'farm'].find(k => e.has(k)); if (k && e.price(k) < e.money * 0.4) { let w = null, wv = Infinity; for (const b of e.list) if (TY[b.t].g === TY[k].g || (k === 'office' && b.t === 'shop')) { if (!e.canSwap(k, b)) continue; const v = e.inc(b) - e.un[k] * Math.max(1, e.sum(k, b.x, b.z, b).p) * 9 * e.mulOf(k) * M(); if (v < wv) { wv = v; w = b; } } if (w && wv < 0) { const r = act(e.swap(k, w)); if (r) { built.swap = (built.swap || 0) + 1; return; } } } }
  for (const k of ['zoo', 'mall', 'stad', 'wheel', 'uni', 'port', 'dome', 'lift']) if (e.has(k) && !e.num[k] && e.price(k) < e.money) { const a = spots(k); if (a.length) { act(e.place(k, a[0][0], a[0][1])); return; } }
  if (best) { const r = best[0](); if (r) { acts++; built[best[1]] = (built[best[1]] || 0) + 1; if (LOG && acts < 80) console.log(t.toFixed(0), best[1], bv.toFixed(0)); } }
}
let hold = 0; const found = []; let t = 0, sl = 0, cl = 0, marks = []; const dt = 0.5; let god = 60;
for (; t < 20000 && e.step < T.LAST; t += dt) {
  const s0 = e.step; e.tick(dt); e.gain(e.tapBase * (SLOW ? 0.8 : 1.6) * dt * (t < 120 && !SLOW ? 3 : 1)); if (t > god) { god = t + 62; e.boost = 3; e.boostT = 12; } if (IDLE ? t < 90 : !SLOW || t >= nextAct) { think(t); nextAct = t + 1.4 + Math.random() * 1.6; } if (!GREEDY && t % 1 === 0) think(t); if (e.step !== s0) marks.push([e.step, OPENS[e.step].join('+'), (t / 60).toFixed(1), Math.round(e.peak), e.base.toExponential(1), e.list.length, e.owned, acts].join(' '));
  if (t % 2 === 0) { const n = e.news(); if (n) { e.got[n[0].id] = 1; e.dirty = true; found.push(n[0].n + ' ' + (t / 60).toFixed(1)); } }
}
console.log(marks.join('\n')); const by = {}; for (const b of e.list) { const q = by[b.t] || (by[b.t] = [0, 0, 0]); q[0]++; q[1] += b.p || 0; q[2] += b.lv; } console.log(Object.entries(by).map(([k, v]) => `${k} ${v[0]} pts${(v[1] / v[0]).toFixed(1)} lv${(v[2] / v[0]).toFixed(1)}`).join(', ')); console.log('end', (t / 60).toFixed(1), 'min', acts, 'taps', JSON.stringify(built), 'roads', e.roads, 'owned', e.owned, 'people', Math.round(e.peak), 'rate', e.base.toExponential(2), 'free', e.spots('house').length);
console.log(found.length, 'stories:', found.join(', ')); 
