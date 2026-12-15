# Head Bowling

A mobile browser game: a guillotine takes off a head, the head rolls down a curvy track, and at the end it bowls into ten pins.

**Play the latest build:** https://mephistachio.github.io/headbowling/ (phone gyro needs HTTPS, so this is the recommended way to try it on a phone).

## How to play
1. Pull the rope down to raise the blade. Let go any time: the higher the blade, the faster the head starts.
2. Steer the head by tilting the phone (or by holding a finger on the left or right of the screen).
3. Each track gives you three heads. Knocked pins are cleared between attempts. Knock all 10 down to unlock the next track.

On desktop: hold Space to pull the rope, arrow keys ← → to steer, ↑ to push forward.

## Heads
| Head | Behaviour |
|---|---|
| Peasant | His nose bounces him every turn, average speed |
| The Noseless Marquis | Starts with a silver prosthetic that falls off mid-track. After that the head is faster but harder to steer |
| Marie Antoinette | The wig slows her down, but she is heavy and almost never rolls off the track |

## Agent-driven development
The project is built by an agent in Claude Code under a supervisor's review:
- `CLAUDE.md`: producer agent instructions and hard rules;
- `.claude/agents/`: the subagent team (CC0 asset scouting, integration, gameplay, level design, QA, release);
- `docs/ROADMAP.md`, `docs/GDD.md`, `docs/DECISIONS.md`: plan, design, decisions;
- `STATUS.md` and `reports/`: where we are and what was done;
- `docs/SUPERVISION.md`, `docs/KICKOFF.md`: how to start and supervise.

All media assets are CC0 only. `npm run check:assets` verifies that every file has an entry in `assets/CREDITS.json` with proof of license.

## Development
```bash
npm install
npm run dev           # dev server with hot reload, reachable from a phone on the same network
npm test              # unit, balance, smoke, i18n and asset-license tests
npm run check:assets  # CC0 license guard
npm run balance       # table: every head × track × blade height, steered by a bot
npm run build         # build into dist/
```

On iPhone the gyro only works over HTTPS, so for phone testing use GitHub Pages or `npm run dev` through a tunnel.

## Structure
```
src/
├── config/   data: tracks, heads, constants and every tuning number (TUNING)
├── physics/  pure physics without rendering: world, track, pins, head, steering, rules
├── game/     game logic: phases, scoring, progress, state
├── render/   three.js: scene, camera, head, pin and guillotine meshes, confetti
├── ui/       HUD and screens (menu, head picker, result)
├── input/    gyro, pointer, keyboard
├── i18n/     player-facing strings; English is the source language
├── sim/      runs an attempt without rendering, with a bot, for tests and the balance table
└── main.js   entry point: WebGL renderer and frame loop
tests/        Vitest
```

Physics and rendering are deliberately separate: `physics/` and `game/scoring.js` know nothing about three.js meshes, so they are tested in Node. `game/game.js` wires everything together but never creates a WebGL renderer, so the smoke test runs the whole game in jsdom.

## Tests
- **scoring, progress, track, physics, i18n:** unit tests of pure logic; the i18n test also fails on missing keys and on Cyrillic in `src/`.
- **balance:** game-design promises verified by physics with a bot player, e.g. "a careful throw reaches the pins with every head", "Marie Antoinette stays on track even at full blade height", "the marquis is faster than the wig", "no track takes longer than 35 seconds". If tuning breaks the design, the tests say so.
- **lane edges:** gutter and open lane rules, layout, camera framing, and the bot on the real tracks (no falls on gutter tracks; a hands-off run can fall on the open one).
- **game smoke:** the whole game in jsdom: menu → head picker → rope → rolling → result, including the prosthetic falling off.
- **assets:** the CC0 license guard.

## Deployment
GitHub Actions (`.github/workflows/ci.yml`) runs the tests on every push to `main`, builds the game and publishes it to GitHub Pages. Enable Pages once: **Settings → Pages → Source: GitHub Actions**.

## Tech
[three.js](https://threejs.org/) r128, [cannon.js](https://github.com/schteppe/cannon.js) 0.6.2, [Vite](https://vite.dev/), [Vitest](https://vitest.dev/).
