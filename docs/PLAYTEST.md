# Playtest Checklist — Neon Hover Armor

## Playability gate results

| Gate item | Result |
|---|---|
| a. Zero-error build, clean start | PASS — verify_build PASS; `open game/index.html` |
| b. Title/menu, start, pause, quit | PASS — title → briefing → play; P/Esc pause; quit to title |
| c. Core loop with real input | PASS — WASD move, mouse aim, click/Space fire, Shift boost |
| d. Win and lose reachable | PASS — smoke test completes both endings |
| e. Full planned content | PASS — all 3 waves and both endings required/shipped |
| f. Save not planned | N/A — arcade session game; settings (mute) present |
| g. Smoke plays full session | PASS — autopilot clears all waves headlessly |

Gate verdict: **PASS**.

## Manual checklist (browser)

- [ ] Title → NEW GAME → briefing → arena.
- [ ] WASD/arrows move the tank; mouse aims; click/Space fires bolts.
- [ ] Shift boost drains and regens heat; overheat locks firing.
- [ ] Drones seek, stingers orbit, bulwarks lumber and shell.
- [ ] Repair cells and overcharges drop and apply.
- [ ] Clearing wave 3 ends in VICTORY; hull 0 ends in DEFEAT.
- [ ] P pauses; M mutes; no console errors.
