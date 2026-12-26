// sound, all synthesized with Web Audio (no sound files): footsteps, sliding doors, the temple bell, the ticket
// machine, fireworks, and ambient beds that change with place and time — birds by day, crickets at night,
// rain, the river when you are near it, a crowd murmur at the market and on festival nights.
let ctx = null, master = null, out = null, beds = {}, noiseBuf = null;
function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.7; const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination); out = master;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 2; }
  return ctx;
}
export function unlockAudio() { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); startBeds(); }
const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
function noise(dur, f0, q, peak, t = ctx.currentTime, type = 'bandpass', dest = out) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q; const g = ctx.createGain(); env(g, t, 0.005, peak, dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.1); return f;
}
function tone(freq, dur, peak, t = ctx.currentTime, type = 'sine', a = 0.004, dest = out) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; const g = ctx.createGain(); env(g, t, a, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + 0.05); return o; }
const SFX = {
  coin() { const t = ctx.currentTime; for (let k = 0; k < 3; k++) { tone(2400 + k * 500, 0.12, 0.04, t + k * 0.07, 'triangle'); tone(3600 + k * 300, 0.06, 0.02, t + k * 0.07 + 0.01); } noise(0.1, 400, 1, 0.05, t + 0.22, 'lowpass'); },
  suzu() { const t = ctx.currentTime; for (let k = 0; k < 14; k++) { const tt = t + k * 0.06 + Math.random() * 0.03; tone(1900 + Math.random() * 500, 0.35, 0.025, tt); tone(3100 + Math.random() * 700, 0.2, 0.012, tt); } },
  gong() { const t = ctx.currentTime; noise(0.08, 300, 1, 0.12, t, 'lowpass'); for (const [f, a, d] of [[196, 0.1, 2.5], [294, 0.05, 2], [523, 0.03, 1.4], [783, 0.015, 1]]) tone(f, d, a, t + 0.02); },
  clap() { const t = ctx.currentTime; for (const d of [0, 0.42]) { noise(0.07, 1400, 0.8, 0.22, t + 0.6 + d, 'bandpass'); noise(0.05, 3000, 1, 0.08, t + 0.6 + d); } },
  shake() { const t = ctx.currentTime; for (let k = 0; k < 10; k++) noise(0.03, 2200 + Math.random() * 1500, 2, 0.06, t + k * 0.07); },
  splash() { const t = ctx.currentTime; noise(0.4, 900, 0.6, 0.06, t, 'lowpass'); },
  step(surface) { noise(0.12, surface === 'wood' ? 260 : 380, 0.7, 0.035, ctx.currentTime, 'lowpass'); },
  door() { const t = ctx.currentTime; const f = noise(0.5, 300, 0.8, 0.06, t, 'bandpass'); f.frequency.linearRampToValueAtTime(700, t + 0.5); tone(120, 0.08, 0.04, t + 0.48, 'triangle'); },
  bell() { // bonsho: low inharmonic partials with a very long decay, a soft strike thump first
    const t = ctx.currentTime; noise(0.15, 180, 1, 0.25, t, 'lowpass');
    for (const [f, a, d] of [[73, 0.32, 14], [146.5, 0.2, 10], [176, 0.12, 9], [241, 0.08, 7], [297, 0.06, 6], [384, 0.04, 4.5], [512, 0.03, 3]]) { const o = tone(f, d, a, t, 'sine', 0.01); const l = ctx.createOscillator(); l.frequency.value = 0.9 + Math.random() * 0.6; const lg = ctx.createGain(); lg.gain.value = f * 0.004; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d); }
  },
  ticket() { const t = ctx.currentTime; tone(1320, 0.08, 0.06, t, 'square'); tone(1760, 0.1, 0.05, t + 0.12, 'square'); noise(0.35, 2500, 2, 0.03, t + 0.3); },
  boom() { const t = ctx.currentTime + 0.4; noise(1.6, 120, 0.7, 0.35, t, 'lowpass'); noise(0.9, 2200, 0.6, 0.06, t + 0.05); for (let k = 0; k < 14; k++) noise(0.05, 3000 + Math.random() * 3000, 3, 0.02, t + 0.3 + Math.random() * 1.2); },
  shutter() { const t = ctx.currentTime; noise(0.04, 3000, 1, 0.12, t); noise(0.05, 1800, 1, 0.1, t + 0.09); },
  stamp() { const t = ctx.currentTime; noise(0.08, 300, 1, 0.2, t, 'lowpass'); tone(880, 0.3, 0.04, t + 0.1); tone(1320, 0.4, 0.03, t + 0.2); },
  flap() { const t = ctx.currentTime; for (let k = 0; k < 18; k++) noise(0.04, 900 + Math.random() * 600, 1, 0.05, t + k * 0.05); },
  talk() { const t = ctx.currentTime; for (let k = 0; k < 6; k++) tone(180 + Math.random() * 90, 0.07, 0.025, t + k * 0.09, 'triangle'); },
};
export function sfx(name, at, listener) {
  if (!ctx || ctx.state !== 'running' || !SFX[name]) return;
  const far = at && listener ? Math.hypot(at.x - listener.x, at.z - listener.z) : 0; if (far > (name === 'bell' || name === 'boom' ? 600 : 25)) return;
  out = ctx.createGain(); out.gain.value = far > 3 && name !== 'boom' ? Math.min(1, 6 / far) : 1; out.connect(master);
  SFX[name](); out = master;
}
// ambient beds: looped filtered noise and little synthesized calls, mixed by setAmbience
function startBeds() {
  if (beds.on) return; beds.on = true;
  const bed = (f0, q, type) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); return g; };
  beds.rain = bed(1800, 0.4, 'highpass'); beds.river = bed(500, 0.6, 'lowpass'); beds.crowd = bed(700, 1.5, 'bandpass'); beds.wind = bed(260, 0.5, 'lowpass');
  beds.mix = { birds: 0, crickets: 0 };
  setInterval(() => { // birds by day, crickets at night, a voice now and then in the crowd
    if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
    if (Math.random() < beds.mix.birds * 0.25) { const f = 1700 + Math.random() * 900; for (let k = 0; k < 2 + Math.floor(Math.random() * 2); k++) { const o = tone(f, 0.16, 0.006, t + k * 0.22, 'sine', 0.04, master); o.frequency.setValueAtTime(f, t + k * 0.22); o.frequency.linearRampToValueAtTime(f * 1.12, t + k * 0.22 + 0.1); } }
    if (Math.random() < beds.mix.crickets * 0.5) for (let k = 0; k < 6; k++) tone(3600 + Math.random() * 200, 0.03, 0.0025, t + k * 0.06, 'sine', 0.01, master);
  }, 260);
}
export function setAmbience(m) { // m: {rain, river, crowd, wind, birds, crickets} 0..1
  if (!ctx || !beds.on) return; const t = ctx.currentTime;
  for (const k of ['rain', 'river', 'crowd', 'wind']) beds[k].gain.setTargetAtTime((m[k] || 0) * { rain: 0.4, river: 0.3, crowd: 0.1, wind: 0.08 }[k], t, 0.4);
  beds.mix.birds = m.birds || 0; beds.mix.crickets = m.crickets || 0;
}
