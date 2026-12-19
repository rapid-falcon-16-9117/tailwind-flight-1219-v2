// TAILWIND sound: a tiny WebAudio synth — engine hum that follows the
// throttle, a chime for a clean ring, a soft thud for the touchdown.
// No audio files; everything is oscillators and filtered noise.

let ctx = null, engine = null, engineGain = null, windGain = null;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  engine = ctx.createOscillator(); engine.type = "sawtooth"; engine.frequency.value = 82;
  const muffle = ctx.createBiquadFilter(); muffle.type = "lowpass"; muffle.frequency.value = 420;
  engineGain = ctx.createGain(); engineGain.gain.value = 0.0;
  engine.connect(muffle).connect(engineGain).connect(ctx.destination);
  engine.start();
  // Wind: looping noise through a bandpass, louder inside gust zones.
  const len = ctx.sampleRate * 2, buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
  const band = ctx.createBiquadFilter(); band.type = "bandpass"; band.frequency.value = 640; band.Q.value = 0.6;
  windGain = ctx.createGain(); windGain.gain.value = 0.012;
  noise.connect(band).connect(windGain).connect(ctx.destination);
  noise.start();
}

export function audioFrame(throttle, speed, inGust) {
  if (!ctx) return;
  const t = ctx.currentTime;
  engine.frequency.setTargetAtTime(64 + throttle * 74 + speed * 0.22, t, 0.12);
  engineGain.gain.setTargetAtTime(0.028 + throttle * 0.045, t, 0.15);
  windGain.gain.setTargetAtTime(inGust ? 0.085 : 0.012 + speed * 0.00012, t, 0.2);
}

function tone(freq, at, dur, type = "sine", gain = 0.14) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(ctx.currentTime + at); osc.stop(ctx.currentTime + at + dur + 0.05);
}

export function ringChime(n) { tone(660 + n * 36, 0, 0.35); tone(990 + n * 36, 0.07, 0.4); }
export function missBuzz() { tone(196, 0, 0.28, "triangle", 0.1); }
export function landingFanfare(grade) {
  const base = grade === "S" ? 784 : grade === "A" ? 659 : 523;
  [0, 4, 7, 12].forEach((step, i) => tone(base * Math.pow(2, step / 12), i * 0.13, 0.5, "triangle", 0.16));
}
