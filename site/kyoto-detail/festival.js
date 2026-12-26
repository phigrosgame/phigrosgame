// festival night: strings of red paper lanterns along the main street and the riverside, food stalls (yatai)
// with striped awnings and hand-written banners, all in one group that is only shown on festival nights.
import { THREE, MAT, Sink, at, rr, pick, chance, setSeed, customMat } from './core.js';
import { H } from './plan.js';
import { carvedBoard } from './signs.js';

const I = () => new THREE.Matrix4();
export function makeFestival() {
  customMat['#lanternRed'] = new THREE.MeshStandardMaterial({ color: 0xd8402a, emissive: 0xff5a2a, emissiveIntensity: 1.6, roughness: 0.8 });
  customMat['#lanternWhite'] = new THREE.MeshStandardMaterial({ color: 0xf6ead0, emissive: 0xffd9a0, emissiveIntensity: 1.6, roughness: 0.8 });
  const S = new Sink(); setSeed(97000);
  const lantern = (x, y, z, red = true) => {
    const g = new THREE.SphereGeometry(0.2, 12, 9); g.scale(1, 1.25, 1); S.g(red ? '#lanternRed' : '#lanternWhite').add(at(I(), x, y, z), g); g.dispose();
    S.g('blackLacquer').cyl(at(I(), x, y + 0.25, z), 0.1, 0.1, 0.05, 10); S.g('blackLacquer').cyl(at(I(), x, y - 0.25, z), 0.1, 0.1, 0.05, 10);
  };
  const string = (x0, z0, x1, z1, yFn, gap = 1.3) => { // a sagging cord between poles with lanterns hanging from it
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / gap)), pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = yFn(x, z) - Math.sin(Math.PI * t) * 0.35; pts.push(new THREE.Vector3(x, y, z)); if (k > 0 && k < n) lantern(x, y - 0.32, z, k % 4 !== 0); }
    S.g('rope').tube(pts, 0.01, 4);
  };
  // main street S1 (x -2.5..2.5): poles every 12 m on both sides, cords across and along
  for (let z = -40; z < 66; z += 12) {
    for (const x of [-2.25, 2.25]) { const y = H(x, z, true); S.g('cedar').cyl(at(I(), x, y + 2.0, z), 0.06, 0.07, 4.0, 8); }
    string(-2.25, z, 2.25, z, (x, zz) => H(x, zz, true) + 3.9, 1.1);
    if (z + 12 < 66) for (const x of [-2.25, 2.25]) string(x, z, x, z + 12, (xx, zz) => H(xx, zz, true) + 3.9);
  }
  // riverside street and the bridge
  for (let z = -40; z < 58; z += 14) { const x = -95.7, y = H(x, z, true); S.g('cedar').cyl(at(I(), x, y + 2.0, z), 0.06, 0.07, 4.0, 8); if (z + 14 < 58) string(x, z, x, z + 14, (xx, zz) => H(xx, zz, true) + 3.9); }
  // food stalls along the main street and the riverside street
  const names = [['たこ焼き', 'awnR'], ['金魚すくい', 'awnB'], ['わたあめ', 'awnP'], ['焼きそば', 'awnY'], ['りんご飴', 'awnR'], ['かき氷', 'awnB'], ['射的', 'awnG'], ['お面', 'awnP']];
  let k = 0;
  const yatai = (x, z, ry) => {
    const y = H(x, z, true), M = at(I(), x, y, z, 0, ry, 0), [nm, awn] = names[k++ % names.length];
    S.g('cedar').cbox(at(M, 0, 0.45, 0), 1.8, 0.9, 0.8, 0.02); S.g('white').box(at(M, 0, 0.92, 0.05), 1.85, 0.04, 0.85);
    for (const sx of [-0.88, 0.88]) for (const sz of [-0.38, 0.38]) S.g('cedar').cyl(at(M, sx, 1.1, sz), 0.035, 0.035, 2.2, 6);
    for (let j = 0; j < 8; j++) S.g(j % 2 ? 'awnW' : awn).cbox(at(M, -0.79 + j * 0.225, 2.25, 0.15, 0.25, 0, 0), 0.225, 0.03, 1.2, 0.005);
    for (let j = 0; j < 8; j++) S.g(j % 2 ? 'awnW' : awn).box(at(M, -0.79 + j * 0.225, 1.98, 0.75), 0.225, 0.3, 0.01);
    carvedBoard(S, at(M, 0, 1.98, 0.77), nm, { size: 0.1, wood: 'white', ink: 'redLacquer', frame: null, w: 1.0, h: 0.26 });
    const L = new THREE.Vector3(-0.7, 1.65, 0.55).applyMatrix4(M); lantern(L.x, L.y, L.z, false);
    for (let j = 0; j < 5; j++) S.g(pick(['redP', 'yellowP', 'orange', 'white', 'apple'])).cyl(at(M, -0.6 + j * 0.3, 1.0, 0.1), 0.06, 0.06, 0.08, 10);
  };
  for (let z = -34; z < 60; z += 9) { yatai(-1.4, z, Math.PI / 2); if (z % 2 === 0) yatai(1.4, z + 4.5, -Math.PI / 2); }
  for (let z = -36; z < 56; z += 10) yatai(-94.6, z, Math.PI / 2);
  const g = S.build(); g.visible = false; return g;
}
