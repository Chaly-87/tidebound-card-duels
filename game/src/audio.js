// audio.js — tiny WebAudio sound set, synthesised live (no audio files):
// a soft deal swish, a card snap, a trick chime, and win/loss phrases.

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function soundDeal() { tone(320, 0, 0.07, 'triangle', 0.06); tone(240, 0.05, 0.07, 'triangle', 0.05); }
export function soundPlay() { tone(520, 0, 0.08, 'triangle', 0.1); }
export function soundTrickWon() { tone(660, 0, 0.12, 'sine', 0.12); tone(880, 0.08, 0.16, 'sine', 0.1); }
export function soundTrickLost() { tone(300, 0, 0.14, 'sine', 0.1); tone(220, 0.09, 0.18, 'sine', 0.09); }
export function soundSurge() { tone(784, 0, 0.1, 'square', 0.05); tone(1175, 0.07, 0.18, 'square', 0.05); }
export function soundMatchWin() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.12)); }
export function soundMatchLoss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.14, 0.3, 'triangle', 0.11)); }
