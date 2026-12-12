/* render.js — Canvas renderer for the hover-tanks sim. DOM-guarded. */
(function (root) {
  "use strict";

  function render(ctx, s, view, t) {
    const D = root.GF_DATA;
    const C = D.colors;
    // camera follows player
    const camX = Math.max(0, Math.min(D.arena.w - view.w, s.player.x - view.w / 2));
    const camY = Math.max(0, Math.min(D.arena.h - view.h, s.player.y - view.h / 2));

    ctx.fillStyle = C.floor;
    ctx.fillRect(0, 0, view.w, view.h);

    ctx.save();
    ctx.translate(-camX, -camY);

    // grid
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    const gs = 100;
    ctx.beginPath();
    for (let x = Math.floor(camX / gs) * gs; x < camX + view.w + gs; x += gs) { ctx.moveTo(x, camY); ctx.lineTo(x, camY + view.h); }
    for (let y = Math.floor(camY / gs) * gs; y < camY + view.h + gs; y += gs) { ctx.moveTo(camX, y); ctx.lineTo(camX + view.w, y); }
    ctx.stroke();

    // arena walls
    ctx.strokeStyle = C.wall; ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, D.arena.w, D.arena.h);

    const shadow = (x, y, r, a) => {
      ctx.fillStyle = `rgba(0,0,0,${a})`;
      ctx.beginPath(); ctx.ellipse(x + 6, y + 10, r * 1.1, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    };
    const glowCircle = (x, y, r, color, blur) => {
      ctx.save();
      ctx.shadowColor = color; ctx.shadowBlur = blur || 14;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    // pickups
    for (const pk of s.pickups) {
      const blink = pk.t < 2 ? (Math.sin(t * 10) > 0 ? 1 : 0.3) : 1;
      ctx.globalAlpha = blink;
      glowCircle(pk.x, pk.y, 10, pk.kind === "repair" ? C.pickupRepair : C.pickupOver, 12);
      ctx.globalAlpha = 1;
    }

    // enemies
    for (const e of s.enemies) {
      shadow(e.x, e.y, e.radius, 0.4);
      const col = C[e.type];
      ctx.save();
      ctx.translate(e.x, e.y); ctx.rotate(e.aim);
      ctx.fillStyle = col;
      ctx.shadowColor = col; ctx.shadowBlur = 10;
      if (e.type === "bulwark") {
        ctx.beginPath();
        ctx.moveTo(e.radius, 0); ctx.lineTo(-e.radius * 0.7, e.radius * 0.8);
        ctx.lineTo(-e.radius * 0.4, 0); ctx.lineTo(-e.radius * 0.7, -e.radius * 0.8);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(e.radius, 0); ctx.lineTo(-e.radius * 0.6, e.radius * 0.7);
        ctx.lineTo(-e.radius * 0.3, 0); ctx.lineTo(-e.radius * 0.6, -e.radius * 0.7);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // hull bar
      ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(e.x - 16, e.y - e.radius - 12, 32, 4);
      ctx.fillStyle = col; ctx.fillRect(e.x - 16, e.y - e.radius - 12, 32 * (e.hull / e.maxHull), 4);
    }

    // player
    const p = s.player;
    shadow(p.x, p.y, p.radius, 0.45);
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.aim);
    ctx.fillStyle = C.player; ctx.shadowColor = C.player; ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(p.radius + 4, 0); ctx.lineTo(-p.radius * 0.7, p.radius * 0.75);
    ctx.lineTo(-p.radius * 0.4, 0); ctx.lineTo(-p.radius * 0.7, -p.radius * 0.75);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#0a1420";
    ctx.beginPath(); ctx.arc(4, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // player hull bar
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(p.x - 20, p.y - p.radius - 16, 40, 5);
    ctx.fillStyle = p.hull / p.maxHull > 0.35 ? C.player : "#ff5a3c";
    ctx.fillRect(p.x - 20, p.y - p.radius - 16, 40 * (p.hull / p.maxHull), 5);

    // bullets
    for (const b of s.bullets) {
      glowCircle(b.x, b.y, b.r, b.friendly ? C.boltPlayer : C.boltEnemy, 10);
    }

    // particles
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      glowCircle(pt.x, pt.y, 3, pt.color, 6);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);
