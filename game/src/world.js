// The night itself: stars, hills, a cottage, fireflies, and the three rings
// of the puzzle. One job: hold the scene's state and answer how settled it
// is, so the renderer only draws and the input only turns.

import { LULLOCK_MOON, LULLOCK_RINGS, LULLOCK_SETTLE_DEGREES } from './config.js';
import { makeSeededRandom, randomInRange } from './random.js';

function buildStars(random) {
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: randomInRange(random, 8, 1272),
      y: randomInRange(random, 8, 540),
      radius: randomInRange(random, 0.6, 2.1),
      twinkle: randomInRange(random, 0, Math.PI * 2),
      twinkleSpeed: randomInRange(random, 0.4, 1.1),
    });
  }
  return stars;
}

function buildRidge(random, baseY, wobble, points) {
  const ridge = [];
  for (let i = 0; i <= points; i++) {
    ridge.push({
      x: (1280 / points) * i,
      y: baseY + randomInRange(random, -wobble, wobble),
    });
  }
  return ridge;
}

function buildFireflies(random) {
  const flies = [];
  for (let i = 0; i < 12; i++) {
    flies.push({
      x: randomInRange(random, 120, 1160),
      y: randomInRange(random, 420, 700),
      phase: randomInRange(random, 0, Math.PI * 2),
      speed: randomInRange(random, 0.25, 0.7),
      drift: randomInRange(random, 6, 18),
    });
  }
  return flies;
}

export function buildNight(seed) {
  const random = makeSeededRandom(seed);
  return {
    seed,
    stars: buildStars(random),
    ridgeFar: buildRidge(random, 640, 26, 14),
    ridgeNear: buildRidge(random, 716, 34, 14),
    fireflies: buildFireflies(random),
    cottage: { x: 985, y: 648, width: 118, height: 74 },
    rings: LULLOCK_RINGS.map((ring) => ({
      radius: ring.radius,
      width: ring.width,
      label: ring.label,
      startOffset: ring.startOffsetDeg,
      angle: ring.startOffsetDeg,
      targetAngle: ring.startOffsetDeg,
      settled: false,
    })),
    moon: { ...LULLOCK_MOON },
  };
}

// How settled the night is, 0 at the start to 1 when every ring is home.
// It moves smoothly as the rings turn, which is what the dimming and the
// quieting both follow, so nothing ever jumps.
export function nightProgress(night) {
  const startTotal = night.rings.reduce((sum, ring) => sum + Math.abs(ring.startOffset), 0);
  const errorTotal = night.rings.reduce((sum, ring) => sum + Math.abs(ring.angle), 0);
  return Math.max(0, Math.min(1, 1 - errorTotal / startTotal));
}

export function ringIsHome(ring) {
  return Math.abs(ring.angle) <= LULLOCK_SETTLE_DEGREES;
}

// Ease a ring toward its target without ever rushing: the turn stays gentle
// even when the pointer jumps, because the angle only chases, never snaps.
export function easeRingsTowardTargets(night, seconds, maxTurnDegreesPerSecond) {
  for (const ring of night.rings) {
    const gap = ring.targetAngle - ring.angle;
    const step = Math.max(-maxTurnDegreesPerSecond * seconds, Math.min(maxTurnDegreesPerSecond * seconds, gap));
    ring.angle += step;
    if (ringIsHome(ring) && Math.abs(ring.targetAngle) <= LULLOCK_SETTLE_DEGREES) {
      ring.angle = 0;
      ring.targetAngle = 0;
      ring.settled = true;
    }
  }
}

export function allRingsSettled(night) {
  return night.rings.every((ring) => ring.settled);
}
