/* 像素美術：全部由程式依基因、時代畫出來，沒有任何圖片檔 */
(function () {
'use strict';
const { W, H, N, LAT, clamp } = Sim;
const hsl = (h, s, l) => { h = ((h % 1) + 1) % 1; const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

/* ---- 像素畫布 ---- */
function Grid(S) { this.S = S; this.d = new Array(S * S).fill(null); }
Grid.prototype = {
  p(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 1 && y >= 1 && x < this.S - 1 && y < this.S - 1) this.d[y * this.S + x] = c; },
  ell(cx, cy, rx, ry, f) { const S = this.S; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / (rx + .3), v = (y - cy) / (ry + .3); if (u * u + v * v <= 1) { const c = typeof f === 'function' ? f(u, v, x, y) : f; if (c) this.p(x, y, c); } } },
  line(x0, y0, x1, y1, c, w) { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.4)); w = w || 1; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) this.p(x + a - (w - 1) / 2, y + b - (w - 1) / 2, c); } },
  tri(a, b, c, col) { const x0 = Math.floor(Math.min(a[0], b[0], c[0])), x1 = Math.ceil(Math.max(a[0], b[0], c[0])), y0 = Math.floor(Math.min(a[1], b[1], c[1])), y1 = Math.ceil(Math.max(a[1], b[1], c[1])); const s = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = s(a, b, x, y), v = s(b, c, x, y), w = s(c, a, x, y); if ((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)) this.p(x, y, typeof col === 'function' ? col(x, y) : col); } },
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.p(x + i, y + j, c); },
  outline(c) { const S = this.S, o = this.d.slice(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!o[y * S + x]) { if ((x && o[y * S + x - 1]) || (x < S - 1 && o[y * S + x + 1]) || (y && o[(y - 1) * S + x]) || (y < S - 1 && o[(y + 1) * S + x])) this.d[y * S + x] = c; } },
  canvas() { const S = this.S, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), im = g.createImageData(S, S); for (let i = 0; i < S * S; i++) { const c = this.d[i]; if (c) { im.data[i*4] = c[0]; im.data[i*4+1] = c[1]; im.data[i*4+2] = c[2]; im.data[i*4+3] = c[3] == null ? 255 : c[3]; } } g.putImageData(im, 0, 0); return cv; }
};

/* ---- 生物：每個部位都對應一個真的有作用的基因 ---- */
function creature(g, S, fr, civ) {
  const G = new Grid(S), u = v => v * S, h = g.hue;
  const c1 = hsl(h, .62, .56), c2 = hsl(h + .02, .6, .4), c3 = hsl(h - .03, .7, .72), belly = hsl(h + .06, .5, .83), dk = hsl(h, .5, .13), acc = hsl(h + .42 + g.pat * .2, .66, .56), acd = hsl(h + .42 + g.pat * .2, .6, .4), wht = [255, 250, 236], ink = [28, 18, 30];
  const pat = (x, y) => g.pat < .33 ? ((x + (y >> 1)) % 4 === 0) : g.pat < .66 ? ((x * 7 + y * 5) % 11 < 2) : false;
  const body = (uu, v, x, y) => v > .5 ? (g.fur > .4 || g.pat > .5 ? belly : c2) : v < -.45 && uu < .5 ? c3 : pat(x, y) ? c2 : c1;
  const eye = (x, y, r) => { if (g.eye < .12) return; const q = Math.max(1, Math.round(r)); if (q < 2 && S < 26) { G.p(x, y, ink); if (g.eye > .5) G.p(x - 1, y, wht); return; } G.ell(x, y, q * .75, q * .75, wht); G.rect(Math.round(x), Math.round(y - q * .3), Math.max(1, q >> 1), Math.max(1, q >> 1), ink); };
  const z = (.62 + .38 * g.size) * (g.plan || (g.lung > .35 && g.leg > .3 && g.brain > .56 && g.hand > .33) ? 1 : 1.32), wing = smooth(g.wing), b = fr ? 1 : 0;

  if (g.size < .1 && g.leg < .3 && g.fin < .35) {            /* 細胞 */
    const cx = u(.5), cy = u(.52), r = u(.24 + g.size * .9);
    for (let a = 0; a < 10; a++) { const t = a / 10 * 6.28 + b * .25; G.line(cx + Math.cos(t) * r * .9, cy + Math.sin(t) * r * .9, cx + Math.cos(t) * r * 1.35, cy + Math.sin(t) * r * 1.35, c2); }
    G.ell(cx, cy, r * (b ? 1.06 : 1), r * (b ? .95 : 1), (p, q) => p * p + q * q > .68 ? c3 : c1); G.ell(cx + r * .2, cy + r * .1, r * .36, r * .36, acc); G.ell(cx - r * .4, cy - r * .35, r * .16, r * .16, wht);
    eye(cx - r * .3, cy, u(.08)); G.outline(dk); return G.canvas();
  }
  const land = g.lung > .35 && g.leg > .3, up = !g.plan && land && g.brain > .56 && g.hand > .33;
  if (up) {                                                   /* 直立 */
    const f = u(.9), bw = u(.13 * z + .03), bh = u(.17 * z + .03), hy = f - u(.24 * z) - bh * 1.7, hr = u(.13 + .1 * g.brain) * .92, cx = u(.48), lw = Math.max(1, Math.round(u(.06)));
    if (wing > .3) { const k = b ? .1 : -.08; G.tri([cx - bw * .6, f - u(.24 * z) - bh * 1.4], [u(.08), f - u(.62 + k)], [cx - bw * .4, f - u(.2)], acc); }
    if (g.fin > .4) G.tri([cx - bw, f - u(.2)], [u(.12), f - u(.06)], [cx - bw, f - u(.1)], acd);
    else G.line(cx - bw * .7, f - u(.2 * z), u(.2), f - u(.12 + b * .04), c2, lw);
    G.line(cx - bw * .5, f - u(.2 * z), cx - bw * .6 - b, f, c2, lw); G.line(cx + bw * .5, f - u(.2 * z), cx + bw * .6 + b, f, c2, lw);
    G.ell(cx, f - u(.2 * z) - bh * .8, bw, bh, (p, q, x, y) => p > -.3 && p < .5 && q > -.4 ? belly : body(p, q * .5, x, y));
    if (civ != null) G.rect(cx - bw, f - u(.2 * z) - bh * .5, Math.round(bw * 2), Math.max(1, Math.round(u(.09))), acc);
    if (g.shell > .45) G.ell(cx - bw * .7, f - u(.2 * z) - bh * .8, bw * .8, bh, acd);
    const ay = f - u(.2 * z) - bh * 1.3; G.line(cx + bw * .6, ay, u(.76), ay + u(b ? -.04 : .06), c1, lw); G.line(cx - bw * .5, ay, cx - bw * 1.4, ay + bh, c2, lw);
    if (civ != null) { const hx = u(.78), t = civ; if (t < 2) { G.line(hx, u(.3), hx, f, [140, 94, 58], 1); G.rect(hx - 1, u(.26), 3, 3, [190, 190, 200]); } else if (t < 5) { G.line(hx, u(.24), hx, ay + u(.1), [220, 226, 236], Math.max(1, lw - 1)); G.rect(hx - 2, ay + u(.04), 5, 1, [210, 160, 60]); } else { G.rect(hx - 1, ay - u(.05), Math.max(3, u(.1)), Math.max(3, u(.13)), [60, 66, 84]); G.rect(hx, ay - u(.03), Math.max(1, u(.05)), Math.max(1, u(.07)), [130, 240, 220]); } }
    G.ell(cx + u(.03), hy, hr * 1.08, hr, body); if (g.fur > .45) for (let i = -2; i <= 2; i++) G.line(cx + i * hr * .4, hy - hr * .8, cx + i * hr * .5, hy - hr * 1.3, c2);
    if (g.horn > .4) { G.line(cx - hr * .5, hy - hr * .7, cx - hr * .8, hy - hr * 1.6, wht, Math.max(1, lw - 1)); G.line(cx + hr * .7, hy - hr * .7, cx + hr * 1.1, hy - hr * 1.6, wht, Math.max(1, lw - 1)); }
    if (g.jaw > .45) { const jy = hy + hr * .5; G.line(cx + hr * .3, jy, cx + hr * 1.1, jy, ink); G.p(cx + hr * .5, jy + 1, wht); G.p(cx + hr * .9, jy + 1, wht); }
    eye(cx + hr * .55, hy - hr * .05, hr * (.35 + g.eye * .3)); if (S > 26) eye(cx - hr * .15, hy - hr * .05, hr * (.35 + g.eye * .3));
    G.outline(dk); return G.canvas();
  }
  if (g.plan) return plan(G, S, g, fr, land, civ, { c1, c2, c3, belly, dk, acc, acd, wht, ink, body, eye, u, z, wing, b });
  const water = !land && !(wing > .5 && g.lung > .3), long = g.size < .2 && g.shell < .4 ? 1.15 : 1;
  const rx = u(.23 * z) * long, ry = u((water ? .15 : .145) * z + (g.shell > .5 ? .02 : 0)) * (long > 1 ? .8 : 1), legL = land ? u(.09 + .13 * g.leg) : g.leg > .3 ? u(.08) : 0;
  const cx = u(.46), cy = land ? u(.88) - legL - ry : u(.54) + (water && b ? 1 : 0), hr = u(.1 * z + .05 * g.brain + .02), hx = cx + rx * (water ? .75 : 1.02), hy = cy - (land ? ry * .75 + hr * .3 : 0), lw = Math.max(1, Math.round(u(.045 + g.size * .03)));
  if (water || g.fin > .4) { const k = rx * (.35 + g.fin * .5); G.tri([cx - rx * .8, cy], [cx - rx - k, cy - ry * (.5 + g.fin) + (b ? 1 : -1)], [cx - rx - k * .9, cy + ry * (.5 + g.fin) + (b ? 1 : -1)], acc); if (g.fin > .3) G.tri([cx - rx * .4, cy - ry * .8], [cx - rx * .5, cy - ry * (1.2 + g.fin * .8)], [cx + rx * .4, cy - ry * .8], acd); }
  else G.line(cx - rx * .8, cy, cx - rx * 1.6, cy - ry * (b ? .2 : .6), c2, lw);
  if (legL) { const n = g.fur > .4 || g.size > .5 || wing > .5 ? (wing > .5 && g.fur > .3 ? 1 : 2) : 3; for (let i = 0; i < n; i++) { const x = cx - rx * .65 + (n === 1 ? rx * .7 : rx * 1.35 * i / (n - 1)), s = (i + b) % 2 ? 1 : -1, y0 = cy + ry * .5, y1 = cy + ry + legL - 1; G.line(x + lw * .8, y0, x + lw * .8 - s * u(.03), y1, dk.map((v, q) => (v + c2[q]) >> 1), lw); G.line(x, y0, x + s * u(.03), y1, c2, lw); } }
  if (wing > .3) { const wy = b ? -1 : .55; G.tri([cx - rx * .4, cy - ry * .4], [cx - rx * 1.1, cy + wy * u(.34) * wing], [cx + rx * .5, cy - ry * .3], acd); }
  G.ell(cx, cy, rx, ry, body);
  if (g.fur > .45) for (let x = -rx; x < rx; x += 2) { G.p(cx + x, cy + ry * Math.sqrt(1 - (x / rx) ** 2) + 1, belly); G.p(cx + x + 1, cy - ry * Math.sqrt(1 - (x / rx) ** 2) - 1, c2); }
  if (g.shell > .35) G.ell(cx - rx * .05, cy - ry * .35, rx * .9, ry * (.7 + g.shell * .5), (p, q, x) => q > .35 ? null : (x % 4 === 0 ? acd : q < -.5 ? hsl(h + .42 + g.pat * .2, .7, .7) : acc));
  if (land) G.line(cx + rx * .7, cy - ry * .2, hx, hy, c1, Math.max(2, Math.round(hr)));
  G.ell(hx, hy, hr * 1.1, hr, body);
  if (g.jaw > .3) { const jl = hr * (.8 + g.jaw); G.ell(hx + hr * .7, hy + hr * .35, jl * .8, hr * .45, c1); G.line(hx + hr * .3, hy + hr * .4, hx + hr * .6 + jl * .8, hy + hr * .4, ink); if (g.jaw > .5) for (let i = 0; i < 3; i++) G.p(hx + hr * .7 + i * Math.max(2, jl * .3), hy + hr * .4 + 1, wht); }
  if (g.horn > .35) { G.line(hx + hr * .2, hy - hr * .7, hx + hr * .7, hy - hr * (1.2 + g.horn), wht, Math.max(1, lw - 1)); G.line(hx - hr * .3, hy - hr * .7, hx - hr * .1, hy - hr * (1.2 + g.horn), wht, Math.max(1, lw - 1)); }
  eye(hx + hr * .35, hy - hr * .15, hr * (.4 + g.eye * .45));
  if (wing > .3) { const wy = b ? -1 : .5; G.tri([cx - rx * .15, cy - ry * .5], [cx - rx * .7, cy + wy * u(.4) * wing], [cx + rx * .6, cy - ry * .2], (x, y) => (x + y) % 5 === 0 ? acd : acc); }
  if (g.hand > .4 && !water) { const ay = cy + ry * .1; G.line(cx + rx * .7, ay, cx + rx * 1.3, ay + u(b ? .02 : .08), c2, lw); }
  if (g.hand > .4 && water) for (let i = 0; i < 3; i++) G.line(cx + rx * (.1 + i * .3), cy + ry * .7, cx + rx * (.0 + i * .4) + b, cy + ry * 1.7, acc, 1);
  G.outline(dk); return G.canvas();
}
/* 其他四種身體藍圖：水母、節肢、蛇形、觸手 */
function plan(G, S, g, fr, land, civ, C) {
  const { c1, c2, c3, belly, dk, acc, acd, wht, ink, body, eye, u, z, wing, b } = C, P = g.plan, lw = Math.max(1, Math.round(u(.05))), cx = u(.48), er = u(.05 + .07 * g.eye), cr = (x, y) => { if (g.brain > .55) { G.ell(x, y, u(.11 * z), u(.09 * z), c3); } };
  const horns = (x, y, r) => { if (g.horn > .35) { G.line(x - r * .5, y, x - r * .9, y - u(.1 + .08 * g.horn), wht, lw > 1 ? lw - 1 : 1); G.line(x + r * .5, y, x + r * .9, y - u(.1 + .08 * g.horn), wht, lw > 1 ? lw - 1 : 1); } };
  const mouth = (x, y, w) => { if (g.jaw > .35) { G.line(x - w, y, x + w, y, ink); if (g.jaw > .5) { G.p(x - w * .5, y + 1, wht); G.p(x + w * .5, y + 1, wht); } } };
  const wings = (x, y) => { if (wing > .3) { const k = b ? -.26 : .1; G.tri([x - u(.05), y], [x - u(.38), y + u(k)], [x - u(.12), y + u(.14)], acc); G.tri([x + u(.05), y], [x + u(.38), y + u(k)], [x + u(.12), y + u(.14)], acc); } };
  const tool = (x, y) => { if (civ != null) { if (civ < 2) { G.line(x, y - u(.2), x, y + u(.18), [140, 94, 58]); G.rect(x - 1, y - u(.24), 3, 3, [190, 190, 200]); } else if (civ < 5) G.line(x, y - u(.26), x, y, [220, 226, 236], lw); else G.rect(x - 1, y - u(.1), Math.max(3, u(.09)), Math.max(3, u(.12)), [130, 240, 220]); } };
  if (P === 1) {                                              /* 水母 → 菇 */
    const r = u(.25 * z + .05), cy = land ? u(.42) : u(.4) + b; wings(cx, cy);
    if (land) { G.rect(cx - r * .38, cy, Math.round(r * .8), Math.round(u(.88) - cy), belly); G.line(cx - r * .3, u(.86), cx - r * .7 - b, u(.89), c2, lw); G.line(cx + r * .3, u(.86), cx + r * .7 + b, u(.89), c2, lw); }
    else for (let i = 0; i < 5; i++) { const x = cx - r * .8 + i * r * .4; G.line(x, cy, x + ((i + b) % 2 ? 2 : -1), cy + r * 1.15, i % 2 ? acc : c2, 1); G.line(x + ((i + b) % 2 ? 2 : -1), cy + r * 1.15, x, cy + r * (1.5 + g.fin * .5), i % 2 ? acc : c2, 1); }
    G.ell(cx, cy, r * 1.1, r * .9, (p, q, x, y) => q > .3 ? null : q > .1 ? c2 : q < -.6 ? c3 : ((x >> 1) + (y >> 1)) % 4 === 0 ? acc : c1); if (g.shell > .4) G.ell(cx, cy - r * .3, r * .9, r * .5, (p, q) => q > 0 ? null : acd);
    horns(cx, cy - r * .6, r); const ey = land ? cy + r * .7 : cy - r * .05; eye(cx + r * .25, ey, er); eye(cx - r * .3, ey, er); mouth(cx, ey + er + 1, r * .3); if (g.hand > .4) G.line(cx + r * .4, cy + r * .6, cx + r * 1.2, cy + r * (b ? .3 : .6), c2, lw); tool(cx + r * 1.25, cy + r * .5);
  } else if (P === 2) {                                       /* 蝦蟹 → 昆蟲 */
    const n = 3, rx = u(.13 * z + .04), ry = u(.1 * z + .04 + .04 * g.shell), leg = u(.1 + .13 * g.leg), cy = u(.86) - leg - ry * .6;
    for (let i = 0; i < 4; i++) { const x = cx - rx * 1.2 + i * rx * .9, s = (i + b) % 2 ? 1 : -1; G.line(x, cy, x + s * 2 - 1, cy + ry + leg * .5, c2, lw); G.line(x + s * 2 - 1, cy + ry + leg * .5, x + s * 2 - 2 + s, u(.88), c2, lw); }
    if (wing > .3) { G.ell(cx - rx * .7, cy - ry * (b ? 2 : 1.3), rx * 1.5, ry * .8, [200, 236, 240]); G.ell(cx - rx * .2, cy - ry * (b ? 1.6 : 1), rx * 1.2, ry * .6, acc); }
    for (let i = 0; i < n; i++) G.ell(cx - rx * 1.7 + i * rx * 1.05, cy - (i === 1 ? 1 : 0), rx * (i === 1 ? 1.05 : .85), ry * (i === 1 ? 1.15 : .95), g.shell > .35 ? (p, q) => q < -.5 ? c3 : q > .5 ? belly : p < -.5 ? acd : i % 2 ? acc : c1 : body);
    if (g.fin > .3 && !land) G.tri([cx - rx * 2.3, cy], [cx - rx * 3, cy - ry], [cx - rx * 3, cy + ry], acc);
    const hx = cx + rx * 1.35, hy = cy - ry * .25, hr = u(.075 + .07 * g.brain); G.line(hx, hy - hr * .5, hx + hr * 1.4, hy - hr * 2.2 + b, c2, 1); G.line(hx - hr * .4, hy - hr * .5, hx + hr * .2, hy - hr * 2.4 + b, c2, 1); G.ell(hx, hy, hr * 1.1, hr, body); eye(hx + hr * .4, hy - hr * .2, er); mouth(hx + hr * .5, hy + hr * .6, hr * .4);
    const cl = Math.max(g.hand, g.jaw, g.horn); if (cl > .3) { const k = u(.05 + .06 * cl), kx = hx + hr * 1.5, ky = hy + hr * (b ? .2 : .9); G.line(hx, cy + ry * .4, kx, ky, c2, lw); G.ell(kx + k * .5, ky, k, k * .8, acc); G.p(kx + k * 1.3, ky, ink); G.p(kx + k * .8, ky, ink); } tool(hx + hr * 2, hy);
  } else if (P === 3) {                                       /* 鰻 → 蛇 */
    const w = Math.max(2, Math.round(u(.09 * z + .04))), L = u(.68 * (.6 + .4 * z)), x0 = u(.12), by = land ? u(.84) - w / 2 : u(.56), up = land && g.brain > .5 ? u(.34) : u(.12); let hx, hy; if (wing > .3) wings(x0 + L * .55, by - w);
    for (let i = 0; i <= 60; i++) { const t = i / 60, x = x0 + t * L, y = by - Math.max(0, t - .62) / .38 * up + Math.sin(t * 9 + b * 1.6) * u(.045) * (1 - t * .5), r = w * (.35 + .65 * Math.min(1, t * 2.4)) / 2; G.ell(x, y, r, r, (p, q) => q > .35 ? belly : (i >> 2) % 3 === 0 ? acc : q < -.4 ? c3 : c1); if (g.shell > .4 && i % 8 === 4 && t < .8) G.rect(x - 1, y - r - 1, 2, 2, acd); if (g.fur > .45 && i % 5 === 0) G.p(x, y - r - 1, c2); if (g.leg > .35 && land && i % 14 === 8) G.line(x, y, x + ((i / 14 | 0) + b) % 2, u(.89), c2, lw); hx = x; hy = y; }
    if (g.fin > .3 && !land) { for (let i = 1; i < 6; i++) G.p(x0 + L * i / 7, by - w, acd); G.tri([x0 + 1, by], [x0 - 3, by - w], [x0 - 3, by + w], acc); } const hr = u(.085 * z + .06 * g.brain + .02); G.ell(hx + hr * .4, hy, hr * 1.25, hr, body); horns(hx, hy - hr * .6, hr); eye(hx + hr * .5, hy - hr * .2, er); mouth(hx + hr * .8, hy + hr * .5, hr * .5); if (g.hand > .4) G.line(hx - hr * .6, hy + hr * 1.3, hx + hr * 1.3, hy + hr * (b ? 1.4 : 1.9), c2, lw); tool(hx + hr * 1.5, hy + hr * 1.6);
  } else {                                                    /* 烏賊 → 觸手行者 */
    const r = u(.17 * z + .04 + .05 * g.brain), cy = u(land ? .36 : .34) + (land ? 0 : b), n = 6; wings(cx, cy);
    for (let i = 0; i < n; i++) { const t = i / (n - 1) - .5, x = cx + t * r * 1.7, ex = cx + t * u(land ? .74 : .5) + ((i + b) % 2 ? 1 : -1), ey = land ? u(.88) : cy + r + u(.26 + .1 * g.fin); G.line(x, cy + r * .5, (x + ex) / 2 + t * 3, (cy + ey) / 2 + 2, c2, lw); G.line((x + ex) / 2 + t * 3, (cy + ey) / 2 + 2, ex, ey, i % 2 ? c2 : acd, lw); }
    if (g.fin > .3) { G.tri([cx - r * .7, cy - r * .5], [cx - r * 1.6, cy - r * .2], [cx - r * .6, cy + r * .2], acc); G.tri([cx + r * .7, cy - r * .5], [cx + r * 1.6, cy - r * .2], [cx + r * .6, cy + r * .2], acc); }
    G.ell(cx, cy - r * .2, r, r * (1.05 + .25 * g.brain), body); if (g.shell > .4) G.ell(cx, cy - r * .5, r * .95, r * .8, (p, q, x, y) => q > .1 ? null : (x + y) % 4 ? acc : acd); horns(cx, cy - r, r); eye(cx + r * .4, cy + r * .2, er * 1.1); eye(cx - r * .4, cy + r * .2, er * 1.1); mouth(cx, cy + r * .75, r * .35); if (g.fur > .5) for (let i = -2; i < 3; i++) G.p(cx + i * r * .35, cy - r * 1.35, c2); tool(cx + r * 1.7, cy + r * 1.2);
  }
  G.outline(dk); return G.canvas();
}
const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);

/* ---- 建築：依時代 ---- */
function building(era, cap, col, fr) {
  const S = cap ? 20 : 15, G = new Grid(S), c = hex(col), d = c.map(v => v * .6 | 0), w = [240, 228, 204], wd = [186, 168, 146], br = [146, 96, 60], dk = [34, 24, 38], st = [158, 160, 172], sd = [112, 112, 130], gl = [255, 214, 96], f = S - 2, m = S >> 1;
  if (era === 0) { G.tri([m, f - (cap ? 11 : 8)], [m - (cap ? 7 : 5), f], [m + (cap ? 7 : 5), f], (x) => x > m ? d : c); G.rect(m - 1, f - 3, 2, 4, dk); }
  else if (era === 1) { G.rect(m - 5, f - 5, 10, 6, w); G.rect(m + 2, f - 5, 3, 6, wd); G.tri([m, f - 11], [m - 7, f - 5], [m + 6, f - 5], c); G.rect(m - 1, f - 3, 2, 4, br); if (cap) G.rect(1, f, 18, 1, [120, 160, 60]); }
  else if (era < 4) { const h = cap ? 11 : 7; G.rect(m - 6, f - h + 3, 12, h - 2, era === 2 ? [214, 176, 120] : st); G.rect(m + 2, f - h + 3, 4, h - 2, era === 2 ? [176, 136, 88] : sd); for (let i = -6; i < 6; i += 3) G.rect(m + i, f - h + 1, 2, 2, era === 2 ? [214, 176, 120] : st); G.rect(m - 1, f - 3, 3, 4, br); if (cap) { G.rect(m - 2, f - 15, 5, 5, st); G.line(m, f - 17, m, f - 15, dk); G.rect(m + 1, f - 17, 4, 2, c); } }
  else if (era === 4) { G.rect(m - 7, f - 6, 14, 7, w); for (let i = -6; i < 7; i += 3) G.rect(m + i, f - 5, 1, 6, wd); G.ell(m, f - 8, cap ? 5 : 4, cap ? 5 : 3, (p, q) => q > .2 ? null : p > .2 ? d : c); G.rect(m - 7, f - 7, 14, 1, gl); if (cap) G.rect(m, f - 15, 1, 3, gl); }
  else if (era === 5) { G.rect(m - 6, f - 6, 13, 7, [156, 82, 66]); G.rect(m + 2, f - 6, 5, 7, [122, 60, 54]); G.rect(m - 5, f - 12, 3, 7, [122, 60, 54]); if (cap) G.rect(m, f - 14, 3, 9, [122, 60, 54]); G.rect(m - 6, f - 7, 13, 1, c); for (let i = -4; i < 5; i += 3) G.rect(m + i, f - 4, 2, 2, gl); G.ell(m - 4 + fr, f - 14, 1.6, 1.2, [190, 186, 190]); }
  else if (era < 8) { const hs = cap ? [9, 15, 11, 7] : [6, 10, 5]; hs.forEach((h, i) => { const x = 2 + i * 4; G.rect(x, f - h + 1, 4, h, i % 2 ? [92, 108, 140] : [70, 82, 114]); for (let y = f - h + 2; y < f; y += 2) G.rect(x + 1, y, 1 + ((i + y + fr) % 2), 1, era === 6 ? gl : [126, 244, 226]); G.rect(x, f - h + 1, 4, 1, c); }); }
  else { G.ell(m, f - 2, cap ? 8 : 6, cap ? 8 : 6, (p, q) => q > .25 ? null : p + q < -.8 ? [255, 255, 255] : q > 0 ? c : [150, 216, 226]); G.rect(m - (cap ? 8 : 6), f, cap ? 16 : 12, 1, w); if (cap) { G.rect(m - 1, f - 14, 3, 8, w); G.p(m, f - 15, c); G.rect(m - 1, f - 11, 3, 1, c); G.p(m, f - 6 + 1, fr ? [255, 150, 60] : gl); } }
  G.outline(dk); return G.canvas();
}
function temple() { const G = new Grid(16), a = [255, 220, 112], b = [214, 156, 60]; for (let i = 0; i < 5; i++) G.rect(2 + i, 13 - i * 2, 12 - i * 2, 2, a), G.rect(8, 13 - i * 2, 6 - i, 2, b); G.rect(7, 2, 2, 3, [255, 255, 240]); G.outline([60, 34, 30]); return G.canvas(); }
function tower(k) { const G = new Grid(18), h = 3 + Math.round(k * 9); G.rect(6, 16 - h, 6, h, [112, 40, 52]); G.rect(9, 16 - h, 3, h, [82, 26, 42]); if (k > .6) { G.line(9, 16 - h, 13, 11 - h, [226, 74, 60], 2); } for (let y = 15; y > 17 - h; y -= 3) G.rect(7, y, 1, 1, [255, 190, 90]); G.outline([28, 12, 20]); return G.canvas(); }
/* 各國文字：5×5 對稱字符，同一個詞永遠同一個字 */
function glyphs(L, la, size, col) { const n = la.length / 2, cv = document.createElement('canvas'); cv.width = n * 7 - 1; cv.height = 5; const g = cv.getContext('2d'); g.fillStyle = col; for (let k = 0; k < n; k++) { const s = la.charCodeAt(k*2) * 31 + la.charCodeAt(k*2+1); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (Sim.hash3(x, y, s, L.gl & 0xffff) > .46) { g.fillRect(k * 7 + x, y, 1, 1); g.fillRect(k * 7 + 4 - x, y, 1, 1); } g.fillRect(k * 7 + 2, 2, 1, 1); } cv.className = 'gly'; cv.style.width = cv.width * size + 'px'; cv.style.height = 5 * size + 'px'; return cv; }

/* 介面圖示 12×12 */
const IC = {
  sun: ['.....y......','..y..y..y...','...yyyyy....','..yyoooyy...','..yooooy.y..','yyyooooyyy..','..yooooy....','..yyoooyy...','...yyyyy....','..y..y..y...','.....y......','............'],
  sea: ['............','............','..bb....bb..','.bccb..bccb.','bc..cbbc..cb','............','..bb....bb..','.bccb..bccb.','bc..cbbc..cb','bbbbbbbbbbbb','bbbbbbbbbbbb','............'],
  oxy: ['............','...ggg......','..gwwgg.....','..gwggg.gg..','..ggggggwgg.','...ggg.gggg.','.gg.....gg..','gwgg........','gggg..gg....','.gg..gwgg...','.....gggg...','......gg....'],
  quake: ['............','.....rr.....','....rooor...','...kk..kk...','..kkk.okkk..','..kk.oo.kk..','.kkkk.ookkk.','.kkk.oo.kkk.','kkkkk.o.kkkk','kkkk.oo..kkk','kkkkk.ookkkk','............'],
  rad: ['............','...pp..pp...','..pppppppp..','...pp..pp...','....pppp....','.....ww.....','....pppp....','...pp..pp...','..pppppppp..','...pp..pp...','....pppp....','............'],
  rain: ['............','...www......','..wwwwww....','.wwwwwwwww..','.wwwwwwwwww.','..kkkkkkkk..','............','..b..b..b...','.b..b..b....','............','..b..b..b...','.b..b..b....'],
  bolt: ['......yyy...','.....yyy....','....yyy.....','...yyy......','..yyyyyyy...','.....yyy....','....yyy.....','...yyy......','...yy.......','..yy........','..y.........','............'],
  lift: ['.....ww.....','....wwww....','...ww..ww...','.....ww.....','.....ww.....','............','....gggg....','..gggggggg..','.kkkkkkkkkk.','kkkkkkkkkkkk','bbbbbbbbbbbb','............'],
  sink: ['....gggg....','..gggggggg..','.kkkkkkkkkk.','............','.....ww.....','.....ww.....','...ww..ww...','....wwww....','.....ww.....','............','bbbbbbbbbbbb','bcbcbcbcbcbc'],
  volcano: ['...r..o.....','.....oo..r..','..r.oro.....','....oroo....','....kook....','...kkookk...','...kkrokk...','..kkkrkkkk..','..kkkkkkkk..','.kkkkkkkkkk.','kkkkkkkkkkkk','............'],
  aurora: ['............','g...........','gg..c.....p.','cgg.cc...pp.','ccggccg.ppc.','.ccgccggpcc.','..cg.cggpc..','..c...cgp...','.......g....','............','.k..k..k..k.','............'],
  meteor: ['..........oo','........ooy.','.......oyy..','.....ooyy...','...ooooy....','..okkkoo....','.okkskko....','.kkskkkk....','.kkkkksk....','.kskkkkk....','..kkkkk.....','............'],
  env: ['....cccc....','..ccggcccc..','.cggggccccc.','.cgggcccggc.','cccgccccgggc','ccccccccgggc','cccggccccggc','ccgggggccccc','.cggggccccc.','.ccggcccccc.','..cccccccc..','....cccc....'],
  power: ['.....yy.....','.....yy.....','....yyyy....','yyyyyyyyyyyy','.yyyywwyyyy.','..yywwwwyy..','...yywwyy...','...yyyyyy...','..yyyyyyyy..','..yyy..yyy..','.yy......yy.','............'],
  life: ['............','..oo....oo..','.oooo..oooo.','.oooo..oooo.','..oo....oo..','oo..oooo..oo','oo.oooooo.oo','...oooooo...','..oooooooo..','..oooooooo..','...oo..oo...','............'],
  civ: ['.....r......','.....rrr....','.....w......','..w.www.w...','..wwwwwww...','...wkwkw....','...wwwww....','..wwwwwww...','..wkwkwkw...','..wwwkwww...','..wwwkwww...','............'],
  book: ['............','.wwwww.wwww.','.wkkkwwkkkw.','.wwwwwwwwww.','.wkkkwwkkkw.','.wwwwwwwwww.','.wkkkwwkkkw.','.wwwwwwwwww.','.wwwwrrwwww.','.....rr.....','.....rr.....','............']
};
const ICOL = { y: '#f7cf4f', o: '#f0813a', r: '#dd4038', b: '#3a7fcb', c: '#63c5dd', g: '#58b368', w: '#fff3da', k: '#7a5a5e', p: '#d765a4', s: '#4b3942' };
function icon(k, px) { const cv = document.createElement('canvas'); cv.width = cv.height = 12; const g = cv.getContext('2d'); IC[k].forEach((r, y) => [...r].forEach((c, x) => { if (ICOL[c]) { g.fillStyle = ICOL[c]; g.fillRect(x, y, 1, 1); } })); cv.className = 'ico'; cv.style.width = cv.style.height = (px || 24) + 'px'; return cv; }

/* ================= 星球貼圖與球體 ================= */
const TW = 256, TH = 128, tex = new Uint8Array(TW * TH * 3), lights = new Uint8Array(TW * TH);
let te = null, tm = null, tseed = -1; const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - .47);
const PAL = { deep: [22, 58, 104], sea: [34, 92, 142], shal: [66, 150, 178], foam: [124, 200, 204], ice: [226, 240, 246], iced: [180, 208, 226], snow: [244, 246, 246], rock: [128, 104, 104], rockd: [98, 78, 88], bare: [156, 118, 100], bared: [132, 96, 88], sand: [232, 196, 124], sandd: [208, 164, 98], dry: [184, 176, 92], grass: [120, 178, 78], forest: [60, 134, 76], jungle: [34, 108, 74], tundra: [142, 158, 128], lava: [240, 100, 44], ash: [70, 56, 66], glow: [170, 220, 80], green: [96, 160, 110] };
function texBase(S) { te = new Float32Array(TW * TH); tm = new Float32Array(TW * TH); for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const la = ((y + .5) / TH - .5) * Math.PI, lo = (x + .5) / TW * Math.PI * 2, i = y * TW + x; te[i] = Sim.sphereNoise(la, lo, 1.7, 7, S.seed & 0xffff) ; tm[i] = Sim.hash3(x, y, 7, S.seed & 0xffff); } tseed = S.seed; }
function paint(S, tint) {
  if (tseed !== S.seed) texBase(S); lights.fill(0); const cols = {}; for (const n of S.nations) cols[n.id] = hex(n.color);
  for (let y = 0; y < TH; y++) { const fy = (y + .5) / TH * H - .5, y0 = clamp(Math.floor(fy), 0, H - 1), y1 = Math.min(H - 1, y0 + 1), ty = clamp(fy - y0, 0, 1);
    for (let x = 0; x < TW; x++) { const fx = (x + .5) / TW * W - .5, xf = Math.floor(fx), x0 = (xf + W) % W, x1 = (x0 + 1) % W, tx = fx - xf, a = y0 * W + x0, b = y0 * W + x1, c = y1 * W + x0, d = y1 * W + x1;
      const w0 = (1 - tx) * (1 - ty), w1 = tx * (1 - ty), w2 = (1 - tx) * ty, w3 = tx * ty, B = A => A[a] * w0 + A[b] * w1 + A[c] * w2 + A[d] * w3, i = y * TW + x, di = BAY[(y & 3) * 4 + (x & 3)], cx = Math.floor((x + .5) / TW * W), cell = Math.floor((y + .5) / TH * H) * W + cx;
      const h = te[i] + B(S.elevMod) - S.lv, T = B(S.T) + di * 5, M = B(S.M) + di * .14, V = B(S.V), G = B(S.glow); let p;
      if (h < 0) p = T < -5 ? (di > 0 ? PAL.ice : PAL.iced) : h > -.012 ? PAL.foam : h > -.05 + di * .02 ? PAL.shal : h > -.12 + di * .03 ? PAL.sea : PAL.deep;
      else if (T < -9) p = di > .1 ? PAL.iced : PAL.snow; else if (h > .24 + di * .04) p = T < 4 ? PAL.snow : di > 0 ? PAL.rock : PAL.rockd;
      else { const v = V + di * .1; if (v < .07) p = M < .3 && T > 14 ? (di > .2 ? PAL.sandd : PAL.sand) : di > .15 ? PAL.bared : PAL.bare; else if (T < 3) p = PAL.tundra; else if (v < .22) p = PAL.dry; else if (v < .42) p = PAL.grass; else if (v < .62) p = PAL.forest; else p = PAL.jungle; }
      let r = p[0], g = p[1], bl = p[2]; const as = B(S.ash); if (as > .55 && h > 0 && di < as - .6) { const q = as > .85 && di < -.3 ? PAL.lava : PAL.ash; r = q[0]; g = q[1]; bl = q[2]; } if (G > .25 && di < G - .6) { r = 150; g = 190; bl = 70; }
      const o = S.owner[cell]; if (o >= 0 && cols[o]) { const q = cols[o], n1 = S.owner[Math.floor((y + .5) / TH * H) * W + (Math.floor((x + 1.5) / TW * W) % W)], n2 = y < TH - 1 ? S.owner[Math.floor((y + 1.5) / TH * H) * W + cx] : o; const k = n1 !== o || n2 !== o ? .85 : tint ? .5 : .13; r += (q[0] - r) * k; g += (q[1] - g) * k; bl += (q[2] - bl) * k; }
      const j = i * 3; tex[j] = r; tex[j+1] = g; tex[j+2] = bl; } }
  for (const c of S.cities) { const n = Sim.nat(S, c.n); if (!n) continue; const e = Sim.eraOf(n), rad = 1 + (e > 4 ? 3 : e > 2 ? 1 : 0) + (c.cap ? 1 : 0), X = ((c.c % W) + .5) / W * TW | 0, Y = (((c.c / W) | 0) + .5) / H * TH | 0; for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) if (x * x + y * y <= rad * rad && Sim.hash3(x, y, c.c, 3) < .62) { const yy = Y + y; if (yy >= 0 && yy < TH) lights[yy * TW + (X + x + TW) % TW] = e > 6 ? 2 : 1; } }
}
const View = {
  w: 0, h: 0, R: 60, cx: 0, cy: 0, lon: 0, tilt: .25, lt: null,
  size(w, h, t, u) { t = t || 0; u = u || 0; this.w = w; this.h = h; this.R = Math.max(30, Math.floor(Math.min(w * .475, (h - t - u) * .49))); this.cx = w >> 1; this.cy = Math.floor(t + (h - t - u) * .5); this.lt = null; },
  build() { const R = this.R, D = R * 2 + 1, n = D * D; this.D = D; this.la = new Int16Array(n).fill(-1); this.lo = new Float32Array(n); this.sh = new Float32Array(n); const ct = Math.cos(this.tilt), st = Math.sin(this.tilt), L = [-.62, -.5, .6]; for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) { const X = (x - R) / R, Y = (y - R) / R, q = X * X + Y * Y; if (q > 1) continue; const Z = Math.sqrt(1 - q), y2 = Y * ct - Z * st, z2 = Y * st + Z * ct, i = y * D + x; this.la[i] = clamp(((Math.asin(clamp(y2, -1, 1)) / Math.PI + .5) * TH) | 0, 0, TH - 1); this.lo[i] = Math.atan2(X, z2) / 6.28318 * TW; this.sh[i] = X * L[0] + Y * L[1] + Z * L[2] + BAY[(y & 3) * 4 + (x & 3)] * .16; } this.lt = this.tilt; this.im = null; },
  draw(ctx, clouds, warm) {
    if (this.lt !== this.tilt) this.build(); const D = this.D, R = this.R; if (!this.im) this.im = ctx.createImageData(D, D); const d = this.im.data, off = ((this.lon / 6.28318 * TW) % TW + TW) % TW, co = clouds;
    for (let i = 0, k = 0; i < D * D; i++, k += 4) { const la = this.la[i]; if (la < 0) { d[k+3] = 0; continue; } let x = (this.lo[i] + off) | 0; x = ((x % TW) + TW) % TW; const j = (la * TW + x), t = j * 3, s = this.sh[i]; let r = tex[t], g = tex[t+1], b = tex[t+2];
      const cn = te[la * TW + ((x * 1.0 + co) | 0) % TW]; if (cn > .585) { r += (250 - r) * .75; g += (250 - g) * .75; b += (252 - b) * .75; }
      if (s < .02) { const L = lights[j]; if (L) { r = L > 1 ? 150 : 255; g = L > 1 ? 255 : 214; b = L > 1 ? 236 : 110; } else { r = r * .24 + 12; g = g * .22 + 6; b = b * .34 + 26; } } else if (s < .24) { r = r * .56 + 6; g = g * .52; b = b * .62 + 12; } else if (s < .52) { r *= .82; g *= .81; b *= .86; } else if (s > .9) { r = r * 1.1 + 10; g = g * 1.1 + 10; b = b * 1.04 + 6; }
      d[k] = r; d[k+1] = g; d[k+2] = b; d[k+3] = 255; }
    this.buf = this.buf || document.createElement('canvas'); if (this.buf.width !== D) { this.buf.width = this.buf.height = D; } this.buf.getContext('2d').putImageData(this.im, 0, 0); ctx.drawImage(this.buf, this.cx - R, this.cy - R);
  },
  proj(la, lo, alt) { const c = Math.cos(la), a = lo - this.lon, X = c * Math.sin(a), Z = c * Math.cos(a), Y = Math.sin(la), ct = Math.cos(this.tilt), st = Math.sin(this.tilt), q = this.R * (1 + (alt || 0)); return { x: this.cx + X * q, y: this.cy + (Y * ct + Z * st) * q, z: -Y * st + Z * ct }; },
  pick(px, py) { const X = (px - this.cx) / this.R, Y = (py - this.cy) / this.R, q = X * X + Y * Y; if (q > 1) return -1; const Z = Math.sqrt(1 - q), ct = Math.cos(this.tilt), st = Math.sin(this.tilt), y2 = Y * ct - Z * st, z2 = Y * st + Z * ct, la = Math.asin(clamp(y2, -1, 1)); let lo = (Math.atan2(X, z2) + this.lon) % 6.28318; if (lo < 0) lo += 6.28318; return clamp(((la / Math.PI + .5) * H) | 0, 0, H - 1) * W + clamp((lo / 6.28318 * W) | 0, 0, W - 1); },
  ll(c) { return [LAT[c], ((c % W) + .5) / W * 6.28318]; }
};
window.Art = { creature, building, temple, tower, glyphs, icon, paint, View, hsl, hex };
})();
