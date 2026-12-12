# BUILD_PLAN — Neon Hover Armor

## Scope
Complete arena shooter per wiki/04: player tank, 3 enemy AI types, 3
waves, pickups, win/lose. No demo/placeholder content.

## Platform & stack
Static site: index.html + css + js. Canvas 2D rendering, Web Audio,
no dependencies. `js/sim.js` is a pure simulation (no DOM) so Node can
drive full games headlessly.

## Architecture
- `js/data.js` — tunables: stats, waves, arena, colors.
- `js/sim.js` — createGame/step(state,input,dt): movement, AI, bullets,
  collisions, pickups, waves, endings. Exports for Node.
- `js/render.js` — canvas draw from sim state (DOM-guarded).
- `js/game.js` — input capture, rAF loop, screens, HUD, audio.
- `tests/smoke.js` — Node: autopilot aim/fire bot clears all waves (win);
  passive run loses (defeat).

## Milestones
1. Sim core + smoke lose path. 2. Enemy AI + win path. 3. Render/input.
4. Polish + verify_build PASS.

## Test approach
Node smoke plays complete simulated sessions; manual checklist in
docs/PLAYTEST.md.

## Original assets
All visuals procedural canvas drawing; audio synthesized; text original.
