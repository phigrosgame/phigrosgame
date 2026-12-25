// 挖到底 — turns the world into light. The CPU paints one small pixel picture, the GPU lights it.
(function (root) {
'use strict';
const D = root.Dig, A = root.Art, { W, SKY, LOOSE, M, noise, hash, clamp } = D, TAU = Math.PI * 2;
const LOOK = [ // dirt, stone, back wall, ore, rich, gem, sand, brick, pipe | light tint of the dark, music root
  { d: '#96613a', s: '#8f8a80', w: '#3b241f', o: '#e08a48', r: '#ffd24a', g: '#8ff0ff', a: '#e6c684', b: '#a8584a', p: '#7a5a3a', amb: [0.47, 0.42, 0.42] },
  { d: '#655c55', s: '#85827e', w: '#26232c', o: '#d08444', r: '#ffd24a', g: '#8ff0ff', a: '#c8b088', b: '#b0604e', p: '#4f9a92', amb: [0.36, 0.37, 0.44] },
  { d: '#cfa164', s: '#b08a5c', w: '#4a3024', o: '#f3e8cc', r: '#ffb03a', g: '#ffe08a', a: '#ecd08c', b: '#c8a070', p: '#c8a070', amb: [0.44, 0.39, 0.34] },
  { d: '#4c5086', s: '#3b3f6c', w: '#171834', o: '#a89af4', r: '#ffe08a', g: '#7ae4ff', a: '#8a8ac0', b: '#5a5a90', p: '#5a5a90', amb: [0.3, 0.32, 0.46] },
  { d: '#b87e4a', s: '#cda05e', w: '#35211c', o: '#eab23e', r: '#ffe460', g: '#3fd8b4', a: '#e6c684', b: '#dcb676', p: '#b07a3a', amb: [0.42, 0.35, 0.32] },
  { d: '#3f7480', s: '#356272', w: '#0e2632', o: '#ff8c7c', r: '#fff0d8', g: '#6affd8', a: '#e0d0a0', b: '#4a8a90', p: '#4a8a90', amb: [0.26, 0.38, 0.45] },
  { d: '#643a40', s: '#452c36', w: '#200f16', o: '#ff8040', r: '#ffcc40', g: '#ff6a54', a: '#7a4a40', b: '#7a4038', p: '#7a4038', amb: [0.42, 0.28, 0.28] },
  { d: '#5a6676', s: '#728092', w: '#151c2a', o: '#5fd890', r: '#ffe05a', g: '#6fff9a', a: '#8a94a4', b: '#8e9ab0', p: '#dc8a40', amb: [0.33, 0.37, 0.43] },
  { d: '#dc90b6', s: '#b676c8', w: '#331d54', o: '#ffd4ea', r: '#fff2a4', g: '#8affea', a: '#f0c0d8', b: '#c890e0', p: '#a0e0f0', amb: [0.42, 0.34, 0.48] },
  { d: '#ee9e4e', s: '#d8703c', w: '#5f1f1c', o: '#ffe690', r: '#fff8d8', g: '#ffffff', a: '#ffc070', b: '#e08a50', p: '#e08a50', amb: [0.5, 0.36, 0.3] }
];
// ---------------------------------------------------------------- colour tables: [layer][material*4+shade] for body, lit edge and shaded edge
const pk = c => A.pack(clamp(c[0], 0, 255), clamp(c[1], 0, 255), clamp(c[2], 0, 255), 0);
let PAL, LIT, DIM, WALL, hueShift = 0;
function shift(h) { if (!hueShift) return h; const [r, g, b] = A.rgb(h), a = hueShift, c = Math.cos(a), s = Math.sin(a), k = 1 / 3, q = Math.sqrt(k); const m = [c + (1 - c) * k, k * (1 - c) - q * s, k * (1 - c) + q * s]; const f = (x, y, z) => clamp(Math.round(r * x + g * y + b * z), 0, 255); return '#' + [f(m[0], m[1], m[2]), f(m[2], m[0], m[1]), f(m[1], m[2], m[0])].map(v => v.toString(16).padStart(2, '0')).join(''); }
function tables(planet) {
  hueShift = planet ? (planet * 2.1) % TAU : 0; PAL = []; LIT = []; DIM = []; WALL = [];
  LOOK.forEach((L, li) => {
    const base = []; const S = k => shift(k); base[M.DIRT] = S(L.d); base[M.STONE] = S(L.s); base[M.SAND] = S(L.a); base[M.ORE] = S(L.o); base[M.RICH] = L.r; base[M.GEM] = S(L.g); base[M.WATER] = '#3a8fd0'; base[M.LAVA] = '#ff7a1e'; base[M.TNT] = '#d8343c'; base[M.PLATE] = '#5c5a6a'; base[M.GRASS] = S('#66b848'); base[M.BRICK] = S(L.b); base[M.PIPE] = S(L.p); base[M.OBS] = '#3a2a52'; base[M.WOOD] = '#a87a4a'; base[M.GLOW] = S(L.g);
    const p = new Uint32Array(80), l = new Uint32Array(80), d = new Uint32Array(80);
    for (let m = 1; m <= 16; m++) for (let s = 0; s < 4; s++) {
      const b = base[m]; let c = s === 0 ? A.mix(b, 0x1a1020, 0.36) : s === 1 ? A.mix(b, 0x1a1020, 0.15) : s === 2 ? A.rgb(b) : A.mix(b, 0xfff2cc, 0.24);
      if (m === M.LAVA) c = [[255, 96, 20], [255, 140, 30], [255, 190, 60], [255, 232, 130]][s]; if (m === M.TNT && s === 3) c = [250, 240, 220]; if (m === M.GEM) c = s === 0 ? A.mix(b, 0x201040, 0.3) : s === 1 ? A.mix(b, 0x6040c0, 0.2) : s === 2 ? A.rgb(b) : [255, 255, 255];
      p[m * 4 + s] = pk(c); l[m * 4 + s] = pk(c.map((v, i) => v + ([255, 246, 214][i] - v) * (m === M.WATER ? 0.5 : 0.34))); d[m * 4 + s] = pk(c.map(v => v * 0.62));
    }
    PAL.push(p); LIT.push(l); DIM.push(d);
    const w = S(L.w), t = new Uint32Array(64 * 64);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { // tileable rough wall
      const f = (a, b, s) => { const u = x / 64, v = y / 64; return (noise(x * a, y * b, s) * (1 - u) + noise((x - 64) * a, y * b, s) * u) * (1 - v) + (noise(x * a, (y - 64) * b, s) * (1 - u) + noise((x - 64) * a, (y - 64) * b, s) * u) * v; };
      let q = f(0.14, 0.17, 5 + li) * 0.7 + f(0.36, 0.4, 9 + li) * 0.3 + hash(x, y, li) * 0.06; if (li === 1 || li === 4) { const by = y & 7, bx = (x + ((y >> 3) & 1) * 8) & 15; q = by === 7 || bx === 15 ? 0.2 : 0.42 + hash(((x + ((y >> 3) & 1) * 8) & 63) >> 4, y >> 3, 3) * 0.3; } if (li === 7) q = (x & 15) === 0 || (y & 15) === 0 ? 0.2 : (x & 15) === 1 || (y & 15) === 1 ? 0.72 : 0.44 + (hash(x >> 4, y >> 4, 4) > 0.6 ? 0.14 : 0);
      const k = q < 0.33 ? 0 : q < 0.5 ? 1 : q < 0.66 ? 2 : 3; t[y * 64 + x] = pk([A.mix(w, 0x000000, 0.35), A.rgb(w), A.mix(w, 0xffffff, 0.07), A.mix(w, 0xffffff, 0.15)][k]);
    } WALL.push(t);
  });
}
// ---------------------------------------------------------------- sprites, both ways round
const flip = s => { const o = { w: s.w, h: s.h, px: new Uint32Array(s.px.length), em: new Uint8Array(s.px.length) }; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { o.px[y * s.w + x] = s.px[y * s.w + s.w - 1 - x]; o.em[y * s.w + x] = s.em[y * s.w + s.w - 1 - x]; } return o; };
const both = s => [flip(s), s];
const HATS = [{ h: '#f2b632', H: '#c9862a' }, { h: '#ff8a3a', H: '#c85a20', b: '#7a4a2c', B: '#54301c' }, { h: '#58b0e0', H: '#2f78a8', b: '#e0d8cc', B: '#a89c90', c: '#a84a3c', C: '#7a2f2a' }, { h: '#6fbf4a', H: '#468a36', b: '#3a2a26', B: '#241816', c: '#8a5ab0', C: '#5f3a80' }, { h: '#f4efe2', H: '#b8b0a8', b: '#d8a050', B: '#a87430', c: '#3a8a7a', C: '#28604f' }];
const S = { dw: HATS.map(h => A.DW.map(f => both(A.str(f, h)))), kid: A.KID.map(f => both(A.str(f))), mole: A.MOLE.map(f => both(A.str(f))), gob: A.GOB.map(f => both(A.str(f))), bomb: A.BOMB.map(f => A.str(f)), drill: [0, 1, 2].map(A.drillSpr), golem: [0, 1, 2].map(k => both(A.golemSpr(k))), worm: [0, 1, 2].map(k => both(A.wormSpr(k))), dragon: [0, 1, 2].map(k => both(A.dragonSpr(k))) };
S.nug = (() => { const s = new A.Spr(15, 13); s.poly([[1, 7], [3, 2], [8, 1], [13, 4], [14, 9], [10, 12], [4, 12]], '#ffc82e', 4, 0.95); s.in().px([4, 4, 5, 3, 6, 3, 5, 4], '#fffbe0'); return s.bake(); })();
const DIG3 = { 0: 'xxxx.xx.xx.xxxx', 1: '.x.xx..x..x.xxx', 2: 'xxx..xxxxx..xxx', 3: 'xxx..xxxx..xxxx', 4: 'x.xx.xxxx..x..x', 5: 'xxxx..xxx..xxxx', 6: 'xxxx..xxxx.xxxx', 7: 'xxx..x..x..x..x', 8: 'xxxx.xxxxx.xxxx', 9: 'xxxx.xxxx..xxxx', '+': '....x.xxx.x....', '.': '.............x.', K: 'x.xx.xxx.x.xx.x', M: 'x.xxxxxxxx.xx.x', B: 'xx.x.xxx.x.xxx.', T: 'xxx.x..x..x..x.', '×': '...x.x.x.x.x...' };
// ---------------------------------------------------------------- the view
class View {
  constructor(cv) {
    this.cv = cv; this.cam = 0; this.vh = 200; this.parts = []; this.nums = []; this.shake = 0; this.flash = 0; this.t = 0; this.flick = 1; this.look = null;
    const o = { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }; this.gl = cv.getContext('webgl', o); if (this.gl) this.setup(); else this.ctx = cv.getContext('2d');
    tables(0);
  }
  planet(p) { tables(p); }
  size(w, h, dpr) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); this.scale = w / W; this.vh = Math.ceil(h / this.scale) + 1; const n = W * this.vh; this.buf = new Uint32Array(n); this.bytes = new Uint8Array(this.buf.buffer); this.lw = 90; this.lh = (this.vh >> 1) + 3; const k = this.lw * this.lh; this.L = new Float32Array(k * 3); this.P = new Float32Array(k * 3); this.op = new Float32Array(k); this.lbuf = new Uint8Array(k * 4); this.ly = -1e9; if (this.gl) this.targets(); }
  setup() {
    const g = this.gl, sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    const prog = f => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;' + f)); g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); const u = {}; const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name] = g.getUniformLocation(p, a.name); } return { p, u }; };
    const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.pGlow = prog('uniform sampler2D a,l;uniform vec2 s,lo;void main(){vec2 q=vec2(v.x,1.-v.y);vec4 c=texture2D(a,q);vec3 L=texture2D(l,q*s+lo).rgb*2.;vec3 e=c.rgb*c.a*c.a*1.15+max(c.rgb*L-.86,0.)*.7;gl_FragColor=vec4(e,1.);}');
    this.pBlur = prog('uniform sampler2D a;uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.2;c+=(texture2D(a,v+d).rgb+texture2D(a,v-d).rgb)*.17;c+=(texture2D(a,v+d*2.1).rgb+texture2D(a,v-d*2.1).rgb)*.12;c+=(texture2D(a,v+d*3.4).rgb+texture2D(a,v-d*3.4).rgb)*.075;c+=(texture2D(a,v+d*5.).rgb+texture2D(a,v-d*5.).rgb)*.035;gl_FragColor=vec4(c,1.);}');
    this.pOut = prog('uniform sampler2D a,l,b;uniform vec2 s,lo,o,kk;uniform float f;void main(){vec2 q=vec2(v.x,(1.-v.y)*kk.x+kk.y)+o;vec4 c=texture2D(a,q);vec3 L=texture2D(l,q*s+lo).rgb*2.;vec3 r=c.rgb*mix(L,vec3(1.18),c.a);r+=texture2D(b,vec2(q.x,1.-q.y)).rgb*.95;r=r*(1.+r*.12)/(1.+r*.2);r=mix(r,vec3(1.,.97,.88),f);vec2 k=v-.5;r*=1.-dot(k,k)*.42;gl_FragColor=vec4(r,1.);}');
    const tex = f => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return t; };
    this.tA = tex(g.NEAREST); this.tL = tex(g.LINEAR); this.tB = [tex(g.LINEAR), tex(g.LINEAR)]; this.fb = [g.createFramebuffer(), g.createFramebuffer()];
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); this.cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.setup(); this.targets(); });
  }
  targets() { const g = this.gl; g.bindTexture(g.TEXTURE_2D, this.tA); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, this.vh, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindTexture(g.TEXTURE_2D, this.tL); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, this.lw, this.lh, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (let i = 0; i < 2; i++) { g.bindTexture(g.TEXTURE_2D, this.tB[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, this.vh, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, this.fb[i]); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tB[i], 0); } g.bindFramebuffer(g.FRAMEBUFFER, null); }

  // ---- painting helpers (world coordinates)
  dot(x, y, c, e = 0) { x |= 0; y = (y | 0) - this.y0; if (x < 0 || x >= W || y < 0 || y >= this.vh) return; this.buf[y * W + x] = (c & 0xffffff | e << 24) >>> 0; }
  add(x, y, r, g, b, e) { x |= 0; y = (y | 0) - this.y0; if (x < 0 || x >= W || y < 0 || y >= this.vh) return; const i = y * W + x, q = this.buf[i]; this.buf[i] = (Math.min(255, (q & 255) + r) | Math.min(255, (q >> 8 & 255) + g) << 8 | Math.min(255, (q >> 16 & 255) + b) << 16 | Math.max(q >>> 24, e) << 24) >>> 0; }
  spr(s, x, y, em = 0, k = 1) { x = Math.round(x); y = Math.round(y) - this.y0; if (y >= this.vh || y + s.h <= 0) return; for (let j = Math.max(0, -y); j < s.h && y + j < this.vh; j++) for (let i = Math.max(0, -x); i < s.w && x + i < W; i++) { const p = s.px[j * s.w + i]; if (!p) continue; const e = Math.max(em, s.em[j * s.w + i]); this.buf[(y + j) * W + x + i] = k === 1 ? (p & 0xffffff | e << 24) >>> 0 : ((p & 255) * k | ((p >> 8 & 255) * k | 0) << 8 | ((p >> 16 & 255) * k | 0) << 16 | e << 24) >>> 0; } }
  line(x0, y0, x1, y1, c, e = 0) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.dot(x0 + (x1 - x0) * i / n + 0.5, y0 + (y1 - y0) * i / n + 0.5, c, e); }
  num(t, x, y, c) { let w = 0; for (const ch of t) if (DIG3[ch]) w += 4; x -= w >> 1; for (const ch of t) { const d = DIG3[ch]; if (!d) continue; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 15; i++) if (d[i] === 'x') this.dot(x + i % 3 + (pass ? 0 : 1), y + (i / 3 | 0) + (pass ? 0 : 1), pass ? c : 0x180c10, pass ? 170 : 0); x += 4; } }
  p(x, y, vx, vy, c, life, e = 0, g = 0.08, k = 0) { if (this.parts.length < 700) this.parts.push({ x, y, vx, vy, c, l: life, m: life, e, g, k }); }

  // ---- everything that just happened
  events(w, ui) {
    const R = Math.random;
    for (const f of w.fx) switch (f.t) {
      case 'chip': { const li = w.layerAt(f.y), c = PAL[li][(f.m & 255) * 4 + (f.m >> 8 & 3)], n = Math.min(4, 1 + f.n / 5 | 0); for (let i = 0; i < n; i++) this.p(f.x, f.y - 2, (R() - 0.5) * 1.7, -0.7 - R() * 1.3, c, 24 + R() * 16); break; }
      case 'coin': this.p(f.x, f.y, (R() - 0.5) * 0.8, -1.5 - R() * 0.7, A.pack(255, 214, 74, 0), 34, 190, 0.05); break;
      case 'spark': { const c = f.s === 2 ? A.pack(255, 120, 90, 0) : A.pack(255, 226, 140, 0); this.p(f.x, f.y, (R() - 0.5) * 2.4, -0.8 - R() * 1.4, c, 14 + R() * 10, 255); break; }
      case 'boom': { const r = f.r; this.p(f.x, f.y, 0, 0, 0, 9, 0, 0, r); for (let i = 0; i < r * 1.8; i++) { const a = R() * TAU, v = 0.6 + R() * r * 0.13; this.p(f.x, f.y, Math.cos(a) * v, Math.sin(a) * v - 0.5, R() < 0.5 ? A.pack(255, 200, 80, 0) : A.pack(255, 120, 40, 0), 12 + R() * 16, 255, 0.04); } for (let i = 0; i < r * 0.7; i++) this.p(f.x + (R() - 0.5) * r, f.y + (R() - 0.5) * r, (R() - 0.5) * 0.4, -0.25 - R() * 0.4, A.pack(120, 104, 100, 0), 26 + R() * 26, 0, -0.004); this.shake = Math.max(this.shake, f.big ? 3 : 1.2); break; }
      case 'slam': for (let i = 0; i < 16; i++) this.p(f.x + (R() - 0.5) * 34, f.y, (R() - 0.5) * 1.8, -0.4 - R() * 0.9, A.pack(200, 186, 164, 0), 18 + R() * 14, 0, 0.02); this.shake = Math.max(this.shake, 1.4); break;
      case 'steam': this.p(f.x, f.y, (R() - 0.5) * 0.3, -0.5, A.pack(220, 230, 236, 0), 34, 30, -0.004); break;
      case 'fire': for (let i = 0; i < 3; i++) { const k = R() * 0.3, dx = (f.tx - f.x) / 20, dy = (f.ty - f.y) / 20; this.p(f.x, f.y, dx * (0.9 + k) + (R() - 0.5) * 0.5, dy * (0.9 + k) + (R() - 0.5) * 0.4, [A.pack(255, 236, 140, 0), A.pack(255, 160, 50, 0), A.pack(255, 96, 40, 0)][i], 20 + R() * 5, 255, 0); } break;
      case 'suck': this.p(f.x, f.y, 0, 0, PAL[w.cur][4 + (R() * 3 | 0)], 30, 0, 0, 0); this.parts[this.parts.length - 1].to = f.a; break;
      case 'pop': if (f.a === undefined) { for (let i = 0; i < 30; i++) { const a = R() * TAU; this.p(f.x, f.y, Math.cos(a) * 2, Math.sin(a) * 2, A.pack(200, 150, 255, 0), 18 + R() * 8, 255, 0); } this.shake = Math.max(this.shake, 2); } break;
      case 'poof': for (let i = 0; i < 7; i++) this.p(f.x + (R() - 0.5) * 6, f.y + (R() - 0.5) * 6, (R() - 0.5) * 0.5, -0.3, A.pack(236, 232, 224, 0), 14 + R() * 8, 40, 0); break;
      case 'tap': for (let i = 0; i < 5; i++) this.p(f.x, f.y, (R() - 0.5) * 2, -1 - R(), A.pack(255, 244, 210, 0), 10, 180); if (f.v >= 0.1) this.nums.push({ x: f.x, y: f.y - 14, t: '+' + ui.short(f.v), l: 40 }); else this.p(f.x, f.y, (R() - 0.5) * 2, -1.6, A.pack(255, 226, 140, 0), 16, 255); if (this.nums.length > 14) this.nums.shift(); break;
      case 'nug': for (let i = 0; i < 26; i++) { const a = R() * TAU, q = 0.6 + R() * 2; this.p(f.x, f.y, Math.cos(a) * q, Math.sin(a) * q - 0.8, i % 3 ? A.pack(255, 210, 70, 0) : A.pack(255, 250, 200, 0), 22 + R() * 20, 230, 0.06); } this.nums.push({ x: f.x, y: f.y - 10, t: '+' + ui.short(f.v), l: 70 }); break;
      case 'rumble': this.shake = Math.max(this.shake, Math.min(3, 0.6 + f.n / 500)); break;
      case 'layer': case 'through': this.shake = 7; this.flash = 0.5; for (let i = 0; i < 90; i++) this.p(R() * W, w.layers[Math.max(0, (f.i || 10) - 1)].plate + R() * 10, (R() - 0.5) * 3, -R() * 2.4, A.pack(160, 154, 172, 0), 40 + R() * 40); break;
      case 'found': { const o = f.o; this.flash = o.big ? 0.42 : 0.16; for (let i = 0; i < (o.big ? 80 : 34); i++) this.p(o.x + R() * o.w, o.y + R() * o.h, (R() - 0.5) * 2.4, -0.6 - R() * 2, [A.pack(255, 226, 110, 0), A.pack(255, 255, 230, 0), A.pack(255, 170, 70, 0)][i % 3], 26 + R() * 30, 255, 0.05); if (o.big) this.shake = Math.max(this.shake, 3); break; }
    }
  }

  // ---- one frame
  draw(w, dt) {
    this.t += dt; this.lag = (this.lag || 0.016) * 0.97 + dt * 0.03; const { mat, sh, own } = w, vh = this.vh, H = w.H, buf = this.buf, T = this.t;
    const goal = this.look !== null ? this.look : w.front - vh * 0.56; this.cam += (clamp(goal, SKY - 66, H - vh) - this.cam) * Math.min(1, dt * (this.look !== null ? 14 : 2.6)); if (Math.abs(goal - this.cam) > 900) this.cam = goal;
    const y0 = this.y0 = Math.max(0, Math.floor(this.cam)); this.flick = 0.93 + 0.07 * Math.sin(T * 9.1) * Math.sin(T * 5.3);
    let li = w.layerAt(y0), nextY = w.layers[li].end;
    // ground, back wall and the uncovered bits of buried things
    for (let r = 0; r < vh; r++) {
      const y = y0 + r; if (y >= nextY && li < 9) { li++; nextY = w.layers[li].end; } if (y >= H) { buf.fill(0, r * W, r * W + W); continue; }
      const pal = PAL[li], lit = LIT[li], dim = DIM[li], wall = WALL[li], sky = y < SKY + 6, wy = ((y * 0.8 | 0) & 63) << 6; let c = y * W, o = r * W; const up = c - W, dn = c + W;
      if (sky) this.sky(y, o, T);
      for (let x = 0; x < W; x++, c++, o++) {
        const q = mat[c], m = q & 63;
        if (m === 0) {
          const k = own[c]; if (k < -1) { const b = w.objs[-2 - k], s = b.s || (b.s = A.get(b.key)), i = (y - b.y) * s.w + x - b.x, p = s.px[i]; buf[o] = (p & 0xffffff | (s.em[i] ? 118 : 46) << 24) >>> 0; continue; }
          if (!sky) { let p = wall[wy + (x * 0.8 & 63)]; if (y > 0 && mat[up + x] & 63) p = (p >> 1 & 0x7f7f7f); buf[o] = p; } continue;
        }
        const i = m * 4 + sh[c]; let e = 0, p;
        if (m === M.WATER || m === M.LAVA) { const wv = m === M.LAVA ? (noise(x * 0.16 + T * 0.4, y * 0.2 - T * 0.2, 3) * 4 | 0) : (noise(x * 0.12 + T * 0.7, y * 0.3, 3) * 3 | 0); p = mat[up + x] ? pal[m * 4 + clamp(wv, 0, 3)] : lit[m * 4 + 3]; e = m === M.LAVA ? 215 : 34; }
        else {
          const a = mat[up + x] & 63; if (a === 0 || a === M.WATER || a === M.LAVA) p = lit[i]; else { const b = y < H - 1 ? mat[dn + x] & 63 : 1; p = b === 0 || (x && !mat[c - 1]) && (x < W - 1 && mat[c + 1]) && (sh[c] & 1) ? dim[i] : pal[i]; }
          if (m === M.GEM) e = 92 + 60 * Math.sin(T * 2 + x * 0.3 + y * 0.2) | 0; else if (m === M.GLOW) e = Math.sin(T * 3 + (x >> 1) * 2.3 + y) > -0.3 ? 235 : 60; else if (m === M.RICH) e = (x * 7 + y * 13 + (T * 7 | 0)) % 97 < 2 ? 255 : 26; else if (m === M.TNT) e = 24;
        }
        buf[o] = (p | e << 24) >>> 0;
      }
    }
    for (const l of w.lamps) if (l.y > y0 - 4 && l.y < y0 + vh && !mat[l.y * W + l.x]) { this.dot(l.x, l.y + 2, A.pack(122, 74, 44, 0)); this.dot(l.x, l.y + 1, A.pack(122, 74, 44, 0)); const f = Math.sin(T * 13 + l.x) > 0; this.dot(l.x, l.y, A.pack(255, 170, 60, 0), 255); this.dot(l.x + (f ? 0 : 1), l.y - 1, A.pack(255, 230, 130, 0), 255); }
    this.crack(w); this.crew(w); this.nugget(w); this.bits(w, dt); this.light(w); this.show(dt);
  }
  sky(y, o, T) {
    const b = this.buf, t = clamp((y - 0) / SKY, 0, 1), a = [92, 170, 226], z = [255, 226, 178], c = a.map((v, i) => v + (z[i] - v) * t * t), base = A.pack(c[0], c[1], c[2], 0), hill = this.hill || (this.hill = Array.from({ length: W }, (_, x) => 64 - Math.sin(x * 0.035 + 1) * 6 - Math.sin(x * 0.09) * 2), this.far = Array.from({ length: W }, (_, x) => 54 - Math.sin(x * 0.05 + 4) * 7 - Math.sin(x * 0.13) * 3), this.hill);
    for (let x = 0; x < W; x++) b[o + x] = y > hill[x] + 9 ? (WALL[0][(y & 63) * 64 + (x & 63)] | 0) >>> 0 : y > hill[x] ? A.pack(y > hill[x] + 2 ? 78 : 104, y > hill[x] + 2 ? 146 : 178, 70, 0) : y > this.far[x] ? A.pack(134, 186, 150, 0) : base;
    if (!this.yard) { this.yard = [['cloud', 0, 16, 0.9], ['cloud', 90, 8, 1.5], ['house', 6, 11], ['tree', 126, 6], ['museum', 62, 18]].map(q => [A.get(q[0]), q[1], q[2], q[3]]); }
    for (const [s, x0, y1, v] of this.yard) { const j = y - y1; if (j < 0 || j >= s.h) continue; const x1 = v ? ((x0 + T * v) % (W + 60) | 0) - 50 : x0; for (let i = 0; i < s.w; i++) { const p = s.px[j * s.w + i], x = x1 + i; if (p && x >= 0 && x < W && y <= hill[clamp(x1 + (s.w >> 1), 0, W - 1)] + 3) b[o + x] = (p & 0xffffff | (s.em[j * s.w + i] >> 1) << 24) >>> 0; } }
  }
  nugget(w) { const g = w.nug; if (!g) return; const s = S.nug, b = Math.sin(this.t * 5) * 1.2 | 0; this.spr(s, g.x - 7, g.y - 6 + b, 60); const k = this.t * 1.7 % 1; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + this.t * 1.1, r = 9 + k * 5; this.dot(g.x + Math.cos(a) * r, g.y + b + Math.sin(a) * r, A.pack(255, 244, 180, 0), 255 * (1 - k) | 0); } }
  crack(w) { // the plate splits as it gives way
    const l = w.layers[w.cur], k = 1 - l.hp / l.max; if (l.broken || k <= 0.02 || l.plate > this.y0 + this.vh) return; for (let n = 0; n < 9; n++) { let x = 14 + n * 19 + hash(n, 1, 7) * 10; if (hash(n, 2, 7) > k * 1.25) continue; for (let y = l.plate; y < l.end; y++) { if ((y - l.plate) / 9 > k * 1.6 - hash(n, 2, 7) * 0.6) break; this.dot(x, y, 0xffffff & A.pack(24, 14, 24, 0)); this.dot(x + 1, y, A.pack(255, 190, 90, 0), 160 * k | 0); x += (hash(n, y, 9) - 0.5) * 3.4; } }
  }
  crew(w) {
    const T = this.t, order = w.ag;
    for (const a of order) {
      if (a.late > 0 || a.y < this.y0 - 30 || (a.k !== 6 && a.y > this.y0 + this.vh + 60)) continue; const d = a.d > 0 ? 1 : 0, x = a.x | 0, y = a.y | 0;
      if (a.k <= 0) {
        const mv = a.st === 0 && !a.air, f = a.sw > 6 ? 2 : mv ? (a.f * 2 | 0) & 1 : 0, set = a.k < 0 ? S.kid : S.dw[a.id % 5]; this.spr(set[f][d], x - 4, y - 10);
        const ang = a.sw > 0 ? (a.sw > 7 ? -1.9 : 0.55) : -1.1 + Math.sin(a.f * 3) * 0.15, hx = x + (d ? 2 : -2), hy = y - 4, ex = hx + Math.cos(ang) * 6 * (d ? 1 : -1), ey = hy + Math.sin(ang) * 6; this.line(hx, hy, ex, ey, A.pack(138, 90, 52, 0)); const px = -Math.sin(ang), py = Math.cos(ang), q = d ? 1 : -1; const tip = w.count[0] >= 50 ? A.pack(255, 214, 90, 0) : w.count[0] >= 25 ? A.pack(140, 226, 255, 0) : A.pack(206, 214, 226, 0); this.line(ex - px * 2.4 * q, ey - py * 2.4, ex + px * 2.4 * q, ey + py * 2.4, a.k < 0 ? A.pack(255, 230, 120, 0) : tip, w.count[0] >= 25 && a.k === 0 ? 60 : 0);
      } else if (a.k === 1) this.spr(S.mole[(a.f * 2 | 0) & 1][d], x - 6, y - 7);
      else if (a.k === 2) { this.spr(S.gob[(a.f * 2 | 0) & 1][d], x - 5, y - 10 - (a.sw > 8 ? 2 : 0)); if (a.cd < 40) this.spr(S.bomb[a.cd >> 2 & 1], x - 3, y - 17); }
      else if (a.k === 3) this.spr(S.drill[(a.f | 0) % 3], x - 8 + (a.st ? 0 : (T * 40 | 0) & 1), y - 16);
      else if (a.k === 4) this.spr(S.golem[a.st ? (a.vy < 0 ? 1 : 2) : a.cd > 26 ? 2 : 0][d], x - 13, y - 25);
      else if (a.k === 5 && a.seg) { for (let i = 13; i >= 0; i--) { const j = i * 6 * 2, sx = a.seg[j], sy = a.seg[j + 1]; if (sx === undefined) continue; const s = S.worm[i ? i > 10 ? 2 : 1 : 0][Math.cos(a.an) > 0 ? 1 : 0]; this.spr(s, sx - 8, sy - 8); } }
      else if (a.k === 6) { const e = 200 + 55 * Math.sin(T * 40 + a.id); for (let yy = Math.max(this.y0, 0); yy < a.y + 2; yy++) { this.add(x, yy, 235, 150, 130, e * 0.8); this.add(x - 1, yy, 120, 26, 26, 90); this.add(x + 1, yy, 120, 26, 26, 90); } }
      else if (a.k === 7) this.spr(S.dragon[[0, 1, 2, 1][(a.f * 2 | 0) & 3]][d], x - 23, y - 17);
      else if (a.k === 8 && a.r > 0) { const r = 3 + a.r * 9; for (let j = -18; j <= 18; j++) for (let i = -22; i <= 22; i++) { const q = Math.hypot(i, j * 1.05), an = Math.atan2(j, i); if (q < r) this.dot(x + i, y + j, A.pack(8, 4, 16, 0)); else if (q < r + 2) this.dot(x + i, y + j, A.pack(255, 214, 160, 0), 255); else { const v = Math.sin(an * 2 - q * 0.5 + T * 9); if (q < r + 9 * a.r && v > 0.45) this.add(x + i, y + j, 150, 70, 210, 190); } } }
    }
    for (const b of w.bombs) this.spr(S.bomb[(b.f >> 2) & 1], b.x - 3, b.y - 6, b.f < 16 && b.f & 4 ? 200 : 0);
  }
  bits(w, dt) {
    const k = dt * 60; for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.l -= k; if (p.l <= 0) { this.parts[i] = this.parts[this.parts.length - 1]; this.parts.pop(); continue; }
      if (p.k) { const q = 1 - p.l / p.m, r = p.k * (0.5 + q * 0.7), y0 = Math.floor(-r), c = q < 0.35 ? [255, 246, 210] : q < 0.7 ? [255, 190, 80] : [200, 90, 50]; for (let j = y0; j <= r; j++) for (let x = y0; x <= r; x++) { const d = Math.hypot(x, j); if (d <= r && d >= r * (q * 1.15 - 0.25)) this.dot(p.x + x, p.y + j, A.pack(c[0], c[1], c[2], 0), 255); } continue; }
      if (p.to) { const dx = p.to.x - p.x, dy = p.to.y - p.y, d = Math.hypot(dx, dy) || 1; p.vx = (dx - dy * 0.9) / d * 1.5; p.vy = (dy + dx * 0.9) / d * 1.5; if (d < 4) p.l = 0; } else p.vy += p.g * k; p.x += p.vx * k; p.y += p.vy * k; this.dot(p.x, p.y, p.c, p.e * Math.min(1, p.l / p.m * 2) | 0); if (p.e > 180 || p.m > 40) this.dot(p.x + 1, p.y, p.c, p.e * Math.min(1, p.l / p.m * 2) | 0); }
    for (let i = this.nums.length - 1; i >= 0; i--) { const n = this.nums[i]; n.l -= k; n.y -= 0.32 * k; if (n.l <= 0) { this.nums.splice(i, 1); continue; } this.num(n.t, n.x | 0, n.y | 0, A.pack(255, 226, 96, 0)); }
  }
  // ---- light seeps through air easily, through ground hardly at all (half resolution, three channels side by side)
  src(x, y, r, g, b) { const i = (y >> 1) - this.ly, j = x >> 1; if (i < 0 || i >= this.lh || j < 0 || j >= 90) return; const k = (i * 90 + j) * 3, L = this.L; if (L[k] < r) L[k] = r; if (L[k + 1] < g) L[k + 1] = g; if (L[k + 2] < b) L[k + 2] = b; }
  light(w) {
    const { L, P, op, lh } = this, n = 90 * lh, ly = this.y0 >> 1, { mat } = w, T = this.t, H = w.H; if (ly !== this.ly) { const s = (ly - this.ly) * 270; if (Math.abs(s) >= n * 3) P.fill(0); else if (s > 0) P.copyWithin(0, s); else P.copyWithin(-s, 0, n * 3 + s); this.ly = ly; }
    const slowPhone = this.lag > 0.021; this.odd = !this.odd; if (!(slowPhone && this.odd)) {
      L.fill(0); let li = w.layerAt(ly * 2), gem = A.rgb(LOOK[li].g);
      for (let i = 0, k = 0, t = 0; i < lh; i++) { const y = Math.min(H - 2, (ly + i) * 2); while (li < 9 && y >= w.layers[li].end) gem = A.rgb(LOOK[++li].g); const day = y < SKY + 2; for (let j = 0, c = y * W; j < 90; j++, k++, t += 3, c += 2) {
        const a = mat[c] & 63, b = mat[c + W + 1] & 63; if (!a || !b) op[k] = 0.915; else op[k] = a === M.WATER ? 0.88 : 0.7; if (a === 0) { if (day) { L[t] = 0.66; L[t + 1] = 0.68; L[t + 2] = 0.66; } if (b < 5) continue; }
        if (a === M.GEM || b === M.GEM) { const s = (0.42 + 0.1 * Math.sin(T * 2 + j + i)) / 255; L[t] = gem[0] * s; L[t + 1] = gem[1] * s; L[t + 2] = gem[2] * s; } else if (a === M.LAVA || b === M.LAVA) { L[t] = 0.95; L[t + 1] = 0.42; L[t + 2] = 0.12; } else if (a === M.GLOW || b === M.GLOW) { L[t] = gem[0] / 420; L[t + 1] = gem[1] / 420; L[t + 2] = gem[2] / 420; } else if (a === M.RICH || b === M.RICH) { L[t] = 0.24; L[t + 1] = 0.18; L[t + 2] = 0.07; } } }
      for (const l of w.lamps) if (!mat[l.y * W + l.x]) this.src(l.x, l.y, 0.95 * this.flick, 0.6 * this.flick, 0.26);
      for (const o of w.objs) if (!o.state && o.left < o.total * 0.98 && o.y + o.h > this.y0 && o.y < this.y0 + this.vh) { const s = 0.32 * Math.min(1, (1 - o.left / o.total) * 2.4), cx = o.x + o.w / 2, cy = o.y + o.h / 2; this.src(cx, cy, s, s * 0.95, s * 0.8); }
      for (const a of w.ag) { if (a.late > 0) continue; const x = a.x | 0, y = a.y | 0; switch (a.k) { case -1: case 0: this.src(x + a.d * 3, y - 8, 0.74, 0.6, 0.38); break; case 1: this.src(x, y - 5, 0.4, 0.32, 0.26); break; case 2: this.src(x, y - 9, 0.5, 0.42, 0.24); break; case 3: this.src(x, y - 8, 0.85, 0.7, 0.42); break; case 4: this.src(x, y - 13, 0.4, 0.8, 0.92); break; case 5: this.src(x, y, 0.62, 0.36, 0.22); break; case 6: for (let q = 0; q < 8; q++) this.src(x, y - q * 14, 1.05 - q * 0.08, 0.36 - q * 0.03, 0.32 - q * 0.03); break; case 7: this.src(x, y, 0.62, 0.42, 0.24); if (a.sw) { this.src(a.fx, a.fy - 2, 1.25, 0.72, 0.26); this.src(x + a.d * 26, y + 10, 1, 0.6, 0.22); } break; case 8: this.src(x, y, 0.85 * a.r, 0.5 * a.r, 1.1 * a.r); } }
      if (w.nug) this.src(w.nug.x, w.nug.y, 1.15, 0.85, 0.35);
      for (const b of w.bombs) this.src(b.x | 0, b.y | 0, 0.7, 0.4, 0.16);
      for (const p of this.parts) if (p.k) this.src(p.x | 0, p.y | 0, 1.5, 1.05, 0.55); else if (p.e > 200) this.src(p.x | 0, p.y | 0, (p.c & 255) / 360, (p.c >> 8 & 255) / 360, (p.c >> 16 & 255) / 360);
      // one sweep down and right, one sweep up and left, each looking at four neighbours
      for (let i = 0, k = 0, t = 0; i < lh; i++) for (let j = 0; j < 90; j++, k++, t += 3) { const o = op[k]; let r = L[t], g = L[t + 1], b = L[t + 2], q; if (j) { if ((q = L[t - 3] * o) > r) r = q; if ((q = L[t - 2] * o) > g) g = q; if ((q = L[t - 1] * o) > b) b = q; } if (i) { let u = t - 270; if ((q = L[u] * o) > r) r = q; if ((q = L[u + 1] * o) > g) g = q; if ((q = L[u + 2] * o) > b) b = q; const d = o * (0.84 + 0.1 * o); if (j) { u = t - 273; if ((q = L[u] * d) > r) r = q; if ((q = L[u + 1] * d) > g) g = q; if ((q = L[u + 2] * d) > b) b = q; } if (j < 89) { u = t - 267; if ((q = L[u] * d) > r) r = q; if ((q = L[u + 1] * d) > g) g = q; if ((q = L[u + 2] * d) > b) b = q; } } L[t] = r; L[t + 1] = g; L[t + 2] = b; }
      for (let i = lh - 1, k = n - 1, t = n * 3 - 3; i >= 0; i--) for (let j = 89; j >= 0; j--, k--, t -= 3) { const o = op[k]; let r = L[t], g = L[t + 1], b = L[t + 2], q; if (j < 89) { if ((q = L[t + 3] * o) > r) r = q; if ((q = L[t + 4] * o) > g) g = q; if ((q = L[t + 5] * o) > b) b = q; } if (i < lh - 1) { let u = t + 270; if ((q = L[u] * o) > r) r = q; if ((q = L[u + 1] * o) > g) g = q; if ((q = L[u + 2] * o) > b) b = q; const d = o * (0.84 + 0.1 * o); if (j) { u = t + 267; if ((q = L[u] * d) > r) r = q; if ((q = L[u + 1] * d) > g) g = q; if ((q = L[u + 2] * d) > b) b = q; } if (j < 89) { u = t + 273; if ((q = L[u] * d) > r) r = q; if ((q = L[u + 1] * d) > g) g = q; if ((q = L[u + 2] * d) > b) b = q; } } L[t] = r; L[t + 1] = g; L[t + 2] = b; }
      this.lyL = ly;
    }
    const lbuf = this.lbuf, sh = (ly - this.lyL) * 270; let li = w.layerAt(ly * 2);
    for (let i = 0, k = 0, t = 0; i < lh; i++) { while (li < 9 && (ly + i) * 2 >= w.layers[li].end) li++; const m = LOOK[li].amb, m0 = m[0] * 127, m1 = m[1] * 127, m2 = m[2] * 127; for (let j = 0; j < 90; j++, k += 4, t += 3) { const u = t + sh; if (u >= 0 && u < n * 3) { P[t] += (L[u] - P[t]) * 0.4; P[t + 1] += (L[u + 1] - P[t + 1]) * 0.4; P[t + 2] += (L[u + 2] - P[t + 2]) * 0.4; } let q = m0 + P[t] * 121; lbuf[k] = q > 255 ? 255 : q; q = m1 + P[t + 1] * 121; lbuf[k + 1] = q > 255 ? 255 : q; q = m2 + P[t + 2] * 121; lbuf[k + 2] = q > 255 ? 255 : q; lbuf[k + 3] = 255; } }
  }
  show(dt) {
    this.shake = Math.max(0, this.shake - dt * 12); this.flash = Math.max(0, this.flash - dt * 1.5); const sx = this.still ? 0 : Math.round((Math.random() - 0.5) * 2 * this.shake) / W, sy = this.still ? 0 : Math.round((Math.random() - 0.5) * 2 * this.shake) / this.vh;
    if (!this.gl) return this.flat(); if (this.lost) return; const g = this.gl, cw = this.cv.width, ch = this.cv.height, vhp = ch / (cw / W);
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tA); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, W, this.vh, g.RGBA, g.UNSIGNED_BYTE, this.bytes); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tL); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, 90, this.lh, g.RGBA, g.UNSIGNED_BYTE, this.lbuf);
    const off = this.y0 - this.ly * 2, sc = [1, this.vh / 2 / this.lh], lo = [0, off / 2 / this.lh];
    const pass = (P, fb, w, h, f) => { g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, w, h); g.useProgram(P.p); f(P.u); g.drawArrays(g.TRIANGLES, 0, 3); };
    pass(this.pGlow, this.fb[0], W, this.vh, u => { g.uniform1i(u.a, 0); g.uniform1i(u.l, 1); g.uniform2f(u.s, sc[0], sc[1]); g.uniform2f(u.lo, lo[0], lo[1]); });
    g.activeTexture(g.TEXTURE2); for (let i = 0; i < 2; i++) { const q = 1 + i * 1.7; g.bindTexture(g.TEXTURE_2D, this.tB[0]); pass(this.pBlur, this.fb[1], W, this.vh, u => { g.uniform1i(u.a, 2); g.uniform2f(u.d, q / W, 0); }); g.bindTexture(g.TEXTURE_2D, this.tB[1]); pass(this.pBlur, this.fb[0], W, this.vh, u => { g.uniform1i(u.a, 2); g.uniform2f(u.d, 0, q / this.vh); }); }
    g.bindTexture(g.TEXTURE_2D, this.tB[0]);
    // the picture is one row taller than the screen, so slide it by the fraction the camera has moved
    const fr = this.cam - this.y0, k = vhp / this.vh; pass(this.pOut, null, cw, ch, u => { g.uniform1i(u.a, 0); g.uniform1i(u.l, 1); g.uniform1i(u.b, 2); g.uniform2f(u.s, sc[0], sc[1]); g.uniform2f(u.lo, lo[0], lo[1]); g.uniform2f(u.o, sx, sy); g.uniform2f(u.kk, k, fr / this.vh); g.uniform1f(u.f, this.flash); });
  }
  flat() { const c = this.ctx, b = this.bytes, l = this.lbuf, off = this.y0 - this.ly * 2; if (!this.tmp || this.tmp.height !== this.vh) { this.tmp = document.createElement('canvas'); this.tmp.width = W; this.tmp.height = this.vh; this.im = this.tmp.getContext('2d').createImageData(W, this.vh); } const d = this.im.data; for (let y = 0, i = 0; y < this.vh; y++) { const r = (y + off >> 1) * 90; for (let x = 0; x < W; x++, i += 4) { const k = (r + (x >> 1)) * 4, e = b[i + 3] / 255; for (let q = 0; q < 3; q++) d[i + q] = b[i + q] * (l[k + q] / 127 * (1 - e) + e * 1.1); d[i + 3] = 255; } } this.tmp.getContext('2d').putImageData(this.im, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(this.tmp, 0, 0, this.cv.width, this.vh * this.cv.width / W); }
}
root.View = View; root.LOOK = LOOK; root.SPR = S;
})(window);
