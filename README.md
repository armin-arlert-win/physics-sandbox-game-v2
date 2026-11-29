# Gravity Forge — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/armin-arlert-win/physics-sandbox-game-v2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/armin-arlert-win/physics-sandbox-game-v2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A 2D physics sandbox game that runs entirely in the browser from static files — no build step, no network requests. A hand-written rigid-body engine (gravity, impulse collisions, friction, restitution, ropes and springs) powers a forge where you build structures, launch balls, topple towers and bridge gaps.

## How to play

- **1–9** pick a tool, **click** the forge to use it. **Q / E** rotates the plank before placing.
- **Drag** with Rope or Spring between two bodies — or from a golden sky hook — to tie them together.
- **Space** pause · **R** reset · **C** clear.
- Iron balls, wheels and steel blocks feel magnets. Wood does not.
- Blast the tower, spring a ball into the golden ring, bridge the gap so a wheel rolls across.

## The 9 tools

| Key | Tool | What it does |
|-----|------|--------------|
| 1 | Iron Block | Heavy steel block — crushing and counterweights |
| 2 | Bouncy Ball | High-restitution rubber ball, loves ramps |
| 3 | Wood Plank | Building beam, rotatable with Q / E |
| 4 | Wheel | Rolls — build carts and rolling bridges |
| 5 | Rope | Ties two bodies (or a sky hook) together; holds, never pushes |
| 6 | Spring | Links two bodies with a spring that launches things |
| 7 | Blast | Detonates an explosion that shoves everything away |
| 8 | Magnet | Pulls iron balls, wheels and steel blocks |
| 9 | Eraser | Deletes a body and its attached ropes/springs |

## The 3 challenges

1. **Topple the Tower** — knock the wooden tower flat (blast it, drop steel on it, swing a wrecking ball).
2. **Bullseye Launch** — get any ball into the golden ring on the right ledge.
3. **Bridge the Gap** — span the pit between the ledges so a wheel rolls from left to right.

## Run it locally

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Or serve `game/` with any static server and open `index.html`.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Files

- `main.ts` — hand-in program
- `serve.ts` — tiny static server for local play
- `game/index.html` — page shell: toolbar, canvas, challenge sidebar
- `game/style.css` — page styling
- `game/src/main.js` — bootstrap, game loop, HUD, screenshot scenes
- `game/src/physics.js` — hand-written 2D engine: gravity, collisions, friction, ropes, springs, blasts
- `game/src/world.js` — forge state: bodies, magnets, particles, tower, ground, demo scenes
- `game/src/tools.js` — the 9 build/spawn tools
- `game/src/challenges.js` — the 3 goals and their progress checks
- `game/src/render.js` — canvas drawing: backdrop, materials, ropes, effects, ghost preview
- `game/src/input.js` — mouse, touch and keyboard handling
- `game/src/serve.ts` — (root) static server
- `screenshots/` — 3 real renders of the game (cover, collapse, build)
- `vendor/makefun-game.ts` — make.fun dossier library, unchanged from the kit

<sub>Entered on [make.fun](https://make.fun/?ref=r8j1sy7t&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
