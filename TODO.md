# TODO — Neon Hover Armor

## Engine
- [x] Pure-JS simulation core (js/sim.js) — wiki/04
- [x] Canvas renderer with glow/shadow pseudo-depth — wiki/04
- [x] Input: move/aim/fire/boost/pause/mute — wiki/04
- [x] Title/briefing/pause/end screens + HUD — wiki/04
- [x] Web Audio synth SFX — wiki/04

## Mechanics
- [x] Player tank movement + heat/boost — wiki/04
- [x] 3 enemy AI types (seek/strafing/heavy) — wiki/04
- [x] 3 waves, pickups, score — wiki/04
- [x] Win/lose endings — wiki/04

## QA
- [x] Node smoke test: scripted win + lose runs — docs/PLAYTEST.md
- [ ] Balance pass on enemy damage/fire rates
- [ ] Manual browser playtest checklist — docs/PLAYTEST.md

## Packaging
- [x] Self-contained static build, file:// runnable
- [x] README/DESCRIPTION/TOPICS/LICENSE

## Open design decisions
- Arena size and wave counts are first-guess; revisit after playtesting.
- Whether to add a 4th wave or boss hover craft — undecided.
