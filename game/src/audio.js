// audio.js — one clear job: all sound, synthesized live with WebAudio.
// No audio files, no network: soft plucks, water noise and a gentle
// pentatonic loop that starts on the player's first click.

let ctx = null;
let musicTimer = null;
let step = 0;
let muted = false;

const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    startMusic();
  } catch (e) {
    ctx = null;
  }
}

export function setMuted(m) {
  muted = m;
  if (ctx) {
    if (m) ctx.suspend();
    else ctx.resume();
  }
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function sfx(name) {
  if (!ctx || muted) return;
  if (name === 'till') tone(140, 0.12, 'triangle', 0.12);
  else if (name === 'plant') { tone(392, 0.1, 'sine', 0.14); tone(523.25, 0.14, 'sine', 0.1, 0.06); }
  else if (name === 'water') {
    for (let i = 0; i < 5; i++) tone(900 - i * 120, 0.08, 'sine', 0.05, i * 0.05);
  } else if (name === 'harvest') {
    tone(659.25, 0.12, 'sine', 0.14);
    tone(783.99, 0.12, 'sine', 0.14, 0.07);
    tone(1046.5, 0.2, 'sine', 0.12, 0.14);
  } else if (name === 'coin') { tone(988, 0.08, 'square', 0.05); tone(1319, 0.16, 'square', 0.05, 0.07); }
  else if (name === 'click') tone(660, 0.05, 'sine', 0.08);
  else if (name === 'error') tone(180, 0.15, 'sawtooth', 0.06);
  else if (name === 'day') { tone(523.25, 0.15, 'sine', 0.1); tone(659.25, 0.15, 'sine', 0.1, 0.1); tone(783.99, 0.3, 'sine', 0.1, 0.2); }
}

function startMusic() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || !ctx || document.hidden) return;
    const note = MELODY[step % MELODY.length];
    tone(note, 0.5, 'sine', 0.035);
    if (step % 4 === 2) tone(note / 2, 0.6, 'triangle', 0.02);
    step += 1;
  }, 420);
}
