// Twin Lanterns — sound, synthesized live with WebAudio.
//
// No audio files: every chime, buzz and the soft evening pad underneath are
// oscillators shaped by envelopes. The context starts on the first click or
// key press, as browsers require, and M or the Sound button silences it all.

'use strict';

const audioState = {
  ctx: null,
  master: null,
  muted: false,
  ambientNodes: null,
};

/** Create the audio context on first use; safe to call on every gesture. */
function audioEnsure() {
  if (audioState.ctx) {
    if (audioState.ctx.state === 'suspended') audioState.ctx.resume();
    return audioState.ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioState.ctx = new AC();
    audioState.master = audioState.ctx.createGain();
    audioState.master.gain.value = audioState.muted ? 0 : 0.9;
    audioState.master.connect(audioState.ctx.destination);
  } catch (err) {
    audioState.ctx = null;
  }
  return audioState.ctx;
}

/** Mute or unmute everything at the master gain. */
function audioSetMuted(muted) {
  audioState.muted = muted;
  if (audioState.master && audioState.ctx) {
    audioState.master.gain.setTargetAtTime(muted ? 0 : 0.9, audioState.ctx.currentTime, 0.03);
  }
}

/** One enveloped oscillator note. */
function playTone(freq, startIn, duration, type, peak, glideTo) {
  const ctx = audioEnsure();
  if (!ctx) return;
  const t0 = ctx.currentTime + startIn;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + duration);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(peak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(audioState.master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** A bright two-note chime when a difference is found; rises with the streak. */
function playFindSound(streak) {
  const base = 659.25 * Math.pow(2, Math.min(streak, 8) / 24);
  playTone(base, 0, 0.34, 'sine', 0.22);
  playTone(base * 1.5, 0.07, 0.42, 'sine', 0.18);
  playTone(base * 2, 0.07, 0.3, 'triangle', 0.07);
}

/** A low, soft buzz for a wrong click. */
function playMistakeSound() {
  playTone(164.8, 0, 0.24, 'triangle', 0.16, 130.8);
  playTone(82.4, 0, 0.24, 'sine', 0.1);
}

/** A gentle ping when a hint rings a hiding place. */
function playHintSound() {
  playTone(1046.5, 0, 0.5, 'sine', 0.13);
  playTone(1568, 0.12, 0.55, 'sine', 0.08);
}

/** A tiny wooden click for buttons. */
function playClickSound() {
  playTone(880, 0, 0.07, 'triangle', 0.08, 660);
}

/** A short rising arpeggio when a scene is completed. */
function playLevelCompleteSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    playTone(freq, i * 0.11, 0.55, 'sine', 0.18);
    playTone(freq / 2, i * 0.11, 0.55, 'triangle', 0.06);
  });
}

/** A warmer, longer phrase for finishing all three scenes. */
function playWinSound() {
  const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
  notes.forEach((freq, i) => {
    playTone(freq, i * 0.14, 0.7, 'sine', 0.18);
    playTone(freq * 1.5, i * 0.14 + 0.03, 0.5, 'triangle', 0.05);
  });
  playTone(261.63, 0, 1.6, 'triangle', 0.09);
  playTone(392, 0.28, 1.5, 'triangle', 0.08);
}

/**
 * A barely-there evening pad: two slow-breathing detuned triangles through a
 * low-pass filter. Starts once, runs under the whole game.
 */
function audioStartAmbient() {
  const ctx = audioEnsure();
  if (!ctx || audioState.ambientNodes) return;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  const padGain = ctx.createGain();
  padGain.gain.value = 0.028;
  filter.connect(padGain);
  padGain.connect(audioState.master);
  const oscs = [196, 246.94, 293.66].map((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    osc.detune.value = i * 4 - 4;
    osc.connect(filter);
    osc.start();
    return osc;
  });
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain);
  lfoGain.connect(padGain.gain);
  lfo.start();
  audioState.ambientNodes = { oscs, lfo, filter, padGain };
}
