// retarget UAL (mannequin) clips onto a Quaternius Ultimate Animated Character rig, by matching bone directions
import { THREE } from './core.js';
export const MAP = { Hips: 'pelvis', Abdomen: 'spine_01', Torso: 'spine_03', Neck: 'neck_01', Head: 'Head',
  'ShoulderL': 'clavicle_l', 'UpperArmL': 'upperarm_l', 'LowerArmL': 'lowerarm_l', 'FistL': 'hand_l',
  'ShoulderR': 'clavicle_r', 'UpperArmR': 'upperarm_r', 'LowerArmR': 'lowerarm_r', 'FistR': 'hand_r',
  'UpperLegL': 'thigh_l', 'LowerLegL': 'calf_l', 'FootL': 'foot_l', 'UpperLegR': 'thigh_r', 'LowerLegR': 'calf_r', 'FootR': 'foot_r' };
const CHILD = { Hips: 'Abdomen', Abdomen: 'Torso', Torso: 'Neck', Neck: 'Head', 'ShoulderL': 'UpperArmL', 'UpperArmL': 'LowerArmL', 'LowerArmL': 'FistL', 'ShoulderR': 'UpperArmR', 'UpperArmR': 'LowerArmR', 'LowerArmR': 'FistR', 'UpperLegL': 'LowerLegL', 'LowerLegL': 'FootL', 'UpperLegR': 'LowerLegR', 'LowerLegR': 'FootR' };
const SCHILD = { pelvis: 'spine_01', spine_01: 'spine_03', spine_03: 'neck_01', neck_01: 'Head', clavicle_l: 'upperarm_l', upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l', clavicle_r: 'upperarm_r', upperarm_r: 'lowerarm_r', lowerarm_r: 'hand_r', thigh_l: 'calf_l', calf_l: 'foot_l', thigh_r: 'calf_r', calf_r: 'foot_r', foot_l: 'ball_l', foot_r: 'ball_r', hand_l: 'middle_01_l', hand_r: 'middle_01_r' };
function byName(root) { const m = {}; root.traverse(o => { if (o.isBone || o.type === 'Bone' || o.isObject3D) m[o.name] = o; }); return m; }
// src: scene of the mannequin (rest pose), tgt: scene of the character (rest pose)
export function makeRetargeter(srcRoot, tgtRoot) {
  srcRoot.updateMatrixWorld(true); tgtRoot.updateMatrixWorld(true);
  const S = byName(srcRoot), T = byName(tgtRoot);
  const wq = o => o.getWorldQuaternion(new THREE.Quaternion()), wp = o => o.getWorldPosition(new THREE.Vector3());
  const rest = {};
  for (const [t, s] of Object.entries(MAP)) {
    if (!T[t] || !S[s]) continue;
    const r = { sRest: wq(S[s]), tRest: wq(T[t]), corr: new THREE.Quaternion() };
    const tc = CHILD[t] && T[CHILD[t]], sc = SCHILD[s] && S[SCHILD[s]];
    if (tc && sc) { const dt = wp(tc).sub(wp(T[t])).normalize(), ds = wp(sc).sub(wp(S[s])).normalize(); r.corr.setFromUnitVectors(dt, ds); }
    rest[t] = r;
  }
  // rest offsets for placing the IK feet
  const fk = { hipInv: rest.Hips ? rest.Hips.tRest.clone().invert() : new THREE.Quaternion() };
  for (const sd of ['L', 'R']) {
    const U = T['UpperLeg' + sd], Lw = T['LowerLeg' + sd], F = T['Foot' + sd]; if (!U || !Lw || !F || !rest['UpperLeg' + sd] || !rest['LowerLeg' + sd]) continue;
    fk['UpperLeg' + sd] = { offH: wp(U).sub(wp(T.Hips)), inv: rest['UpperLeg' + sd].tRest.clone().invert() };
    fk['LowerLeg' + sd] = { offU: wp(Lw).sub(wp(U)), inv: rest['LowerLeg' + sd].tRest.clone().invert() };
    fk['Foot' + sd] = { offL: wp(F).sub(wp(Lw)) };
  }
  const hipS = S.pelvis, hipT = T.Hips; const hs = wp(hipS).y, ht = wp(hipT).y; const hipScale = ht / hs;
  const hipRestS = hipS.position.clone(), hipRestT = hipT.position.clone();
  // bake one clip: sample the source at fps, write target local quaternions
  return function retarget(clip, srcMixerRoot, fps = 24) {
    const mixer = new THREE.AnimationMixer(srcMixerRoot); const act = mixer.clipAction(clip); act.play();
    const n = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(n);
    const order = Object.keys(rest).sort((a, b) => depth(T[a]) - depth(T[b]));
    const vals = {}; for (const t of order) vals[t] = new Float32Array(n * 4);
    const hipVals = new Float32Array(n * 3); const footVals = { L: new Float32Array(n * 3), R: new Float32Array(n * 3) };
    const tw = {}; const q = new THREE.Quaternion(), pq = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const time = Math.min(clip.duration, i / fps); times[i] = time; mixer.setTime(time); srcRoot.updateMatrixWorld(true);
      for (const t of order) {
        const r = rest[t]; const sNow = wq(S[MAP[t]]);
        const delta = sNow.clone().multiply(r.sRest.clone().invert());
        const want = delta.multiply(r.corr).multiply(r.tRest); tw[t] = want;
        // parent world (of target bone): from already-computed parent if mapped, else rest
        let par = T[t].parent; let parW = par && tw[par.name] ? tw[par.name] : (par ? wqTRest(par) : new THREE.Quaternion());
        q.copy(parW).invert().multiply(want); q.toArray(vals[t], i * 4);
      }
      const hp = hipS.position.clone().sub(hipRestS).multiplyScalar(hipScale).add(hipRestT); hp.toArray(hipVals, i * 3);
      // world position of the hips this frame, then follow the leg chain down to place the (IK) feet
      const hipW = hipT.parent.localToWorld(hp.clone());
      for (const sd of ['L', 'R']) {
        const ul = 'UpperLeg' + sd, ll = 'LowerLeg' + sd, ft = 'Foot' + sd; if (!fk[ft]) continue;
        const pU = hipW.clone().add(fk[ul].offH.clone().applyQuaternion(tw.Hips.clone().multiply(fk.hipInv)));
        const pL = pU.clone().add(fk[ll].offU.clone().applyQuaternion(tw[ul].clone().multiply(fk[ul].inv)));
        const pF = pL.clone().add(fk[ft].offL.clone().applyQuaternion(tw[ll].clone().multiply(fk[ll].inv)));
        const loc = T[ft].parent.worldToLocal(pF.clone()); loc.toArray(footVals[sd], i * 3);
      }
    }
    mixer.stopAllAction(); mixer.uncacheRoot(srcMixerRoot);
    const tracks = order.map(t => new THREE.QuaternionKeyframeTrack(T[t].name + '.quaternion', times, vals[t]));
    tracks.push(new THREE.VectorKeyframeTrack(hipT.name + '.position', times, hipVals));
    for (const sd of ['L', 'R']) if (fk['Foot' + sd]) tracks.push(new THREE.VectorKeyframeTrack('Foot' + sd + '.position', times, footVals[sd]));
    return new THREE.AnimationClip(clip.name, clip.duration, tracks);
  };
  function depth(o) { let d = 0; while (o.parent) { d++; o = o.parent; } return d; }
  function wqTRest(o) { return restW.get(o) || wq(o); }
}
const restW = new Map();
