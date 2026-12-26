// people: one draw call per person; only people near the camera are animated and drawn.
import { THREE } from './core.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { makeRetargeter } from './retarget.js';
import { patchBake } from './bake.js';

let geo = null; const clips = {}; const CH = {}; const clipsU = {}; const UB = {};
const Q_OLD = typeof location !== 'undefined' && /[?&]oldpeople/.test(location.search);
// people: Quaternius "Ultimate Animated Character Pack" characters (CC0: faces, hair, clothes) driven by the
// "Universal Animation Library" clips (CC0), retargeted from the UAL mannequin onto the character rig at load time.
export async function loadPeople() {
  const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
  const b64 = s => { const t = atob(s); const a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
  // the models ship as base64 inside .json, because the page host doesn't serve .glb files to visitors of a public link
  const [j1, j2, jc, ju] = await Promise.all(['./people/ual1.json', './people/ual2.json', './people/chars.json', './people/ubc.json'].map(u => fetch(u).then(r => r.json()).catch(() => null)));
  const [a, b] = await Promise.all([ld.parseAsync(b64(j1.b64), './people/'), ld.parseAsync(b64(j2.b64), './people/')]);
  const chars = await Promise.all(Object.entries(jc).map(async ([n, s]) => [n, await ld.parseAsync(b64(s), './people/')]));
  for (const [n, g] of chars) CH[n] = prepChar(g.scene);
  const rt = makeRetargeter(a.scene, CH.Casual_Male.scene);
  for (const c of [...a.animations, ...b.animations]) clips[c.name] = rt(c, a.scene, 20);
  // realistic people: Quaternius "Universal Base Characters" (CC0) male and female bodies on the same skeleton as the
  // animation library, so the clips play on them as they are; clothes are painted on by body region in the shader
  for (const c of [...a.animations, ...b.animations]) clipsU[c.name] = c;
  if (ju && !Q_OLD) try {
    const [m, f] = await Promise.all([ld.parseAsync(b64(ju.male), './people/'), ld.parseAsync(b64(ju.female), './people/')]);
    const hair = {}; for (const [n, d] of Object.entries(ju.hair)) hair[n] = await ld.parseAsync(b64(d), './people/');
    UB.male = prepUBC(m.scene, hair, ['SimpleParted', 'Buzzed', 'SimpleParted', 'Beard'], 1.0, 'm');
    UB.female = prepUBC(f.scene, hair, ['Long', 'Buns', 'Long', 'BuzzedFemale'], 0.97, 'f');
  } catch (e) { console.log('ubc', e); }
  geo = true;
}
// merge the character's primitives (one per material) into one geometry with a region attribute = material slot
function prepChar(scene) {
  const parts = []; scene.traverse(o => { if (o.isSkinnedMesh) parts.push(o); });
  const g = new THREE.BufferGeometry(); const total = parts.reduce((s, p) => s + p.geometry.attributes.position.count, 0);
  const P = new Float32Array(total * 3), Nn = new Float32Array(total * 3), J = new Uint16Array(total * 4), W = new Float32Array(total * 4), R = new Float32Array(total); const idx = []; let off = 0;
  const cols = [], names = [];
  parts.forEach((p, k) => {
    const q = p.geometry, pa = q.attributes.position, na = q.attributes.normal, ja = q.attributes.skinIndex, wa = q.attributes.skinWeight;
    for (let i = 0; i < pa.count; i++) { P.set([pa.getX(i), pa.getY(i), pa.getZ(i)], (off + i) * 3); Nn.set([na.getX(i), na.getY(i), na.getZ(i)], (off + i) * 3); for (let c = 0; c < 4; c++) { J[(off + i) * 4 + c] = ja.getComponent(i, c); W[(off + i) * 4 + c] = wa.getComponent(i, c); } R[off + i] = k; }
    if (q.index) for (let i = 0; i < q.index.count; i++) idx.push(off + q.index.getX(i)); else for (let i = 0; i < pa.count; i++) idx.push(off + i);
    off += pa.count; cols.push('#' + p.material.color.getHexString()); names.push(p.material.name || '');
  });
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
  g.setAttribute('region', new THREE.BufferAttribute(R, 1)); g.setIndex(idx); g.computeBoundingSphere();
  parts[0].geometry = g; for (const p of parts.slice(1)) p.parent && p.parent.remove(p);
  return { scene, cols, names };
}
export const hasPeople = () => !!geo;

function personMaterial(cols) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
  const u = { pal: { value: cols.map(c => new THREE.Color(c)) } };
  m.onBeforeCompile = sh => {
    sh.uniforms.pal = u.pal;
    sh.vertexShader = 'attribute float region;\nvarying float vReg;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = region;');
    sh.fragmentShader = 'uniform vec3 pal[8];\nvarying float vReg;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'int ri = int(vReg + 0.5); vec3 pc = pal[0]; for (int k = 1; k < 8; k++) if (k == ri) pc = pal[k];\n  vec4 diffuseColor = vec4( pc, opacity );');
  };
  m.customProgramCacheKey = () => 'person';
  return m;
}
const SKIN = ['#e8c0a0', '#dcae8c', '#cf9f7c', '#f2d2b4', '#c48e6a'], HAIR = ['#1b1512', '#2a1f19', '#3b2a20', '#5a4232', '#6b6460', '#c9c4bd'];
const CAST = {
  cook: ['Chef_Male', 'Chef_Female'],
  shop: ['Worker_Male', 'Worker_Female', 'Casual2_Male', 'Casual3_Female', 'Suit_Female'],
  kimono: ['Kimono_Female', 'Kimono_Male', 'Kimono_Female'],
  casual: ['Casual_Male', 'Casual_Female', 'Casual2_Male', 'Casual2_Female', 'Casual3_Male', 'Casual3_Female', 'Suit_Male', 'Suit_Female', 'OldClassy_Male', 'OldClassy_Female', 'Worker_Male'],
};
let rs = 99; const r1 = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; }; const pick2 = a => a[Math.floor(r1() * a.length)];
const tmpC = new THREE.Color(), hsl = {};

// ---------- realistic people ----------
// one merged skinned geometry per body + hairstyle: region attribute 0 skin, 1 upper body, 2 forearm, 3 hips and
// thighs, 4 shins, 5 feet, 6 eyes, 7 eyebrows, 8 hair. Regions come from the strongest bone of each vertex.
function prepUBC(scene, hairG, styles, waistY, sex) {
  let body = null; const extra = []; scene.traverse(o => { if (!o.isSkinnedMesh) return; const n = o.material.name || ''; if (/Superhero/i.test(n)) body = o; else extra.push(o); });
  const bones = body.skeleton.bones.map(b => b.name);
  const regionOf = (ji, y) => { const n = bones[ji] || ''; if (/^(Head|neck)/.test(n)) return 0; if (/^(hand|index|middle|ring|pinky|thumb)/.test(n)) return 0; if (/^lowerarm/.test(n)) return 2; if (/^upperarm|^clavicle/.test(n)) return 1; if (/^spine|^pelvis|^root/.test(n)) return y > waistY ? 1 : 3; if (/^thigh/.test(n)) return 3; if (/^calf/.test(n)) return 4; if (/^(foot|ball)/.test(n)) return 5; return 0; };
  const gather = (mesh, fixedRegion, remap) => {
    const q = mesh.geometry, pa = q.attributes.position, na = q.attributes.normal, ua = q.attributes.uv, ja = q.attributes.skinIndex, wa = q.attributes.skinWeight; const n = pa.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), R = new Float32Array(n);
    for (let i = 0; i < n; i++) { P.set([pa.getX(i), pa.getY(i), pa.getZ(i)], i * 3); N.set([na.getX(i), na.getY(i), na.getZ(i)], i * 3); if (ua) U.set([ua.getX(i), ua.getY(i)], i * 2); let bj = 0, bw = -1; for (let c = 0; c < 4; c++) { let j = ja.getComponent(i, c); if (remap) j = remap[j]; J[i * 4 + c] = j; const w = wa.getComponent(i, c); W[i * 4 + c] = w; if (w > bw) { bw = w; bj = j; } } R[i] = fixedRegion >= 0 ? fixedRegion : regionOf(bj, pa.getY(i)); }
    const idx = q.index ? Array.from(q.index.array) : [...Array(n).keys()];
    return { P, N, U, J, W, R, idx, n };
  };
  const base = [gather(body, -1)]; let eyeTex = null, browTex = null;
  { const b = base[0]; for (let i = 0; i < b.n; i++) { const y = b.P[i * 3 + 1], z = b.P[i * 3 + 2]; if (b.R[i] === 1 || b.R[i] === 3) { // clothes: a little looser than skin, chest and hips smoothed out
      const nx = b.N[i * 3], ny = b.N[i * 3 + 1], nz = b.N[i * 3 + 2], inf = 0.008; b.P[i * 3] += nx * inf; b.P[i * 3 + 1] += ny * inf; b.P[i * 3 + 2] += nz * inf;
      if (sex === 'f' && y > 1.12 && y < 1.46 && z > 0.06) { const t = Math.min(1, Math.min(y - 1.12, 1.46 - y) / 0.08); b.P[i * 3 + 2] = z - (z - 0.075) * 0.62 * t; } } } }
  for (const o of extra) { const n = o.material.name || ''; if (/Eye/i.test(n)) { base.push(gather(o, 6)); eyeTex = o.material.map; } else { base.push(gather(o, 7)); browTex = o.material.map; } }
  // lower garment shells (a flared tube on the pelvis bone, region 9) baked into the merged geometry, so a skirt or
  // the lower part of a kimono costs no extra draw call
  const pelIdx = Math.max(0, bones.indexOf('pelvis')); scene.updateMatrixWorld(true);
  const shell = kind => {
    const prof = kind === 'robe' ? [[0.165, waistY + 0.05], [0.19, waistY - 0.15], [0.205, 0.45], [0.2, 0.07]] : [[0.165, waistY + 0.02], [0.2, waistY - 0.15], [0.25, 0.6], [0.255, 0.56]];
    const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20); g.scale(1.12, 1, 0.9); g.translate(0, 0, -0.01);
    const n = g.attributes.position.count; const P = Float32Array.from(g.attributes.position.array), N = Float32Array.from(g.attributes.normal.array), U = new Float32Array(n * 2), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), R = new Float32Array(n).fill(9);
    for (let i = 0; i < n; i++) { J[i * 4] = pelIdx; W[i * 4] = 1; }
    const idx = Array.from(g.index.array); const back = []; for (let i = 0; i < idx.length; i += 3) back.push(idx[i], idx[i + 2], idx[i + 1]); // both sides
    return { P, N, U, J, W, R, idx: idx.concat(back), n };
  };
  const shells = { skirt: shell('skirt'), robe: shell('robe') };
  const variants = [];
  for (const st of styles) for (const low of ['', 'skirt', 'robe']) {
    const parts = base.slice(); const hs = hairG[st]; const list = st === 'Beard' ? [hairG.Buzzed, hairG.Beard] : [hs];
    for (const hg of list) { if (!hg) continue; hg.scene.traverse(o => { if (!o.isSkinnedMesh) return; const remap = o.skeleton.bones.map(b => Math.max(0, bones.indexOf(b.name))); parts.push(gather(o, 8, remap)); }); }
    if (low) parts.push(shells[low]);
    let n = 0; for (const p of parts) n += p.n; const g = new THREE.BufferGeometry();
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), R = new Float32Array(n); const idx = []; let off = 0;
    for (const p of parts) { P.set(p.P, off * 3); N.set(p.N, off * 3); U.set(p.U, off * 2); J.set(p.J, off * 4); W.set(p.W, off * 4); R.set(p.R, off); for (const i of p.idx) idx.push(off + i); off += p.n; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setAttribute('region', new THREE.BufferAttribute(R, 1)); g.setIndex(idx); g.computeBoundingSphere();
    variants.push({ geo: g, style: st, low });
  }
  for (const o of extra) o.parent && o.parent.remove(o);
  scene.updateMatrixWorld(true); const pel = body.skeleton.bones.find(b => b.name === 'pelvis'); const pelvisInv = pel ? pel.matrixWorld.clone().invert() : new THREE.Matrix4();
  return { scene, body, variants, bodyTex: body.material.map, eyeTex, browTex, sex, pelvisInv, waistY };
}
function ubcMaterial(T, C) {
  const m = new THREE.MeshStandardMaterial({ map: T.bodyTex, roughness: 0.8, metalness: 0, side: THREE.FrontSide });
  const u = { eyeT: { value: T.eyeTex }, browT: { value: T.browTex }, cTop: { value: new THREE.Color(C.top) }, cArm: { value: new THREE.Color(C.arm) }, cHip: { value: new THREE.Color(C.hip) }, cShin: { value: new THREE.Color(C.shin) }, cShoe: { value: new THREE.Color(C.shoe) }, cHair: { value: new THREE.Color(C.hair) }, cSkin: { value: new THREE.Color(C.skin) }, cObi: { value: new THREE.Color(C.obi || C.top) }, cApron: { value: new THREE.Color(C.apron || C.top) }, flags: { value: new THREE.Vector4(C.longSleeve ? 1 : 0, C.skinShin ? 1 : 0, C.obi ? 1 : 0, C.apron ? 1 : 0) }, neckY: { value: C.neckY }, waistY: { value: T.waistY } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'attribute float region;\nvarying float vReg;\nvarying vec3 vBind;\nvarying vec3 vBindN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvReg = region; vBind = position; vBindN = normal;');
    sh.fragmentShader = 'uniform sampler2D eyeT; uniform sampler2D browT; uniform vec3 cTop, cArm, cHip, cShin, cShoe, cHair, cSkin, cObi, cApron; uniform vec4 flags; uniform float neckY; uniform float waistY;\nvarying float vReg;\nvarying vec3 vBind;\nvarying vec3 vBindN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
  vec4 tB = texture2D( map, vMapUv ); int rg = int( vReg + 0.5 ); vec3 col = tB.rgb * cSkin; float lum = dot( tB.rgb, vec3( 0.3, 0.59, 0.11 ) );
  float fab = 0.9 + 0.18 * smoothstep( 0.15, 0.75, lum ); fab *= 0.96 + 0.04 * sin( vBind.y * 900.0 ) * sin( vBind.x * 700.0 ); // fabric: keeps the body's folds as soft shading, a faint weave
  if ( rg == 6 ) col = texture2D( eyeT, vMapUv ).rgb;
  else if ( rg == 7 ) col = cHair * 0.55 + texture2D( browT, vMapUv ).rgb * 0.0;
  else if ( rg == 8 ) col = cHair * ( 0.8 + 0.35 * fract( sin( dot( floor( vBind.xz * 220.0 ), vec2( 12.9, 78.2 ) ) ) * 43758.5 ) );
  else if ( rg == 1 ) { col = vBind.y > neckY && abs( vBind.x ) < 0.09 && vBind.z > -0.02 ? tB.rgb * cSkin : cTop * fab; if ( vBind.y < waistY + 0.03 ) col *= 0.82; if ( vBind.y > neckY - 0.025 && vBind.y < neckY + 0.04 && abs( vBind.x ) < 0.11 ) col *= 0.85; if ( flags.x < 0.5 && abs( vBind.x ) > 0.3 && abs( vBind.x ) < 0.33 ) col *= 0.8; if ( abs( vBind.x ) < 0.006 && vBind.z > 0.05 && vBind.y > waistY && vBind.y < neckY ) col *= 0.75; }
  else if ( rg == 2 ) col = flags.x > 0.5 ? cArm * fab : tB.rgb * cSkin;
  else if ( rg == 3 ) { col = cHip * fab; if ( vBind.y > waistY - 0.045 ) col = vec3( 0.12, 0.09, 0.07 ); }
  else if ( rg == 4 ) { col = flags.y > 0.5 ? tB.rgb * cSkin : cShin * fab; if ( flags.y < 0.5 && vBind.y < 0.13 ) col *= 0.8; }
  else if ( rg == 5 ) col = cShoe * ( 0.8 + 0.3 * lum );
  else if ( rg == 9 ) col = ( flags.z > 0.5 ? cTop : cHip ) * ( 0.88 + 0.12 * sin( vBind.x * 60.0 + vBind.z * 40.0 ) );
  if ( flags.z > 0.5 && ( rg == 1 || rg == 3 ) && vBind.y > 0.93 && vBind.y < 1.1 ) col = cObi * fab;
  if ( flags.w > 0.5 && ( rg == 1 || rg == 3 || rg == 4 ) && vBindN.z > 0.15 && vBind.z > 0.0 && vBind.y > 0.55 && vBind.y < 1.32 ) col = cApron * fab;
  vec4 diffuseColor = vec4( col, opacity );`).replace('vec4 diffuseColor = vec4( diffuse, opacity );', '');
  };
  m.customProgramCacheKey = () => 'ubc';
  patchBake(m);
  return m;
}
const CLOTH = { top: ['#e8e4da', '#2f3a4f', '#6b7d5a', '#a83a2e', '#d9cfb8', '#3c3c40', '#7a8ea8', '#c9a14a', '#f2f0ea', '#4a5a7a', '#8a5a6a'], bottom: ['#2b3242', '#3a3a3c', '#5a5246', '#1f2430', '#6a6a70', '#8a7a62', '#2a2a2a'], shoe: ['#1a1a1a', '#e8e8e4', '#4a3426', '#2a2a2e', '#7a6a5a'], kimono: ['#2f3e6a', '#8a2f3a', '#3d5a4a', '#6a4a7a', '#c9b48a', '#a86a4a', '#2a2a30'], obi: ['#c9a14a', '#e8dcc0', '#a83a2e', '#2a2a2a', '#d0b070'] };
const HAIRC = ['#141010', '#1e1612', '#2a1f18', '#3b2a20', '#4a3a30', '#6b6460', '#a8a29a'], SKINT = ['#ffffff', '#f4e6dc', '#e8d2c0', '#fff4ea', '#dcc2ae'];
function makeUBC(opts) {
  const fem = opts.sex ? opts.sex === 'f' : r1() < 0.5; const T = fem ? UB.female : UB.male; if (!T) return null;
  const role = opts.outfit || 'casual';
  const C = { skin: pick2(SKINT), hair: role === 'kimono' && fem ? pick2(HAIRC.slice(0, 4)) : pick2(HAIRC), shoe: pick2(CLOTH.shoe), neckY: fem ? 1.4 : 1.47 };
  let si = Math.floor(r1() * (T.variants.length / 3));
  if (role === 'kimono') { const k = pick2(CLOTH.kimono); Object.assign(C, { top: k, arm: k, hip: k, shin: k, longSleeve: true, obi: pick2(CLOTH.obi), shoe: '#3a2a1e', robe: true }); if (fem) si = r1() < 0.5 ? 1 : 0; }
  else if (role === 'cook') Object.assign(C, { top: '#f2f0ea', arm: '#f2f0ea', hip: '#2a2a2e', shin: '#2a2a2e', longSleeve: r1() < 0.5, apron: true, apronC: '#3a3f4a' });
  else if (role === 'shop') { const t = pick2(CLOTH.top); Object.assign(C, { top: t, arm: t, hip: pick2(CLOTH.bottom), shin: '', longSleeve: r1() < 0.6, apron: true, apronC: pick2(['#2f3e6a', '#5a3a2a', '#3d5a4a', '#1f2430']) }); C.shin = C.hip; }
  else { const t = pick2(CLOTH.top), b = pick2(CLOTH.bottom); Object.assign(C, { top: t, arm: t, hip: b, shin: b, longSleeve: r1() < 0.5 }); if (fem && r1() < 0.45) { C.skinShin = true; C.skirt = true; C.hip = pick2(['#3a3a4a', '#7a5a4a', '#2a2a2a', '#a88a6a', '#4a5a7a', '#8a3a3a']); } }
  if (C.apron) C.apron = C.apronC;
  const obj = SkeletonUtils.clone(T.scene); let sk = null; obj.traverse(o => { if (o.isSkinnedMesh) sk = o; });
  sk.geometry = T.variants[si * 3 + (C.robe ? 2 : C.skirt ? 1 : 0)].geo; sk.userData.sharedGeom = true;
  const mat = ubcMaterial(T, C); sk.material = mat; sk.frustumCulled = true; sk.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 2.1); // off-screen people are not drawn (a sphere big enough for any pose)
  return { obj, mat };
}
export function makePerson(opts) {
  if (!geo) return null;
  { let h = ((opts.seed || 1) * 2654435761) >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x45d9f3b) >>> 0; h ^= h >>> 16; rs = h >>> 0; r1(); r1(); } // well mixed, so neighbouring seeds don't dress alike
  const U0 = !opts.char && (UB.male || UB.female) ? makeUBC(opts) : null;
  const cast = CAST[opts.outfit || 'casual'] || CAST.casual; const ch = CH[opts.char] || CH[pick2(cast)] || CH.Casual_Male;
  // colours: the character's own clothes (shifted a little per person), our skin tones, dark eyes, varied hair
  const skin = pick2(SKIN), hair = pick2(HAIR), hueShift = (r1() - 0.5) * 0.12;
  const cols = ch.cols.map((c, k) => {
    const nm = ch.names[k];
    if (/^skin/i.test(nm)) return skin;
    if (/face|eye/i.test(nm)) return '#1c130e';
    if (/hair|beard|eyebrow/i.test(nm)) return r1() < 0.7 ? hair : c;
    tmpC.set(c).getHSL(hsl); tmpC.setHSL((hsl.h + hueShift + 1) % 1, hsl.s, Math.min(0.92, hsl.l * (0.9 + r1() * 0.25))); return '#' + tmpC.getHexString();
  });
  while (cols.length < 8) cols.push('#888888');
  let obj, mat; const CL = U0 ? clipsU : clips;
  if (U0) { obj = U0.obj; mat = U0.mat; } else { obj = SkeletonUtils.clone(ch.scene); mat = personMaterial(cols); obj.traverse(o => { if (o.isSkinnedMesh) { o.material = mat; o.frustumCulled = false; } }); }
  const s = (U0 ? 0.93 : 0.55) * (opts.scale || 1) * (0.94 + r1() * 0.1);
  obj.scale.setScalar(s);
  obj.position.copy(opts.pos); obj.rotation.y = opts.yaw || 0;
  const mixer = new THREE.AnimationMixer(obj);
  const clip = CL[opts.clip] || CL.Idle_Loop;
  const act = mixer.clipAction(clip); act.play(); act.time = r1() * clip.duration; act.timeScale = 0.9 + r1() * 0.2;
  patchBake(mat);
  const P = { obj, mixer, mat, path: opts.path, ground: opts.ground, t: r1(), speed: opts.speed || 1.1, role: opts.role || opts.outfit || 'casual', act, clipName: opts.clip, hide: opts.hide };
  // walkers: walk along the path, stop at each end for a while (doing their idle clip), then walk back
  const pauseAt = opts.pause || 0, idleClip = CL[opts.idle || 'Idle_Loop'] || CL.Idle_Loop;
  let walkA = null, idleA = null, state = 'walk', wait = 0, dir = 1, along = r1();
  if (P.path && pauseAt) { walkA = act; idleA = mixer.clipAction(idleClip); idleA.play(); idleA.setEffectiveWeight(0); }
  const L = () => P.len || (P.len = P.path.reduce((s2, q, i) => i ? s2 + q.distanceTo(P.path[i - 1]) : 0, 0));
  function place(d, back) {
    for (let i = 1; i < P.path.length; i++) { const sl = P.path[i].distanceTo(P.path[i - 1]); if (d <= sl || i === P.path.length - 1) { const a = P.path[i - 1], b = P.path[i]; const k = Math.min(1, d / Math.max(1e-6, sl)); obj.position.lerpVectors(a, b, k); let dx = b.x - a.x, dz = b.z - a.z; if (back) { dx = -dx; dz = -dz; } const want = Math.atan2(dx, dz); let dd = want - obj.rotation.y; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); obj.rotation.y += dd * 0.25; if (opts.ground) obj.position.y = opts.ground(obj.position.x, obj.position.z); return; } d -= sl; }
  }
  // small signs of life on top of the clips: breathing in the chest and a slow look around with the head
  let bHead = null, bNeck = null, bChest = null;
  obj.traverse(o => { if (!o.isBone) return; const n = o.name.toLowerCase(); if (!bHead && /head/.test(n) && !/top|end|nub/.test(n)) bHead = o; else if (!bNeck && /neck/.test(n)) bNeck = o; else if (!bChest && /spine.?2|chest|spine.?1/.test(n)) bChest = o; });
  const lq = new THREE.Quaternion(), le = new THREE.Euler(), lh = bHead ? bHead.quaternion.clone() : null, ln = bNeck ? bNeck.quaternion.clone() : null, lc = bChest ? bChest.quaternion.clone() : null;
  const ph0 = r1() * 40, rate = 0.75 + r1() * 0.5, amp = 0.16 + r1() * 0.16, br = 1.4 + r1() * 0.5;
  P.ph = ph0;
  function life(dt) {
    P.ph += dt;
    const idle = P.moving() ? 0.35 : 1, t = P.ph;
    if (bHead && lh) { le.set(0.035 * Math.sin(t * 0.37 * rate + 1) * idle - 0.03 * idle, amp * Math.sin(t * 0.31 * rate) * idle, 0.03 * Math.sin(t * 0.23 * rate + 2) * idle, 'YXZ'); bHead.quaternion.copy(lh).multiply(lq.setFromEuler(le)); }
    if (bNeck && ln) { le.set(0, 0.35 * amp * Math.sin(t * 0.31 * rate) * idle, 0, 'YXZ'); bNeck.quaternion.copy(ln).multiply(lq.setFromEuler(le)); }
    if (bChest && lc) { le.set(0.018 * Math.sin(t * br) - 0.012, 0, 0, 'XYZ'); bChest.quaternion.copy(lc).multiply(lq.setFromEuler(le)); }
  }
  P.update = dt => {
    if (P.talk > 0) { P.talk -= dt; mixer.update(dt); life(dt); if (P.talk <= 0 && P._talkA) { P._talkA.fadeOut(0.3); const back = state === 'wait' && idleA ? idleA : (walkA || act); back.reset().play(); back.setEffectiveWeight(1); back.fadeIn(0.3); P._talkA = null; } return; } // stands still facing you (or a neighbour) while talking
    mixer.update(dt); life(dt);
    if (!P.path) return;
    if (!pauseAt) { // plain back and forth
      P.t += dt * P.speed / L(); const u = P.t % 2, f = u < 1 ? u : 2 - u; place(f * L(), u >= 1); return;
    }
    if (state === 'wait') { wait -= dt; if (wait <= 0) { state = 'walk'; walkA.reset().play(); walkA.crossFadeFrom(idleA, 0.35, false); idleA.setEffectiveWeight(0); } return; }
    along += dir * dt * P.speed / L();
    if (along >= 1 || along <= 0) { along = Math.min(1, Math.max(0, along)); dir = -dir; state = 'wait'; wait = pauseAt * (0.6 + r1() * 0.8); idleA.reset().play(); idleA.crossFadeFrom(walkA, 0.35, false); }
    place(along * L(), dir < 0);
  };
  P.faceTo = (x, z) => { obj.rotation.y = Math.atan2(x - obj.position.x, z - obj.position.z); };
  P.outfit = opts.outfit || 'casual'; P.seedU = r1();
  P.moving = () => !!P.path && P.talk <= 0 && state !== 'wait';
  P.chat = (sec, x, z) => { // stop, turn to someone and talk for a while
    const c = CL.Idle_Talking_Loop || CL.Idle_Loop; P.talk = sec; P.faceTo(x, z); const a = mixer.clipAction(c); a.reset().play(); a.setEffectiveWeight(1); a.fadeIn(0.3);
    for (const b of [walkA, idleA, act]) if (b && b !== a) b.fadeOut(0.3); P._talkA = a;
  };
  P.setPose = name => { const c = CL[name]; if (!c || P._pose === name) return; const a = mixer.clipAction(c); a.reset().play(); a.setEffectiveWeight(1); if (P._poseA) P._poseA.crossFadeTo(a, 0.3, false); else a.crossFadeFrom(act, 0.3, false); P._poseA = a; P._pose = name; };
  return P;
}
// umbrellas for rainy days: clear vinyl for most people, oiled-paper 和傘 for people in kimono (one merged mesh each)
const UMB = {};
function umbGeo(kind) {
  if (UMB[kind]) return UMB[kind];
  const parts = [];
  const R = kind === 'wagasa' ? 0.55 : 0.5, Hc = kind === 'wagasa' ? 0.2 : 0.24, N = kind === 'wagasa' ? 28 : 8;
  const can = new THREE.ConeGeometry(R, Hc, N, 2, true); can.translate(0, Hc / 2, 0); parts.push(can);
  for (let k = 0; k < N; k += kind === 'wagasa' ? 2 : 1) { const a = k / N * Math.PI * 2; const r = new THREE.CylinderGeometry(0.004, 0.004, Math.hypot(R, Hc), 3); r.translate(0, Math.hypot(R, Hc) / 2, 0); r.rotateZ(-(Math.PI / 2 + Math.atan2(Hc, R))); r.translate(0, Hc, 0); r.rotateY(-a); parts.push(r); }
  const sh = new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6); sh.translate(0, -0.475 + Hc, 0); parts.push(sh);
  const tip = new THREE.CylinderGeometry(0.004, 0.01, 0.06, 6); tip.translate(0, Hc + 0.03, 0); parts.push(tip);
  const hd = kind === 'wagasa' ? new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8) : new THREE.TorusGeometry(0.04, 0.009, 4, 10, Math.PI); hd.translate(kind === 'wagasa' ? 0 : -0.04, Hc - 0.97, 0); parts.push(hd);
  const g = mergeG(parts); UMB[kind] = g; return g;
}
function mergeG(list) { const ng = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of ng) n += g.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0; for (const g of ng) { g.computeVertexNormals(); pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return out; }
const UMAT = {};
function umbMat(kind, k) { const key = kind + k; if (UMAT[key]) return UMAT[key]; const m = kind === 'wagasa' ? new THREE.MeshStandardMaterial({ color: ['#a8322a', '#2c3e6b', '#c98a2e', '#5b2f4a'][k], roughness: 0.7, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0xf0f4f6, roughness: 0.15, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false }); patchBake(m); return UMAT[key] = m; }
export function setUmbrella(P, on) {
  if (!on) { if (P.umb) P.umb.visible = false; return; }
  if (!P.umb) {
    const kind = P.outfit === 'kimono' ? 'wagasa' : 'vinyl', m = new THREE.Mesh(umbGeo(kind), umbMat(kind, Math.floor(P.seedU * 4)));
    const s = P.obj.scale.x; m.scale.setScalar(1 / s); m.position.set(0.1 / s, 1.98 / s, 0.04 / s); m.rotation.set(0.12, 0, -0.12); m.frustumCulled = false; P.obj.add(m); P.umb = m;
  }
  P.umb.visible = true;
}
export function disposePerson(P) { P.mixer.stopAllAction(); P.mat.dispose(); if (P.mat.userData.extra) for (const e of P.mat.userData.extra) e.dispose(); }
