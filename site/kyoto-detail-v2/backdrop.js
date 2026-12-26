// far backdrop: Kyoto-like basin with mountains to the east, north and west (layered ridges that fade into the haze),
// a flat plain and a city skyline of low buildings to the south. Unlit, no fog: colours already carry the haze.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE } from './core.js';

let sd = 9133; const r = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
const noise1 = (() => { const g = Array.from({ length: 512 }, () => r()); return x => { const i = Math.floor(x), f = x - i, a = g[((i % 512) + 512) % 512], b = g[(((i + 1) % 512) + 512) % 512]; return a + (b - a) * f * f * (3 - 2 * f); }; })();
const fbm = x => noise1(x) * 0.55 + noise1(x * 2.3 + 17) * 0.28 + noise1(x * 5.1 + 41) * 0.12 + noise1(x * 11 + 7) * 0.05;

export function makeBackdrop(hazeHex = 0xbfd0de) {
  const grp = new THREE.Group(), haze = new THREE.Color(hazeHex), C = new THREE.Vector3(-60, 0, -20);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  // ridges: each a ring band, open to the south. Nearer ridges darker and greener, farther ones paler.
  const ridges = [[1150, 230, 0.42, 3], [950, 185, 0.3, 7], [800, 130, 0.16, 13]], ridgeGeos = [];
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
    ridgeGeos.push(g);
  }
  { const m = new THREE.Mesh(mergeGeometries(ridgeGeos), mat); m.renderOrder = -2; m.frustumCulled = false; grp.add(m); } // three ridges, one draw call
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
  // the town carries on all around: ground with a hole where the real town is, then rows of low houses with pitched
  // roofs (two instanced meshes), greener and hazier with distance, so the edge of the map reads as more city, not sea
  { const TB = { x0: -246, x1: 126, z0: -173, z1: 129 };
    const sh = new THREE.Shape(); sh.absarc(C.x, -C.z, 345, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.moveTo(TB.x0, -TB.z0); hole.lineTo(TB.x0, -TB.z1); hole.lineTo(TB.x1, -TB.z1); hole.lineTo(TB.x1, -TB.z0); hole.closePath(); sh.holes.push(hole);
    const g = new THREE.ShapeGeometry(sh, 48); g.rotateX(-Math.PI / 2);
    const gm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5f6656).lerp(haze, 0.25), fog: true });
    const m = new THREE.Mesh(g, gm); m.position.y = -0.25; m.renderOrder = -1; m.frustumCulled = false; grp.add(m);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
    const prism = new THREE.BufferGeometry(); { const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, -0.5, 0, 0.5, 0.5, 0, 0.5, 0, 1, 0.5]; const idx = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4]; prism.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); prism.setIndex(idx); prism.computeVertexNormals(); }
    const N = 1500, walls = new THREE.InstancedMesh(box, new THREE.MeshBasicMaterial({ fog: true }), N), roofs = new THREE.InstancedMesh(prism, new THREE.MeshBasicMaterial({ fog: true, side: THREE.DoubleSide }), N);
    const M = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); let n = 0;
    for (let k = 0; k < 6000 && n < N; k++) {
      const x = -460 + r() * 820, z = -380 + r() * 740;
      if (x > TB.x0 - 6 && x < TB.x1 + 6 && z > TB.z0 - 6 && z < TB.z1 + 6) continue;
      const dc = Math.hypot(x - C.x, z - C.z); if (dc > 340) continue;
      const w = 6 + r() * 7, d = 7 + r() * 5, h = 4 + r() * 3.5, rot = (r() < 0.5 ? 0 : Math.PI / 2) + (r() - 0.5) * 0.08, rise = d * 0.22;
      q.setFromAxisAngle(Y, rot); const fade = Math.min(0.85, (dc - 120) / 260);
      M.compose(new THREE.Vector3(x, -0.3, z), q, new THREE.Vector3(w, h, d)); walls.setMatrixAt(n, M); c.set(r() < 0.6 ? 0xb9b2a4 : r() < 0.5 ? 0xd2ccbf : 0x8f8678).multiplyScalar(0.8).lerp(haze, fade * 0.6); walls.setColorAt(n, c);
      const qr = new THREE.Quaternion().setFromAxisAngle(Y, rot + Math.PI / 2); M.compose(new THREE.Vector3(x, -0.3 + h, z), qr, new THREE.Vector3(d + 0.6, rise, w + 0.6)); roofs.setMatrixAt(n, M);
      c.set([0x4f555d, 0x5a6372, 0x5d5047, 0x666a6e, 0x43474b][Math.floor(r() * 5)]).lerp(haze, fade * 0.55); roofs.setColorAt(n, c); n++;
    }
    walls.count = roofs.count = n; for (const im of [walls, roofs]) { im.frustumCulled = false; im.renderOrder = -1; grp.add(im); } }
  grp.userData.isBackdrop = true; grp.userData.mats = []; grp.traverse(o => { if (o.material && !grp.userData.mats.includes(o.material)) grp.userData.mats.push(o.material); });
  return grp;
}
