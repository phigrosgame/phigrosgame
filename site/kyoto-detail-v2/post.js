// post.js — screen-space post processing for the optional moods (dusk / rain / night / seijaku / mini / hard).
// Only used when a look needs it: with no look active the game keeps calling renderer.render() directly, so the
// stock S1 look and the four stock times of day stay exactly as they were.
// Pipeline: scene -> HalfFloat RT (with depth) -> [bloom: bright pass + blur at 1/4 res] -> final pass
//           (tilt-shift / depth of field, wet streaks, bloom add, ACES tone map + game grade, colour grade, halation, vignette, grain).
// The tone map copies the grade main.js patches into THREE's ACESFilmicToneMapping so the stock look matches.
import { THREE } from './core.js';

// every knob the looks can set; a look only overrides what it needs
export const POST0 = {
  exposure: 1, sat: 1, contrast: 1, pivot: 0.5, lift: 0, gamma: 1, gain: [1, 1, 1], shT: [0, 0, 0], hiT: [0, 0, 0],
  tintAmt: 0, hiStart: 0.72, shEnd: 0.38, vig: 0, grain: 0, bloom: 0, bloomThr: 0.9,
  dof: 0, focus: 6, focusRange: 4, tilt: 0, wet: 0, halation: 0, seed: 1,
};

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const FRAG_COMMON = `
vec3 aces0(vec3 color){
  const mat3 I = mat3(vec3(0.59719,0.07600,0.02840), vec3(0.35458,0.90834,0.13383), vec3(0.04823,0.01566,0.83777));
  const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327), vec3(-0.53108,1.10813,-0.07276), vec3(-0.07367,-0.00605,1.07602));
  color = I * color; vec3 a = color * (color + 0.0245786) - 0.000090537; vec3 b = color * (0.983729 * color + 0.4329510) + 0.238081;
  return clamp(O * (a / b), 0.0, 1.0);
}
// same grade as main.js patches into ACESFilmicToneMapping (so the stock look matches the direct render)
vec3 toneMap(vec3 color){
  vec3 c = aces0(color / 0.6);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += vec3(0.006, 0.01, 0.024) * (1.0 - smoothstep(0.0, 0.45, l));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  c *= mix(vec3(1.0), vec3(1.035, 1.0, 0.94), smoothstep(0.45, 1.0, l));
  c = mix(vec3(l), c, 1.1);
  return clamp(c, 0.0, 1.0);
}
vec3 toSRGB(vec3 c){ c = max(c, 0.0); return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, step(c, vec3(0.0031308))); }
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;

const FRAG_POST = `
precision highp float;
varying vec2 vUv;
uniform sampler2D tColor, tDepth, tBloom;
uniform vec2 uRes;
uniform float uNear, uFar;
uniform float uExposure, uSat, uContrast, uPivot, uLift, uGamma;
uniform vec3 uGain, uShT, uHiT;
uniform float uTintAmt, uHiStart, uShEnd, uVig, uGrain, uBloom, uDof, uFocus, uFocusRange, uTilt, uWet, uHalation, uSeed;
${FRAG_COMMON}
vec3 colAt(vec2 uv){ return texture2D(tColor, uv).rgb; }
float linD(vec2 uv){ float d = texture2D(tDepth, uv).x; return (uNear * uFar) / (uFar - d * (uFar - uNear)); }
void main(){
  vec2 uv = vUv; vec2 px = 1.0 / uRes;
  float rs = uRes.x / 960.0; // blur radii are tuned in pixels at 960 wide, so every screen size blurs alike
  vec3 c = colAt(uv);
  // ---- depth of field + tilt-shift (HDR, before tone mapping) ----
  float blurR = 0.0;
  if (uDof > 0.0) { float d = linD(uv); blurR += uDof * clamp((abs(d - uFocus) - uFocusRange) / max(uFocus, 0.1), 0.0, 1.0); }
  if (uTilt > 0.0) { blurR += uTilt * smoothstep(0.07, 0.40, abs(vUv.y - 0.47)) * 9.0; }
  blurR *= rs;
  if (blurR > 0.05) {
    vec3 s = c; float w = 1.0;
    for (int i = 0; i < 18; i++) { float a = float(i) * 2.399963; float r = sqrt((float(i) + 0.5) / 18.0) * blurR; s += colAt(uv + vec2(cos(a), sin(a)) * r * px); w += 1.0; }
    c = s / w;
  }
  // ---- wet ground: bright things above smear down the lower half of the screen ----
  if (uWet > 0.0) {
    float k = uWet * smoothstep(0.70, 0.05, vUv.y);
    if (k > 0.02) {
      vec3 s = vec3(0.0); float w = 0.0;
      for (int i = 1; i <= 16; i++) {
        float o = float(i) * k * 2.4 * rs;
        vec3 cq = colAt(uv + vec2(0.0, o) * px);
        float ww = (1.0 - float(i) / 18.0) * smoothstep(0.30, 0.85, luma(cq)); // only highlights reflect
        s += cq * ww; w += ww;
      }
      vec3 refl = w > 1e-3 ? s / w : vec3(0.0);
      float a = clamp(k * 0.95, 0.0, 0.75) * smoothstep(0.5, 3.0, w);
      c = mix(c, c * 0.86 + refl * 0.95, a);
    }
  }
  if (uBloom > 0.0) c += texture2D(tBloom, uv).rgb * uBloom;
  // ---- tone map + encode ----
  vec3 s = toSRGB(toneMap(c * uExposure));
  // ---- grade ----
  float l = luma(s); s = mix(vec3(l), s, uSat);
  s = (s - uPivot) * uContrast + uPivot;
  s = s * uGain + uLift * (1.0 - s);
  s = pow(clamp(s, 0.0, 1.0), vec3(1.0 / uGamma));
  l = luma(s); float ws = 1.0 - smoothstep(0.0, uShEnd, l); float wh = smoothstep(uHiStart, 1.0, l);
  s += (uShT * ws + uHiT * wh) * uTintAmt;
  if (uHalation > 0.0) s += vec3(1.0, 0.56, 0.36) * uHalation * smoothstep(0.55, 1.0, luma(s));
  // ---- vignette + grain ----
  s *= 1.0 - uVig * pow(length((vUv - 0.5) * vec2(1.0, 0.92)) * 1.35, 2.3);
  s += (hash(vUv * uRes + uSeed * 7.3) - 0.5) * uGrain;
  gl_FragColor = vec4(clamp(s, 0.0, 1.0), 1.0);
}`;

const FRAG_BRIGHT = `
precision highp float; varying vec2 vUv; uniform sampler2D tColor; uniform vec2 uTexel; uniform float uThr;
void main(){ vec3 s = vec3(0.0); s += texture2D(tColor, vUv + uTexel * vec2(-1.0, -1.0)).rgb; s += texture2D(tColor, vUv + uTexel * vec2(1.0, -1.0)).rgb; s += texture2D(tColor, vUv + uTexel * vec2(-1.0, 1.0)).rgb; s += texture2D(tColor, vUv + uTexel * vec2(1.0, 1.0)).rgb; s *= 0.25;
  float l = max(s.r, max(s.g, s.b)); float k = max(l - uThr, 0.0) / max(l, 1e-4); gl_FragColor = vec4(s * k, 1.0); }`;

const FRAG_BLUR = `
precision highp float; varying vec2 vUv; uniform sampler2D tColor; uniform vec2 uDir;
void main(){ vec3 s = texture2D(tColor, vUv).rgb * 0.227; s += (texture2D(tColor, vUv + uDir * 1.3846).rgb + texture2D(tColor, vUv - uDir * 1.3846).rgb) * 0.316; s += (texture2D(tColor, vUv + uDir * 3.2308).rgb + texture2D(tColor, vUv - uDir * 3.2308).rgb) * 0.070; gl_FragColor = vec4(s, 1.0); }`;

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// bloom runs at 1/BLOOM_DIV of the internal resolution: a quarter (phone friendly, the default)
const BLOOM_DIV = 4;

export class Post {
  constructor(renderer, camera, { scale = 1 } = {}) {
    this.renderer = renderer; this.scale = scale;
    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadScene = new THREE.Scene(); const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; quadScene.add(quad);
    this.quad = quad; this.quadScene = quadScene; this.quadCam = quadCam;
    this.rtMain = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.rtB = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }));
    this.w = 0; this.h = 0;
    this.matPost = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_POST, depthTest: false, depthWrite: false,
      uniforms: {
        tColor: { value: this.rtMain.texture }, tDepth: { value: null }, tBloom: { value: this.rtB[0].texture }, uRes: { value: new THREE.Vector2(1, 1) },
        uNear: { value: camera.near }, uFar: { value: camera.far },
        uExposure: { value: 1 }, uSat: { value: 1 }, uContrast: { value: 1 }, uPivot: { value: 0.5 }, uLift: { value: 0 }, uGamma: { value: 1 },
        uGain: { value: V3(1, 1, 1) }, uShT: { value: V3(0, 0, 0) }, uHiT: { value: V3(0, 0, 0) },
        uTintAmt: { value: 0 }, uHiStart: { value: 0.72 }, uShEnd: { value: 0.38 }, uVig: { value: 0 }, uGrain: { value: 0 }, uBloom: { value: 0 },
        uDof: { value: 0 }, uFocus: { value: 6 }, uFocusRange: { value: 4 }, uTilt: { value: 0 }, uWet: { value: 0 }, uHalation: { value: 0 }, uSeed: { value: 1 },
      },
    });
    this.matBright = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_BRIGHT, depthTest: false, depthWrite: false, uniforms: { tColor: { value: null }, uTexel: { value: new THREE.Vector2() }, uThr: { value: 1 } } });
    this.matBlur = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG_BLUR, depthTest: false, depthWrite: false, uniforms: { tColor: { value: null }, uDir: { value: new THREE.Vector2() } } });
  }
  // (re)size the internal targets to the canvas drawing buffer times the quality scale
  resize() {
    const cv = this.renderer.domElement;
    const w = Math.max(8, Math.round(cv.width * this.scale)), h = Math.max(8, Math.round(cv.height * this.scale));
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    const dt = new THREE.DepthTexture(w, h); dt.type = THREE.UnsignedIntType; dt.minFilter = THREE.NearestFilter; dt.magFilter = THREE.NearestFilter;
    const old = this.rtMain.depthTexture; this.rtMain.depthTexture = dt; this.rtMain.setSize(w, h); if (old) old.dispose();
    this.matPost.uniforms.tDepth.value = dt; this.matPost.uniforms.uRes.value.set(w, h);
    const bw = Math.max(1, Math.round(w / BLOOM_DIV)), bh = Math.max(1, Math.round(h / BLOOM_DIV));
    for (const rt of this.rtB) rt.setSize(bw, bh);
  }
  // quality steps for the automatic quality fallback (never below half resolution)
  lower() { const s = Math.max(0.5, Math.round((this.scale - 0.25) * 100) / 100); if (s !== this.scale) { this.scale = s; this.resize(); return true; } return false; }
  render(scene, camera, p) {
    const R = this.renderer;
    this.resize();
    const rtMain = this.rtMain;
    R.setRenderTarget(rtMain); R.clear(); R.render(scene, camera);
    if (p.bloom > 0) {
      this.matBright.uniforms.tColor.value = rtMain.texture; this.matBright.uniforms.uTexel.value.set(1 / rtMain.width, 1 / rtMain.height);
      this.matBright.uniforms.uThr.value = p.bloomThr * Math.max(0.2, p.exposure * R.toneMappingExposure);
      this.quad.material = this.matBright; R.setRenderTarget(this.rtB[0]); R.render(this.quadScene, this.quadCam);
      for (let k = 0; k < 2; k++) {
        this.matBlur.uniforms.tColor.value = this.rtB[k].texture; this.matBlur.uniforms.uDir.value.set((1 + k * 1.5) / this.rtB[0].width, 0); this.quad.material = this.matBlur; R.setRenderTarget(this.rtB[1 - k]); R.render(this.quadScene, this.quadCam);
        this.matBlur.uniforms.tColor.value = this.rtB[1 - k].texture; this.matBlur.uniforms.uDir.value.set(0, (1 + k * 1.5) / this.rtB[0].height); this.quad.material = this.matBlur; R.setRenderTarget(this.rtB[k]); R.render(this.quadScene, this.quadCam);
      }
    }
    const u = this.matPost.uniforms;
    u.tBloom.value = this.rtB[0].texture;
    u.uExposure.value = p.exposure * R.toneMappingExposure; u.uSat.value = p.sat; u.uContrast.value = p.contrast; u.uPivot.value = p.pivot; u.uLift.value = p.lift; u.uGamma.value = p.gamma;
    u.uGain.value.set(...p.gain); u.uShT.value.set(...p.shT); u.uHiT.value.set(...p.hiT);
    u.uTintAmt.value = p.tintAmt; u.uHiStart.value = p.hiStart; u.uShEnd.value = p.shEnd; u.uVig.value = p.vig; u.uGrain.value = p.grain;
    u.uBloom.value = p.bloom; u.uDof.value = p.dof; u.uFocus.value = p.focus; u.uFocusRange.value = p.focusRange; u.uTilt.value = p.tilt; u.uWet.value = p.wet; u.uHalation.value = p.halation; u.uSeed.value = p.seed;
    u.uNear.value = camera.near; u.uFar.value = camera.far;
    this.quad.material = this.matPost; R.setRenderTarget(null); R.render(this.quadScene, this.quadCam);
  }
}
