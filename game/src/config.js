// Lullock's fixed numbers: the canvas, the night palette, the three rings,
// how far the room dims, and how slow a breath is. One job: hold the tuning
// in one place so the rest of the game reads like a recipe, not magic numbers.

export const LULLOCK_CANVAS = { width: 1280, height: 800 };

// The moon is the hub the puzzle turns around. Rings are bands around it;
// each ring's fragments are painted on the band and turn with it.
export const LULLOCK_MOON = { x: 640, y: 310, radius: 148 };

export const LULLOCK_RINGS = [
  { radius: 196, width: 44, startOffsetDeg: -68, label: 'outer ring' },
  { radius: 252, width: 44, startOffsetDeg: 52, label: 'middle ring' },
  { radius: 308, width: 44, startOffsetDeg: -38, label: 'inner ring' },
];

// A ring counts as settled when it is this close to home, in degrees.
export const LULLOCK_SETTLE_DEGREES = 4;
// A dragged ring is allowed to chase the pointer this fast, at most: slow on purpose.
export const LULLOCK_MAX_TURN_DEGREES_PER_SECOND = 46;
// One keyboard nudge turns the selected ring this far.
export const LULLOCK_NUDGE_DEGREES = 3;

// The room dims from full light to this brightness as the puzzle settles.
export const LULLOCK_DIM = { bright: 1.0, dimmest: 0.55 };
// The ambient sound quiets from this gain to this one over the same progress.
export const LULLOCK_SOUND = { loud: 0.5, quiet: 0.12 };

// The closing breathing cue: three slow breaths, in for four seconds,
// a short hold, out for six. Nothing else happens while it runs.
export const LULLOCK_BREATH = {
  breaths: 3,
  inhaleSeconds: 4,
  holdSeconds: 1,
  exhaleSeconds: 6,
  circleSmall: 62,
  circleLarge: 150,
};

export const LULLOCK_PALETTE = {
  skyTop: '#1b2140',
  skyBottom: '#4a3560',
  star: '#f5eeda',
  moon: '#f7efce',
  moonGlow: '#e8d9a0',
  hillFar: '#2c2a4e',
  hillNear: '#1e1c38',
  cottage: '#241f3d',
  windowWarm: '#ffca7a',
  cream: '#f3ead8',
  creamDim: '#cbbfa5',
  ringGold: '#e9c979',
  firefly: '#ffe9a8',
};
