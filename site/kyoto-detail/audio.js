// sound, all synthesized with Web Audio (no sound files): footsteps, sliding doors, the temple bell, the ticket
// machine, fireworks, and ambient beds that change with place and time — birds by day, crickets at night,
// rain, the river when you are near it, a crowd murmur at the market and on festival nights.
let ctx = null, master = null, beds = {}, noiseBuf = null;
function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = 0.97 * b + 0.03 * w; d[i] = w * 0.6 + b * 2; }
  return ctx;
}
export function unlockAudio() { if (!ensure()) return; if (ctx.state === 'suspended') ctx.resume(); startBeds(); }
const env = (g, t, a, peak, dec) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); };
function noise(dur, f0, q, peak, t = ctx.currentTime, type = 'bandpass', dest = master) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q; const g = ctx.createGain(); env(g, t, 0.005, peak, dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.1); return f;
}
function tone(freq, dur, peak, t = ctx.currentTime, type = 'sine', a = 0.004, dest = master) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; const g = ctx.createGain(); env(g, t, a, peak, dur); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + dur + 0.05); return o; }
const SFX = {
  step(surface) { noise(0.09, surface === 'wood' ? 420 : 900, 1.2, 0.05); },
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
  const g0 = master.gain.value; if (far > 3 && name !== 'boom') { master.gain.setValueAtTime(g0 * Math.min(1, 6 / far), ctx.currentTime); master.gain.setValueAtTime(g0, ctx.currentTime + 0.02); }
  SFX[name]();
}
// ambient beds: looped filtered noise and little synthesized calls, mixed by setAmbience
function startBeds() {
  if (beds.on) return; beds.on = true;
  const bed = (f0, q, type) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(master); s.start(); return g; };
  beds.rain = bed(1800, 0.4, 'highpass'); beds.river = bed(500, 0.6, 'lowpass'); beds.crowd = bed(700, 1.5, 'bandpass'); beds.wind = bed(260, 0.5, 'lowpass');
  beds.mix = { birds: 0, crickets: 0 };
  setInterval(() => { // birds by day, crickets at night, a voice now and then in the crowd
    if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime;
    if (Math.random() < beds.mix.birds) { const f = 2400 + Math.random() * 1800; for (let k = 0; k < 2 + Math.floor(Math.random() * 4); k++) { const o = tone(f, 0.06, 0.02, t + k * 0.11); o.frequency.exponentialRampToValueAtTime(f * 1.3, t + k * 0.11 + 0.05); } }
    if (Math.random() < beds.mix.crickets) for (let k = 0; k < 8; k++) tone(4200 + Math.random() * 300, 0.02, 0.008, t + k * 0.045, 'sine');
  }, 260);
}
export function setAmbience(m) { // m: {rain, river, crowd, wind, birds, crickets} 0..1
  if (!ctx || !beds.on) return; const t = ctx.currentTime;
  for (const k of ['rain', 'river', 'crowd', 'wind']) beds[k].gain.setTargetAtTime((m[k] || 0) * { rain: 0.5, river: 0.35, crowd: 0.12, wind: 0.15 }[k], t, 0.4);
  beds.mix.birds = m.birds || 0; beds.mix.crickets = m.crickets || 0;
}
