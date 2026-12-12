/* sim.js — pure simulation core for "Neon Hover Armor".
   No DOM access: runs identically in the browser and under Node. */
(function (root) {
  "use strict";

  const D = root.GF_DATA;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  const angTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
  const angLerp = (a, b, t) => {
    let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    return a + d * clamp(t, 0, 1);
  };

  function createGame() {
    const P = D.player;
    return {
      status: "playing",            // playing | won | lost
      time: 0, score: 0, wave: 0, waveDelay: 0,
      player: {
        x: P.x, y: P.y, vx: 0, vy: 0, hull: P.maxHull, maxHull: P.maxHull,
        aim: 0, fireCd: 0, heat: 0, overheatT: 0, overchargeT: 0, radius: P.radius
      },
      enemies: [], bullets: [], pickups: [], particles: []
    };
  }

  function spawnWave(s) {
    const comp = D.waves[s.wave];
    const cx = D.arena.w / 2, cy = D.arena.h / 2;
    comp.forEach((type, i) => {
      const st = D.enemies[type];
      // spawn on arena edge, away from player
      const a = (i / comp.length) * TAU + rand(-0.3, 0.3);
      const r = Math.min(D.arena.w, D.arena.h) * 0.42;
      let x = clamp(cx + Math.cos(a) * r, 60, D.arena.w - 60);
      let y = clamp(cy + Math.sin(a) * r, 60, D.arena.h - 60);
      s.enemies.push({
        id: "e" + (s.time * 1000 | 0) + "_" + i, type, x, y, vx: 0, vy: 0,
        hull: st.hull, maxHull: st.hull, radius: st.radius, aim: a + Math.PI,
        fireCd: rand(0.4, 1.4), burstLeft: 0, burstT: 0, strafeDir: Math.random() < 0.5 ? 1 : -1,
        score: st.score
      });
    });
    s.wave++;
  }

  function fireBullet(s, x, y, ang, speed, dmg, friendly, life) {
    s.bullets.push({
      x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      dmg, friendly, life: life || 1.4, r: 5
    });
  }

  function explode(s, x, y, color, n) {
    for (let i = 0; i < (n || 8); i++) {
      const a = rand(0, TAU), sp = rand(40, 220);
      s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.3, 0.8), max: 0.8, color });
    }
  }

  function damageEnemy(s, e, dmg) {
    e.hull -= dmg;
    if (e.hull <= 0 && !e.dead) {
      e.dead = true;
      s.score += e.score;
      explode(s, e.x, e.y, D.colors[e.type], 14);
      const pk = D.pickup;
      const r = Math.random();
      if (r < pk.overchargeChance) s.pickups.push({ x: e.x, y: e.y, kind: "over", t: pk.overchargeTime });
      else if (r < pk.overchargeChance + pk.repairChance) s.pickups.push({ x: e.x, y: e.y, kind: "repair", amt: pk.repairAmt });
    }
  }

  function enemyThink(s, e, dt) {
    const st = D.enemies[e.type], p = s.player;
    const d = Math.sqrt(dist2(e.x, e.y, p.x, p.y)) || 1;
    const toP = angTo(e.x, e.y, p.x, p.y);

    // desired position: keep keepDist, orbit for stinger, charge for bulwark
    let want = toP, distWant = st.keepDist;
    if (e.type === "stinger") {
      want = toP + Math.PI / 2 * e.strafeDir;
      distWant = st.keepDist;
      if (d < st.keepDist * 0.7) want = toP + Math.PI;         // too close: back off
      if (d > st.range * 0.9) want = toP;                        // too far: close in
    } else if (e.type === "bulwark") {
      distWant = st.keepDist;
    } else {
      distWant = st.keepDist;
      if (d < st.keepDist * 0.6) want = toP + Math.PI;           // drone: don't hug
    }

    // steer velocity toward desired point
    const tx = p.x + Math.cos(want) * distWant * (e.type === "stinger" ? 1 : -1) * (e.type === "stinger" ? 1 : 1);
    // simpler: move toward a point at keepDist along 'want' direction from player
    const gx = p.x - Math.cos(toP) * distWant + (e.type === "stinger" ? Math.cos(toP + Math.PI / 2 * e.strafeDir) * 120 : 0);
    const gy = p.y - Math.sin(toP) * distWant + (e.type === "stinger" ? Math.sin(toP + Math.PI / 2 * e.strafeDir) * 120 : 0);
    const ga = angTo(e.x, e.y, gx, gy);
    const sp = st.speed * (d < st.range ? 1 : 1.25); // press in when far
    e.vx = Math.cos(ga) * sp; e.vy = Math.sin(ga) * sp;
    e.x = clamp(e.x + e.vx * dt, e.radius, D.arena.w - e.radius);
    e.y = clamp(e.y + e.vy * dt, e.radius, D.arena.h - e.radius);

    // aim at player with lead-ish error
    e.aim = angLerp(e.aim, toP, 6 * dt);

    // fire control
    e.fireCd -= dt;
    if (e.burstLeft > 0) {
      e.burstT -= dt;
      if (e.burstT <= 0) {
        e.burstLeft--;
        const spread = rand(-0.06, 0.06);
        fireBullet(s, e.x + Math.cos(e.aim) * e.radius, e.y + Math.sin(e.aim) * e.radius,
          e.aim + spread, st.boltSpeed, st.boltDmg, false);
        e.burstT = st.burstGap || 0.12;
      }
    } else if (e.fireCd <= 0 && d < st.range) {
      if (st.burst) {
        e.burstLeft = st.burst; e.burstT = 0;
        e.fireCd = 1 / st.fireRate + rand(0, 0.5);
      } else {
        const spread = rand(-0.05, 0.05);
        fireBullet(s, e.x + Math.cos(e.aim) * e.radius, e.y + Math.sin(e.aim) * e.radius,
          e.aim + spread, st.boltSpeed, st.boltDmg, false);
        e.fireCd = 1 / st.fireRate + rand(0, 0.6);
      }
    }
    void tx;
  }

  function separate(s) {
    const all = [s.player, ...s.enemies.filter(e => !e.dead)];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      const rr = a.radius + b.radius;
      const d2 = dist2(a.x, a.y, b.x, b.y);
      if (d2 < rr * rr && d2 > 0.01) {
        const d = Math.sqrt(d2), push = (rr - d) / 2, nx = (b.x - a.x) / d, ny = (b.y - a.y) / d;
        if (a === s.player || b === s.player) {
          const other = a === s.player ? b : a;
          s.player.x -= nx * push * (a === s.player ? 1 : -1) * 0.4;
          s.player.y -= ny * push * (a === s.player ? 1 : -1) * 0.4;
          void other;
        }
        a.x -= nx * push * 0.3; a.y -= ny * push * 0.3;
        b.x += nx * push * 0.3; b.y += ny * push * 0.3;
      }
    }
  }

  function step(s, input, dt) {
    if (s.status !== "playing") return;
    s.time += dt;
    const P = D.player, p = s.player;

    // --- player movement
    let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
    const boosting = !!input.boost && p.heat < P.heatMax;
    const spd = P.speed * (boosting ? P.boostMult : 1);
    p.vx += (mx * spd - p.vx) * Math.min(1, 8 * dt);
    p.vy += (my * spd - p.vy) * Math.min(1, 8 * dt);
    p.x = clamp(p.x + p.vx * dt, p.radius, D.arena.w - p.radius);
    p.y = clamp(p.y + p.vy * dt, p.radius, D.arena.h - p.radius);

    // aim
    if (input.aimX != null) p.aim = angTo(p.x, p.y, input.aimX, input.aimY);

    // heat
    p.overheatT = Math.max(0, p.overheatT - dt);
    p.heat = Math.max(0, p.heat - P.heatCool * dt * (boosting ? 0.5 : 1));
    if (boosting) p.heat = Math.min(P.heatMax, p.heat + P.boostHeat * dt * 2);
    if (p.overchargeT > 0) p.overchargeT = Math.max(0, p.overchargeT - dt);

    // fire
    p.fireCd -= dt;
    const rate = P.fireRate * (p.overchargeT > 0 ? D.pickup.overchargeMult : 1);
    if (input.fire && p.fireCd <= 0 && p.overheatT <= 0 && p.heat < P.heatMax) {
      const spread = rand(-0.03, 0.03);
      const a = p.aim + spread;
      fireBullet(s, p.x + Math.cos(p.aim) * p.radius, p.y + Math.sin(p.aim) * p.radius,
        a, P.boltSpeed, P.boltDmg, true, P.boltLife);
      p.fireCd = 1 / rate;
      p.heat = Math.min(P.heatMax, p.heat + P.heatPerShot);
      if (p.heat >= P.heatMax) p.overheatT = 1.2;
    }

    // --- waves
    if (s.enemies.every(e => e.dead) && s.wave < D.waves.length) {
      if (s.waveDelay > 0) s.waveDelay -= dt;
      else { spawnWave(s); s.waveDelay = 2.5; }
    } else if (s.enemies.every(e => e.dead) && s.wave >= D.waves.length && s.status === "playing") {
      s.status = "won";
    }

    // --- enemies
    for (const e of s.enemies) if (!e.dead) enemyThink(s, e, dt);
    s.enemies = s.enemies.filter(e => !e.dead);

    // --- bullets
    for (const b of s.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.x < 0 || b.y < 0 || b.x > D.arena.w || b.y > D.arena.h) b.life = 0;
      if (b.friendly) {
        for (const e of s.enemies) {
          if (dist2(b.x, b.y, e.x, e.y) < (b.r + e.radius) * (b.r + e.radius)) {
            damageEnemy(s, e, b.dmg); b.life = 0; break;
          }
        }
      } else {
        if (dist2(b.x, b.y, p.x, p.y) < (b.r + p.radius) * (b.r + p.radius)) {
          p.hull -= b.dmg; b.life = 0;
          explode(s, b.x, b.y, "#ff9a7a", 4);
        }
      }
    }
    s.bullets = s.bullets.filter(b => b.life > 0);

    // --- pickups
    for (const pk of s.pickups) {
      pk.t = (pk.t || 0) - dt;
      if (dist2(pk.x, pk.y, p.x, p.y) < (p.radius + 22) * (p.radius + 22)) {
        pk.dead = true;
        if (pk.kind === "repair") { p.hull = Math.min(p.maxHull, p.hull + pk.amt); explode(s, pk.x, pk.y, D.colors.pickupRepair, 6); }
        else { p.overchargeT = D.pickup.overchargeTime; explode(s, pk.x, pk.y, D.colors.pickupOver, 6); }
      }
    }
    s.pickups = s.pickups.filter(pk => !pk.dead && pk.t > -6);

    // --- particles
    for (const pt of s.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.96; pt.vy *= 0.96; pt.life -= dt; }
    s.particles = s.particles.filter(pt => pt.life > 0);

    separate(s);

    if (p.hull <= 0) { p.hull = 0; s.status = "lost"; explode(s, p.x, p.y, D.colors.player, 30); }
  }

  const API = { createGame, step, spawnWave };
  root.GF_SIM = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
