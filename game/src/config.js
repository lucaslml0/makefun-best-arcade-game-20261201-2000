// Neon Harvest — every tuning number and colour in one place.
// The arena is a fixed 1280x720 logical space; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const ARENA = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 16,
  accel: 2600,
  maxSpeed: 420,
  drag: 0.86,
  fireCooldown: 0.16,
  invulnerable: 2.0,
  startBombs: 2,
  maxBombs: 3,
};

export const LIVES = 3;

/** Orbs spawn in chains of 3-5; collecting a chain in order raises the payout. */
export const ORB = {
  radius: 11,
  points: 10,
  chainBonus: 5,
  riskRadius: 130,
  riskBonus: 10,
  chainSizeMin: 3,
  chainSizeMax: 5,
  chainGap: 90,
  lifetime: 14,
};

/** Drifting mines: the main threat. Spikers are small and fast, from wave 3. */
export const MINE = {
  radius: 18,
  speed: 55,
  speedPerWave: 9,
  homing: 14,
  killPoints: 15,
  spawnPerWave: 2,
  spawnInterval: 4.5,
};

export const SPIKER = {
  radius: 11,
  speed: 150,
  speedPerWave: 12,
  homing: 42,
  killPoints: 25,
  firstWave: 3,
};

export const BOLT = { radius: 5, speed: 760, life: 0.9 };

/** Orbs to collect before the wave clears; the quota grows with the wave. */
export const WAVE = { quotaBase: 5, quotaPerWave: 1, clearBonus: 50, max: 99 };

export const NEAR_MISS = { radius: 46, points: 5, cooldown: 0.6 };

export const PALETTE = {
  backdrop: '#070a18',
  grid: '#131a33',
  gridBright: '#1c2450',
  ship: '#37f5d3',
  shipDark: '#0e8f7d',
  orb: '#ffd23e',
  orbHot: '#ff7a3d',
  mine: '#ff3d5e',
  spiker: '#ff9f1c',
  bolt: '#7df9ff',
  particle: '#b8ffef',
  text: '#f2f6ff',
  muted: '#8b96b8',
  danger: '#ff3d5e',
  banner: '#37f5d3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'neon-harvest.best';
