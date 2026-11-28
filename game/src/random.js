// A tiny seeded random source so the night sky is the same on every load:
// the same seed always paints the same stars, hills and fireflies, which is
// what makes the screenshots reproducible and the game deterministic.

export function makeSeededRandom(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInRange(random, low, high) {
  return low + random() * (high - low);
}

export function pickFrom(random, list) {
  return list[Math.floor(random() * list.length)];
}
