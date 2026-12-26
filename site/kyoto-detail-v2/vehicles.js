// traffic that passes by now and then: bicycles with riders, a rickshaw pulled by a runner with a passenger
// in kimono, and a small kei truck. Each goes back and forth along a street and slows near you.
import { THREE, Sink, at, MAT } from './core.js';
import { makePerson } from './people.js';

const I = () => new THREE.Matrix4();
export const VEH = [];
function wheel(S, x, y, z, r, key = 'blackMetal', spokes = 12) {
  S.g('rubber').add(at(I(), x, y, z, 0, Math.PI / 2, 0), new THREE.TorusGeometry(r, r * 0.07, 6, 24));
  S.g('aluminum').add(at(I(), x, y, z, 0, Math.PI / 2, 0), new THREE.TorusGeometry(r * 0.9, r * 0.025, 4, 24));
  for (let k = 0; k < spokes; k++) { const a = k / spokes * Math.PI; S.g('steel').cyl(at(I(), x, y, z, a, 0, 0), 0.003, 0.003, r * 1.8, 3); }
  S.g(key).cyl(at(I(), x, y, z, 0, 0, Math.PI / 2), r * 0.1, r * 0.1, 0.08, 8);
}
function bicycle() { // mamachari: step-through frame, front basket, rear rack, fenders
  const S = new Sink(), r = 0.33, c = ['redP', 'blueP', 'white', 'greenP', 'cloth4'][Math.floor(Math.random() * 5)];
  wheel(S, 0, r, 0.55, r); wheel(S, 0, r, -0.55, r);
  const L = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); S.g(c).tube([A, A.clone().lerp(B, 0.5), B], 0.017, 6); };
  L([0, r, -0.55], [0, 0.42, -0.05]); L([0, 0.42, -0.05], [0, 0.95, -0.2]); L([0, 0.42, -0.05], [0, 0.65, 0.42]); L([0, 0.65, 0.42], [0, 1.0, 0.45]); L([0, r, 0.55], [0, 0.65, 0.42]); L([0, r, -0.55], [0, 0.9, -0.22]);
  S.g('blackMetal').cbox(at(I(), 0, 0.98, -0.22), 0.16, 0.06, 0.26, 0.03); // saddle
  S.g('steel').cyl(at(I(), 0, 1.02, 0.45, 0, 0, Math.PI / 2), 0.012, 0.012, 0.56, 6); for (const sx of [-0.28, 0.28]) S.g('blackMetal').cyl(at(I(), sx, 1.02, 0.45, 0, 0, Math.PI / 2), 0.018, 0.018, 0.1, 6);
  S.g('steel').cbox(at(I(), 0, 0.82, 0.68), 0.36, 0.22, 0.28, 0.01); // basket
  S.g('steel').box(at(I(), 0, 0.72, -0.62), 0.16, 0.02, 0.36); // rack
  for (const z of [0.55, -0.55]) { const g = new THREE.TorusGeometry(r + 0.04, 0.01, 4, 16, Math.PI * 0.8); S.g('aluminum').add(at(I(), 0, r, z, 0, Math.PI / 2, Math.PI * 0.1), g); }
  return S.build();
}
function rickshaw() { // jinrikisha: two big wheels, black lacquer seat with red cushion, folding hood, shafts
  const S = new Sink(), r = 0.7;
  wheel(S, 0.65, r, 0, r, 'redLacquer', 18); wheel(S, -0.65, r, 0, r, 'redLacquer', 18);
  S.g('blackLacquer').cbox(at(I(), 0, 0.95, -0.05), 1.1, 0.12, 0.7, 0.03); S.g('cushion').cbox(at(I(), 0, 1.06, -0.05), 1.0, 0.1, 0.62, 0.04);
  S.g('blackLacquer').cbox(at(I(), 0, 1.35, -0.42, -0.2, 0, 0), 1.0, 0.7, 0.08, 0.03); S.g('cushion').cbox(at(I(), 0, 1.35, -0.37, -0.2, 0, 0), 0.92, 0.6, 0.05, 0.02);
  for (let k = 0; k < 4; k++) S.g('blackLacquer').add(at(I(), 0, 1.25, -0.48, -0.55 + k * 0.32, 0, 0), new THREE.TorusGeometry(0.58, 0.012, 4, 16, Math.PI)); // hood ribs
  S.g('blackLacquer').cbox(at(I(), 0, 0.72, 0.4, 0.4, 0, 0), 0.9, 0.06, 0.5, 0.02); // footboard
  for (const sx of [-0.5, 0.5]) S.g('blackLacquer').cyl(at(I(), sx, 0.92, 1.2, Math.PI / 2 - 0.08, 0, 0), 0.025, 0.025, 2.2, 8);
  S.g('blackLacquer').cyl(at(I(), 0, 0.82, 2.25, 0, 0, Math.PI / 2), 0.025, 0.025, 1.0, 8);
  return S.build();
}
function keiTruck() { // small flatbed truck: cab with windows, mirrors, lights, a bed with a few crates
  const S = new Sink(), c = Math.random() < 0.5 ? 'white' : 'cloth1';
  S.g(c).cbox(at(I(), 0, 1.05, 1.15), 1.45, 1.3, 1.3, 0.12); S.g('glassClear').box(at(I(), 0, 1.35, 1.81), 1.25, 0.55, 0.01); for (const sx of [-1, 1]) S.g('glassClear').box(at(I(), sx * 0.73, 1.35, 1.15), 0.01, 0.5, 0.9);
  S.g('blackMetal').cbox(at(I(), 0, 0.45, 0), 1.4, 0.2, 3.3, 0.03);
  S.g('aluminum').box(at(I(), 0, 0.62, -0.75), 1.45, 0.06, 1.85); for (const sx of [-0.72, 0.72]) S.g('aluminum').box(at(I(), sx, 0.82, -0.75), 0.03, 0.36, 1.85); S.g('aluminum').box(at(I(), 0, 0.82, -1.67), 1.45, 0.36, 0.03);
  for (let k = 0; k < 4; k++) S.g('cedarNew').cbox(at(I(), (k % 2 - 0.5) * 0.65, 0.85, -0.3 - Math.floor(k / 2) * 0.7), 0.55, 0.4, 0.55, 0.02);
  for (const [x, z] of [[0.6, 1.1], [-0.6, 1.1], [0.6, -1.1], [-0.6, -1.1]]) { S.g('rubber').cyl(at(I(), x, 0.27, z, 0, 0, Math.PI / 2), 0.27, 0.27, 0.17, 14); S.g('aluminum').cyl(at(I(), x * 1.02, 0.27, z, 0, 0, Math.PI / 2), 0.13, 0.13, 0.18, 10); }
  for (const sx of [-0.55, 0.55]) { S.g('paperGlow').cbox(at(I(), sx, 0.75, 1.81), 0.22, 0.12, 0.02, 0.01); S.g('blackMetal').cbox(at(I(), sx * 1.5, 1.35, 1.6), 0.06, 0.14, 0.1, 0.01); }
  S.g('blackMetal').cbox(at(I(), 0, 0.55, 1.82), 1.4, 0.16, 0.06, 0.02);
  return S.build();
}
// route: array of [x, z]; H(x, z) height. Vehicles shuttle end to end, waiting at the ends out of sight.
export function addVehicle(scene, kind, route, H, opts = {}) {
  const g = kind === 'bike' ? bicycle() : kind === 'rickshaw' ? rickshaw() : keiTruck();
  scene.add(g); const V = { kind, g, route: route.map(p => new THREE.Vector3(p[0], 0, p[1])), H, t: Math.random(), dir: 1, wait: opts.wait ?? 0, speed: opts.speed || { bike: 3.2, rickshaw: 2.6, truck: 4.5 }[kind], riders: [] };
  const rider = (o, x, y, z, yaw = 0) => { const P = makePerson(Object.assign({ seed: Math.floor(Math.random() * 1e5), pos: new THREE.Vector3(x, y, z), yaw }, o)); if (!P) return; g.add(P.obj); V.riders.push(P); };
  if (kind === 'bike') rider({ clip: 'Sitting_Idle_Loop', outfit: 'casual' }, 0, 0.5, -0.12);
  if (kind === 'rickshaw') { rider({ clip: 'Sitting_Talking_Loop', outfit: 'kimono' }, 0, 0.62, -0.15); rider({ clip: 'Walk_Loop', outfit: 'casual', speed: 2 }, 0, 0, 2.6); }
  if (kind === 'truck') rider({ clip: 'Sitting_Idle_Loop', outfit: 'casual' }, 0.32, 0.55, 1.05);
  for (const P of V.riders) if (kind !== 'rickshaw' || P.clipName === 'Walk_Loop') P.act.timeScale = kind === 'rickshaw' ? 1.6 : 1;
  VEH.push(V); return V;
}
export function updateVehicles(dt, cam) {
  for (const V of VEH) {
    if (V.wait > 0) { V.wait -= dt; V.g.visible = false; continue; }
    const L = V.len || (V.len = V.route.reduce((s, q, i) => i ? s + q.distanceTo(V.route[i - 1]) : 0, 0));
    const near = V.g.position.distanceTo(cam); let slow = near < 4 ? 0.35 : near < 8 ? 0.7 : 1;
    { const f = V.fwd || new THREE.Vector3(0, 0, 1), dx = cam.x - V.g.position.x, dz = cam.z - V.g.position.z, ahead = dx * f.x + dz * f.z, side = Math.abs(dx * f.z - dz * f.x); if (ahead > 0 && ahead < 3.2 && side < 1.1) slow = 0; } // you're in the way: stop and wait
    V.t += dt * V.speed * slow / L * V.dir;
    if (V.t >= 1 || V.t <= 0) { V.t = Math.max(0, Math.min(1, V.t)); V.dir *= -1; V.wait = 6 + Math.random() * 14; }
    let d = V.t * L, a = V.route[0], b = V.route[1];
    for (let i = 1; i < V.route.length; i++) { const sl = V.route[i].distanceTo(V.route[i - 1]); if (d <= sl || i === V.route.length - 1) { a = V.route[i - 1]; b = V.route[i]; d = Math.min(1, d / sl); break; } d -= sl; }
    const x = a.x + (b.x - a.x) * d, z = a.z + (b.z - a.z) * d; V.g.position.set(x, V.H(x, z), z);
    V.g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) + (V.dir < 0 ? Math.PI : 0);
    { const L2 = Math.hypot(b.x - a.x, b.z - a.z) || 1; V.fwd = new THREE.Vector3((b.x - a.x) / L2 * V.dir, 0, (b.z - a.z) / L2 * V.dir); }
    V.g.visible = near < 50; if (!V.g.visible) continue;
    for (const P of V.riders) P.mixer.update(dt);
    V.spin = (V.spin || 0) + dt * V.speed * slow; // wheels: rotate spoke meshes would need separate objects; the spokes are thin enough to read as spinning blur
  }
}
