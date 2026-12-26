// signs: real 3D lettering from font outlines (Noto Serif/Sans CJK, OFL)
import { THREE, MAT, at, rr, pick, chance } from './core.js';

let GLYPHS = null;
export async function loadGlyphs() { GLYPHS = await (await fetch('./glyphs.json')).json(); }

// layout text -> list of glyph placements; units: meters. returns {items:[{g, x, y}], w, h}
function layout(str, font, size, vertical, track = 0.06) {
  const items = []; let x = 0, y = 0; const chars = [...str];
  for (const ch of chars) {
    if (ch === ' ') { if (vertical) y -= size * 0.5; else x += size * 0.5; continue; }
    const g = GLYPHS[font][ch]; if (!g) { if (vertical) y -= size; else x += size; continue; }
    if (vertical) { items.push({ g, x: 0, y: y - size }); y -= size * (1 + track); }
    else { items.push({ g, x, y: 0 }); x += size * (g.a / 1000 + track); }
  }
  const w = vertical ? size : x - size * track, h = vertical ? -y - size * track : size;
  // center: glyph em box is 0..1000 wide, roughly -120..880 tall in font units
  for (const it of items) { it.x -= vertical ? size / 2 : w / 2; it.y += vertical ? h / 2 : -size / 2; it.y += size * 0.12; }
  return { items, w, h };
}
function toShape(pts, sx, sy, ox, oy, Ctor = THREE.Shape) {
  const s = new Ctor();
  for (let i = 0; i < pts.length; i += 2) { const X = ox + pts[i] * sx, Y = oy + pts[i + 1] * sy; i === 0 ? s.moveTo(X, Y) : s.lineTo(X, Y); }
  s.closePath(); return s;
}
// all glyph shapes for a text, positioned
export function textShapes(str, font, size, vertical) {
  const L = layout(str, font, size, vertical); const k = size / 1000; const shapes = [];
  for (const it of L.items) for (const s of it.g.s) {
    const sh = toShape(s.o, k, k, it.x, it.y);
    for (const h of s.h) sh.holes.push(toShape(h, k, k, it.x, it.y, THREE.Path));
    shapes.push(sh);
  }
  return { shapes, w: L.w, h: L.h, items: L.items, k };
}
export function textOutlines(str, font, size, vertical) { // raw outer/hole contours in meters (for neon & carving)
  const L = layout(str, font, size, vertical); const k = size / 1000; const outs = [], holes = [];
  for (const it of L.items) for (const s of it.g.s) {
    outs.push(pts(s.o, k, it.x, it.y)); for (const h of s.h) holes.push(pts(h, k, it.x, it.y));
  }
  return { outs, holes, w: L.w, h: L.h };
}
function pts(a, k, ox, oy) { const r = []; for (let i = 0; i < a.length; i += 2) r.push(new THREE.Vector2(ox + a[i] * k, oy + a[i + 1] * k)); return r; }

function roundRect(w, h, r, Ctor = THREE.Shape) {
  const s = new Ctor(); const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}

// --- 1. raised letters (立体字): extruded glyphs with bevel, optional plate and stand-off pins ---
export function raisedLetters(sink, M, str, o = {}) {
  const font = o.font || 'serif', size = o.size || 0.32, depth = o.depth || 0.03, mat = o.mat || 'brass';
  const T = textShapes(str, font, size, !!o.vertical);
  const g = new THREE.ExtrudeGeometry(T.shapes, { depth, bevelEnabled: true, bevelThickness: depth * 0.18, bevelSize: size * 0.008, bevelSegments: 2, curveSegments: 4 });
  const lift = o.plate ? 0.03 + (o.pins ? 0.025 : 0) : (o.pins ? 0.03 : 0.0);
  sink.g(mat).add(at(M, 0, 0, lift), g); g.dispose();
  if (o.pins) for (const it of T.items) sink.g('steel').cyl(at(M, it.x + size * 0.5, it.y + size * 0.38, lift / 2 + (o.plate ? 0.015 : 0), Math.PI / 2, 0, 0), 0.006, 0.006, lift, 6);
  if (o.plate) {
    const pw = T.w + size * 0.7, ph = T.h + size * 0.55;
    const pg = new THREE.ExtrudeGeometry(roundRect(pw, ph, Math.min(pw, ph) * 0.06), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 4 });
    sink.g(o.plate).add(M, pg); pg.dispose();
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) sink.g('steel').cyl(at(M, sx * (pw / 2 - 0.05), sy * (ph / 2 - 0.05), 0.04, Math.PI / 2, 0, 0), 0.012, 0.012, 0.012, 6);
    return { w: pw, h: ph };
  }
  return { w: T.w, h: T.h };
}

// --- 2. carved wooden board (木框刻字): letters cut into the plank, gilded floor, frame ---
export function carvedBoard(sink, M, str, o = {}) {
  const font = o.font || 'serif', vertical = !!o.vertical;
  const size = o.size || 0.3; const T = textOutlines(str, font, size, vertical);
  const pw = (o.w || T.w + size * 0.9), ph = (o.h || T.h + size * 0.8), d = 0.035;
  const board = roundRect(pw, ph, 0.015);
  for (const c of T.outs) board.holes.push(new THREE.Path(c));
  const islands = T.holes.map(c => new THREE.Shape(c));
  const wood = o.wood || 'hinoki';
  const bg = new THREE.ExtrudeGeometry([board, ...islands], { depth: d, bevelEnabled: false, curveSegments: 3 });
  sink.g(wood).add(at(M, 0, 0, 0), bg); bg.dispose();
  // floor of the carving
  const floorShapes = T.outs.map(c => new THREE.Shape(c));
  // re-attach holes to the right floor shape (by containment of first point)
  for (const h of T.holes) { const p = h[0]; const tgt = floorShapes.find(s => pointIn(p, s.getPoints())); if (tgt) tgt.holes.push(new THREE.Path(h)); }
  const fg = new THREE.ExtrudeGeometry(floorShapes, { depth: 0.004, bevelEnabled: false, curveSegments: 3 });
  sink.g(o.ink || 'gold').add(at(M, 0, 0, d - 0.012), fg); fg.dispose();
  // frame
  const fw = 0.05, fd = 0.06, fm = o.frame || 'dark';
  if (fm) {
    sink.g(fm).cbox(at(M, 0, ph / 2 + fw / 2, fd / 2 - 0.01), pw + fw * 2, fw, fd, 0.008);
    sink.g(fm).cbox(at(M, 0, -ph / 2 - fw / 2, fd / 2 - 0.01), pw + fw * 2, fw, fd, 0.008);
    sink.g(fm).cbox(at(M, pw / 2 + fw / 2, 0, fd / 2 - 0.01), fw, ph, fd, 0.008);
    sink.g(fm).cbox(at(M, -pw / 2 - fw / 2, 0, fd / 2 - 0.01), fw, ph, fd, 0.008);
    // carved bead inside the frame and brass corner fittings
    const bd = 0.012; for (const [x, y, w2, h2] of [[0, ph / 2 - bd, pw, bd], [0, -ph / 2 + bd, pw, bd], [pw / 2 - bd, 0, bd, ph], [-pw / 2 + bd, 0, bd, ph]]) sink.g(fm).cbox(at(M, x, y, d + 0.004), w2, h2, 0.012, 0.004);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { sink.g('brass').cbox(at(M, sx * (pw / 2 + fw / 2), sy * (ph / 2 + fw / 2), fd - 0.005), fw * 1.6, fw * 1.6, 0.008, 0.004); sink.g('brass').cyl(at(M, sx * (pw / 2 + fw / 2), sy * (ph / 2 + fw / 2), fd, Math.PI / 2, 0, 0), 0.008, 0.008, 0.01, 8); }
    if (o.roof) { // little roof on top (屋根付き看板)
      sink.g('dark').cbox(at(M, 0, ph / 2 + fw + 0.05, 0.08, -0.25, 0, 0), pw + 0.4, 0.035, 0.24, 0.006);
      sink.g('dark').cbox(at(M, 0, ph / 2 + fw + 0.05, -0.08, 0.25, 0, 0), pw + 0.4, 0.035, 0.24, 0.006);
      sink.g('tile').cyl(at(M, 0, ph / 2 + fw + 0.1, 0, 0, 0, Math.PI / 2), 0.03, 0.03, pw + 0.42, 10);
    }
  }
  return { w: pw + 2 * fw, h: ph + 2 * fw };
}
function pointIn(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (((a.y > p.y) !== (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; }

// --- 3. light box with canvas face, steel edge trim; returns a Mesh ---
const faceCache = {};
function faceTexture(str, vertical, bg, fg, font, sub) {
  const key = [str, vertical, bg, fg, font, sub].join('|'); if (faceCache[key]) return faceCache[key];
  const c = document.createElement('canvas'); const W = vertical ? 256 : 1024, Hh = vertical ? 1024 : 256; c.width = W; c.height = Hh; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, W, Hh);
  g.strokeStyle = fg; g.globalAlpha = 0.35; g.lineWidth = 6; g.strokeRect(14, 14, W - 28, Hh - 28); g.globalAlpha = 1;
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fam = font === 'sans' ? 'JDSans' : 'JDSerif'; const chars = [...str];
  if (vertical) { const fs = Math.min(200, 900 / chars.length); g.font = `${fs}px ${fam}`; chars.forEach((ch, i) => g.fillText(ch, W / 2, Hh / 2 + (i - (chars.length - 1) / 2) * fs * 1.05)); }
  else { const fs = Math.min(170, 900 / chars.length); g.font = `${fs}px ${fam}`; g.fillText(str, W / 2, sub ? Hh * 0.42 : Hh / 2); if (sub) { g.font = `48px ${fam}`; g.fillText(sub, W / 2, Hh * 0.82); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return faceCache[key] = t;
}
export function lightBox(sink, M, str, o = {}) {
  const vertical = !!o.vertical; const w = o.w || (vertical ? 0.42 : 1.4), h = o.h || (vertical ? 1.5 : 0.45), d = o.d || 0.16;
  const shape = roundRect(w, h, Math.min(w, h) * 0.12);
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 6 });
  // normalize cap uvs to 0..1
  const pa = g.attributes.position, ua = g.attributes.uv;
  for (let i = 0; i < ua.count; i++) { ua.setXY(i, (pa.getX(i) + w / 2) / w, (pa.getY(i) + h / 2) / h); }
  const tex = faceTexture(str, vertical, o.bg || '#f3eee2', o.fg || '#1d1d1d', o.font, o.sub);
  const face = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: o.glow ?? 0.55, roughness: 0.4 });
  const m = new THREE.Mesh(g, [face, MAT.aluminum]); m.applyMatrix4(at(M, 0, 0, -d / 2)); sink.obj(m);
  return { w, h, d };
}

// --- 4. neon tubes along glyph outlines ---
export function neon(sink, M, str, o = {}) {
  const size = o.size || 0.45; const T = textOutlines(str, o.font || 'sans', size, !!o.vertical);
  const geos = [];
  const add = c => { const step = Math.max(1, Math.floor(c.length / 60)); const p3 = []; for (let i = 0; i < c.length; i += step) p3.push(new THREE.Vector3(c[i].x, c[i].y, 0)); if (p3.length < 3) return; geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p3, true), p3.length * 2, o.r || 0.0075, 6, true)); };
  T.outs.forEach(add); T.holes.forEach(add);
  const col = new THREE.Color(o.color || 0xff4f8b);
  const mat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.6), toneMapped: false });
  const merged = mergeGeos(geos);
  const m = new THREE.Mesh(merged, mat); m.applyMatrix4(at(M, 0, 0, 0.05)); sink.obj(m);
  // soft halo plate behind (just a dim colored backing) + black mesh backer and clips
  const pw = T.w + size * 0.5, ph = T.h + size * 0.45;
  sink.g('blackMetal').cbox(at(M, 0, 0, 0.005), pw, ph, 0.01, 0.003);
  for (let k = 0; k < 6; k++) sink.g('steel').cyl(at(M, -pw / 2 + 0.1 + k * (pw - 0.2) / 5, (k % 2 ? 0.3 : -0.3) * T.h, 0.03, Math.PI / 2, 0, 0), 0.008, 0.008, 0.05, 6);
  return { w: pw, h: ph };
}
export function mergeGeos(geos) {
  let n = 0, idx = 0; for (const g of geos) { n += g.attributes.position.count; idx += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); const I = new Uint32Array(idx);
  let o = 0, io = 0;
  for (const g of geos) {
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
    if (g.index) { for (let i = 0; i < g.index.count; i++) I[io++] = g.index.getX(i) + o; } else for (let i = 0; i < g.attributes.position.count; i++) I[io++] = i + o;
    o += g.attributes.position.count; g.dispose();
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}

// --- hardware: wall bracket arm with diagonal brace, plates, bolts, hanging chains ---
export function bracket(sink, M, reach, drop = 0.12) {
  const g = sink.g('blackMetal');
  g.cbox(at(M, 0, 0, 0.005), 0.12, 0.42, 0.01, 0.003); // wall plate
  for (const y of [-0.16, 0.16]) for (const x of [-0.035, 0.035]) { sink.g('steel').cyl(at(M, x, y, 0.016, Math.PI / 2, 0, 0), 0.009, 0.009, 0.012, 6); sink.g('steel').cyl(at(M, x, y, 0.026, Math.PI / 2, 0, 0), 0.004, 0.004, 0.014, 6); }
  g.cbox(at(M, 0, 0.14, reach / 2), 0.03, 0.045, reach, 0.006); // arm
  const diag = Math.hypot(reach * 0.7, 0.28); g.cbox(at(M, 0, 0.0, reach * 0.35, Math.atan2(0.28, reach * 0.7), 0, 0), 0.02, 0.02, diag, 0.004);
  g.cyl(at(M, 0, 0.14, reach + 0.01, Math.PI / 2, 0, 0), 0.018, 0.018, 0.03, 8); // end cap
  // scroll ornament
  sink.g('blackMetal').add(at(M, 0, 0.2, reach * 0.5, 0, Math.PI / 2, 0), new THREE.TorusGeometry(0.05, 0.006, 5, 14, Math.PI * 1.5));
  return [at(M, 0, 0.14 - 0.03, reach * 0.18), at(M, 0, 0.14 - 0.03, reach * 0.82)]; // chain anchors
}
export function chain(sink, M, len) { // links along -y
  const n = Math.max(2, Math.round(len / 0.035));
  for (let k = 0; k < n; k++) sink.g('steel').add(at(M, 0, -k * 0.035 - 0.017, 0, 0, k % 2 ? Math.PI / 2 : 0, 0), new THREE.TorusGeometry(0.012, 0.0028, 4, 8));
}

// fake shop names (original)
export const SHOPS = [
  ['茶寮 月見', 'serif'], ['豆腐 白川屋', 'serif'], ['湯葉', 'serif'], ['古書 青木', 'serif'], ['喫茶 ソラ', 'sans'], ['京扇子', 'serif'], ['珈琲', 'serif'],
  ['焼鳥', 'serif'], ['おでん', 'serif'], ['旅館 鶴の家', 'serif'], ['呉服', 'serif'], ['漬物', 'serif'], ['甘味処', 'serif'], ['蕎麦', 'serif'], ['京焼', 'serif'], ['香', 'serif'], ['箸', 'serif'], ['米', 'serif'], ['骨董', 'serif'], ['薬', 'sans'], ['酒', 'serif'], ['理容', 'sans'], ['煙草', 'sans'], ['寿司', 'serif'], ['居酒屋', 'serif'], ['天ぷら', 'serif'], ['うどん', 'serif'],
];
// draw text onto a 2D canvas from the same font outlines (so canvas textures don't depend on the visitor's fonts);
// (cx, cy) = centre of the text block in canvas pixels, size = character size in pixels
export function canvasText(ctx, str, font, cx, cy, size, vertical = false, stretchX = 1, stretchY = 1) {
  if (!GLYPHS) return;
  const L = layout(str, font, size, vertical); const k = size / 1000;
  ctx.beginPath();
  for (const it of L.items) for (const s of it.g.s) for (const c of [s.o, ...s.h]) {
    for (let i = 0; i < c.length; i += 2) { const X = cx + (it.x + c[i] * k) * stretchX, Y = cy - (it.y + c[i + 1] * k) * stretchY; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }
    ctx.closePath();
  }
  ctx.fill('nonzero');
}
