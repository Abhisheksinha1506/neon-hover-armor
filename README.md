# Neon Hover Armor

![Concept art: The Kestrel hover tank fires plasma at hostile hover craft across a neon arena at dusk.](docs/concept-art.svg)

Pilot a hover tank through three waves of hostile hover craft in a neon arena shooter for the browser.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://neon-hover-armor.vercel.app

![neon-hover-armor Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["deck, abyss, arena, jet"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- Player hover tank "Kestrel" with thrust/strafe movement, boost with heat
  management, and rapid-fire plasma bolts.
- Three enemy classes with distinct AI: seek-and-fire drones, orbiting
  strafing stingers, and slow heavy gunships.
- Three escalating waves (9 → 7 → 7 hostiles) with spawn placement away
  from the player.
- Projectile combat with collision, damage falloff and overheat lockout.
- Pickups: repair cells (+30 hull) and overcharge (rapid fire buff).
- Score, wave counter, hull/heat HUD, minimap-free arena with wall bounds.
- Title, briefing, pause, and win/lose debrief screens.
- Synthesized Web Audio SFX with mute.
- Deterministic-core simulation (`js/sim.js`) fully testable in Node.

## How to Play

**Objective:** destroy every hostile in all 3 waves before your hull
reaches zero. Waves spawn at the arena edges; you earn score per kill.

Pilot with WASD/arrows, aim with the mouse, fire with click or Space,
boost with Shift. Enemies telegraph attacks — keep moving, use the arena
to break line of sight behind your own hull shadows, and grab repair
cells when hull drops. Each kill scores points and drops salvage; the
final debrief shows your score against the stored best.

### Controls

| Action | Input |
|--------|-------|
| Thrust / strafe | WASD or Arrow keys |
| Aim turret | Mouse position |
| Fire | Left click or Space (hold) |
| Boost | Shift (drains heat) |
| Pause | P or Esc |
| Mute | M |

## Getting Started

### Requirements

Any modern browser with Canvas and Web Audio. No install.

### Run

```
open game/index.html
```

Or serve locally:

```
cd game && python3 -m http.server 8000
# → http://localhost:8000
```

### Build from source

None — plain HTML/CSS/JavaScript.

### Tests

```
node game/tests/smoke.js
```

Plays full simulated win and lose runs headlessly. See
`docs/PLAYTEST.md` for the manual checklist.

## Game Content

1 player tank, 3 enemy classes, 3 waves (~23 total spawns), 2 pickup types, 2 endings.

## Project Structure

```
├── game/            playable game
│   ├── index.html   shell + HUD
│   ├── css/style.css
│   └── js/          sim.js (pure logic), render.js (canvas), game.js (input/UI), data.js
├── wiki/            knowledge base (markdown + index.html)
├── docs/            BUILD_PLAN.md, PLAYTEST.md, KNOWN_ISSUES.md
├── README.md, TODO.md, DESCRIPTION.txt, TOPICS.txt, LICENSE
└── BUILD_COMMANDS.txt
```

## Development

`js/sim.js` is DOM-free — tweak `js/data.js` for balance, then run
`node game/tests/smoke.js`. Rendering lives in `js/render.js`; input and
screens in `js/game.js`.

## Roadmap and Known Issues

See `TODO.md` and `docs/KNOWN_ISSUES.md` — currently: single arena,
no campaign, synthesized-only audio.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
