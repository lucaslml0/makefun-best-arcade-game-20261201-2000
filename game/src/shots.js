// The screenshot scenes behind ?shot=start|play|end|wave. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (fly at the nearest orb, shoot the nearest mine, bomb
// when a mine closes in), so the frame is what a short game really looks like
// and the same seed always gives the same frame.
import { ARENA, STEP } from './config.js';
import { dist } from './collisions.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 75;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward a point: -1, 0 or 1 on each axis, with a dead zone. */
function steerToward(state, tx, ty) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  return {
    x: dx > 24 ? 1 : dx < -24 ? -1 : 0,
    y: dy > 24 ? 1 : dy < -24 ? -1 : 0,
  };
}

/** The nearest active orb, or null when the arena holds none. */
function nearestOrb(state) {
  let best = null;
  let bestD = Infinity;
  for (const orb of state.orbs) {
    if (!orb.active) continue;
    const d = dist(orb.x, orb.y, state.ship.x, state.ship.y);
    if (d < bestD) { bestD = d; best = orb; }
  }
  return best;
}

/** The nearest active mine, or null. */
function nearestMine(state) {
  let best = null;
  let bestD = Infinity;
  for (const mine of state.mines) {
    if (!mine.active) continue;
    const d = dist(mine.x, mine.y, state.ship.x, state.ship.y);
    if (d < bestD) { bestD = d; best = mine; }
  }
  return best;
}

/**
 * A control object shaped like the real input: steer(), aim(), isFiring().
 * `skill` tunes it: a good pilot shoots and dodges; a careless one flies
 * straight at orbs and never fires, so it is caught out as a hurried player is.
 */
function autopilotControl(world, skill) {
  const state = world.state;
  return {
    steer() {
      const orb = nearestOrb(state);
      const mine = nearestMine(state);
      // Flee a mine that is about to touch the ship; otherwise chase orbs.
      if (skill === 'good' && mine && dist(mine.x, mine.y, state.ship.x, state.ship.y) < 120) {
        return steerToward(state, state.ship.x + (state.ship.x - mine.x), state.ship.y + (state.ship.y - mine.y));
      }
      if (!orb) return { x: 0, y: 0 };
      return steerToward(state, orb.x, orb.y);
    },
    aim() {
      const mine = nearestMine(state);
      if (skill === 'good' && mine) return { x: mine.x, y: mine.y };
      const orb = nearestOrb(state);
      if (orb) return { x: orb.x, y: orb.y };
      return { x: ARENA.width / 2, y: 200 };
    },
    isFiring() {
      if (skill !== 'good') return false;
      const mine = nearestMine(state);
      return mine !== null && dist(mine.x, mine.y, state.ship.x, state.ship.y) < 420;
    },
  };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'wave') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilotControl(world, 'idle'), true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'wave') {
    const control = autopilotControl(world, 'good');
    for (let index = 0; index < WAVE_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, control, false);
      if (events & EVENT_OVER) break;
      if (world.state.wave >= 4) break;
      // Spend a bomb when a mine gets dangerously close.
      const mine = nearestMine(world.state);
      if (mine && dist(mine.x, mine.y, world.state.ship.x, world.state.ship.y) < 70) {
        world.useBomb();
      }
    }
    const over = world.state.lives === 0;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const skill = name === 'end' ? 'careless' : 'good';
  const control = autopilotControl(world, skill);
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, control, false);
    if (events & EVENT_OVER) break;
    if (skill === 'good') {
      const mine = nearestMine(world.state);
      if (mine && dist(mine.x, mine.y, world.state.ship.x, world.state.ship.y) < 70) {
        world.useBomb();
      }
    }
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
