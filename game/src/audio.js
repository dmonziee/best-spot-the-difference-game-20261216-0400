// Synthesized WebAudio (no files).
'use strict';
const audioState = {ctx: null, master: null, muted: false, ambient: null, theme: -1}, S = audioState;
function gain(ctx, v, dest) { const n = ctx.createGain(); n.gain.value = v; n.connect(dest); return n; }
function audioEnsure() {
  if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return S.ctx; }
  try {
    S.ctx = new (window.AudioContext || window.webkitAudioContext)();
    S.master = gain(S.ctx, S.muted ? 0 : .9, S.ctx.destination);
  } catch (e) { S.ctx = null; }
  return S.ctx;
}
function audioSetMuted(muted) {
  S.muted = muted;
  if (S.master) S.master.gain.setTargetAtTime(muted?0:.9, S.ctx.currentTime, .03);
}
function tone(freq, peak, at, dur, type = 'sine', glide = 0) {
  const ctx = audioEnsure();
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator(), g = gain(ctx, 0, S.master);
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
  g.gain.setTargetAtTime(peak, t0, .01);
  g.gain.setTargetAtTime(0, t0+.03, dur/4);
  osc.connect(g); osc.start(t0); osc.stop(t0 + dur + .05);
}
function playFindSound(streak = 1) { // pentatonic ladder by combo
  const step = [0,2,4,7,9,12,14,16,19,21][Math.min(9, Math.max(0,streak-1))];
  const base = 523 * 2**(step/12);
  tone(base, .22, 0, .34); tone(base*1.5, .18, .07, .42);
  tone(base*2, .07, .07, .3, 'triangle');
  if (streak >= 5) tone(base*3, .04, .14, .35);
}
function playMistakeSound() { tone(165, .16, 0, .24, 'triangle', 131); tone(82, .1, 0, .24); }
function playHintSound() { tone(1047, .13, 0, .5); tone(1568, .08, .12, .55); }
function playClickSound() { tone(880, .08, 0, .07, 'triangle', 660); }
function arp(notes, step, dur, ratio) {
  notes.forEach((f, i) => { tone(f,.18,i*step,dur); tone(f*ratio,.055,i*step,dur,'triangle'); });
}
function playLevelCompleteSound() { arp([523,659,784,1047], .11, .55, .5); }
function playWinSound() {
  arp([523,659,784,1047,784,1047,1319], .14, .7, 1.5);
  tone(262, .09, 0, 1.6, 'triangle'); tone(392, .08, .28, 1.5, 'triangle');
}
// Per-scene themes: [pad, noise gain, filter Hz (neg.=bandpass), events, s, glide]
const THEMES = [
  [[196,233,294],.003,500,[587,698,880],1.4,1],
  [[262,330,392],.002,1200,[523,659,784],.8,1],
  [[220,277,330],.01,1400,[440,554,659,880],.5,1],
  [[147,220,294],.02,-500,[1319,1568],.45,.68],
  [[175,262,349],.014,-700,[1047,1319],1.8,1],
  [[98,147,196],.018,180,[740,880],.9,1.06],
];
function startTheme(index) {
  const ctx = S.ctx;
  const [pad, noise, nf, notes, dur, glide] = THEMES[index];
  const bus = gain(ctx, 0, S.master);
  bus.gain.setTargetAtTime(1,ctx.currentTime,.5);
  const sources = pad.map((f) => {
    const n = ctx.createOscillator();
    n.type = 'triangle'; n.frequency.value = f;
    n.connect(gain(ctx, .02, bus)); n.start();
    return n;
  });
  if (!S.buf) {
    S.buf = ctx.createBuffer(1,44100,44100);
    S.buf.copyToChannel(Float32Array.from({length:44100}, () => Math.random()*2-1), 0);
  }
  const noiseGain = gain(ctx, noise, bus);
  const nfNode = ctx.createBiquadFilter();
  nfNode.type = nf<0 ? 'bandpass' : 'lowpass'; nfNode.frequency.value = Math.abs(nf);
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = S.buf; noiseSrc.loop = true;
  noiseSrc.connect(nfNode); nfNode.connect(noiseGain); noiseSrc.start(); sources.push(noiseSrc);
  const nodes = {bus, sources}; S.ambient = nodes;
  const schedule = () => {
    nodes.timer = setTimeout(() => {
      const f = notes[Math.random()*notes.length|0];
      tone(f, Math.min(.04, .05/dur), 0, dur, dur<1&&glide===1 ? 'triangle' : 'sine', glide!==1 ? f*glide : 0);
      noiseGain.gain.setTargetAtTime(noise*(.4+Math.random()), ctx.currentTime, 2);
      schedule();
    }, (glide!==1 ? 10 : dur*6) * (700 + Math.random()*700));
  };
  schedule();
}
function setSceneTheme(index) { // wraps; auto-follows scene
  const i = ((index|0) % 6 + 6) % 6;
  if (i === S.theme && S.ambient) return;
  S.theme = i;
  if (!S.ctx) return;
  const old = S.ambient;
  if (old) {
    clearTimeout(old.timer);
    old.bus.gain.setTargetAtTime(0, S.ctx.currentTime, .3);
    old.sources.forEach((s) => s.stop(S.ctx.currentTime+1.5));
  }
  startTheme(i);
}
function sceneOf() { try { return game.sceneIndex|0; } catch (e) { return -1; } }
function audioStartAmbient() {
  if (!audioEnsure()) return;
  if (!S.poll) S.poll = setInterval(() => { const i = sceneOf(); if (i>=0 && i!==S.theme) setSceneTheme(i); }, 500);
  const i = sceneOf();
  if (!S.ambient || (i>=0 && i!==S.theme)) setSceneTheme(i>=0 ? i : Math.max(S.theme, 0));
}
