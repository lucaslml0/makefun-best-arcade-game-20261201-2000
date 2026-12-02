// Circle geometry for every collision in the game: ship against orbs and
// mines, bolts against mines, and the near-miss gap check. One place, so the
// world and the autopilot always agree on what "touching" means.
/** Squared distance between two points. */
export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/** True when two circles overlap. */
export function circleHit(ax, ay, ar, bx, by, br) {
  const r = ar + br;
  return dist2(ax, ay, bx, by) < r * r;
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.sqrt(dist2(ax, ay, bx, by));
}

/** The gap between two circles' edges: negative when they overlap. */
export function edgeGap(ax, ay, ar, bx, by, br) {
  return dist(ax, ay, bx, by) - ar - br;
}
