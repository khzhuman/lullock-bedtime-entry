// Everything the eye sees, drawn on one canvas: the night sky, the moon, the
// hills, the cottage, the three turning rings, and the screens that open and
// close the session. One job: draw a given state, never decide it.

import { LULLOCK_CANVAS, LULLOCK_DIM, LULLOCK_PALETTE } from './config.js';

const { width: W, height: H } = LULLOCK_CANVAS;
const P = LULLOCK_PALETTE;

// The buttons the game draws, in canvas coordinates, so the pointer handler
// can ask which one a click landed on without guessing.
const BUTTONS = {
  begin: { x: 530, y: 556, w: 220, h: 56 },
  nudgeLeft: { x: 556, y: 716, w: 64, h: 44 },
  nudgeRight: { x: 660, y: 716, w: 64, h: 44 },
  sound: { x: 1196, y: 20, w: 56, h: 40 },
  again: { x: 530, y: 560, w: 220, h: 56 },
};

export function buttonAt(x, y, state) {
  const visible = state === 'start' ? ['begin', 'sound']
    : state === 'play' ? ['nudgeLeft', 'nudgeRight', 'sound']
    : state === 'end' ? ['again', 'sound']
    : ['sound'];
  for (const id of visible) {
    const b = BUTTONS[id];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return id;
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, brightness) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, P.skyTop);
  sky.addColorStop(1, P.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(6, 8, 24, ${(1 - brightness) * 0.35})`;
  ctx.fillRect(0, 0, W, H);
}

function drawStars(ctx, stars, timeSeconds, progress) {
  for (const star of stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(timeSeconds * star.twinkleSpeed + star.twinkle);
    const fade = 1 - progress * 0.45;
    ctx.globalAlpha = Math.max(0.12, twinkle * fade);
    ctx.fillStyle = P.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, moon, progress) {
  const glow = ctx.createRadialGradient(moon.x, moon.y, moon.radius * 0.4, moon.x, moon.y, moon.radius * 2.1);
  glow.addColorStop(0, 'rgba(232, 217, 160, 0.34)');
  glow.addColorStop(1, 'rgba(232, 217, 160, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.radius * 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.moon;
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.radius, 0, Math.PI * 2);
  ctx.fill();
  // Two soft craters, so the moon is a face to settle, not a flat disc.
  ctx.fillStyle = 'rgba(203, 191, 165, 0.5)';
  ctx.beginPath();
  ctx.arc(moon.x - 42, moon.y - 28, 20, 0, Math.PI * 2);
  ctx.arc(moon.x + 48, moon.y + 34, 14, 0, Math.PI * 2);
  ctx.fill();
  void progress;
}

function drawRidge(ctx, ridge, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (const point of ridge) ctx.lineTo(point.x, point.y);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

function drawCottage(ctx, cottage, progress) {
  ctx.fillStyle = P.cottage;
  ctx.fillRect(cottage.x, cottage.y, cottage.width, cottage.height);
  ctx.beginPath();
  ctx.moveTo(cottage.x - 10, cottage.y);
  ctx.lineTo(cottage.x + cottage.width / 2, cottage.y - 34);
  ctx.lineTo(cottage.x + cottage.width + 10, cottage.y);
  ctx.closePath();
  ctx.fill();
  // One warm window, lit while the night is young, going dark as it settles.
  const warmth = 1 - progress * 0.85;
  ctx.fillStyle = `rgba(255, 202, 122, ${0.25 + 0.75 * warmth})`;
  ctx.fillRect(cottage.x + 22, cottage.y + 22, 26, 26);
  ctx.fillRect(cottage.x + 70, cottage.y + 22, 26, 26);
  const glow = ctx.createRadialGradient(
    cottage.x + 35, cottage.y + 35, 4,
    cottage.x + 35, cottage.y + 35, 70 * warmth + 8,
  );
  glow.addColorStop(0, `rgba(255, 202, 122, ${0.35 * warmth})`);
  glow.addColorStop(1, 'rgba(255, 202, 122, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cottage.x + 35, cottage.y + 35, 70 * warmth + 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawRingFragments(ctx, night, ring, timeSeconds) {
  const { x, y } = night.moon;
  const angleRad = (ring.angle * Math.PI) / 180;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  // The band itself, a thin track the eye can follow.
  ctx.strokeStyle = 'rgba(243, 234, 216, 0.22)';
  ctx.lineWidth = ring.width;
  ctx.beginPath();
  ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
  ctx.stroke();
  // Fragments painted on the band: a moon shard, star dots, a hill bump.
  // They only read as one picture when every ring is home.
  ctx.fillStyle = 'rgba(247, 239, 206, 0.85)';
  ctx.beginPath();
  ctx.arc(0, -ring.radius, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = P.star;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.35;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * ring.radius, Math.sin(a) * ring.radius, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(30, 28, 56, 0.9)';
  ctx.beginPath();
  ctx.arc(ring.radius * 0.55, ring.radius * 0.72, 26, Math.PI, Math.PI * 2);
  ctx.fill();
  // The notch: a gold tick that must be turned to the top marker to settle.
  ctx.fillStyle = ring.settled ? P.ringGold : 'rgba(233, 201, 121, 0.75)';
  ctx.beginPath();
  ctx.arc(0, -ring.radius, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  void timeSeconds;
}

function drawTopMarkers(ctx, night) {
  // One fixed gold tick above each ring: home is where the notch meets it.
  ctx.fillStyle = P.ringGold;
  for (const ring of night.rings) {
    ctx.beginPath();
    ctx.arc(night.moon.x, night.moon.y - ring.radius, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFireflies(ctx, flies, timeSeconds, progress) {
  const glow = 1 - progress * 0.6;
  for (const fly of flies) {
    const x = fly.x + Math.sin(timeSeconds * fly.speed + fly.phase) * fly.drift;
    const y = fly.y + Math.cos(timeSeconds * fly.speed * 0.8 + fly.phase) * 8;
    const alpha = Math.max(0.08, (0.35 + 0.65 * Math.abs(Math.sin(timeSeconds * fly.speed + fly.phase))) * glow);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = P.firefly;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDimOverlay(ctx, progress) {
  const dim = LULLOCK_DIM.bright + (LULLOCK_DIM.dimmest - LULLOCK_DIM.bright) * progress;
  ctx.fillStyle = `rgba(8, 10, 28, ${(1 - dim) * 0.85})`;
  ctx.fillRect(0, 0, W, H);
  const vignette = ctx.createRadialGradient(640, 380, 260, 640, 380, 760);
  vignette.addColorStop(0, 'rgba(5, 6, 18, 0)');
  vignette.addColorStop(1, `rgba(5, 6, 18, ${0.2 + 0.42 * progress})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

function drawSettledDots(ctx, night) {
  const settled = night.rings.filter((ring) => ring.settled).length;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(614 + i * 26, 780, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < settled ? P.ringGold : 'rgba(243, 234, 216, 0.3)';
    ctx.fill();
  }
}

function drawHint(ctx, night, selectedRing) {
  ctx.fillStyle = P.creamDim;
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Drag a ring to turn it · ← → nudge · 1 2 3 pick a ring · turning: ${night.rings[selectedRing].label}`, 640, 694);
}

function drawNudgeButtons(ctx, selectedRing) {
  void selectedRing;
  for (const [id, label] of [['nudgeLeft', '◀'], ['nudgeRight', '▶']]) {
    const b = BUTTONS[id];
    ctx.fillStyle = 'rgba(243, 234, 216, 0.12)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(243, 234, 216, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = P.cream;
    ctx.font = '20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, b.x + b.w / 2, b.y + 30);
  }
}

function drawSoundButton(ctx, soundOn) {
  const b = BUTTONS.sound;
  ctx.fillStyle = 'rgba(243, 234, 216, 0.12)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(243, 234, 216, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = soundOn ? P.cream : 'rgba(243, 234, 216, 0.45)';
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(soundOn ? '♪' : '♪̸', b.x + b.w / 2, b.y + 28);
}

function drawTitle(ctx) {
  ctx.fillStyle = P.cream;
  ctx.font = '28px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Lullock', 28, 48);
  ctx.fillStyle = P.creamDim;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('one slow puzzle for quiet nights', 28, 70);
}

export function drawNight(ctx, night, progress, timeSeconds, selectedRing, soundOn, showHud) {
  const brightness = LULLOCK_DIM.bright + (LULLOCK_DIM.dimmest - LULLOCK_DIM.bright) * progress;
  drawSky(ctx, brightness);
  drawStars(ctx, night.stars, timeSeconds, progress);
  drawMoon(ctx, night.moon, progress);
  drawRidge(ctx, night.ridgeFar, P.hillFar);
  drawRidge(ctx, night.ridgeNear, P.hillNear);
  drawCottage(ctx, night.cottage, progress);
  drawTopMarkers(ctx, night);
  for (const ring of night.rings) drawRingFragments(ctx, night, ring, timeSeconds);
  drawFireflies(ctx, night.fireflies, timeSeconds, progress);
  drawDimOverlay(ctx, progress);
  drawTitle(ctx);
  drawSoundButton(ctx, soundOn);
  if (!showHud) return;
  drawHint(ctx, night, selectedRing);
  drawNudgeButtons(ctx, selectedRing);
  drawSettledDots(ctx, night);
  // The selected ring gets a soft gold rim, so the player always knows
  // which ring the keys will turn.
  const ring = night.rings[selectedRing];
  ctx.strokeStyle = 'rgba(233, 201, 121, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(night.moon.x, night.moon.y, ring.radius + ring.width / 2 + 4, 0, Math.PI * 2);
  ctx.stroke();
}

function dimBackdrop(ctx, alpha) {
  ctx.fillStyle = `rgba(8, 10, 26, ${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function drawButton(ctx, id, label) {
  const b = BUTTONS[id];
  ctx.fillStyle = 'rgba(243, 234, 216, 0.16)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = P.ringGold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = P.cream;
  ctx.font = '22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, b.x + b.w / 2, b.y + 36);
}

export function drawStartScreen(ctx, soundOn) {
  dimBackdrop(ctx, 0.45);
  ctx.fillStyle = P.cream;
  ctx.font = '64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Lullock', 640, 250);
  ctx.fillStyle = P.creamDim;
  ctx.font = '24px Georgia, serif';
  ctx.fillText('one slow puzzle for quiet nights', 640, 296);
  ctx.fillStyle = P.cream;
  ctx.font = '20px Georgia, serif';
  ctx.fillText('Turn the three rings until the night settles.', 640, 380);
  ctx.fillText('As it settles, the room dims and quiets.', 640, 412);
  ctx.fillText('Then breathe, three slow breaths, and sleep.', 640, 444);
  ctx.fillStyle = P.creamDim;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('No score, no timer, no fail state — just turn, settle, breathe.', 640, 500);
  drawButton(ctx, 'begin', 'Begin the wind-down');
  drawSoundButton(ctx, soundOn);
  ctx.fillStyle = P.creamDim;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Sound on is recommended · mouse or keyboard', 640, 660);
}

export function drawBreatheScreen(ctx, label, radius, breathIndex, breathsTotal) {
  dimBackdrop(ctx, 0.62);
  const glow = ctx.createRadialGradient(640, 330, radius * 0.3, 640, 330, radius * 1.5);
  glow.addColorStop(0, 'rgba(247, 239, 206, 0.20)');
  glow.addColorStop(1, 'rgba(247, 239, 206, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(640, 330, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(243, 234, 216, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(640, 330, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = P.cream;
  ctx.font = '34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 640, 560);
  ctx.fillStyle = P.creamDim;
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`breath ${breathIndex} of ${breathsTotal}`, 640, 596);
  ctx.fillText('Follow the circle. In slowly, out slowly.', 640, 626);
}

export function drawEndScreen(ctx, soundOn) {
  dimBackdrop(ctx, 0.55);
  ctx.fillStyle = P.cream;
  ctx.font = '58px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Good night.', 640, 300);
  ctx.fillStyle = P.creamDim;
  ctx.font = '22px Georgia, serif';
  ctx.fillText('The night is settled. The room is dark and quiet.', 640, 352);
  ctx.fillText('Sleep well.', 640, 386);
  drawButton(ctx, 'again', 'Play again');
  drawSoundButton(ctx, soundOn);
}
