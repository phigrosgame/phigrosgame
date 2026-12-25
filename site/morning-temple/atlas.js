// 廟宇用的貼圖集：彩繪、匾額、石板、琉璃瓦、門神底、對聯…全部在一張畫布上畫出來。
export const S = 4096;
const FONT = '"Noto Sans TC","Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",sans-serif';
const SERIF = '"Noto Serif TC","Noto Serif CJK TC","Songti TC","Noto Sans TC",serif';

let rnd = mulberry(8888);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = (a, b) => a + rnd() * (b - a);
const pick = a => a[Math.floor(rnd() * a.length)];
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const GOLD = '#e8b54a', GOLD2 = '#ffd77a', RED = '#b3241c', DRED = '#7a1410', BLUE = '#1f4f8f', TEAL = '#1d7a6b', GREEN = '#3f8a3a', INK = '#1b1b1b';

function txt(c, s, x, y, size, col, o = {}) {
  c.save(); c.font = `${o.w || 900} ${size}px ${o.serif ? SERIF : FONT}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (o.stroke) { c.lineWidth = o.stroke; c.strokeStyle = o.sc || '#000'; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y); c.restore();
}
function vtxt(c, s, x, y0, size, col, o) { [...s].forEach((ch, i) => txt(c, ch, x, y0 + i * size * 1.06, size, col, o)); }
function speckle(c, w, h, n, col, r = 2) { c.fillStyle = col; for (let i = 0; i < n; i++) c.fillRect(R(0, w), R(0, h), R(0.5, r), R(0.5, r)); }
// 雲紋
function cloudScroll(c, x, y, r, col, lw = 3) {
  c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round';
  c.beginPath(); for (let a = 0; a < 9; a += 0.2) { const rr = r * (1 - a / 10); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; a ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke();
}
// 蓮花
function lotus(c, x, y, r, col, col2) {
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.fillStyle = i % 2 ? col : col2; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.55, r * 0.22, a, 0, 7); c.fill(); }
  c.fillStyle = GOLD2; c.beginPath(); c.arc(x, y, r * 0.28, 0, 7); c.fill();
}

const P = {};
P.white = (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); };
// 彩繪橫樑：藍綠底、金邊、中間「包巾」花樣、兩端雲紋
function beamPaint(base, mid) {
  return (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    c.fillStyle = GOLD; c.fillRect(0, 0, w, h * 0.08); c.fillRect(0, h * 0.92, w, h * 0.08);
    c.fillStyle = DRED; c.fillRect(0, h * 0.08, w, h * 0.04); c.fillRect(0, h * 0.88, w, h * 0.04);
    // 中央包巾
    c.fillStyle = mid; c.beginPath(); c.moveTo(w * 0.3, h * 0.12); c.lineTo(w * 0.7, h * 0.12); c.lineTo(w * 0.62, h * 0.5); c.lineTo(w * 0.7, h * 0.88); c.lineTo(w * 0.3, h * 0.88); c.lineTo(w * 0.38, h * 0.5); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 5; c.stroke();
    lotus(c, w / 2, h / 2, h * 0.25, '#e05a7a', '#ffb3c6');
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) cloudScroll(c, w / 2 + s * (w * 0.08 + k * h * 0.22), h / 2 + (k % 2 ? -1 : 1) * h * 0.18, h * 0.1, GOLD2, 3);
    // 兩端
    for (const x0 of [0, w * 0.82]) {
      c.fillStyle = TEAL; c.fillRect(x0, h * 0.12, w * 0.18, h * 0.76);
      for (let k = 0; k < 4; k++) { c.strokeStyle = k % 2 ? '#fff' : GOLD; c.lineWidth = 3; c.beginPath(); c.arc(x0 + w * 0.09, h / 2, h * (0.08 + k * 0.07), 0, 7); c.stroke(); }
    }
    for (let x = w * 0.2; x < w * 0.3; x += 14) { c.fillStyle = GOLD; c.beginPath(); c.arc(x, h / 2, 4, 0, 7); c.fill(); }
    for (let x = w * 0.71; x < w * 0.81; x += 14) { c.fillStyle = GOLD; c.beginPath(); c.arc(x, h / 2, 4, 0, 7); c.fill(); }
  };
}
P.beamA = beamPaint(BLUE, '#2f6fbf');
P.beamB = beamPaint(TEAL, RED);
P.beamC = beamPaint(DRED, BLUE);
// 斗拱彩繪小塊
P.bracket = (c, w, h) => {
  c.fillStyle = TEAL; c.fillRect(0, 0, w, h);
  c.fillStyle = GOLD; c.fillRect(0, 0, w, 6); c.fillRect(0, h - 6, w, 6); c.fillRect(0, 0, 6, h); c.fillRect(w - 6, 0, 6, h);
  c.fillStyle = '#e8f0ff'; c.beginPath(); c.arc(w / 2, h / 2, h * 0.28, 0, 7); c.fill();
  c.fillStyle = BLUE; c.beginPath(); c.arc(w / 2, h / 2, h * 0.18, 0, 7); c.fill();
  cloudScroll(c, w / 2, h / 2, h * 0.14, GOLD2, 2);
};
P.bracketRed = (c, w, h) => { c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = GOLD; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5); for (let k = 0; k < 3; k++) cloudScroll(c, w * (0.25 + k * 0.25), h / 2, h * 0.2, GOLD2, 2.5); };
// 匾額
P.plaque = (c, w, h) => {
  c.fillStyle = '#16305e'; c.fillRect(0, 0, w, h);
  c.strokeStyle = GOLD; c.lineWidth = 18; c.strokeRect(9, 9, w - 18, h - 18);
  c.lineWidth = 4; c.strokeRect(32, 32, w - 64, h - 64);
  for (let i = 0; i < 10; i++) cloudScroll(c, 50 + i * (w - 100) / 9, 20, 10, GOLD2, 2);
  txt(c, '晨光宮', w / 2, h / 2 + 6, h * 0.58, GOLD2, { serif: true, stroke: 6, sc: '#6b4a10' });
};
// 柱上對聯（金字黑底）
function colCouplet(s) { return (c, w, h) => { c.fillStyle = '#121212'; c.fillRect(0, 0, w, h); c.strokeStyle = GOLD; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); const n = [...s].length; vtxt(c, s, w / 2, h / (n + 0.5) * 0.75, Math.min(w * 0.72, h / n * 0.88), GOLD2, { serif: true }); }; }
P.cplL = colCouplet('晨鐘響徹千山外');
P.cplR = colCouplet('光照祥雲萬戶春');
// 石板地
P.stone = (c, w, h) => {
  c.fillStyle = '#7c776e'; c.fillRect(0, 0, w, h);
  const s = 128;
  for (let y = 0; y < h; y += s / 2) for (let x = -s; x < w; x += s) {
    const ox = (y / (s / 2)) % 2 ? s / 2 : 0;
    c.fillStyle = hsl(R(30, 45), R(6, 14), R(58, 70)); c.fillRect(x + ox + 3, y + 3, s - 6, s / 2 - 6);
    speckle(c, w, h, 0, '#000');
  }
  speckle(c, w, h, 5000, 'rgba(0,0,0,0.12)', 2.5); speckle(c, w, h, 3000, 'rgba(255,255,255,0.1)', 2);
};
P.stoneBlock = (c, w, h) => {
  c.fillStyle = '#8d877c'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = -64; x < w; x += 128) { const ox = (y / 64) % 2 ? 64 : 0; c.fillStyle = hsl(R(28, 40), R(6, 12), R(55, 66)); c.fillRect(x + ox + 2, y + 2, 124, 60); }
  speckle(c, w, h, 4000, 'rgba(0,0,0,0.12)', 2.5);
};
// 石雕牆堵：花鳥浮雕
P.stoneCarve = (c, w, h) => {
  c.fillStyle = '#6f7472'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#4a4f4d'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20);
  c.fillStyle = '#878c89'; c.fillRect(24, 24, w - 48, h - 48);
  c.strokeStyle = '#5a5f5d'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(40, h - 40); c.bezierCurveTo(w * 0.3, h * 0.3, w * 0.5, h * 0.8, w - 50, h * 0.35); c.stroke();
  for (let i = 0; i < 9; i++) { const x = R(50, w - 50), y = R(50, h - 50); c.fillStyle = '#9ba09d'; c.beginPath(); c.ellipse(x, y, 16, 8, R(0, 3), 0, 7); c.fill(); c.strokeStyle = '#5a5f5d'; c.lineWidth = 2; c.stroke(); }
  lotus(c, w * 0.7, h * 0.4, 30, '#9ba09d', '#7d8280');
  c.fillStyle = '#5a5f5d'; c.beginPath(); c.ellipse(w * 0.32, h * 0.42, 26, 14, -0.4, 0, 7); c.fill(); // 鳥
  c.beginPath(); c.moveTo(w * 0.32 + 20, h * 0.4); c.lineTo(w * 0.32 + 44, h * 0.34); c.lineTo(w * 0.32 + 22, h * 0.45); c.fill();
  speckle(c, w, h, 2500, 'rgba(0,0,0,0.12)');
};
// 琉璃瓦底（板瓦）
P.roofBase = (c, w, h) => {
  for (let x = 0; x < w; x += 32) { const g = c.createLinearGradient(x, 0, x + 32, 0); g.addColorStop(0, '#8a3a12'); g.addColorStop(0.5, '#c65a1e'); g.addColorStop(1, '#8a3a12'); c.fillStyle = g; c.fillRect(x, 0, 32, h); }
  for (let y = 0; y < h; y += 24) { c.fillStyle = 'rgba(60,20,0,0.35)'; c.fillRect(0, y, w, 3); }
};
P.redLacquer = (c, w, h) => { c.fillStyle = RED; c.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(${R(80, 140)},10,10,0.08)`; c.fillRect(R(0, w), R(0, h), R(2, 30), 2); } };
// 門板（紅底、金色門環底座、門神衣服般的紋樣邊框）
P.door = (c, w, h) => {
  c.fillStyle = RED; c.fillRect(0, 0, w, h);
  c.strokeStyle = GOLD; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28);
  c.lineWidth = 3; c.strokeRect(28, 28, w - 56, h - 56);
  for (let k = 0; k < 6; k++) cloudScroll(c, 40 + (k % 2) * (w - 80), 60 + Math.floor(k / 2) * (h - 120) / 2, 12, GOLD2, 2);
};
// 山花（屋頂側面三角）
P.gable = (c, w, h) => {
  c.fillStyle = '#efe3c4'; c.fillRect(0, 0, w, h);
  c.fillStyle = BLUE; c.fillRect(0, h * 0.75, w, h * 0.25);
  for (let i = 0; i < 6; i++) cloudScroll(c, w * (0.1 + i * 0.16), h * 0.87, h * 0.07, GOLD2, 3);
  lotus(c, w / 2, h * 0.45, h * 0.16, '#d9486e', '#ffb3c6');
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) cloudScroll(c, w / 2 + s * (w * 0.12 + k * w * 0.07), h * 0.45 + (k % 2 ? 1 : -1) * 18, 16, TEAL, 4);
};
// 天花彩繪
P.ceiling = (c, w, h) => {
  c.fillStyle = '#16305e'; c.fillRect(0, 0, w, h);
  const s = w / 4;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
    c.strokeStyle = GOLD; c.lineWidth = 5; c.strokeRect(x + 4, y + 4, s - 8, s - 8);
    c.fillStyle = TEAL; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * 0.32, 0, 7); c.fill();
    lotus(c, x + s / 2, y + s / 2, s * 0.22, '#e05a7a', '#ffd0dc');
  }
};
P.redCloth = (c, w, h) => {
  c.fillStyle = '#c2201a'; c.fillRect(0, 0, w, h);
  c.fillStyle = GOLD; c.fillRect(0, h * 0.82, w, h * 0.06);
  for (let x = 20; x < w; x += 40) { c.beginPath(); c.moveTo(x, h * 0.88); c.lineTo(x + 10, h); c.lineTo(x - 10, h); c.fillStyle = GOLD2; c.fill(); }
  lotus(c, w / 2, h * 0.42, h * 0.22, GOLD, GOLD2);
  txt(c, '晨', w / 2, h * 0.42, h * 0.2, DRED, { serif: true });
};
P.grass = (c, w, h) => { c.fillStyle = '#4f7f35'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { c.fillStyle = hsl(R(80, 115), R(35, 55), R(25, 48)); c.fillRect(R(0, w), R(0, h), 2, R(3, 9)); } };
P.rock = (c, w, h) => { c.fillStyle = '#8a7f72'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = hsl(R(20, 40), R(8, 18), R(35, 60)); c.beginPath(); c.ellipse(R(0, w), R(0, h), R(20, 70), R(8, 25), R(-0.3, 0.3), 0, 7); c.fill(); } speckle(c, w, h, 4000, 'rgba(0,0,0,0.15)', 3); };
P.bark = (c, w, h) => { c.fillStyle = '#6b5442'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { c.fillStyle = `rgba(30,20,10,${R(0.1, 0.4)})`; c.fillRect(x, 0, R(2, 4), h); } };
P.leaves = (c, w, h) => {
  // 先把整塊鋪成葉子的顏色（透明度 0），避免縮小時邊緣出現白邊；再畫葉片
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const x = R(14, w - 14), y = R(14, h - 14); if (Math.hypot(x - w / 2, y - h / 2) > w * 0.47) continue;
    c.fillStyle = hsl(R(85, 130), R(40, 62), R(24, 46)); c.beginPath(); c.ellipse(x, y, R(7, 13), R(3.5, 6), R(0, 3.14), 0, 7); c.fill();
  }
};
P.cloud = (c, w, h) => {
  c.clearRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = w * (0.12 + rnd() * 0.76), y = h * (0.45 + Math.sin(i) * 0.12), r = R(30, 70); const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,250,245,1)'); g.addColorStop(0.7, 'rgba(255,240,235,0.9)'); g.addColorStop(1, 'rgba(255,230,225,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
};
P.lanternTxt = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#9e1010'); g.addColorStop(0.5, '#ff3b2f'); g.addColorStop(1, '#9e1010');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += w / 8) { c.fillStyle = 'rgba(80,0,0,0.25)'; c.fillRect(x, 0, 2, h); }
  txt(c, '晨光宮', w / 4, h / 2, h * 0.22, INK, { serif: true });
  txt(c, '平安', w * 0.75, h / 2, h * 0.26, INK, { serif: true });
  c.fillStyle = GOLD; c.fillRect(0, 0, w, h * 0.06); c.fillRect(0, h * 0.94, w, h * 0.06);
};
P.skyLantern = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffcf6b'); g.addColorStop(1, '#ff7a2f'); c.fillStyle = g; c.fillRect(0, 0, w, h); txt(c, '福', w / 2, h / 2, h * 0.45, '#9a2a10', { serif: true }); };
P.banner = (c, w, h) => { c.fillStyle = '#f4c430'; c.fillRect(0, 0, w, h); c.fillStyle = RED; c.fillRect(0, 0, w, h * 0.06); c.fillRect(0, h * 0.94, w, h * 0.06); vtxt(c, '風調雨順', w / 2, h * 0.16, Math.min(w * 0.6, h * 0.17), RED, { serif: true }); };
P.banner2 = (c, w, h) => { c.fillStyle = RED; c.fillRect(0, 0, w, h); c.fillStyle = GOLD; c.fillRect(0, 0, w, h * 0.06); c.fillRect(0, h * 0.94, w, h * 0.06); vtxt(c, '國泰民安', w / 2, h * 0.16, Math.min(w * 0.6, h * 0.17), GOLD2, { serif: true }); };
P.bronze = (c, w, h) => {
  c.fillStyle = '#5b4a2a'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += h / 4) { c.fillStyle = '#7a6436'; c.fillRect(0, y, w, 6); }
  for (let i = 0; i < 8; i++) cloudScroll(c, w * (0.06 + i * 0.125), h * 0.5, h * 0.14, '#a68a4a', 4);
  speckle(c, w, h, 1500, 'rgba(120,160,110,0.18)', 3);
};
P.statueRobe = (c, w, h) => { c.fillStyle = '#d4a017'; c.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) cloudScroll(c, R(10, w - 10), R(10, h - 10), R(8, 16), '#fff1b0', 2.5); c.fillStyle = '#b12a1e'; c.fillRect(0, h * 0.7, w, h * 0.08); };
P.paper = (c, w, h) => { c.fillStyle = '#fff3d0'; c.fillRect(0, 0, w, h); c.strokeStyle = RED; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8); vtxt(c, '平安', w / 2, h * 0.3, w * 0.5, RED, { serif: true }); };
P.sky = (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); };

const SIZES = {
  white: [16, 16], beamA: [1024, 128], beamB: [1024, 128], beamC: [1024, 128], bracket: [128, 128], bracketRed: [256, 96], plaque: [768, 256],
  cplL: [96, 768], cplR: [96, 768], stone: [512, 512], stoneBlock: [512, 512], stoneCarve: [384, 256], roofBase: [256, 256], redLacquer: [256, 256],
  door: [256, 512], gable: [512, 256], ceiling: [512, 512], redCloth: [512, 256], grass: [512, 512], rock: [512, 512], bark: [128, 256], leaves: [256, 256],
  cloud: [512, 256], lanternTxt: [256, 128], skyLantern: [128, 128], banner: [128, 512], banner2: [128, 512], bronze: [512, 128], statueRobe: [256, 256], paper: [64, 128], sky: [16, 16],
};

export function buildAtlas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  const names = Object.keys(SIZES).sort((a, b) => SIZES[b][1] - SIZES[a][1]);
  const reg = {}; let x = 8, y = 8, rowH = 0; const pad = 10;
  for (const n of names) {
    const [w, h] = SIZES[n];
    if (x + w + pad > S) { x = 8; y += rowH + pad; rowH = 0; }
    const t = document.createElement('canvas'); t.width = w; t.height = h;
    try { P[n](t.getContext('2d'), w, h); } catch (e) { console.warn('paint', n, e); }
    c.drawImage(t, x, y);
    c.drawImage(t, 0, 0, w, 1, x, y - 3, w, 3); c.drawImage(t, 0, h - 1, w, 1, x, y + h, w, 3);
    c.drawImage(t, 0, 0, 1, h, x - 3, y, 3, h); c.drawImage(t, w - 1, 0, 1, h, x + w, y, 3, h);
    const e = 1.5;
    reg[n] = { u0: (x + e) / S, u1: (x + w - e) / S, v0: 1 - (y + h - e) / S, v1: 1 - (y + e) / S };
    x += w + pad; rowH = Math.max(rowH, h);
  }
  return { canvas: cv, reg, used: y + rowH };
}
