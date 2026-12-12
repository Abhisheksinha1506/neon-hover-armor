/* game.js — input, loop, screens, HUD, audio for "Neon Hover Armor". */
(function (root) {
  "use strict";

  const D = root.GF_DATA;
  const SIM = root.GF_SIM;
  const REN = root.GF_RENDER;

  const $ = (id) => (typeof document !== "undefined" ? document.getElementById(id) : null);
  const hasDOM = () => typeof document !== "undefined" && !!$("hud");

  const keys = {};
  const mouse = { x: 0, y: 0, down: false };
  let s = null, screen = "title", muted = false, best = 0;
  try { best = parseInt((typeof localStorage !== "undefined" ? localStorage.getItem("gf3d-best") : "") || "0", 10) || 0; } catch (e) {}

  /* audio */
  let AC = null;
  function ac() { if (muted || typeof root.AudioContext === "undefined") return null; if (!AC) AC = new root.AudioContext(); return AC; }
  function tone(f, dur, type, vol, when) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "square"; o.frequency.value = f;
    g.gain.setValueAtTime(vol || 0.04, c.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (when || 0) + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + (when || 0)); o.stop(c.currentTime + (when || 0) + dur + 0.02);
  }
  const sfx = {
    shoot() { tone(920, 0.05, "square", 0.025); },
    hit()   { tone(300, 0.06, "sawtooth", 0.03); },
    boom()  { tone(120, 0.25, "sawtooth", 0.06); tone(70, 0.3, "triangle", 0.05, 0.05); },
    pickup(){ tone(700, 0.08, "triangle", 0.05); tone(1050, 0.1, "triangle", 0.05, 0.08); },
    win()   { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, "triangle", 0.06, i * 0.13)); },
    lose()  { [392, 311, 262, 196].forEach((f, i) => tone(f, 0.25, "sawtooth", 0.05, i * 0.18)); },
    click() { tone(600, 0.05, "square", 0.03); }
  };

  /* screen helpers */
  function setScreen(name) {
    screen = name;
    if (!hasDOM()) return;
    ["title", "briefing", "play", "pause", "end"].forEach(n => {
      const el = $("screen-" + n); if (el) el.style.display = n === name ? "block" : "none";
    });
    if (name === "end") {
      const win = s && s.status === "won";
      $("endTitle").textContent = win ? "VICTORY" : "DEFEAT";
      $("endText").textContent = win
        ? `All ${D.waves.length} waves cleared. The proving ground is yours, pilot.`
        : "Your hull gave out. The hover craft keep the sky.";
      $("endStats").textContent = `Score ${s ? s.score : 0} · Wave ${s ? s.wave : 0}/${D.waves.length} · Best ${best}`;
      if (win) sfx.win(); else sfx.lose();
      if (s && s.score > best) { best = s.score; try { localStorage.setItem("gf3d-best", String(best)); } catch (e) {} }
    }
    if (name === "briefing") { const b = $("btnBegin"); if (b) b.textContent = "LAUNCH"; }
  }

  function newGame() { s = SIM.createGame(); setScreen("briefing"); sfx.click(); }
  function launch() { setScreen("play"); sfx.click(); }
  function pause() { if (screen === "play") { setScreen("pause"); sfx.click(); } }
  function resume() { if (screen === "pause") { setScreen("play"); sfx.click(); } }
  function toTitle() { setScreen("title"); sfx.click(); }

  /* input */
  function inputState() {
    return {
      up: keys["arrowup"] || keys["w"], down: keys["arrowdown"] || keys["s"],
      left: keys["arrowleft"] || keys["a"], right: keys["arrowright"] || keys["d"],
      aimX: mouse.x, aimY: mouse.y,
      fire: mouse.down || keys[" "],
      boost: keys["shift"]
    };
  }

  /* main loop */
  let last = 0, acc = 0;
  function frame(now) {
    if (!last) last = now;
    let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (screen === "play" && s) {
      const sub = 1 / 120;
      acc += dt;
      while (acc >= sub) { SIM.step(s, inputState(), sub); acc -= sub; }
      if (s.status !== "playing") setScreen("end");
      renderHUD();
      maybeSfx();
    }
    if (hasDOM() && $("scene")) drawScene();
    requestAnimationFrame(frame);
  }

  /* simple sfx triggers: enemy count drop = boom, pickup gain = pickup, shots throttled */
  let lastEnemies = -1, lastPickups = -1, lastShots = 0;
  function maybeSfx() {
    if (!s) return;
    if (lastEnemies >= 0 && s.enemies.length < lastEnemies) sfx.boom();
    if (lastPickups >= 0 && s.pickups.length < lastPickups) sfx.pickup();
    if (s.bullets.length > lastShots + 2) sfx.shoot();
    lastEnemies = s.enemies.length; lastPickups = s.pickups.length; lastShots = s.bullets.length;
    if (s.status === "lost") sfx.lose();
  }

  function renderHUD() {
    const hull = $("hullBar"); if (hull) hull.style.width = (100 * s.player.hull / s.player.maxHull) + "%";
    const heat = $("heatBar"); if (heat) { heat.style.width = s.player.heat + "%"; heat.className = "bar-fill heat" + (s.player.overheatT > 0 ? " hot" : ""); }
    const wv = $("waveText"); if (wv) wv.textContent = `WAVE ${Math.min(s.wave, D.waves.length)}/${D.waves.length}`;
    const sc = $("scoreText"); if (sc) sc.textContent = "SCORE " + s.score;
    const hullT = $("hullText"); if (hullT) hullT.textContent = Math.ceil(s.player.hull) + " HP";
    const ov = $("overText"); if (ov) ov.textContent = s.player.overchargeT > 0 ? "OVERCHARGE " + s.player.overchargeT.toFixed(1) + "s" : "";
    const cv = $("crosshair"); if (cv) { cv.style.left = mouse.x + "px"; cv.style.top = mouse.y + "px"; }
  }

  function drawScene() {
    const cv = $("scene"); if (!cv || !s) return;
    const ctx = cv.getContext("2d");
    const view = { w: cv.clientWidth || 960, h: cv.clientHeight || 540 };
    if (cv.width !== view.w * devicePixelRatio) { cv.width = view.w * devicePixelRatio; cv.height = view.h * devicePixelRatio; }
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    REN.render(ctx, s, view, performance.now() / 1000);
  }

  /* init */
  function init() {
    if (!hasDOM()) return;
    const cv = $("scene");
    cv.addEventListener("mousemove", (e) => {
      const r = cv.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    cv.addEventListener("mousedown", () => { mouse.down = true; });
    window.addEventListener("mouseup", () => { mouse.down = false; });
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      keys[k] = true; keys[e.key.toLowerCase()] = true;
      if (k === " ") e.preventDefault();
      if (k === "escape" || k === "p") { if (screen === "play") pause(); else if (screen === "pause") resume(); }
      if (k === "m") { muted = !muted; const b = $("muteBtn"); if (b) b.textContent = muted ? "MUTED" : "SOUND"; }
    });
    window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

    $("btnNew").onclick = newGame;
    $("btnBegin").onclick = launch;
    $("btnPause").onclick = pause;
    $("btnResume").onclick = resume;
    $("btnQuitTitle").onclick = toTitle;
    $("btnAgain").onclick = () => { newGame(); };
    $("btnTitle2").onclick = toTitle;
    $("muteBtn").onclick = () => { muted = !muted; const b = $("muteBtn"); b.textContent = muted ? "MUTED" : "SOUND"; };
    const bestEl = $("bestText"); if (bestEl) bestEl.textContent = best > 0 ? "BEST " + best : "";

    setScreen("title");
    requestAnimationFrame(frame);
  }

  const GF = { newGame, launch, pause, resume, toTitle, setScreen, inputState, sfx, get s() { return s; }, set s(v) { s = v; }, screen: () => screen };
  root.GF = GF;
  if (typeof module !== "undefined" && module.exports) module.exports = GF;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : globalThis);
