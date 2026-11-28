// Lullock's driver: the session's state machine, the animation loop, and the
// wiring between the hands, the sound and the picture. One job: run the
// session from its first turn to its last breath.

import { LULLOCK_BREATH, LULLOCK_MAX_TURN_DEGREES_PER_SECOND } from './config.js';
import {
  allRingsSettled,
  buildNight,
  easeRingsTowardTargets,
  nightProgress,
} from './world.js';
import {
  drawBreatheScreen,
  drawEndScreen,
  drawNight,
  drawStartScreen,
} from './render.js';
import { attachInput } from './input.js';
import { createLullockAudio } from './audio.js';
import { SHOT_TIME_SECONDS, poseForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shotName = params.get('shot');

const night = buildNight(seed);
const audio = createLullockAudio();

const session = {
  state: 'start', // start | play | breathe | end
  selectedRing: 0,
  timeSeconds: 0,
  breatheStartAt: null,
  breath: null,
};

// Where the breathing circle is, and what it says, at a moment inside the
// closing cue: in for four slow seconds, a short hold, out for six.
function breathPhase(elapsedSeconds) {
  const { inhaleSeconds, holdSeconds, exhaleSeconds, breaths, circleSmall, circleLarge } = LULLOCK_BREATH;
  const cycle = inhaleSeconds + holdSeconds + exhaleSeconds;
  const index = Math.min(breaths, Math.floor(elapsedSeconds / cycle) + 1);
  const within = elapsedSeconds % cycle;
  const smooth = (t) => t * t * (3 - 2 * t);
  if (within < inhaleSeconds) {
    return {
      label: 'Breathe in…',
      radius: circleSmall + (circleLarge - circleSmall) * smooth(within / inhaleSeconds),
      index,
    };
  }
  if (within < inhaleSeconds + holdSeconds) {
    return { label: 'Hold…', radius: circleLarge, index };
  }
  const out = (within - inhaleSeconds - holdSeconds) / exhaleSeconds;
  return {
    label: 'Breathe out…',
    radius: circleLarge + (circleSmall - circleLarge) * smooth(out),
    index,
  };
}

function renderFrame() {
  const progress = nightProgress(night);
  if (session.state === 'start') {
    drawNight(ctx, night, 0, session.timeSeconds, session.selectedRing, audio.isSoundOn(), false);
    drawStartScreen(ctx, audio.isSoundOn());
  } else if (session.state === 'play') {
    drawNight(ctx, night, progress, session.timeSeconds, session.selectedRing, audio.isSoundOn(), true);
  } else if (session.state === 'breathe') {
    drawNight(ctx, night, 1, session.timeSeconds, session.selectedRing, audio.isSoundOn(), false);
    const phase = session.breath || { label: 'Breathe in…', radius: LULLOCK_BREATH.circleSmall, index: 1 };
    drawBreatheScreen(ctx, phase.label, phase.radius, phase.index, LULLOCK_BREATH.breaths);
  } else {
    drawNight(ctx, night, 1, session.timeSeconds, session.selectedRing, audio.isSoundOn());
    drawEndScreen(ctx, audio.isSoundOn());
  }
}

function wrapAngle(degrees) {
  return ((degrees + 540) % 360) - 180;
}

function turnSelectedRing(deltaDegrees) {
  const ring = night.rings[session.selectedRing];
  ring.targetAngle = wrapAngle(ring.targetAngle + deltaDegrees);
  if (Math.abs(ring.targetAngle) <= 6) ring.targetAngle = 0;
}

function resetNight(newSeed) {
  const fresh = buildNight(newSeed);
  night.stars = fresh.stars;
  night.ridgeFar = fresh.ridgeFar;
  night.ridgeNear = fresh.ridgeNear;
  night.fireflies = fresh.fireflies;
  night.cottage = fresh.cottage;
  night.rings = fresh.rings;
  session.selectedRing = 0;
  session.breatheStartAt = null;
  session.breath = null;
}

function updateFrame(seconds) {
  session.timeSeconds += seconds;
  if (session.state === 'breathe' && session.breatheStartAt !== null) {
    const elapsed = session.timeSeconds - session.breatheStartAt;
    if (elapsed >= 0) {
      const cycle = LULLOCK_BREATH.inhaleSeconds + LULLOCK_BREATH.holdSeconds + LULLOCK_BREATH.exhaleSeconds;
      if (elapsed >= LULLOCK_BREATH.breaths * cycle) {
        session.state = 'end';
      } else {
        session.breath = breathPhase(elapsed);
      }
    }
    return;
  }
  if (session.state !== 'play') return;
  const settledBefore = night.rings.filter((ring) => ring.settled).length;
  easeRingsTowardTargets(night, seconds, LULLOCK_MAX_TURN_DEGREES_PER_SECOND);
  const settledAfter = night.rings.filter((ring) => ring.settled).length;
  if (settledAfter > settledBefore) audio.playSettleChime();
  audio.setQuiet(nightProgress(night));
  if (allRingsSettled(night)) {
    session.state = 'breathe';
    session.breath = { label: 'Breathe in…', radius: LULLOCK_BREATH.circleSmall, index: 1 };
    session.breatheStartAt = session.timeSeconds + 1.0;
  }
}

let lastTickMs = 0;
function tick(nowMs) {
  const seconds = Math.max(0, Math.min(0.05, (nowMs - lastTickMs) / 1000));
  lastTickMs = nowMs;
  updateFrame(seconds);
  renderFrame();
  requestAnimationFrame(tick);
}

function boot() {
  if (shotName) {
    // A screenshot pose: one frozen frame at a fixed moment, no loop, no
    // sound, so the capture is the same every time it is taken.
    const pose = poseForShot(night, shotName);
    session.state = pose.state;
    session.breath = pose.breath;
    session.timeSeconds = SHOT_TIME_SECONDS;
    renderFrame();
    document.body.setAttribute('data-shot-ready', '1');
    return;
  }
  attachInput(canvas, {
    night,
    getState: () => session.state,
    selectRing: (index) => { session.selectedRing = index; },
    dragRing: (deltaDegrees) => turnSelectedRing(deltaDegrees),
    nudgeRing: (deltaDegrees) => turnSelectedRing(deltaDegrees),
    begin: () => {
      if (session.state !== 'start') return;
      session.state = 'play';
      audio.beginAudio();
    },
    again: () => {
      resetNight((Math.random() * 1000000000) | 0);
      session.state = 'start';
    },
    toggleSound: () => { audio.toggleMuted(); },
    restart: () => {
      resetNight((Math.random() * 1000000000) | 0);
      session.state = 'start';
    },
  });
  lastTickMs = performance.now();
  requestAnimationFrame(tick);
}

boot();