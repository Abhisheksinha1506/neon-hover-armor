(function (root) {
  "use strict";

  const DATA = {
    arena: { w: 2000, h: 2000 },
    player: {
      x: 1000, y: 1000, hull: 120, maxHull: 120, radius: 18,
      speed: 240, boostMult: 1.7, turnSpeed: 8,
      fireRate: 8, boltSpeed: 700, boltDmg: 14, boltLife: 1.4,
      heatMax: 100, heatPerShot: 9, heatCool: 34, boostHeat: 22,
      aimRange: 900
    },
    enemies: {
      drone:   { hull: 30,  speed: 150, radius: 14, score: 100, fireRate: 0.7, boltSpeed: 420, boltDmg: 8,  range: 420, keepDist: 200 },
      stinger: { hull: 45,  speed: 200, radius: 14, score: 150, fireRate: 1.4, burst: 3, burstGap: 0.12, boltSpeed: 520, boltDmg: 6,  range: 380, keepDist: 230 },
      bulwark: { hull: 95,  speed: 85,  radius: 24, score: 300, fireRate: 0.45, boltSpeed: 380, boltDmg: 22, range: 520, keepDist: 300 }
    },
    waves: [
      ["drone", "drone", "drone", "drone"],
      ["drone", "drone", "drone", "drone", "stinger", "stinger", "stinger"],
      ["stinger", "stinger", "stinger", "bulwark", "bulwark", "drone", "drone"]
    ],
    pickup: { repairChance: 0.28, repairAmt: 30, overchargeChance: 0.10, overchargeTime: 8, overchargeMult: 1.5 },
    colors: {
      player: "#57c7ff", playerHull: "#1d5a7a",
      drone: "#c65f4a", stinger: "#e0a458", bulwark: "#9a6fd0",
      boltPlayer: "#9fe8ff", boltEnemy: "#ff9a7a",
      pickupRepair: "#6fcf97", pickupOver: "#ffd166",
      floor: "#0a1420", grid: "#12233a", wall: "#1d3350"
    }
  };

  root.GF_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);
