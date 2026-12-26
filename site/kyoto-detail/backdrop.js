// far backdrop: Kyoto-like basin with mountains to the east, north and west (layered ridges that fade into the haze),
// a flat plain and a city skyline of low buildings to the south. Unlit, no fog: colours already carry the haze.
import { THREE } from './core.js';

let sd = 9133; const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const noise1 = (() => { const g = Array.from({ length: 512 }, () => r()); return x => { const i = Math.floor(x), f = x - i, a = g[((i % 512) + 512) % 512], b = g[(((i + 1) % 512) + 512) % 512]; return a + (b - a) * f * f * (3 - 2 * f); }; })();
const fbm = x => noise1(x) * 0.55 + noise1(x * 2.3 + 17) * 0.28 + noise1(x * 5.1 + 41) * 0.12 + noise1(x * 11 + 7) * 0.05;

export function makeBackdrop(hazeHex = 0xbfd0de) {
  const grp = new THREE.Group(), haze = new THREE.Color(hazeHex), C = new THREE.Vector3(-60, 0, -20);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  // ridges: each a ring band, open to the south. Nearer ridges darker and greener, farther ones paler.
  const ridges = [[1150, 230, 0.42, 3], [950, 185, 0.3, 7], [800, 130, 0.16, 13]];
  for (const [R, Hm, fade, seed] of ridges) {
    const n = 360, pos = [], col = [], idx = [];
    const forest = new THREE.Color(0x2e4636).lerp(haze, fade), top = forest.clone().lerp(haze, 0.25), base = haze.clone().lerp(forest, 0.35);
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, dir = [Math.sin(a), Math.cos(a)]; // a = 0 → +z (south)
      const south = Math.max(0, Math.cos(a)); // 1 facing south: low there (the open side of the basin)
      const h = Hm * (0.35 + 0.9 * fbm(i * 0.06 + seed * 10)) * (1 - 0.92 * south ** 1.6) + 4;
      const rr = R * (0.92 + 0.12 * fbm(i * 0.03 + seed));
      pos.push(C.x + dir[0] * rr, -2, C.z + dir[1] * rr, C.x + dir[0] * rr, h, C.z + dir[1] * rr);
      col.push(base.r, base.g, base.b, top.r, top.g, top.b);
      if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    // shade the slopes a little by how steep the ridge line is (fake sun from the south-east)
    for (let i = 0; i < n; i++) { const y0 = pos[i * 6 + 4], y1 = pos[(i + 1) * 6 + 4], s = Math.max(-0.12, Math.min(0.12, (y1 - y0) / 30)); col[i * 6 + 3] *= 1 + s; col[i * 6 + 4] *= 1 + s; col[i * 6 + 5] *= 1 + s * 0.6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.renderOrder = -2; m.frustumCulled = false; grp.add(m);
  }
  // flat plain out to the mountains (hides the edge of the town ground)
  { const g = new THREE.RingGeometry(330, 1250, 64, 4); g.rotateX(-Math.PI / 2); const pa = g.attributes.position, col = [];
    const near = new THREE.Color(0x6f7a5e).lerp(haze, 0.45);
    for (let i = 0; i < pa.count; i++) { const d = Math.hypot(pa.getX(i), pa.getZ(i)); const c = near.clone().lerp(haze, Math.min(1, (d - 330) / 700)); col.push(c.r, c.g, c.b); pa.setX(i, pa.getX(i) + C.x); pa.setZ(i, pa.getZ(i) + C.z); pa.setY(i, -1.5); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(g, mat); m.renderOrder = -2; m.frustumCulled = false; grp.add(m); }
  // city to the south: low blocks with a few taller ones, paler with distance
  { const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0); const N = 900, im = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ fog: false }), N); const M = new THREE.Matrix4(), c = new THREE.Color();
    for (let k = 0; k < N; k++) {
      const a = (r() - 0.5) * 2.2, d = 360 + r() ** 0.7 * 560, x = C.x + Math.sin(a) * d, z = C.z + Math.cos(a) * d;
      const tall = r() < 0.08, w = 10 + r() * 30, h = tall ? 30 + r() * 45 : 6 + r() * 16;
      M.compose(new THREE.Vector3(x, -1.5, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a + (r() - 0.5) * 0.3), new THREE.Vector3(w, h, 8 + r() * 25)); im.setMatrixAt(k, M);
      const base = r() < 0.5 ? 0x9aa0a4 : r() < 0.5 ? 0xb4ada2 : 0x7f8a92; c.set(base).lerp(haze, 0.35 + 0.55 * (d - 360) / 560); im.setColorAt(k, c);
    }
    im.renderOrder = -1; im.frustumCulled = false; grp.add(im); }
  grp.userData.isBackdrop = true; grp.userData.mats = []; grp.traverse(o => { if (o.material && !grp.userData.mats.includes(o.material)) grp.userData.mats.push(o.material); });
  return grp;
}
