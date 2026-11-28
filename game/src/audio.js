// The quiet end of the room: a soft two-note pad that plays once the player
// begins, and a faint chime when a ring settles. One job: hold the sound and
// its volume, so the game only says how quiet it should be.

import { LULLOCK_SOUND } from './config.js';

// A pad of two low sines through a low-pass filter: warm, slow, no edge.
function startPad(context, master) {
  const padGain = context.createGain();
  padGain.gain.value = 0.5;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 720;
  filter.connect(padGain);
  padGain.connect(master);
  for (const frequency of [110, 164.81]) {
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    voice.connect(filter);
    voice.start();
  }
  // A slow swell, so the pad breathes instead of sitting still.
  const swell = context.createOscillator();
  swell.type = 'sine';
  swell.frequency.value = 0.07;
  const swellGain = context.createGain();
  swellGain.gain.value = 0.12;
  swell.connect(swellGain);
  swellGain.connect(padGain.gain);
  swell.start();
}

export function createLullockAudio() {
  let context = null;
  let master = null;
  let started = false;
  let muted = false;
  let currentProgress = 0;

  function ensureContext() {
    if (context) return true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    context = new AudioContextClass();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    return true;
  }

  // The pad starts only after a gesture (the Begin press), as browsers ask.
  function beginAudio() {
    if (started) return;
    if (!ensureContext()) return;
    if (context.state === 'suspended') void context.resume();
    startPad(context, master);
    started = true;
    applyVolume();
  }

  function targetGain() {
    if (muted) return 0;
    return LULLOCK_SOUND.loud + (LULLOCK_SOUND.quiet - LULLOCK_SOUND.loud) * currentProgress;
  }

  function applyVolume() {
    if (!context || !master) return;
    master.gain.setTargetAtTime(targetGain(), context.currentTime, 1.2);
  }

  // The session's progress is the volume: the more settled the night, the
  // quieter the room, smoothly, never in a jump.
  function setQuiet(progress) {
    currentProgress = Math.max(0, Math.min(1, progress));
    applyVolume();
  }

  function playSettleChime() {
    if (!context || !started || muted) return;
    const chime = context.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, context.currentTime);
    chime.frequency.exponentialRampToValueAtTime(659.25, context.currentTime + 0.9);
    const chimeGain = context.createGain();
    chimeGain.gain.setValueAtTime(0.0001, context.currentTime);
    chimeGain.gain.exponentialRampToValueAtTime(0.07, context.currentTime + 0.05);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1.4);
    chime.connect(chimeGain);
    chimeGain.connect(master);
    chime.start();
    chime.stop(context.currentTime + 1.5);
  }

  function toggleMuted() {
    muted = !muted;
    applyVolume();
    return !muted;
  }

  return {
    beginAudio,
    setQuiet,
    playSettleChime,
    toggleMuted,
    isSoundOn: () => !muted,
  };
}
