'use strict';
// Shared by both streets: a sign at the edge of the picture for whatever is worth a look but lies outside it, and how to keep up on a slower phone.
const EDGE = {
  // at: a place in the world. Returns false when it can already be seen
  edge(at, t, col, bg, o = {}) {
    const U = Kit.U || 1, [x, y] = this.toScr(...at), cw = this.cw, low = this.fyT * 2 - 56, dx = x - this.fx, dy = y - this.fy; if (x > 26 && x < cw - 26 && y > 108 * U && y < low - 8) return false;
    const side = abs(dx) / cw > abs(dy) / low, s = side ? dx < 0 ? '◀ ' + t : t + ' ▶' : dy < 0 ? '▲ ' + t : '▼ ' + t, w = this.G.words(s, -9999, 0, 16) / 2 + 16; let px = clamp(x, w, cw - w), py = clamp(y, 138 * U, low - 30); for (const [a, b, c] of this.edges) if (abs(a - px) < c + w && abs(b - py) < 32) py = b + (py < low / 2 ? 34 : -34); if (py < 196 * U) px = min(px, cw - w - 54 * U); this.edges.push([px, py, w]);
    const k = sin(this.t * 5) * 3; this.chip(px + (side ? k : 0), py + (side ? 0 : k), s, col, bg, 16); this.hot.push({ x: px, y: py, r: 44, p: 3.5, edge: 1, ...o, fn: () => { Snd.poke(); this.K.flew = (this.K.flew || 0) + 1; if (o.go) o.go(); else this.look(...at); } }); return true;
  },
  // the first ten seconds do not count, first the smoothed edges go, then the fine models far away; sharpness is the last thing to go
  tune(gap, dt) { const q = this.tq || (this.tq = { t: 0, bad: 0, good: 0, up: 0 }); q.t += dt; if (q.t < 10) return; const lim = [28, 46, 60][this.level] || 1e9; if (gap > lim) { q.bad += dt; q.good = 0; } else { q.bad = max(0, q.bad - dt); if (gap < 19) q.good += dt; else q.good = 0; } if (q.bad > 4) { this.level++; q.bad = 0; q.t = 5; this.size(...this.view); } else if (q.good > 14 && this.level > 0 && q.up < 1) { q.up++; q.good = 0; this.level--; this.size(...this.view); } }
};
