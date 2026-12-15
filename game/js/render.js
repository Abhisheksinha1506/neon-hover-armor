/* render.js — Canvas renderer for the hover-armor sim. DOM-guarded.
   Neon proving-ground: layered grid, glowing hover craft, thruster
   trails, scanline ambience, particles. */
(function (root) {
  "use strict";

  const FX = (typeof window !== "undefined" ? window.FX : require("./fx.js"));

  function render(ctx, s, view, t) {
    const D = root.GF_DATA;
    const C = D.colors;
    const FXr = FX;

    // camera follows player with slight lookahead toward aim
    const p = s.player;
    const lookX = Math.cos(p.aim) * 60, lookY = Math.sin(p.aim) * 60;
    const camX = Math.max(0, Math.min(D.arena.w - view.w, p.x + lookX - view.w / 2));
    const camY = Math.max(0, Math.min(D.arena.h - view.h, p.y + lookY - view.h / 2));

    // ---- background ----
    const bg = ctx.createRadialGradient(view.w / 2, view.h / 2, 80, view.w / 2, view.h / 2, view.w * 0.75);
    bg.addColorStop(0, "#0e1c33");
    bg.addColorStop(0.6, "#0a1420");
    bg.addColorStop(1, "#060b16");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, view.w, view.h);

    ctx.save();
    ctx.translate(-camX, -camY);

    // fine + coarse grid (parallax-ish layers)
    for (const [gs, alpha, lw] of [[100, 0.05, 1], [500, 0.09, 1.5]]) {
      ctx.strokeStyle = `rgba(90,160,255,${alpha})`; ctx.lineWidth = lw;
      ctx.beginPath();
      for (let x = Math.floor(camX / gs) * gs; x < camX + view.w + gs; x += gs) { ctx.moveTo(x, camY); ctx.lineTo(x, camY + view.h); }
      for (let y = Math.floor(camY / gs) * gs; y < camY + view.h + gs; y += gs) { ctx.moveTo(camX, y); ctx.lineTo(camX + view.w, y); }
      ctx.stroke();
    }

    // arena hazard markers — corner pylons + edge glow
    ctx.strokeStyle = "rgba(60,140,255,0.35)"; ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, D.arena.w - 20, D.arena.h - 20);
    for (const [cx, cy] of [[10, 10], [D.arena.w - 10, 10], [10, D.arena.h - 10], [D.arena.w - 10, D.arena.h - 10]]) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3 + cx);
      FXr.glow(ctx, cx, cy, 26, "#57c7ff", 0.5 * pulse);
      ctx.fillStyle = "#57c7ff";
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
    }

    // drifting dust motes for depth
    ctx.fillStyle = "rgba(140,200,255,0.05)";
    for (let i = 0; i < 40; i++) {
      const mx = ((i * 173 + t * 12 * (1 + (i % 3))) % D.arena.w);
      const my = (i * 289) % D.arena.h;
      if (mx < camX - 10 || mx > camX + view.w + 10 || my < camY - 10 || my > camY + view.h + 10) continue;
      ctx.fillRect(mx, my, 2, 2);
    }

    // ---- pickups ----
    for (const pk of s.pickups) {
      const blink = pk.t < 2 ? (Math.sin(t * 10) > 0 ? 1 : 0.3) : 1;
      ctx.globalAlpha = blink;
      const col = pk.kind === "repair" ? C.pickupRepair : C.pickupOver;
      const bob = Math.sin(t * 4 + pk.x) * 3;
      FXr.glow(ctx, pk.x, pk.y + bob, 22, col, 0.55);
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);
      ctx.rotate(t * 1.5);
      ctx.fillStyle = col;
      if (pk.kind === "repair") {
        // wrench-ish cross
        ctx.fillRect(-2, -8, 4, 16); ctx.fillRect(-8, -2, 16, 4);
      } else {
        // lightning bolt
        ctx.beginPath();
        ctx.moveTo(3, -9); ctx.lineTo(-4, 1); ctx.lineTo(0, 1); ctx.lineTo(-3, 9); ctx.lineTo(5, -2); ctx.lineTo(1, -2);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // ---- enemies ----
    for (const e of s.enemies) {
      const col = C[e.type];
      // shadow
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath(); ctx.ellipse(e.x + 5, e.y + 8, e.radius * 1.1, e.radius * 0.6, 0, 0, Math.PI * 2); ctx.fill();

      // thruster trail opposite aim
      const tx = e.x - Math.cos(e.aim) * e.radius, ty = e.y - Math.sin(e.aim) * e.radius;
      const sp = Math.hypot(e.vx || 0, e.vy || 0);
      if (sp > 30) {
        const nx = -(e.vx || 0) / sp, ny = -(e.vy || 0) / sp;
        const grad = ctx.createLinearGradient(tx, ty, tx + nx * 26, ty + ny * 26);
        grad.addColorStop(0, col); grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + nx * 22, ty + ny * 22); ctx.stroke();
      }

      ctx.save();
      ctx.translate(e.x, e.y); ctx.rotate(e.aim);
      const r = e.radius;
      if (e.type === "bulwark") {
        // heavy gunship: layered hex hull
        FXr.glow(ctx, 0, 0, r * 1.6, col, 0.25);
        ctx.fillStyle = FXr.shade(col, -0.25);
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const px = Math.cos(a) * r, py = Math.sin(a) * r * 0.8; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; const px = Math.cos(a) * r * 0.55, py = Math.sin(a) * r * 0.5; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.closePath(); ctx.fill();
        // gun barrels
        ctx.fillStyle = "#0a1420";
        ctx.fillRect(r * 0.4, -r * 0.35, r * 0.8, r * 0.22);
        ctx.fillRect(r * 0.4, r * 0.13, r * 0.8, r * 0.22);
        // core light
        ctx.fillStyle = "#ffd9a0"; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
      } else if (e.type === "stinger") {
        // twin-fin interceptor
        FXr.glow(ctx, 0, 0, r * 1.5, col, 0.3);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(r * 1.3, 0); ctx.lineTo(-r * 0.5, r * 0.55); ctx.lineTo(-r * 0.9, r * 0.9);
        ctx.lineTo(-r * 0.3, 0); ctx.lineTo(-r * 0.9, -r * 0.9); ctx.lineTo(-r * 0.5, -r * 0.55);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = FXr.shade(col, -0.3);
        ctx.beginPath(); ctx.moveTo(r * 0.8, 0); ctx.lineTo(-r * 0.3, r * 0.3); ctx.lineTo(-r * 0.3, -r * 0.3); ctx.closePath(); ctx.fill();
        // cockpit
        ctx.fillStyle = "#0a1420"; ctx.beginPath(); ctx.arc(r * 0.35, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffd9a0"; ctx.beginPath(); ctx.arc(r * 0.4, 0, r * 0.1, 0, Math.PI * 2); ctx.fill();
      } else {
        // drone: dart
        FXr.glow(ctx, 0, 0, r * 1.4, col, 0.3);
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(r * 1.2, 0); ctx.lineTo(-r * 0.4, r * 0.6); ctx.lineTo(-r * 0.8, r * 0.4);
        ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.8, -r * 0.4); ctx.lineTo(-r * 0.4, -r * 0.6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = FXr.shade(col, -0.3);
        ctx.beginPath(); ctx.moveTo(r * 0.7, 0); ctx.lineTo(-r * 0.2, r * 0.3); ctx.lineTo(-r * 0.2, -r * 0.3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffe9c9"; ctx.beginPath(); ctx.arc(r * 0.35, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // hull bar
      const bw = e.radius * 2.2;
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(e.x - bw / 2, e.y - e.radius - 14, bw, 4);
      ctx.fillStyle = e.hull / e.maxHull > 0.35 ? col : "#ff5a3c";
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 14, bw * Math.max(0, e.hull / e.maxHull), 4);
    }

    // ---- player ----
    if (p && p.hull > 0) {
      const over = p.overchargeT > 0;
      const pcol = over ? "#ffd166" : C.player;
      // engine glow behind movement dir
      const sp = Math.hypot(p.vx || 0, p.vy || 0);
      if (sp > 20) {
        const bx = p.x - (p.vx / sp) * p.radius, by = p.y - (p.vy / sp) * p.radius;
        FXr.glow(ctx, bx, by, 22, over ? "#ffd166" : "#57c7ff", 0.5 + 0.2 * Math.sin(t * 20));
      }
      FXr.glow(ctx, p.x, p.y, p.radius * 2.2, over ? "#ffd166" : C.player, over ? 0.7 : 0.45);
      // hull shadow
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath(); ctx.ellipse(p.x + 6, p.y + 9, p.radius * 1.15, p.radius * 0.65, 0, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.aim);
      const r = p.radius;
      // Kestrel hull — sleek dart with wing pods
      ctx.fillStyle = pcol;
      ctx.beginPath();
      ctx.moveTo(r * 1.5, 0);
      ctx.lineTo(r * 0.2, -r * 0.55);
      ctx.lineTo(-r * 0.6, -r * 0.85);   // wing tip
      ctx.lineTo(-r * 0.9, -r * 0.4);
      ctx.lineTo(-r * 0.5, 0);
      ctx.lineTo(-r * 0.9, r * 0.4);
      ctx.lineTo(-r * 0.6, r * 0.85);    // wing tip
      ctx.lineTo(r * 0.2, r * 0.55);
      ctx.closePath(); ctx.fill();
      // hull shading
      ctx.fillStyle = FXr.shade(pcol, -0.28);
      ctx.beginPath();
      ctx.moveTo(r * 1.1, 0);
      ctx.lineTo(r * 0.1, -r * 0.35); ctx.lineTo(-r * 0.4, -r * 0.5); ctx.lineTo(-r * 0.4, r * 0.5); ctx.lineTo(r * 0.1, r * 0.35);
      ctx.closePath(); ctx.fill();
      // canopy
      ctx.fillStyle = "#06121f";
      ctx.beginPath(); ctx.ellipse(r * 0.45, 0, r * 0.28, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#bfeaff";
      ctx.beginPath(); ctx.ellipse(r * 0.5, -r * 0.04, r * 0.14, r * 0.07, 0, 0, Math.PI * 2); ctx.fill();
      // engine nozzles
      ctx.fillStyle = "#0a1420";
      ctx.fillRect(-r * 1.05, -r * 0.22, r * 0.35, r * 0.16);
      ctx.fillRect(-r * 1.05, r * 0.06, r * 0.35, r * 0.16);
      // overcharge aura ring
      if (over) {
        ctx.strokeStyle = "rgba(255,209,102,0.7)"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(0, 0, r * 1.7, t * 4, t * 4 + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      // overheat warning flicker
      if (p.overheatT > 0 && Math.floor(t * 12) % 2 === 0) {
        FXr.glow(ctx, 0, 0, r * 2, "#ff5a3c", 0.5);
      }
      ctx.restore();

      // player hull bar
      const bw = p.radius * 2.4;
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(p.x - bw / 2, p.y - p.radius - 20, bw, 5);
      ctx.fillStyle = p.hull / p.maxHull > 0.35 ? pcol : "#ff5a3c";
      ctx.fillRect(p.x - bw / 2, p.y - p.radius - 20, bw * (p.hull / p.maxHull), 5);
    }

    // ---- bullets ----
    for (const b of s.bullets) {
      const col = b.friendly ? C.boltPlayer : C.boltEnemy;
      const a = Math.atan2(b.vy, b.vx);
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(a);
      FXr.glow(ctx, 0, 0, b.r * 2.4, col, 0.7);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, b.r * 2.2, b.r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(b.r * 0.4, 0, b.r * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // ---- particles ----
    for (const pt of s.particles) {
      const a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = a;
      FXr.glow(ctx, pt.x, pt.y, pt.r || 4, pt.color, 0.8);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, (pt.r || 4) * a, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // ---- screen-space: wave banner + vignette + scanlines ----
    if (s.status === "playing" && s.waveDelay > 0 && s.enemies.length === 0) {
      const wt = Math.min(1, s.waveDelay);
      ctx.globalAlpha = Math.min(1, wt);
      FXr.text(ctx, `WAVE ${Math.min(s.wave + 1, D.waves.length)} / ${D.waves.length}`, view.w / 2, view.h * 0.3, 34, "#9fe8ff", { bold: true, align: "center", stroke: true, strokeColor: "rgba(4,10,20,0.9)" });
      ctx.globalAlpha = 1;
    }
    FXr.vignette(ctx, view.w, view.h, 0.45);
    // subtle scanlines
    ctx.fillStyle = "rgba(0,0,0,0.05)";
    for (let y = 0; y < view.h; y += 4) ctx.fillRect(0, y, view.w, 1);
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);
