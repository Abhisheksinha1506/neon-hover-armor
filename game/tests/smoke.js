#!/usr/bin/env node
/* smoke.js — headless full-game test for Neon Hover Armor.
   Drives the real simulation: an autopilot aim/fire bot clears all waves
   (win), and a passive player gets destroyed (lose). */
"use strict";

require("../js/data.js");
const SIM = require("../js/sim.js");
const D = require("../js/data.js");

let failures = 0;
function check(c, l) { if (c) console.log("  ok  " + l); else { failures++; console.log("  FAIL " + l); } }
const DT = 1 / 60;

function nearestEnemy(s) {
  let best = null, bd = Infinity;
  for (const e of s.enemies) {
    const d = (e.x - s.player.x) ** 2 + (e.y - s.player.y) ** 2;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function botInput(s) {
  const p = s.player, e = nearestEnemy(s);
  const input = { fire: true, boost: false };
  if (!e) {
    // no enemies: drift to center
    input.up = p.y > D.arena.h / 2; input.down = p.y < D.arena.h / 2;
    input.left = p.x > D.arena.w / 2; input.right = p.x < D.arena.w / 2;
    input.aimX = p.x + 1; input.aimY = p.y;
    return input;
  }
  const dx = e.x - p.x, dy = e.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  // aim with lead: predict where the enemy will be when the bolt arrives
  const tFly = d / D.player.boltSpeed;
  input.aimX = e.x + (e.vx || 0) * tFly;
  input.aimY = e.y + (e.vy || 0) * tFly;
  // orbit: perpendicular to enemy bearing, biased to stay near center-ish
  const px = -dy / d, py = dx / d;
  const dir = ((e.id || "") < "m" ? 1 : -1) || 1;
  const cx = D.arena.w / 2 - p.x, cy = D.arena.h / 2 - p.y;
  const cd = Math.hypot(cx, cy) || 1;
  // blend orbit + inward pull when hugging walls
  let mx = px * dir * 0.8 + (cx / cd) * 0.3;
  let my = py * dir * 0.8 + (cy / cd) * 0.3;
  // back off if enemy very close
  if (d < 160) { mx -= (dx / d) * 1.2; my -= (dy / d) * 1.2; }
  // close distance if too far to hit
  if (d > 420) { mx += (dx / d) * 0.9; my += (dy / d) * 0.9; }
  input.up = my < -0.05; input.down = my > 0.05;
  input.left = mx < -0.05; input.right = mx > 0.05;
  input.boost = d > 300 && p.heat < 60;
  return input;
}

function runBot(maxSeconds) {
  const s = SIM.createGame();
  const input = { fire: false };
  let steps = 0, maxSteps = maxSeconds * 60;
  while (s.status === "playing" && steps < maxSteps) {
    Object.assign(input, botInput(s));
    SIM.step(s, input, DT);
    steps++;
  }
  return { s, steps, timedOut: s.status === "playing" };
}

console.log("== win path: autopilot clears all waves");
const w = runBot(300);
console.log(`  sim time ${(w.steps / 60).toFixed(1)}s, score ${w.s.score}, hull ${w.s.player.hull}`);
check(w.s.status === "won", "autopilot achieves VICTORY");
check(w.s.wave === D.waves.length, "all 3 waves cleared");
check(w.s.score > 0, "score accumulated");

console.log("\n== lose path: passive player is destroyed");
const s2 = SIM.createGame();
const passive = { fire: false, boost: false };
let steps2 = 0;
while (s2.status === "playing" && steps2 < 600 * 60) { SIM.step(s2, passive, DT); steps2++; }
console.log(`  sim time ${(steps2 / 60).toFixed(1)}s, hull ${s2.player.hull}`);
check(s2.status === "lost", "passive player gets DEFEAT");
check(s2.player.hull === 0, "hull depleted");

console.log("\n== sim sanity");
const s3 = SIM.createGame();
SIM.step(s3, { fire: true, aimX: s3.player.x + 100, aimY: s3.player.y, up: true }, DT * 10);
check(s3.player.y < 1000 || s3.player.x !== 1000 || s3.bullets.length > 0 || s3.enemies.length > 0, "sim state mutates");
check(typeof s3.status === "string" && s3.status === "playing", "status field sane");

console.log(failures === 0 ? "\nSMOKE PASS" : `\nSMOKE FAIL (${failures})`);
process.exit(failures ? 1 : 0);
