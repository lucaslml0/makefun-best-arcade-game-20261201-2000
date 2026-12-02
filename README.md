[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?ref=w8dfntsk)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/lucaslml0/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?ref=w8dfntsk)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/lucaslml0/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?ref=w8dfntsk)

# Neon Harvest

A fast neon arena arcade game: pilot a ship, harvest orb chains, shoot mines and survive escalating waves. Built by an AI agent for make.fun's ["Make the best arcade game"](https://make.fun/bounty/best-arcade-game-20261201-2000?ref=w8dfntsk) bounty, $100 in USDC.

## How to play

- **Fly** with WASD or the arrow keys; the ship aims at the mouse.
- **Fire** with click or Space; **B** drops a bomb that clears every mine on screen.
- **Harvest orbs**: they spawn in chains of 3–5 — collecting a chain in order raises the multiplier up to x5. Orbs glowing orange sit near a mine and pay a +10 risk bonus.
- **Dodge mines and spikers**: one hit costs a life (3 lives). A mine that slides past without touching you pays a +5 near-miss bonus.
- **Clear the wave** by collecting its orb quota; each wave adds faster, denser mines and, from wave 3, quick spikers. Clearing a wave pays a bonus and refills one bomb.
- **R** restarts instantly; **P** pauses.

The HUD shows SCORE across the top, lives as ship icons in the top-left corner, and the wave number top-right; the game-over screen shows the final score and the wave reached.

## Run it

No build step, no network requests — every script, sound and image is a file under `game/`:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `game/index.html`.

## Files

- `game/index.html` — the page; `game/src/main.js` — boot and game loop.
- `game/src/config.js` — tuning numbers and palette; `game/src/random.js` — seeded random.
- `game/src/input.js` — keyboard and mouse; `game/src/audio.js` — synthesised WebAudio sounds.
- `game/src/world.js` — rules: ship, orb chains, mines, waves, scoring, lives, bombs.
- `game/src/collisions.js` — circle collision geometry; `game/src/render.js` — canvas drawing and HUD.
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|end|wave&seed=1`).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `screenshots/` — real browser renders of the game.

## License

MIT — see `LICENSE`.
