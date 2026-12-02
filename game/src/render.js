// Everything drawn on the canvas: the neon arena, the ship, orb chains, mines,
// bolts, particles and floating score text, plus the HUD — SCORE across the
// top, lives as ship icons in the top-left corner, the wave number top-right —
// and the title, paused and game-over screens. The renderer only reads state;
// it never changes the game.
import { ARENA, FONT, PALETTE, SHIP } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function drawShipShape(ctx, x, y, angle, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.lineTo(-radius * 0.7, radius * 0.75);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.7, -radius * 0.75);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawMineShape(ctx, x, y, radius, color, spikes) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * 0.55;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.32, 0, Math.PI * 2);
  ctx.fillStyle = '#1a0510';
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
    canvas.width = Math.floor(ARENA.width * scale);
    canvas.height = Math.floor(ARENA.height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function drawBackground(elapsed) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= ARENA.width; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 64); ctx.lineTo(x, ARENA.height); ctx.stroke();
    }
    for (let y = 64; y <= ARENA.height; y += 80) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA.width, y); ctx.stroke();
    }
    // A slow sweeping glow so the arena never looks flat.
    const sweep = (elapsed * 40) % (ARENA.width + 400) - 200;
    const gradient = ctx.createLinearGradient(sweep - 200, 0, sweep + 200, 0);
    gradient.addColorStop(0, 'rgba(55,245,211,0)');
    gradient.addColorStop(0.5, 'rgba(55,245,211,0.05)');
    gradient.addColorStop(1, 'rgba(55,245,211,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 64, ARENA.width, ARENA.height - 64);
  }

  function drawHud(state, best) {
    // Top bar.
    ctx.fillStyle = 'rgba(7,10,24,0.85)';
    ctx.fillRect(0, 0, ARENA.width, 64);
    ctx.strokeStyle = PALETTE.gridBright;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(ARENA.width, 64); ctx.stroke();
    // Lives, top-left, as little ships.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVES', 20, 20);
    for (let i = 0; i < state.lives; i += 1) {
      drawShipShape(ctx, 36 + i * 30, 44, -Math.PI / 2, 10, PALETTE.ship);
    }
    // Bombs, to the right of the lives.
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('BOMBS', 150, 20);
    for (let i = 0; i < state.ship.bombs; i += 1) {
      ctx.beginPath();
      ctx.arc(205 + i * 22, 44, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#7df9ff';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Score, big and centred at the top.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('SCORE', ARENA.width / 2, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(state.score), ARENA.width / 2, 44);
    // Chain multiplier, to the right of the score when a chain is running.
    if (state.chain > 1) {
      ctx.fillStyle = PALETTE.orb;
      ctx.font = `800 17px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`CHAIN x${Math.min(state.chain, 5)}`, ARENA.width / 2 + 120, 44);
    }
    // Wave number, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 15px ${FONT}`;
    ctx.fillText('WAVE', ARENA.width - 20, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(state.wave), ARENA.width - 20, 44);
    // Best score, small, under the wave.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, ARENA.width - 20, 62);
    ctx.textAlign = 'left';
  }

  function drawOrbs(state) {
    for (const orb of state.orbs) {
      if (!orb.active) continue;
      const pulse = 1 + Math.sin(orb.pulse) * 0.12;
      const radius = orb.radius * pulse;
      ctx.save();
      ctx.shadowColor = orb.hot ? PALETTE.orbHot : PALETTE.orb;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = orb.hot ? PALETTE.orbHot : PALETTE.orb;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(orb.x - radius * 0.25, orb.y - radius * 0.25, radius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.restore();
      if (orb.hot) {
        ctx.strokeStyle = 'rgba(255,122,61,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawMines(state) {
    for (const mine of state.mines) {
      if (!mine.active) continue;
      const color = mine.kind === 2 ? PALETTE.spiker : PALETTE.mine;
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      drawMineShape(ctx, mine.x, mine.y, mine.radius, color, mine.kind === 2 ? 6 : 8);
      ctx.restore();
    }
  }

  function drawBolts(state) {
    for (const bolt of state.bolts) {
      if (!bolt.active) continue;
      ctx.save();
      ctx.shadowColor = PALETTE.bolt;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(bolt.x, bolt.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.bolt;
      ctx.fill();
      ctx.restore();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters(state) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of state.floaters) {
      if (!f.active) continue;
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.font = `800 18px ${FONT}`;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawShip(state) {
    const ship = state.ship;
    if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 12) % 2 === 0) return;
    ctx.save();
    ctx.shadowColor = PALETTE.ship;
    ctx.shadowBlur = 18;
    drawShipShape(ctx, ship.x, ship.y, ship.angle, ship.radius, PALETTE.ship);
    ctx.restore();
    // Engine flame, opposite the aim.
    const back = ship.angle + Math.PI;
    ctx.beginPath();
    ctx.moveTo(ship.x + Math.cos(back) * ship.radius * 0.7, ship.y + Math.sin(back) * ship.radius * 0.7);
    ctx.lineTo(ship.x + Math.cos(back - 0.35) * (ship.radius + 12), ship.y + Math.sin(back - 0.35) * (ship.radius + 12));
    ctx.lineTo(ship.x + Math.cos(back + 0.35) * (ship.radius + 12), ship.y + Math.sin(back + 0.35) * (ship.radius + 12));
    ctx.closePath();
    ctx.fillStyle = '#ff9f1c';
    ctx.fill();
    // Aim tick: a short line showing where shots will go.
    ctx.strokeStyle = 'rgba(125,249,255,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ship.x + Math.cos(ship.angle) * (ship.radius + 6), ship.y + Math.sin(ship.angle) * (ship.radius + 6));
    ctx.lineTo(ship.x + Math.cos(ship.angle) * (ship.radius + 22), ship.y + Math.sin(ship.angle) * (ship.radius + 22));
    ctx.stroke();
  }

  function drawBanner(state) {
    if (state.bannerTimer <= 0 || !state.banner) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = PALETTE.banner;
    ctx.shadowColor = PALETTE.banner;
    ctx.shadowBlur = 24;
    ctx.fillText(state.banner, ARENA.width / 2, 180);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawPanel(title, lines, accent) {
    ctx.fillStyle = 'rgba(7,10,24,0.82)';
    ctx.fillRect(240, 170, ARENA.width - 480, 380);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(240, 170, ARENA.width - 480, 380);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(title, ARENA.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 21px ${FONT}`;
    lines.forEach((line, i) => {
      ctx.fillText(line, ARENA.width / 2, 300 + i * 34);
    });
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    ctx.save();
    if (state.shake > 0) {
      const mag = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    drawBackground(state.elapsed);
    drawOrbs(state);
    drawMines(state);
    drawBolts(state);
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawShip(state);
    drawFloaters(state);
    drawHud(state, best);
    drawBanner(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('NEON HARVEST', [
        'Pilot your ship. Harvest the orb chains.',
        'Orbs near a mine pay extra — risk pays.',
        'Shoot mines, dodge the spikers, bomb when cornered.',
        'WASD / arrows to fly · mouse to aim · click / Space to fire',
        'B for bomb · P to pause · R to restart',
        '',
        'Press Space or click to start',
      ], PALETTE.banner);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['Press P or Space to keep playing'], PALETTE.muted);
    } else if (screen === SCREEN_OVER) {
      drawPanel('GAME OVER', [
        `FINAL SCORE  ${state.score}`,
        `WAVE REACHED  ${state.wave}`,
        `BEST  ${Math.max(best, state.score)}`,
        '',
        'Press R or click to play again',
      ], PALETTE.danger);
    }
    ctx.restore();
  }

  return { draw, fit };
}
