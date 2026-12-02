// Neon Harvest — the game's rules and state, with no drawing and no browser
// in it: the ship, orb chains, mines, spikers, bolts, waves, scoring, lives
// and bombs. step() advances one fixed step and returns what happened as bit
// flags, so the caller can react (and play sounds) without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
import { ARENA, BOLT, LIVES, MINE, NEAR_MISS, ORB, SHIP, SPIKER, WAVE } from './config.js';
import { circleHit, dist, dist2 } from './collisions.js';
import { angle, range } from './random.js';

export const KIND_ORB = 0;
export const KIND_MINE = 1;
export const KIND_SPIKER = 2;

export const EVENT_PICKUP = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_KILL = 8;
export const EVENT_WAVE = 16;
export const EVENT_BOMB = 32;
export const EVENT_NEAR_MISS = 64;

export function createWorld(random) {
  const ship = {
    x: ARENA.width / 2, y: ARENA.height / 2, vx: 0, vy: 0,
    angle: -Math.PI / 2, radius: SHIP.radius, invulnerable: 0,
    fireTimer: 0, bombs: SHIP.startBombs,
  };
  const orbs = [];
  const mines = [];
  const bolts = [];
  const particles = [];
  const floaters = [];
  for (let i = 0; i < 48; i += 1) {
    orbs.push({ active: false, x: 0, y: 0, radius: ORB.radius, chain: 0, order: 0, hot: false, life: 0, pulse: 0 });
  }
  for (let i = 0; i < 40; i += 1) {
    mines.push({ active: false, kind: KIND_MINE, x: 0, y: 0, vx: 0, vy: 0, radius: MINE.radius, grazed: false });
  }
  for (let i = 0; i < 24; i += 1) {
    bolts.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  for (let i = 0; i < 96; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: '#ffffff' });
  }
  for (let i = 0; i < 16; i += 1) {
    floaters.push({ active: false, x: 0, y: 0, text: '', life: 0, color: '#ffffff' });
  }
  const state = {
    ship, orbs, mines, bolts, particles, floaters,
    score: 0, lives: LIVES, wave: 1, chain: 0, chainId: -1,
    collected: 0, quota: WAVE.quotaBase + WAVE.quotaPerWave,
    elapsed: 0, mineTimer: 2.5, shake: 0, banner: '', bannerTimer: 0,
    nearMissTimer: 0, waveClearTimer: 0,
  };
  let nextChainId = 1;

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (!p) return;
      const a = angle(random);
      const v = range(random, speed * 0.3, speed);
      p.active = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v;
      p.max = range(random, 0.3, 0.7); p.life = p.max;
      p.size = range(random, 2, 5); p.color = color;
    }
  }

  function floatText(x, y, text, color) {
    const f = free(floaters);
    if (!f) return;
    f.active = true;
    f.x = x; f.y = y; f.text = text; f.life = 1.1; f.color = color;
  }

  function farFromShip(x, y, minDist) {
    return dist2(x, y, ship.x, ship.y) > minDist * minDist;
  }

  /** Spawn one chain of orbs: a short trail, the later links worth more. */
  function spawnChain() {
    const size = ORB.chainSizeMin + Math.floor(random() * (ORB.chainSizeMax - ORB.chainSizeMin + 1));
    const id = nextChainId;
    nextChainId += 1;
    let x = range(random, 90, ARENA.width - 90);
    let y = range(random, 110, ARENA.height - 90);
    let tries = 0;
    while (!farFromShip(x, y, 200) && tries < 8) {
      x = range(random, 90, ARENA.width - 90);
      y = range(random, 110, ARENA.height - 90);
      tries += 1;
    }
    const dir = angle(random);
    for (let i = 0; i < size; i += 1) {
      const orb = free(orbs);
      if (!orb) return;
      orb.active = true;
      orb.x = Math.min(ARENA.width - 40, Math.max(40, x + Math.cos(dir) * ORB.chainGap * i));
      orb.y = Math.min(ARENA.height - 40, Math.max(90, y + Math.sin(dir) * ORB.chainGap * i));
      orb.chain = id;
      orb.order = i;
      orb.life = ORB.lifetime;
      orb.pulse = random() * Math.PI * 2;
      orb.hot = false;
    }
  }

  function spawnMine(kind) {
    const mine = free(mines);
    if (!mine) return;
    const edge = Math.floor(random() * 4);
    if (edge === 0) { mine.x = range(random, 60, ARENA.width - 60); mine.y = 70; }
    else if (edge === 1) { mine.x = range(random, 60, ARENA.width - 60); mine.y = ARENA.height - 20; }
    else if (edge === 2) { mine.x = 30; mine.y = range(random, 100, ARENA.height - 40); }
    else { mine.x = ARENA.width - 30; mine.y = range(random, 100, ARENA.height - 40); }
    const a = angle(random);
    const speed = kind === KIND_SPIKER
      ? SPIKER.speed + SPIKER.speedPerWave * (state.wave - 1)
      : MINE.speed + MINE.speedPerWave * (state.wave - 1);
    mine.kind = kind;
    mine.radius = kind === KIND_SPIKER ? SPIKER.radius : MINE.radius;
    mine.vx = Math.cos(a) * speed;
    mine.vy = Math.sin(a) * speed;
    mine.active = true;
    mine.grazed = false;
  }

  function startWave(wave) {
    state.wave = wave;
    state.quota = WAVE.quotaBase + WAVE.quotaPerWave * wave;
    state.collected = 0;
    state.chain = 0;
    state.chainId = -1;
    state.mineTimer = 2.0;
    const mineCount = MINE.spawnPerWave * wave + 1;
    for (let i = 0; i < mineCount; i += 1) spawnMine(KIND_MINE);
    if (wave >= SPIKER.firstWave) {
      for (let i = 0; i < wave - 1; i += 1) spawnMine(KIND_SPIKER);
    }
    spawnChain();
    spawnChain();
    state.banner = `WAVE ${wave}`;
    state.bannerTimer = 1.6;
  }

  function reset() {
    ship.x = ARENA.width / 2;
    ship.y = ARENA.height / 2;
    ship.vx = 0; ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.invulnerable = 0;
    ship.fireTimer = 0;
    ship.bombs = SHIP.startBombs;
    for (const o of orbs) o.active = false;
    for (const m of mines) m.active = false;
    for (const b of bolts) b.active = false;
    for (const p of particles) p.active = false;
    for (const f of floaters) f.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.chain = 0;
    state.chainId = -1;
    state.elapsed = 0;
    state.shake = 0;
    state.banner = '';
    state.bannerTimer = 0;
    state.nearMissTimer = 0;
    state.waveClearTimer = 0;
    startWave(1);
  }

  function fireBolt(aimX, aimY) {
    const bolt = free(bolts);
    if (!bolt) return;
    const dx = aimX - ship.x;
    const dy = aimY - ship.y;
    const len = Math.hypot(dx, dy) || 1;
    bolt.active = true;
    bolt.x = ship.x + (dx / len) * (ship.radius + 8);
    bolt.y = ship.y + (dy / len) * (ship.radius + 8);
    bolt.vx = (dx / len) * BOLT.speed;
    bolt.vy = (dy / len) * BOLT.speed;
    bolt.life = BOLT.life;
  }

  function useBomb() {
    if (ship.bombs <= 0) return 0;
    ship.bombs -= 1;
    let cleared = 0;
    for (const mine of mines) {
      if (!mine.active) continue;
      mine.active = false;
      cleared += 1;
      burst(mine.x, mine.y, mine.kind === KIND_SPIKER ? '#ff9f1c' : '#ff3d5e', 6, 260);
    }
    if (cleared > 0) {
      state.score += cleared * 5;
      floatText(ship.x, ship.y - 30, `BOMB +${cleared * 5}`, '#7df9ff');
    }
    state.shake = 0.35;
    return cleared;
  }

  function activeOrbs() {
    let count = 0;
    for (const o of orbs) if (o.active) count += 1;
    return count;
  }

  /**
   * One fixed step. `control` carries steering, aim, firing and bomb presses.
   * With `harmless` set (the title screen's backdrop) things drift but nothing
   * touches the ship and nothing scores.
   */
  function step(dt, control, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.nearMissTimer > 0) state.nearMissTimer -= dt;
    if (state.waveClearTimer > 0) state.waveClearTimer -= dt;
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);
    if (ship.fireTimer > 0) ship.fireTimer -= dt;

    // --- ship ---
    const steer = control.steer();
    const len = Math.hypot(steer.x, steer.y) || 1;
    if (steer.x !== 0 || steer.y !== 0) {
      ship.vx += (steer.x / len) * SHIP.accel * dt;
      ship.vy += (steer.y / len) * SHIP.accel * dt;
    }
    ship.vx *= Math.pow(SHIP.drag, dt * 60);
    ship.vy *= Math.pow(SHIP.drag, dt * 60);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x = Math.min(ARENA.width - ship.radius, Math.max(ship.radius, ship.x + ship.vx * dt));
    ship.y = Math.min(ARENA.height - ship.radius, Math.max(70 + ship.radius, ship.y + ship.vy * dt));
    const aim = control.aim();
    ship.angle = Math.atan2(aim.y - ship.y, aim.x - ship.x);
    if (control.isFiring() && ship.fireTimer <= 0 && !harmless) {
      fireBolt(aim.x, aim.y);
      ship.fireTimer = SHIP.fireCooldown;
    }
    // Bombs are spent by the caller (main loop / autopilot) via useBomb(), so a
    // press is never spent twice when several fixed steps run in one frame.

    // --- spawning ---
    state.mineTimer -= dt;
    if (state.mineTimer <= 0 && !harmless) {
      spawnMine(state.wave >= SPIKER.firstWave && random() < 0.35 ? KIND_SPIKER : KIND_MINE);
      state.mineTimer = Math.max(1.6, MINE.spawnInterval - state.wave * 0.25);
    }
    if (activeOrbs() < 4 && !harmless) spawnChain();

    // --- orbs: pulse, expire, and mark the risky ones near mines ---
    for (const orb of orbs) {
      if (!orb.active) continue;
      orb.pulse += dt * 5;
      orb.life -= dt;
      if (orb.life <= 0) {
        orb.active = false;
        if (orb.chain === state.chainId) state.chain = 0;
        continue;
      }
      orb.hot = false;
      for (const mine of mines) {
        if (mine.active && dist2(orb.x, orb.y, mine.x, mine.y) < ORB.riskRadius * ORB.riskRadius) {
          orb.hot = true;
          break;
        }
      }
      if (!harmless && circleHit(orb.x, orb.y, orb.radius, ship.x, ship.y, ship.radius)) {
        orb.active = false;
        // A chain pays more the further along it you are; breaking it resets.
        if (orb.chain === state.chainId) state.chain += 1;
        else { state.chainId = orb.chain; state.chain = 1; }
        const mult = Math.min(state.chain, 5);
        let points = ORB.points + (mult - 1) * ORB.chainBonus;
        if (orb.hot) points += ORB.riskBonus;
        state.score += points;
        state.collected += 1;
        floatText(orb.x, orb.y - 14, `+${points}${mult > 1 ? ` x${mult}` : ''}`, orb.hot ? '#ff7a3d' : '#ffd23e');
        burst(orb.x, orb.y, '#ffd23e', 8, 200);
        events |= EVENT_PICKUP;
        if (state.collected >= state.quota) {
          const bonus = WAVE.clearBonus * state.wave;
          state.score += bonus;
          state.banner = `WAVE ${state.wave} CLEAR  +${bonus}`;
          state.bannerTimer = 1.8;
          state.waveClearTimer = 1.8;
          if (ship.bombs < SHIP.maxBombs) ship.bombs += 1;
          events |= EVENT_WAVE;
          startWave(state.wave + 1);
        }
      }
    }

    // --- mines: drift, home weakly, bounce off the arena walls ---
    for (const mine of mines) {
      if (!mine.active) continue;
      const homing = mine.kind === KIND_SPIKER ? SPIKER.homing : MINE.homing;
      const dx = ship.x - mine.x;
      const dy = ship.y - mine.y;
      const d = Math.hypot(dx, dy) || 1;
      mine.vx += (dx / d) * homing * dt;
      mine.vy += (dy / d) * homing * dt;
      const ms = Math.hypot(mine.vx, mine.vy);
      const cap = mine.kind === KIND_SPIKER
        ? SPIKER.speed + SPIKER.speedPerWave * (state.wave - 1)
        : MINE.speed + MINE.speedPerWave * (state.wave - 1);
      if (ms > cap) { mine.vx = (mine.vx / ms) * cap; mine.vy = (mine.vy / ms) * cap; }
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      if (mine.x < mine.radius + 4) { mine.x = mine.radius + 4; mine.vx = Math.abs(mine.vx); }
      if (mine.x > ARENA.width - mine.radius - 4) { mine.x = ARENA.width - mine.radius - 4; mine.vx = -Math.abs(mine.vx); }
      if (mine.y < 70 + mine.radius) { mine.y = 70 + mine.radius; mine.vy = Math.abs(mine.vy); }
      if (mine.y > ARENA.height - mine.radius - 4) { mine.y = ARENA.height - mine.radius - 4; mine.vy = -Math.abs(mine.vy); }
      // Near miss: a mine slides past the ship without touching it.
      if (!harmless && !mine.grazed && ship.invulnerable === 0 && state.nearMissTimer <= 0) {
        const gap = Math.sqrt(dist2(mine.x, mine.y, ship.x, ship.y)) - mine.radius - ship.radius;
        if (gap > 0 && gap < NEAR_MISS.radius) {
          mine.grazed = true;
          state.score += NEAR_MISS.points;
          state.nearMissTimer = NEAR_MISS.cooldown;
          floatText(ship.x, ship.y - 34, `NEAR MISS +${NEAR_MISS.points}`, '#7df9ff');
          events |= EVENT_NEAR_MISS;
        }
      }
      if (mine.grazed && dist2(mine.x, mine.y, ship.x, ship.y) > (NEAR_MISS.radius + mine.radius + ship.radius + 40) ** 2) {
        mine.grazed = false;
      }
      if (!harmless && ship.invulnerable === 0 && circleHit(mine.x, mine.y, mine.radius, ship.x, ship.y, ship.radius)) {
        mine.active = false;
        state.lives -= 1;
        state.chain = 0;
        ship.invulnerable = SHIP.invulnerable;
        state.shake = 0.5;
        burst(ship.x, ship.y, '#ff3d5e', 18, 320);
        burst(mine.x, mine.y, '#ff3d5e', 12, 260);
        events |= EVENT_HIT;
        if (state.lives === 0) {
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // --- bolts: fly, expire, and destroy mines ---
    for (const bolt of bolts) {
      if (!bolt.active) continue;
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;
      bolt.life -= dt;
      if (bolt.life <= 0 || bolt.x < 0 || bolt.x > ARENA.width || bolt.y < 60 || bolt.y > ARENA.height) {
        bolt.active = false;
        continue;
      }
      for (const mine of mines) {
        if (!mine.active) continue;
        if (circleHit(bolt.x, bolt.y, BOLT.radius, mine.x, mine.y, mine.radius)) {
          bolt.active = false;
          mine.active = false;
          const points = mine.kind === KIND_SPIKER ? SPIKER.killPoints : MINE.killPoints;
          state.score += points;
          floatText(mine.x, mine.y - 12, `+${points}`, '#7df9ff');
          burst(mine.x, mine.y, mine.kind === KIND_SPIKER ? '#ff9f1c' : '#ff3d5e', 10, 280);
          events |= EVENT_KILL;
          break;
        }
      }
    }

    // --- particles and floating score text fade out ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }
    for (const f of floaters) {
      if (!f.active) continue;
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) f.active = false;
    }
    return events;
  }

  return { state, reset, step, startWave, spawnChain, useBomb };
}
