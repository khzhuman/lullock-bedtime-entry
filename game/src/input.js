// Hands on the puzzle: pointer drags, arrow-key nudges, ring picking, and
// the buttons the renderer draws. One job: turn gestures into intents, never
// decide what the game does with them.

import { LULLOCK_MOON, LULLOCK_NUDGE_DEGREES } from './config.js';
import { buttonAt } from './render.js';

function toCanvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 800,
  };
}

function angleAroundMoon(x, y) {
  return (Math.atan2(y - LULLOCK_MOON.y, x - LULLOCK_MOON.x) * 180) / Math.PI;
}

function wrapDelta(degrees) {
  return ((degrees + 540) % 360) - 180;
}

function ringUnderPoint(night, x, y) {
  const distance = Math.hypot(x - LULLOCK_MOON.x, y - LULLOCK_MOON.y);
  for (let i = 0; i < night.rings.length; i++) {
    const ring = night.rings[i];
    if (Math.abs(distance - ring.radius) <= ring.width / 2 + 10) return i;
  }
  return -1;
}

// hooks: { night, getState, selectRing, dragRing, nudgeRing, begin, again,
// toggleSound, restart }. getState returns 'start' | 'play' | 'breathe' | 'end'.
export function attachInput(canvas, hooks) {
  let dragging = false;
  let lastPointerAngle = 0;

  function onPointerDown(event) {
    const point = toCanvasPoint(canvas, event.clientX, event.clientY);
    const state = hooks.getState();
    const button = buttonAt(point.x, point.y, state);
    if (button === 'begin') { hooks.begin(); return; }
    if (button === 'again') { hooks.again(); return; }
    if (button === 'sound') { hooks.toggleSound(); return; }
    if (button === 'nudgeLeft') { hooks.nudgeRing(-LULLOCK_NUDGE_DEGREES * 2); return; }
    if (button === 'nudgeRight') { hooks.nudgeRing(LULLOCK_NUDGE_DEGREES * 2); return; }
    if (state !== 'play') return;
    const ringIndex = ringUnderPoint(hooks.night, point.x, point.y);
    if (ringIndex < 0) return;
    hooks.selectRing(ringIndex);
    dragging = true;
    lastPointerAngle = angleAroundMoon(point.x, point.y);
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging || hooks.getState() !== 'play') return;
    const point = toCanvasPoint(canvas, event.clientX, event.clientY);
    const now = angleAroundMoon(point.x, point.y);
    const delta = wrapDelta(now - lastPointerAngle);
    lastPointerAngle = now;
    hooks.dragRing(delta);
  }

  function onPointerUp() {
    dragging = false;
  }

  function onKeyDown(event) {
    const state = hooks.getState();
    if (event.key === ' ') {
      event.preventDefault();
      if (state === 'start') hooks.begin();
      else if (state === 'end') hooks.again();
      return;
    }
    if (event.key === 'm' || event.key === 'M') { hooks.toggleSound(); return; }
    if (event.key === 'r' || event.key === 'R') { hooks.restart(); return; }
    if (state !== 'play') return;
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      hooks.selectRing(Number(event.key) - 1);
      return;
    }
    if (event.key === 'ArrowLeft') { event.preventDefault(); hooks.nudgeRing(-LULLOCK_NUDGE_DEGREES); }
    if (event.key === 'ArrowRight') { event.preventDefault(); hooks.nudgeRing(LULLOCK_NUDGE_DEGREES); }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);

  return function detachInput() {
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
  };
}
