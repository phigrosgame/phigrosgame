/* 故事：你的子民、五個章節、進化抉擇、事件。只有規則，畫面在 ui.js */
(function (root) {
'use strict';
const X = root.Sim, { N, NX, clamp } = X;
const PART = { size: '體型', leg: '腳', wing: '翅膀', fin: '鰭', lung: '肺', eye: '眼睛', fur: '毛', shell: '硬殼', horn: '角', jaw: '尖牙', brain: '大腦', hand: '手', soc: '團結' };
/* 進化抉擇：你選環境，環境選出活下來的人 */
const PRESS = {
  size: { d: .17, env: '養分變多', why: '吃得多的長得大', fx: '不容易被吃掉，但也更會餓' },
  fin:  { d: .34, env: '海流變強', why: '游不動的被沖走了', fx: '游得快，找食物和逃命都更厲害' },
  eye:  { d: .38, env: '海水變清澈', why: '看得見的先找到食物', fx: '更容易發現食物和敵人' },
  shell:{ d: .4,  env: '獵食者變多', why: '有殼的咬不動', fx: '很難被吃掉，但走得比較慢' },
  jaw:  { d: .56, env: '藻類變少', why: '會咬肉的才沒餓死', fx: '改吃肉。獵物多就很強，獵物少會挨餓' },
  lung: { d: .4,  env: '潮水退得很遠', why: '能吸空氣的沒有悶死', fx: '離開水也能呼吸，這是上岸的條件' },
  leg:  { d: .42, env: '海岸只剩爛泥', why: '撐得起身體的才走得動', fx: '在陸地上走得快，不再只能待在岸邊' },
  wing: { d: .5,  env: '平地被海切成小島', why: '跳得遠的才找得到食物', fx: '飛過大海和高山' },
  fur:  { d: .5,  env: '夜晚變得很冷', why: '有毛的沒有凍死', fx: '不怕冷，陽光弱一點也沒關係' },
  horn: { d: .5,  env: '地盤變得很擠', why: '頂得贏的留下來', fx: '遇到敵人能反擊' },
  brain:{ d: .27, env: '天氣說變就變', why: '會想辦法的活下來', fx: '腦袋越大，越接近學會說話' },
  hand: { d: .45, env: '果子都長在高處', why: '抓得到的吃得飽', fx: '能拿東西，以後能做工具' },
  soc:  { d: .6,  env: '獵食者成群出現', why: '一起行動的活下來', fx: '互相幫忙，以後能組成部落' }
};
const GET = k => k === 'size' ? '變大' : k === 'soc' ? '變得團結' : k === 'brain' ? '變聰明' : '長出' + PART[k];
const PLANS = [['魚形', '最穩，什麼都能長'], ['水母形', '圓滾滾，上岸會變蘑菇'], ['節肢形', '很多腳，像蝦和昆蟲'], ['長條形', '像鰻魚，上岸會變蛇'], ['觸手形', '像烏賊，手腳很多']];
const HU = () => root.Hunt, lvl = (S, k) => Math.round((mine(S).g[k] || 0) * 10), H5 = c => ({ id: 'hunt', x: '拿下 5 個獵場', how: '到「獵場」親自操作你的子民。打贏會拿到基因和新部位，再到「身體」升級，就能挑戰更難的獵場。', v: S => Math.min(5, HU().cleared(S, c)) / 5, act: 'hunt' }), HB = c => ({ id: 'boss', x: `打倒${root.Hunt ? root.Hunt.BOSS[c].n : '霸主'}`, how: `${root.Hunt ? root.Hunt.BOSS[c].t : ''}先升級身體，再去挑戰。`, v: S => HU().stars(S, c, 5) ? 1 : Math.min(.95, HU().power(S, c) / HU().needPower(c, 5)) , act: 'hunt' });
const CH = [
  { n: '細胞期', goal: '從一顆任人欺負的細胞，變成獵人', why: '你是這顆星球的神，這群細胞是你的子民。外面有一隻巨噬王，剛剛吞掉了一半的孩子。你可以改變環境，也可以附身在牠們身上，親自去獵食、變強、報仇。',
    items: [
      { id: 'warm', x: '讓牠們住得舒服', how: '看下面的「舒適度」。海水太冷，把陽光調高，直到超過 60。舒適度越高，出獵時血量和傷害也越高。', v: S => info(S).com / 60, act: 'comfort' },
      { id: 'body', x: '選第一個身體', how: '進化能量滿了，就按「進化」。', v: S => S.st.body ? 1 : S.st.evo / 101, act: 'evolve' }, H5(0), HB(0) ] },
  { n: '海洋期', goal: '打倒深淵巨口，爬上陸地', why: '陸地上食物沒人搶。但通往海岸的路被深淵巨口守著，而且要有肺才能呼吸，陸地也要有氧氣才長得出植物。',
    items: [ H5(1),
      { id: 'lung', x: '把肺升到 4 級', how: '到「身體」用基因升級肺。', v: S => lvl(S, 'lung') / 4, act: 'body' },
      { id: 'green', x: '讓陸地長出植物', how: '空氣太稀薄。把「氧氣」調到 5 以上，苔蘚就會慢慢爬上岸。', v: S => S.green / .25, act: 'oxy' }, HB(1) ] },
  { n: '陸地期', goal: '打倒暴君龍，點起第一堆營火', why: '陸地是暴君龍的地盤。牠力氣大，但你的子民可以更聰明。有腦袋又會合作，就能建立部落。',
    items: [ H5(2),
      { id: 'brain', x: '把大腦升到 7 級', how: '打贏第一個獵場就能解鎖大腦，再到「身體」升級。', v: S => lvl(S, 'brain') / 7, act: 'body' },
      { id: 'hand', x: '手升到 4 級，或團結升到 6 級', how: '到「身體」升級其中一個就夠。', v: S => Math.max(lvl(S, 'hand') / 4, lvl(S, 'soc') / 6), act: 'body' }, HB(2),
      { id: 'tribe', x: '點起第一堆營火', how: '腦袋夠大、數量夠多，牠們就會自己建立部落。', v: S => S.nations.length ? 1 : info(S).pop / 6.5 * .9, act: 'comfort' } ] },
  { n: '文明期', goal: '打倒鐵王，帶你的國家飛上太空', why: '鐵王要所有國家都跪下。你的國家會種田、打仗、向你祈禱。每打下一個據點，科技就往前跳一大步。',
    items: [
      { id: 'fav', x: '選一個國家來照顧', how: '選好之後，你就專心保護它。', v: S => S.favId ? 1 : 0, act: 'fav' }, H5(3),
      { id: 'pray', x: '回應 1 次祈禱', how: '你的國家遇到困難會求你。照做，他們就更相信你。', v: S => S.stats.prayers, act: 'wait' }, HB(3),
      { id: 'era8', x: '飛上太空', how: '打下據點、住得舒服、人口多，科技都會變快。', v: S => fav(S) ? fav(S).tech / 8 : 0, act: 'comfort' } ] },
  { n: '宇宙期', goal: '組成星海聯盟，打倒吞星者', why: '銀河中心有一隻吃星星的怪物，下一顆就輪到你的星球。靠貿易賺錢、結交盟友、打開星門，然後去跟牠做個了斷。',
    items: [
      { id: 'trade', x: '賺到第一筆錢', how: '到「宇宙」買這裡便宜的貨，飛到標示「高價收」的星球賣掉。', v: S => S.st.sp && S.st.sp.profit > 0 ? 1 : 0, act: 'space' }, H5(4),
      { id: 'ally', x: '跟 3 顆星球結盟', how: '賣他們想要的貨、完成委託，友好度到 70 就能結盟。', v: S => S.st.sp ? S.st.sp.pl.slice(1).filter(p => p.ally).length / 3 : 0, act: 'space' },
      { id: 'gate', x: '存 6000 元，打開星門', how: '結盟後每天都有分紅。貨艙升級後，一趟能賺更多。打開星門才能挑戰吞星者。', v: S => S.st.sp ? S.st.sp.gate ? 1 : Math.min(.99, S.st.sp.money / 6000) : 0, act: 'space' }, HB(4) ] }
];
const mine = S => S.species.find(s => s.id === S.mineId) || S.species[0] || { g: {}, n: [], name: '', pop: 0 };
const fav = S => S.favId ? S.nations.find(n => n.id === S.favId) : null;
function init(S, ch) { if (!S.seeded) { S.dials.sun = 1; S.eff.sun = 1; X.envCalc(S); } S.st = { ch: ch || 0, evo: 0, picks: 0, done: {}, q: [], hist: [], cul: {}, next: S.t + 500, sp: null, eraSeen: 0, body: 0 }; return S; }

/* ---- 子民現況：舒適度由真的模擬數字算出來 ---- */
function info(S) {
  if (S._i && S._it === S.t && S._id === S.dialT) return S._i;
  const m = mine(S), F = fav(S), o = { pop: 0, T: 0, V: 0, M: 0, land: 0, sea: 1, c: 0, danger: 0, com: 0, bad: [] }; let mx = 0, dz = 0, prey = 0;
  if (F) { for (let i = 0; i < N; i++) if (S.owner[i] === F.id) { o.pop++; o.T += S.T[i]; o.V += S.V[i]; o.M += S.M[i]; if (!S.sea[i]) o.land++; } o.c = F.cap; }
  else for (let i = 0; i < N; i++) { const v = m.n[i]; if (!(v > 0)) continue; o.pop += v; o.T += S.T[i] * v; o.V += S.V[i] * v; o.M += S.M[i] * v; dz += v * Math.min(1, 1.6 * S.Cs[i] / (S.Hn[i] + .05)); prey += v * S.Hn[i]; if (!S.sea[i]) o.land += v; const u = S.st.ch >= 2 && S.sea[i] ? v * .05 : v; if (u > mx) { mx = u; o.c = i; } }
  const p = o.pop || 1; o.T /= p; o.V /= p; o.M /= p; o.sea = 1 - o.land / p; o.danger = m.carn || F ? 0 : dz / p * (1 - (m.def || 0)); if (F) o.pop = m.pop;
  const g = m.g, d = o.T - (g.topt || 0), dd = d < 0 ? d / (1 + 1.6 * (g.fur || 0)) : d * (1 + .7 * (g.fur || 0)), th = Math.exp(-dd * dd / 95), fd = clamp((m.carn && !F ? prey / p : o.V) / .42, 0, 1); o.d = d; o.food = fd;
  o.com = Math.round(clamp(100 * (.55 * th + .35 * fd + .1) - o.danger * 45, 1, 100));
  if (th < .8) o.bad.push(d < 0 ? { x: `太冷了：牠們喜歡 ${g.topt.toFixed(0)}°C，現在只有 ${o.T.toFixed(0)}°C`, s: '太冷', k: 'sun', dir: 1 } : { x: `太熱了：牠們喜歡 ${g.topt.toFixed(0)}°C，現在是 ${o.T.toFixed(0)}°C`, s: '太熱', k: 'sun', dir: -1 });
  if (fd < .5) o.bad.push(m.carn && !F ? { x: '獵物不夠吃', s: '獵物太少' } : o.sea > .5 ? { x: '藻類太少：海水接近 21°C 時長得最多', s: '食物太少', k: 'sun', dir: o.T < 21 ? 1 : -1 } : S.dials.oxy < 5 ? { x: '空氣太稀薄，植物長不好', s: '植物太少', k: 'oxy', dir: 1 } : { x: '土地太乾，植物長不好', s: '太乾', p: 'rain' });
  if (o.danger > .22) o.bad.push({ x: '附近有很多獵食者。長出硬殼、鰭或變大都有用', s: '被獵食' });
  Object.defineProperty(S, '_i', { value: o, writable: true, configurable: true, enumerable: false }); for (const [k, v] of [['_it', S.t], ['_id', S.dialT]]) Object.defineProperty(S, k, { value: v, writable: true, configurable: true, enumerable: false });
  return o;
}
const fresh = S => { if (S._i) S._it = -1; };

/* ---- 進化 ---- */
const evoReady = S => S.seeded && S.st.ch < 3 && S.st.evo >= 100;
function options(S) {
  const st = S.st, g = mine(S).g, r = X.R(S); if (st.offer) return st.offer;
  if (!st.body) return st.offer = { body: 1 };
  const h = HU().init(S), cap = HU().CAP[Math.min(4, st.ch)], left = Object.keys(PRESS).filter(k => h.un[k] && lvl(S, k) < cap), out = [], need = []; for (const k of left) if ((st.ch === 1 && k === 'lung' && lvl(S, k) < 4) || (st.ch === 2 && k === 'brain' && lvl(S, k) < 7)) need.push(k); out.push(...need); const rest = left.filter(k => !need.includes(k)); while (out.length < 3 && rest.length) out.push(rest.splice((r() * rest.length) | 0, 1)[0]); if (!out.length) out.push('dna');
  return st.offer = { k: out, need };
}
const mutated = (g, k) => { const q = Object.assign({}, g); if (k !== 'dna') q[k] = clamp(Math.round(q[k] * 10) / 10 + .2, 0, 1); return q; };
function choose(S, k) {
  const st = S.st, m = mine(S), old = m.name; let tx;
  if (st.offer && st.offer.body) { m.g.plan = k; m.g.size = Math.max(m.g.size, .1); m.g.fin = Math.max(m.g.fin, .1); m.g.eye = Math.max(m.g.eye, .1); st.body = 1; tx = `細胞抱成一團，長成了${PLANS[k][0]}的身體`; X.mile(S, 'multi', `你的子民抱成一團：多細胞生物出現了`, info(S).c, 0); }
  else if (k === 'dna') { HU().init(S).dna += 120; tx = '子民帶回了一大包基因'; }
  else { const P = PRESS[k]; m.g = mutated(m.g, k); tx = `${P.env}，${P.why}。你的子民${GET(k)}了`; if (k === 'brain') S.instab = Math.min(1, S.instab + .25); st.hist.push(k); }
  X.derive(m); X.scoreAll(S, m); m.name = X.nameSp(S, m.g); X.log(S, tx, 3, info(S).c, 'star'); st.evo -= 100; st.picks++; st.offer = null; fresh(S); return { tx, old, name: m.name };
}

/* ---- 事件卡：發生什麼、為什麼、不管會怎樣、能怎麼做 ---- */
const push = (S, e) => { if (!S.st.q.some(q => q.k === e.k)) S.st.q.push(e); };
const pay = (S, c) => { if (S.power < c) return false; S.power -= c; return true; };
function card(S, e) {
  const m = mine(S), F = fav(S), I = info(S), n = e.n ? X.nat(S, e.n) : null, A = (label, sub, cost, f) => ({ label, sub, cost: cost || 0, f });
  switch (e.k) {
  case 'cold': return { t: '冰河期來了', art: 'cold', what: '大量灰塵遮住天空，整顆星球正在變冷。', why: '遠方的火山連續噴發，灰擋住了陽光。', el: '溫度會再掉大約 9°C，你的子民會凍死一大半。', o: [A('把陽光調亮 2 格', '最直接。等灰塵散了，記得調回來', 0, () => { X.setDial(S, 'sun', S.dials.sun + 2); return '太陽更亮了。過一陣子灰塵散掉會變熱，要記得調回來'; }), A('讓有毛的活下來', '子民長出毛，以後都不怕冷', 25, () => { m.g.fur = clamp(m.g.fur + .2, 0, 1), HU().init(S).un.fur = 1; X.derive(m); X.scoreAll(S, m); return '毛茸茸的孩子撐過來了，現在牠們不怕冷'; }), A('讓牠們自己撐', '不花神力，會死很多', 0, () => '只能祈禱牠們夠強壯')] };
  case 'hot': return { t: '太陽突然變強', art: 'hot', what: '太陽爆發，星球正在變熱。', why: '年輕的恆星脾氣不穩，偶爾會這樣。', el: '海水變燙，藻類死掉，子民會餓。', o: [A('把陽光調暗 2 格', '熱浪過後記得調回來', 0, () => { X.setDial(S, 'sun', S.dials.sun - 2); return '涼下來了。熱浪過後要記得調回來'; }), A('讓耐熱的活下來', '子民以後喜歡更熱的天氣', 20, () => { m.g.topt = Math.min(27, m.g.topt + 5); X.scoreAll(S, m); return '牠們習慣了熱天氣'; }), A('不管', '熱浪會自己慢慢退', 0, () => '熱浪會慢慢退去')] };
  case 'hunt': { const p = S.species.find(s => s.id === e.p) || S.species.find(s => s.carn); return { t: '有東西在吃你的子民', art: 'sp', sp: p && p.id, what: `「${p ? p.name : '獵食者'}」發現你的子民很好吃，正成群靠近。`, why: '你的子民變多了，自然會有動物來吃。', el: '數量會一直減少，進化也會變慢。', o: [A('用閃電劈散牠們', '獵食者死掉一大半', 8, () => { if (p) for (let i = 0; i < N; i++) p.n[i] *= .25; return `「${p ? p.name : '獵食者'}」嚇得四散`; }), A('讓有殼的活下來', '子民長出硬殼，永久有效', 25, () => { m.g.shell = clamp(m.g.shell + .2, 0, 1), HU().init(S).un.shell = 1; X.derive(m); X.scoreAll(S, m); return '硬殼長出來了，咬不動'; }), A('不管', '跑得快的自己會活下來', 0, () => { for (let i = 0; i < N; i++) m.n[i] *= .6; return '死了不少，剩下的更機警了'; })] }; }
  case 'rock': return { t: '隕石正朝這裡飛來', art: 'rock', what: '一顆大石頭會撞上你的子民住的地方。', why: '宇宙裡到處都是石頭，沒有大氣擋得住這麼大的。', el: '住在那裡的幾乎全死，天空還會黑很久、變冷。', o: [A('把它推開', '完全沒事', 30, () => '隕石擦過天空，變成一場流星雨'), A('讓它掉進遠方的海', '子民沒事，但星球會變冷', 12, () => { S.winter += 6; return '它掉進海裡，濺起的水氣遮住太陽，記得注意溫度'; }), A('不管', '大滅絕，空出來的地方留給活下來的', 0, () => { for (let i = 0; i < N; i++) if (X.cdist(i, I.c) < 5) for (const s of S.species) s.n[i] *= s === m ? .25 : .06; S.winter += 8; S.fx.push({ k: 'cast', p: 'meteor', c: I.c }); X.log(S, '隕石撞上星球，大滅絕', 3, I.c, 'nuke'); return '很多物種消失了。你的子民剩下一小群，但敵人也少了'; })] };
  case 'lost': return { t: '你的子民滅絕了', art: 'me', what: `「${e.a}」全部死了。牠們的表親「${m.name}」還活著，接下了火種。`, why: e.why || '環境變得太不適合牠們。', el: '現在牠們就是你的子民，學會的能力都還在，任務繼續。', o: [A('繼續照顧牠們', '先看舒適度，把環境調好', 0, () => '新的子民，新的開始')] };
  case 'fav': if (!S.nations.length || S.favId) return null; return { t: '你要照顧哪個國家？', art: 'fav', what: `你的子民分成了 ${S.nations.length} 個國家，語言不同，脾氣也不同。`, why: '人一多就會分家。你只有一雙手，顧不了全部。', el: '選好以後，它的祈禱、戰爭和科技都由你操心。其他國家可能是朋友，也可能是敵人。', o: S.nations.slice(0, 5).map(n => A(n.name, `${n.aggr > .65 ? '好戰' : n.aggr > .4 ? '普通' : '愛好和平'}・${n.faith > 25 ? '很相信你' : '不太認識你'}・${n.hab > .4 ? '土地肥沃' : n.hab > .22 ? '土地普通' : '土地貧瘠'}`, 0, () => { S.favId = n.id; n.faith = Math.max(n.faith, 30); S.st.eraSeen = X.eraOf(n); fresh(S); return `從今天起，${n.name}就是你的國家`; })) };
  case 'fallen': return { t: '你的國家滅亡了', art: 'war', what: `${e.a}不在了。倖存的人逃到${F ? F.name : '別國'}。`, why: e.why || '他們打輸了戰爭，或沒有東西吃。', el: '你的子民還在，換一個國家繼續走向太空。', o: [A(`改為照顧${F ? F.name : '他們'}`, F ? `${X.eraName(F)}時代` : '', 0, () => '難民帶著舊國的故事，重新開始')] };
  case 'pray': { const p = S.prayers.find(p => p.n === S.favId); if (!p || !F) return null; const T = F.tT / F.cells, w = p.k === 'sun' ? `他們喜歡 ${m.g.topt.toFixed(0)}°C，現在平均 ${T.toFixed(0)}°C，田裡收成變差。` : p.k === 'rain' ? '土地太乾，種子發不了芽。' : p.k === 'quake' ? '地震一直把房子震倒。' : '他們從來沒看過你，開始懷疑你是不是真的。';
    return { t: `${F.name}在向你祈禱`, art: 'pray', what: `「${p.x}」`, why: w, el: '沒有回應的話，他們會不信任你。信任低到谷底，就會想辦法對付你。', words: p.w, o: [A(X.DIALS[p.k] ? `把${X.DIALS[p.k].name}調${p.dir > 0 ? '高' : '低'} 1 格` : `${X.POWERS[p.k].name}`, '信任增加，還會拿回 14 點神力', X.DIALS[p.k] ? 0 : X.POWERS[p.k].cost, () => { if (X.DIALS[p.k]) X.setDial(S, p.k, S.dials[p.k] + p.dir); else { S.power += X.POWERS[p.k].cost; X.cast(S, p.k, F.cap); if (S.prayers.includes(p)) { S.prayers.splice(S.prayers.indexOf(p), 1); S.stats.prayers++; F.faith += 20; S.power = Math.min(100, S.power + 14); } } return `${F.name}高喊「${F.lang.w['神'].hz}・${F.lang.w['謝'].hz}」，他們更相信你了`; }), A('不理他們', '信任會下降', 0, () => { S.prayers.splice(S.prayers.indexOf(p), 1); F.faith -= 12; return '有人小聲說：也許天上根本沒有誰'; })] }; }
  case 'cul': { const era = X.ERAS[e.e]; return { t: `${F ? F.name : ''}進入${era}時代`, art: 'me', what: e.e < 3 ? '他們有了多餘的糧食，第一次可以想「要成為怎樣的國家」。' : e.e < 5 ? '國家變大了，長老們在爭論下一步該怎麼走。' : '工廠和學校到處都是，年輕人想要新的方向。', why: '你選的路會一直影響他們，連到了宇宙都有用。', el: '', o: [A('蓋神殿', '更相信你，不會反抗。到宇宙時外星人對你比較友善', 0, () => { S.st.cul.faith = (S.st.cul.faith || 0) + 1; F.faith = Math.min(100, F.faith + 30); F.temple = 1; return '第一座神殿完工了，鐘聲為你而響'; }), A('開市場', '科技變快。到宇宙時本錢比較多', 0, () => { S.st.cul.trade = (S.st.cul.trade || 0) + 1; F.pop *= 1.1; return '市場擠滿了人，新點子也跟著貨物流動'; }), A('練軍隊', '打仗更強。到宇宙時不怕海盜', 0, () => { S.st.cul.war = (S.st.cul.war || 0) + 1; F.aggr = Math.min(1, F.aggr + .1); return '士兵開始操練，鄰國看在眼裡'; })] }; }
  case 'war': { const w = S.wars.find(w => w.a.includes(S.favId) || w.b.includes(S.favId)); if (!w || !F) return null; const us = w.a.includes(F.id) ? 'a' : 'b', en = w[us === 'a' ? 'b' : 'a'].map(i => X.nat(S, i)).filter(Boolean), E = en[0]; if (!E) return null; const s = F.pop * (1 + F.tech * .3) * 1.5, z = en.reduce((v, q) => v + q.pop * (1 + q.tech * .3), 0);
    return { t: w.world ? w.name : `${F.name}和${E.name}開戰了`, art: 'war', what: `${en.map(q => q.name).join('、')}${us === 'b' ? '打了過來' : '成了敵人'}。照現在的實力，${s > z * 1.3 ? '我們比較強' : s > z * .7 ? '兩邊差不多' : '我們很危險'}。`, why: w.why === 'faith' ? '他們信的東西跟我們不一樣，吵到最後動手了。' : w.why === 'food' ? '有人沒東西吃，只好去搶。' : '兩國的邊界擠在一起，誰都不肯讓。', el: '輸了會失去土地，首都被攻下就亡國。', o: [A('放極光，讓兩邊停手', '他們看見神蹟，放下武器', 24, () => { const i = S.wars.indexOf(w); if (i >= 0) S.wars.splice(i, 1); for (const q of [F, ...en]) { q.truce = S.t + 500; q.faith = Math.min(100, q.faith + 10); } X.log(S, `極光照亮戰場，${w.name}結束了`, 3, F.cap, 'peace'); S.fx.push({ k: 'cast', p: 'aurora', c: F.cap }); return '戰場上所有人都抬頭看，然後放下了武器'; }), A('用閃電幫我們', `${E.name}死傷慘重，也會恨你`, 10, () => { for (const q of en) { q.pop *= .72; q.faith -= 22; q.why = (q.why || []).concat('你幫敵人劈死他們的士兵').slice(-3); } S.fx.push({ k: 'cast', p: 'bolt', c: E.cap }); return `閃電劈進${E.name}的軍營。他們會記住這件事`; }), A('讓他們自己打', '贏了土地變大，輸了可能亡國', 0, () => '戰鼓響起')] }; }
  case 'tower': { if (!n) return null; return { t: `${n.name}在蓋「弒神塔」`, art: 'tower', nat: n.id, what: `${n.name}正在蓋一座大砲塔，砲口對準天上的你。`, why: `他們恨你，因為：${(n.why && n.why.length ? n.why : ['別國信你，他們不信，覺得你偏心']).join('；')}。`, el: '蓋好以後會開砲：打壞你一個環境旋鈕一陣子，還會打掉 25 點神力。', o: [A('給他們好處，請他們原諒', '下雨加極光，他們會停工', 22, () => { n.faith = Math.max(n.faith + 45, -15); n.tower = 0; n.tw = 0; n.why = []; S.fx.push({ k: 'cast', p: 'aurora', c: n.cap }); X.log(S, `${n.name}停止建造弒神塔`, 2, n.cap, 'temple'); return `雨水和極光落在${n.name}，工人放下了石頭`; }), A('用隕石砸掉它', '塔和首都一起毀掉，其他國家會怕你', 35, () => { S.power += 35; X.cast(S, 'meteor', n.cap); if (X.nat(S, n.id)) { n.tower = 0; n.tw = 0; } return '塔沒了，天空也暗了。注意溫度會下降'; }), A('先不管', '大約半分鐘到幾分鐘後會開砲', 0, () => '工地的敲打聲越來越急')] }; }
  case 'shot': return { t: '弒神塔打中你了', art: 'tower', what: `${e.nm}開砲，打壞了你的「${X.DIALS[e.d].name}」旋鈕，神力少了 25 點。`, why: '他們的信任太低，塔蓋好時沒有人阻止。', el: `「${X.DIALS[e.d].name}」暫時不能調，過一陣子會自己修好。他們氣消了一點，但還會再蓋。`, o: [A('賜雨和極光，跟他們和好', '他們就不會再蓋', 22, () => { if (n) { n.faith = Math.max(n.faith + 45, -10); n.why = []; } return '仇恨慢慢散了'; }), A('我知道了', '下次看到塔要早點處理', 0, () => '旋鈕正在修理')] };
  case 'temp': { const b = I.bad.find(b => b.k || b.p); if (!b || I.com > 55) return null; const amt = b.k === 'sun' ? Math.max(1, Math.round(Math.abs(I.d) / 6)) : 2; return { t: '你的子民過得很辛苦', art: b.k === 'sun' ? (b.dir > 0 ? 'cold' : 'hot') : 'me', what: b.x + '。', why: b.k === 'sun' ? '天氣變了，或是之前調過的陽光還沒調回來。' : '環境慢慢變了，食物跟不上。', el: '數量會一直減少，進化和科技也會變慢。', o: [b.k ? A(`把${X.DIALS[b.k].name}調${b.dir > 0 ? '高' : '低'} ${amt} 格`, '馬上改善', 0, () => { X.setDial(S, b.k, S.dials[b.k] + b.dir * amt); return '環境正在慢慢變好，等一下看看舒適度'; }) : A('降雨', '植物會長回來', 0, () => { S.power += 10; X.cast(S, 'rain', I.c); return '雨落下來了，草又長出來'; }), A('我自己處理', '點下面的「舒適度」可以看原因', 0, () => '')] }; }
  case 'warm': return { t: '星球發燒了', art: 'hot', what: `工廠的煙讓星球升溫 ${S.heat.toFixed(0)}°C，冰在融化。`, why: '每個國家都在燒東西，煙把熱留在星球上。', el: '田會乾掉，人口下降，還會為了搶糧食打仗。', o: [A('把陽光調暗 1 格', '抵掉大約 6°C', 0, () => { X.setDial(S, 'sun', S.dials.sun - 1); return '太陽暗了一點，田保住了'; }), A('不管', '進入資訊時代後會慢慢好轉', 0, () => '他們得自己想辦法')] };
  case 'nuke': return { t: '有人用了核彈', art: 'war', what: '一座城市瞬間消失，灰塵飄滿天空。', why: '進入原子時代的國家，戰爭打急了就會用核彈。', el: `灰塵已經讓星球降溫 ${S.winter.toFixed(0)}°C，太冷會鬧饑荒。`, o: [A('把陽光調亮 1 格', '救回農田。灰塵散了要調回來', 0, () => { X.setDial(S, 'sun', S.dials.sun + 1); return '陽光穿過灰塵，農田撐住了'; }), A('用極光讓所有國家冷靜', '全部停戰', 30, () => { S.wars = []; for (const q of S.nations) q.truce = S.t + 600; return '所有螢幕上都是同一道極光，沒有人再按下按鈕'; }), A('不管', '', 0, () => '灰塵要很久才會散')] };
  } return null;
}

/* ---- 每一刻 ---- */
function tick(S) {
  const st = S.st; if (!st) return; if (!S.seeded) return; if (!S.mineId) S.mineId = S.species[0].id;
  if (S.lost || !S.species.some(s => s.id === S.mineId)) { const a = S.lost || { name: '子民', g: mine(S).g }; S.lost = null; let b = null, d = 9; for (const s of S.species) { const q = X.gdist(s.g, a.g) - Math.min(.3, s.pop * .01); if (q < d) { d = q; b = s; } } if (b) { S.mineId = b.id; const lk = st.ch >= 2 && b.g.lung < .5; for (const k of X.GK) b.g[k] = a.g[k]; if (a.g.plan != null) b.g.plan = a.g.plan; X.derive(b); X.scoreAll(S, b); const I = info(S); b.n[I.c] += .5; b.g.topt += (I.T - b.g.topt) * .6; st.q = []; push(S, { k: 'lost', a: a.name }); fresh(S); } }
  if (S.t % 5) return; const I = info(S), m = mine(S), F = fav(S);
  m.g.topt = clamp(m.g.topt, 16, 27);   /* 喜好溫度不能離植物適合的溫度太遠，照顧子民才不會害死農田 */
  if (st.ch < 3) st.evo = Math.min(300, st.evo + (.35 + 2 * I.com / 100) * (st.picks ? .16 : 1.5));
  if (st.ch === 0 && I.pop < 2) for (let i = 0; i < N; i++) if (m.n[i] > 0) m.n[i] = Math.max(m.n[i], .22) + .01;   /* 第一章不會讓你輸 */
  /* 上岸：有肺、有綠地，就踏上最近的海岸 */
  if (st.ch === 1 && m.g.lung >= .35 && S.green > .25 && I.land < 1.5 && S.t % 20 === 0) { let b = -1, v = .02; for (let i = 0; i < N; i++) if (!S.sea[i]) { const q = X.scoreAt(S, m, i) - X.cdist(i, I.c) * .01; if (q > v || b < 0) { v = Math.max(v, q); b = i; } } if (b >= 0) m.n[b] += .35; }
  if (st.ch === 2 && S.t % 10 === 0) { let k = 0; for (let i = 0; i < N; i++) if (S.sea[i] && m.n[i]) m.n[i] *= .9; }
  if (st.ch === 2 && I.pop < 7 && I.com > 45) for (let i = 0; i < N; i++) if (m.n[i] > 0 && !S.sea[i]) m.n[i] *= 1.02;
  if (S.alert) { const a = S.alert; S.alert = null; if (st.ch >= 3) { push(S, a); } }
  if (st.ch === 3 && !S.nations.length) { m.civ = 0; m.g.brain = Math.max(m.g.brain, .75); m.g.hand = Math.max(m.g.hand, .4); X.derive(m); if (I.pop < 7) for (let i = 0; i < N; i++) if (m.n[i] > 0 && !S.sea[i]) m.n[i] = Math.max(m.n[i] * 1.03, .1); }
  if (st.ch === 3 && !S.favId) for (const n of S.nations) n.pop = Math.max(n.pop, .6);
  st.low = I.com < 45 && st.ch < 4 ? (st.low || 0) + 1 : 0; if (st.low > 16 && S.t > (st.lowT || 0) && st.picks) { st.low = 0; st.lowT = S.t + 300; push(S, { k: 'temp' }); }
  if (st.ch === 3 && S.nations.length && !S.favId) push(S, { k: 'fav' });
  if (S.favId && !F) { const c = S.nations.slice().sort((a, b) => b.pop - a.pop)[0]; if (c) { S.favId = c.id; c.faith = Math.max(c.faith, 15); c.tech = Math.max(c.tech, (st.favT || 0) - .8); st.eraSeen = Math.max(st.eraSeen, X.eraOf(c)); st.q = []; push(S, { k: 'fallen', a: st.favName || '他們' }); fresh(S); } else if (st.ch === 3) { S.favId = 0; m.civ = 0; m.g.brain = Math.max(m.g.brain, .75); m.g.hand = Math.max(m.g.hand, .4); X.derive(m); } }
  if (F) { st.favName = F.name; if (F.tech < (st.favT || 0) - .6) F.tech = st.favT - .6; st.favT = Math.max(st.favT || 0, F.tech); if (F.cells < 6 && F.hab > .1) F.pop = Math.max(F.pop, .4); const e = X.eraOf(F); if (e > st.eraSeen) { st.eraSeen = e; if ([1, 3, 5].includes(e) && st.ch === 3) push(S, { k: 'cul', e }); }
    if (S.prayers.some(p => p.n === F.id) && st.ch === 3 && S.t > (st.pr || 0)) { st.pr = S.t + 1500; push(S, { k: 'pray' }); }
    const w = S.wars.find(w => w.a.includes(F.id) || w.b.includes(F.id)); if (w && st.wk !== w.s) { st.wk = w.s; if (st.ch === 3) push(S, { k: 'war' }); }
    if (S.heat > 6 && !st.warm) { st.warm = 1; push(S, { k: 'warm' }); } if (S.stats.nukes && !st.nk) { st.nk = 1; push(S, { k: 'nuke' }); } }
  if (S.t > st.next && !st.q.length && (st.ch === 1 || st.ch === 2)) { st.next = S.t + 1500; const r = X.R(S), P = S.species.filter(s => s.carn && s.pop > 2), c = ['cold', 'hot']; if (P.length && !m.carn) c.push('hunt', 'hunt'); if (st.ch === 2) c.push('rock'); const k = c.filter(k => k !== st.last)[(r() * c.filter(k => k !== st.last).length) | 0]; st.last = k; st.next = S.t + 1500 + r() * 900; if (k === 'cold') S.winter += 9; if (k === 'hot') S.heat = Math.min(16, S.heat + 8); push(S, { k, p: P.length ? P[(r() * P.length) | 0].id : 0 }); }
}
function items(S) { const st = S.st, C = CH[st.ch]; if (!C) return []; return C.items.map(it => { const key = st.ch + it.id; let v = st.done[key] ? 1 : S.seeded ? clamp(it.v(S) || 0, 0, 1) : 0; if (v >= 1 && !st.done[key]) { st.done[key] = 1; st.just = it.x; S.power = Math.min(100, S.power + 10); } return Object.assign({ p: v, ok: v >= 1 }, it); }); }
/* 章節全部完成就前進，回傳新章節 */
function advance(S) {
  const st = S.st; if (st.ch > 4 || !S.seeded || !items(S).every(i => i.ok)) return null; const from = st.ch; st.ch++; st.offer = null; st.next = S.t + 420; const m = mine(S);
  if (st.ch === 2) { m.g.leg = Math.max(m.g.leg, .4); HU().init(S).un.leg = 1; for (let i = 0; i < N; i++) if (S.sea[i]) m.n[i] *= .2; for (let q = 0; q < 14; q++) { let b = -1, v = -1; for (let i = 0; i < N; i++) if (!S.sea[i] && m.n[i] < .1) { const z = S.V[i] + Math.exp(-((S.T[i] - m.g.topt) ** 2) / 90); if (z > v) { v = z; b = i; } } if (b >= 0) m.n[b] = .4; } X.derive(m); X.scoreAll(S, m); m.name = X.nameSp(S, m.g); }
  if (st.ch === 4) root.Space.init(S); X.log(S, `第 ${from + 1} 章完成：${CH[from].n}`, 3, info(S).c, 'star'); S.power = Math.min(100, S.power + 25); fresh(S); return st.ch;
}
/* 舊存檔接上新故事 */
function adopt(S) { init(S); if (!S.seeded) return S; const civ = S.species.filter(s => s.civ).sort((a, b) => b.pop - a.pop)[0], m = civ || S.species.slice().sort((a, b) => b.pop - a.pop)[0]; S.mineId = m.id; const st = S.st; st.body = 1; st.picks = 3; st.ch = S.nations.length ? 3 : m.g.lung > .35 ? 2 : 1; st.next = S.t + 300; if (st.ch === 3) { m.civ = 1; } st.old = 1; HU().init(S); const h = S.hunt; for (let c = 0; c <= Math.min(4, st.ch); c++) for (const u of HU().UNLOCK[c]) if (u && c < st.ch) h.un[u] = 1; h.dna = 60; return S; }
root.Story = { GET, CH, PART, PRESS, PLANS, init, info, mine, fav, evoReady, options, mutated, choose, card, tick, items, advance, adopt, push, pay, fresh };

/* ================= 宇宙貿易 ================= */
const GOODS = { ice: { n: '冰晶', b: 20, c: '#9fe4ee' }, moss: { n: '光苔', b: 34, c: '#8be06a' }, bone: { n: '古骨', b: 55, c: '#f3e2bd' }, iron: { n: '星鐵', b: 80, c: '#a9b0cc' }, song: { n: '歌貝', b: 120, c: '#f08fc0' } }, GKEYS = Object.keys(GOODS);
const TASTE = ['膽小', '愛炫耀', '很小氣', '好客', '迷信', '愛講冷笑話', '嚴肅', '愛睡覺'];
const Space = {
  GOODS, GKEYS,
  init(S) { const r = X.R(S), m = mine(S), c = S.st.cul, sp = S.st.sp = { money: 260 + 160 * (c.trade || 0), cap: 8, shield: c.war ? 1 : 0, cargo: {}, paid: {}, at: 0, day: 1, profit: 0, trips: 0, pl: [], gate: 0, seen: { 0: 1 } };
    const pos = [[.5, .8], [.2, .66], [.8, .62], [.42, .5], [.13, .36], [.68, .38], [.36, .22], [.86, .17]];
    pos.forEach(([x, y], i) => { const g = { plan: i ? (r() * 5) | 0 : m.g.plan, pat: r(), hue: i ? r() : m.g.hue, topt: 20 }; for (const k of X.GK) g[k] = r() * .8; g.size = .3 + r() * .6; g.lung = .8; g.leg = .4 + r() * .5; g.brain = .7 + r() * .3; g.hand = .5; g.eye = .4 + r() * .6; g.fin = r() * .3; if (!i) Object.assign(g, m.g);
      const mul = {}; for (const k of GKEYS) mul[k] = .7 + r() * .6; const ks = GKEYS.slice().sort(() => r() - .5); mul[ks[0]] = .42 + r() * .12; mul[ks[1]] = .6; mul[ks[2]] = 1.55 + r() * .3; mul[ks[3]] = 1.3; if (i === 0) { for (const k of GKEYS) mul[k] = 1; mul.ice = .5; mul.moss = .55; mul.song = 1.4; } if (i === 1) { mul.ice = 1.9; mul.moss = 1.1; mul.bone = .5; } if (i === 2) { mul.moss = 1.9; mul.ice = 1.2; mul.iron = .5; }
      const L = X.mkLang(S), nm = i ? X.mkWord(L, S, 2).hz : S.name.replace(/星$/, ''); sp.pl.push({ name: nm + '星', x, y, g, hue: r(), mul, wob: 0, mood: i ? 30 + (c.faith || 0) * 12 + (r() * 10 | 0) : 100, ally: 0, taste: TASTE[(r() * TASTE.length) | 0], want: ks[2] }); }); sp.pl[1].want = 'ice'; sp.pl[2].want = 'moss'; Space.newJob(S); },
  price(S, i, k) { const p = S.st.sp.pl[i], w = 1 + .16 * Math.sin(S.st.sp.day * .7 + i * 2 + GKEYS.indexOf(k) * 1.7); return Math.max(2, Math.round(GOODS[k].b * p.mul[k] * w)); },
  sellP(S, i, k) { const p = S.st.sp.pl[i]; return Math.round(Space.price(S, i, k) * (p.ally ? 1.05 : .93)); },
  load(S) { let v = 0; for (const k of GKEYS) v += S.st.sp.cargo[k] || 0; return v; },
  dist(S, a, b) { const p = S.st.sp.pl; return Math.max(1, Math.round(Math.hypot(p[a].x - p[b].x, (p[a].y - p[b].y) * 1.5) * 6)); },
  buy(S, k, n) { const sp = S.st.sp, c = Space.price(S, sp.at, k); n = Math.min(n, sp.cap - Space.load(S), Math.floor(sp.money / c)); if (n < 1) return 0; sp.money -= n * c; const h = sp.cargo[k] || 0; sp.paid[k] = ((sp.paid[k] || 0) * h + c * n) / (h + n); sp.cargo[k] = h + n; return n; },
  sell(S, k, n) { const sp = S.st.sp, p = sp.pl[sp.at], c = Space.sellP(S, sp.at, k); n = Math.min(n, sp.cargo[k] || 0); if (n < 1) return null; const gain = Math.round((c - (sp.paid[k] || 0)) * n); sp.cargo[k] -= n; sp.money += c * n; sp.profit += Math.max(0, gain); let md = 0; if (sp.at) { md = Math.ceil((k === p.want ? 2 : .6) * n); p.mood = Math.min(100, p.mood + md); } return { n, got: c * n, gain, md }; },
  /* 目前貨物去哪裡賣最好、或這裡買什麼最賺 */
  tip(S) { const sp = S.st.sp; let b = null; const held = GKEYS.filter(k => sp.cargo[k] > 0); if (held.length) { for (const k of held) for (let i = 0; i < sp.pl.length; i++) { const g = (Space.sellP(S, i, k) - (sp.paid[k] || 0)) / (Space.dist(S, sp.at, i) * .15 + 1); if (!b || g > b.g) b = { g, k, i, kind: 'sell', each: Math.round(Space.sellP(S, i, k) - (sp.paid[k] || 0)) }; } return b; }
    for (const k of GKEYS) { const c = Space.price(S, sp.at, k), q = Math.min(sp.cap, Math.floor(sp.money / c)); for (let i = 0; i < sp.pl.length; i++) if (i !== sp.at) { const e = Space.sellP(S, i, k) - c, g = e * q / (Space.dist(S, sp.at, i) * .2 + 1); if (!b || g > b.g) b = { g, k, i, kind: 'buy', each: e, q }; } } if (b && b.each <= 0) { let z = null; for (let i = 0; i < sp.pl.length; i++) if (i !== sp.at) for (const k of GKEYS) for (let j = 0; j < sp.pl.length; j++) { const e = Space.sellP(S, j, k) - Space.price(S, i, k); if (!z || e > z.e) z = { e, i }; } return { kind: 'go', i: z.i }; } return b; },
  go(S, i) { const sp = S.st.sp, d = Space.dist(S, sp.at, i), r = X.R(S); sp.day += d; sp.trips++; let inc = 0; for (const p of sp.pl) if (p.ally) inc += 18 * d; sp.money += inc; const o = { d, inc, ev: null }; if (sp.trips > 2 && r() < .3) { const k = ['pirate', 'wreck', 'sos'][(r() * 3) | 0]; o.ev = k; } sp.at = i; sp.seen[i] = 1; return o; },
  ev(S, k) { const sp = S.st.sp, p = sp.pl[sp.at], A = (label, sub, f, off) => ({ label, sub, cost: 0, f, off }); const fee = Math.max(30, Math.round(sp.money * .2));
    if (k === 'pirate') return { t: '海盜攔住你的船', art: 'ship', what: `「把 ${fee} 元交出來，不然搶光你的貨。」`, why: '載著貨的商船總會被盯上。', el: '', o: [A(`付 ${fee} 元`, '花錢消災', () => { sp.money = Math.max(0, sp.money - fee); return '海盜數了數錢，開走了'; }), A('用護盾撞過去', sp.shield ? '你有護盾，一定成功' : '沒有護盾，可能丟掉一半的貨', () => { if (sp.shield || X.R(S)() < .4) { sp.money += 80; return '海盜被撞飛，掉了 80 元'; } for (const q of GKEYS) sp.cargo[q] = Math.floor((sp.cargo[q] || 0) / 2); return '失敗了，一半的貨被搶走'; })] };
    if (k === 'wreck') return { t: '發現一艘漂流的舊船', art: 'ship', what: '船上沒有人，貨艙卻還是滿的。', why: '也許是很久以前別的文明留下的。', el: '', o: [A('進去看看', '可能有錢，也可能什麼都沒有', () => { const v = 60 + (X.R(S)() * 160 | 0); sp.money += v; return `找到 ${v} 元和一首沒聽過的歌`; }), A('讓它繼續漂', '', () => '你對舊船敬了個禮')] };
    return { t: `${p.name}的船在求救`, art: 'ship', what: '他們的引擎壞了，需要 60 元的零件。', why: '宇宙很大，能剛好遇到的只有你。', el: '', o: [A('給他們 60 元', `${p.name}的友好度大增`, () => { sp.money -= 60; p.mood = Math.min(100, p.mood + 22); return `他們說會記得你。${p.name}友好度 +22`; }, sp.money < 60), A('假裝沒看到', '友好度會下降', () => { p.mood = Math.max(0, p.mood - 10); return '他們看著你的船飛走'; })] }; },
  newJob(S) { const sp = S.st.sp, r = X.R(S), i = 1 + (r() * (sp.pl.length - 1) | 0), ks = GKEYS.filter(k => sp.pl[i].mul[k] > 1.05), k = ks[(r() * ks.length) | 0] || 'ice', n = 2 + (r() * 3 | 0); sp.job = { i, k, n, pay: Math.round(GOODS[k].b * n * 1.1 + 60) }; },
  job(S) { const sp = S.st.sp, j = sp.job; if (!j || sp.at !== j.i || (sp.cargo[j.k] || 0) < j.n) return null; sp.cargo[j.k] -= j.n; const v = j.pay + Math.round(j.n * GOODS[j.k].b * 1.2); sp.money += v; sp.profit += j.pay; sp.pl[j.i].mood = Math.min(100, sp.pl[j.i].mood + 24); Space.newJob(S); return v; },
  UP: { cap1: { x: '大貨艙', d: '一次載 14 箱', c: 350 }, cap2: { x: '超大貨艙', d: '一次載 24 箱', c: 900 }, shield: { x: '護盾', d: '不怕海盜', c: 300 } },
  up(S, k) { const sp = S.st.sp, u = Space.UP[k]; if (sp.money < u.c) return false; sp.money -= u.c; if (k === 'cap1') sp.cap = 14; if (k === 'cap2') sp.cap = 24; if (k === 'shield') sp.shield = 1; return true; }
};
root.Space = Space;
})(typeof window !== 'undefined' ? window : globalThis);
