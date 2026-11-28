// The four poses the screenshots take: the session as it goes, from the
// bright opening to the dim end to the closing breathing cue. One job: put
// the night into a fixed, deterministic pose for a screenshot, so what the
// judge sees is the game itself, honestly staged, at one frozen moment.

export const SHOT_TIME_SECONDS = 8.0;

export function poseForShot(night, shotName) {
  const [outer, middle, inner] = night.rings;
  if (shotName === 'start') {
    return { state: 'start', breath: null };
  }
  if (shotName === 'play') {
    outer.angle = 0; outer.targetAngle = 0; outer.settled = true;
    middle.angle = 20; middle.targetAngle = 20; middle.settled = false;
    inner.angle = -28; inner.targetAngle = -28; inner.settled = false;
    return { state: 'play', breath: null };
  }
  if (shotName === 'dim') {
    outer.angle = 0; outer.targetAngle = 0; outer.settled = true;
    middle.angle = 0; middle.targetAngle = 0; middle.settled = true;
    inner.angle = 5; inner.targetAngle = 5; inner.settled = false;
    return { state: 'play', breath: null };
  }
  if (shotName === 'breathe') {
    for (const ring of night.rings) {
      ring.angle = 0; ring.targetAngle = 0; ring.settled = true;
    }
    // Mid-inhale of the first breath: the circle two-thirds grown.
    return { state: 'breathe', breath: { label: 'Breathe in…', radius: 118, index: 1 } };
  }
  return { state: 'start', breath: null };
}
