/* =========================================================================
   9TH PLAYER — core constants & helpers (shared by player + board)
   Classic script, no dependencies. Exposes window.NP.core
   ========================================================================= */
(function (global) {
  'use strict';
  var NP = global.NP = global.NP || {};

  var TAU = Math.PI * 2;

  /* ---- booth tuning ------------------------------------------------ */
  var GHOSTS = [
    { n: '01', name: 'STRATUS', target: 15000 },
    { n: '02', name: 'CIRRUS',  target: 38000 },
    { n: '03', name: 'ALTO',    target: 68000 },
    { n: '04', name: 'NIMBUS',  target: 105000 },
    { n: '05', name: 'CUMULUS', target: 150000 },
    { n: '06', name: 'ANVIL',   target: 205000 },
    { n: '07', name: 'AURORA',  target: 270000 },
    { n: '08', name: 'STRATOS', target: 350000 },
    { n: '09', name: 'NINTH',   target: 450000 }
  ];

  /* 3 waves × 12 s + 1.5 s ready + 3 s result ≈ 40 s booth loop.
     `interval` is the spawn cadence per wave (1.2 → 0.9 → 0.65 s). */
  var WAVES = [
    { label: 'FIRST LIGHT', dur: 12000, interval: 1200, life: 2300, burst: 0.25, storm: 0.00, crit: 0.09, drift: 14 },
    { label: 'CLOUD BREAK', dur: 12000, interval: 900,  life: 1950, burst: 0.38, storm: 0.14, crit: 0.13, drift: 26 },
    { label: 'FINAL SURGE', dur: 12000, interval: 650,  life: 1650, burst: 0.58, storm: 0.20, crit: 0.16, drift: 40 }
  ];

  var READY_MS   = 1500;
  var RESULT_MIN = 3000;
  var IDLE_MS    = 20000;
  var CRIT_MULT  = 3;
  var COMBO_STEP = 4;      // hits per multiplier step
  var COMBO_CAP  = 9;      // "×9" — the ninth player
  var FLAWLESS   = 250;

  var CALL_A = ['SKY', 'CLD', 'ION', 'ARC', 'NOVA', 'ZEN', 'KITE', 'HAZE', 'VOLT', 'CIRR'];
  var CALL_B = ['09', '13', '27', '41', '58', '63', '77', '88', '95', '02'];

  /* ---- math / format ---------------------------------------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randi(a, b) { return Math.floor(rand(a, b + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function ghostsFor(team) {
    var c = 0;
    for (var i = 0; i < GHOSTS.length; i++) if (team >= GHOSTS[i].target) c = i + 1;
    return c;
  }

  function ghostProgress(team) {
    var done = ghostsFor(team);
    var last = GHOSTS[GHOSTS.length - 1];
    if (done >= GHOSTS.length) {
      return { done: done, idx: GHOSTS.length - 1, base: last.target, next: last.target,
               pct: 1, overflow: team - last.target, label: 'NINTH ASCENDED' };
    }
    var base = done > 0 ? GHOSTS[done - 1].target : 0;
    var next = GHOSTS[done].target;
    return { done: done, idx: done, base: base, next: next,
             pct: clamp((team - base) / (next - base), 0, 1), overflow: 0,
             label: 'GHOST ' + GHOSTS[done].n + ' · ' + GHOSTS[done].name };
  }

  function multFor(combo) { return Math.min(COMBO_CAP, 1 + Math.floor(combo / COMBO_STEP)); }
  function comboFrac(combo) { return multFor(combo) >= COMBO_CAP ? 1 : (combo % COMBO_STEP) / COMBO_STEP; }

  function autoCallsign() { return pick(CALL_A) + '-' + pick(CALL_B); }

  var reduced = false;
  try { reduced = global.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  function $(id) { return document.getElementById(id); }

  NP.core = {
    TAU: TAU, GHOSTS: GHOSTS, WAVES: WAVES,
    READY_MS: READY_MS, RESULT_MIN: RESULT_MIN, IDLE_MS: IDLE_MS,
    CRIT_MULT: CRIT_MULT, COMBO_STEP: COMBO_STEP, COMBO_CAP: COMBO_CAP, FLAWLESS: FLAWLESS,
    CHANNEL: 'ninth-player-sync',
    STORE_KEY: 'ninth-player-v1',
    MUTE_KEY: 'ninth-player-muted',
    clamp: clamp, lerp: lerp, rand: rand, randi: randi, pick: pick, fmt: fmt, pad2: pad2,
    ghostsFor: ghostsFor, ghostProgress: ghostProgress,
    multFor: multFor, comboFrac: comboFrac, autoCallsign: autoCallsign,
    reduced: reduced, $: $
  };
})(window);
