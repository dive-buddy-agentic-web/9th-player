/* =========================================================================
   9TH PLAYER — player screen
   Attract → Ready → 3 waves (36 s) → Result → auto reset.
   Canvas 2D rendering, fixed-step friendly, HiDPI aware.
   ========================================================================= */
(function (global) {
  'use strict';

  var NP = global.NP, C = NP.core, Store = NP.store, Sfx = NP.audio;
  var $ = C.$, TAU = C.TAU;
  var clamp = C.clamp, lerp = C.lerp, rand = C.rand, fmt = C.fmt;

  if (new URLSearchParams(location.search).get('mode') === 'board') {
    location.replace('board.html');
    return;
  }

  /* ================= canvases ================= */
  var cvBg = $('bg'), bgx = cvBg.getContext('2d', { alpha: false });
  var cvFd = $('field'), fx = cvFd.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var skyCache = null, puffs = [], glowCyan = null, glowGold = null, glowDark = null;
  var clouds = [];
  var area = { x0: 0, y0: 0, x1: 0, y1: 0 };
  var attRect = { x0: 0, y0: 0, x1: 0, y1: 0 };
  var titleRect = null;
  var SPR = {};
  var QUAL = { clouds: 18, lite: false };

  function resize() {
    W = Math.max(300, window.innerWidth);
    H = Math.max(300, window.innerHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);

    [[cvBg, bgx], [cvFd, fx]].forEach(function (p) {
      p[0].width = Math.round(W * DPR);
      p[0].height = Math.round(H * DPR);
      p[1].setTransform(DPR, 0, 0, DPR, 0, 0);
    });

    /* playable area = between the HUD bars */
    var top = document.querySelector('#hud .hud-top');
    var bot = document.querySelector('#hud .hud-bot');
    var topR = top ? top.getBoundingClientRect() : { bottom: H * 0.16 };
    var botR = bot ? bot.getBoundingClientRect() : { top: H * 0.84 };
    area.x0 = Math.max(W * 0.05, 24);
    area.x1 = W - Math.max(W * 0.05, 24);
    area.y0 = Math.max(topR.bottom + 14, H * 0.13);
    area.y1 = Math.min(botR.top - 14, H * 0.87);

    /* keep demo clouds away from the attract copy */
    measureUI();
    buildSky();
    buildClouds();
  }

  /* the attract copy box and the title rect drive demo-cloud placement and the
     crest position; re-measure whenever layout or webfonts could have moved */
  function measureUI() {
    var sel = ['.eyebrow', '.title-wrap', '.tagline', '.join', '.hint'];
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
    for (var i = 0; i < sel.length; i++) {
      var el = document.querySelector(sel[i]);
      if (!el) continue;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      any = true;
      if (r.left < x0) x0 = r.left;
      if (r.top < y0) y0 = r.top;
      if (r.right > x1) x1 = r.right;
      if (r.bottom > y1) y1 = r.bottom;
    }
    if (any) attRect = { x0: x0 - 54, y0: y0 - 26, x1: x1 + 54, y1: y1 + 26 };
    else attRect = { x0: W * 0.3, y0: H * 0.3, x1: W * 0.7, y1: H * 0.6 };

    var tw = document.querySelector('.title-wrap');
    if (tw) {
      var b = tw.getBoundingClientRect();
      titleRect = { cx: (b.left + b.right) / 2, cy: (b.top + b.bottom) / 2, w: b.width };
    } else {
      titleRect = null;
    }
  }

  function targetR() {
    var base = Math.min(W, H) * 0.072;
    if (W < 520) base = Math.min(W, H) * 0.095;   /* phones need bigger targets */
    var r = clamp(base, 34, 96);
    return r;
  }

  /* ================= background ================= */
  function buildSky() {
    skyCache = document.createElement('canvas');
    skyCache.width = Math.round(W);
    skyCache.height = Math.round(H);
    var g = skyCache.getContext('2d');

    var lg = g.createLinearGradient(0, 0, W * 0.3, H);
    lg.addColorStop(0.00, '#050B16');
    lg.addColorStop(0.30, '#0B132B');
    lg.addColorStop(0.62, '#0F2C4C');
    lg.addColorStop(0.84, '#0A1B33');
    lg.addColorStop(1.00, '#050C18');
    g.fillStyle = lg; g.fillRect(0, 0, W, H);

    /* cobalt horizon band */
    var hz = g.createLinearGradient(0, H * 0.55, 0, H);
    hz.addColorStop(0, 'rgba(0,174,239,0)');
    hz.addColorStop(0.55, 'rgba(0,174,239,0.10)');
    hz.addColorStop(1, 'rgba(56,189,248,0.03)');
    g.fillStyle = hz; g.fillRect(0, H * 0.55, W, H * 0.45);

    var lobes = [
      [W * 0.20, H * 0.26, W * 0.60, 'rgba(0,174,239,0.17)'],
      [W * 0.84, H * 0.16, W * 0.48, 'rgba(56,189,248,0.13)'],
      [W * 0.52, H * 1.02, W * 0.85, 'rgba(20,92,152,0.20)']
    ];
    for (var i = 0; i < lobes.length; i++) {
      var L = lobes[i];
      var rg = g.createRadialGradient(L[0], L[1], 0, L[0], L[1], L[2]);
      rg.addColorStop(0, L[3]);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, W, H);
    }

    g.strokeStyle = 'rgba(139,240,255,0.04)';
    g.lineWidth = 1;
    var step = Math.max(60, H / 13);
    for (var y = step; y < H; y += step) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    }

    var vg = g.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.22,
                                    W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.58)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
  }

  function makePuff(size, alpha) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var blobs = [[0.50, 0.55, 0.27], [0.31, 0.60, 0.20], [0.69, 0.58, 0.21],
                 [0.43, 0.41, 0.18], [0.61, 0.43, 0.17], [0.50, 0.66, 0.16]];
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i], cx = b[0] * size, cy = b[1] * size, r = b[2] * size;
      var rg = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, 'rgba(226,244,255,' + (alpha * 0.85) + ')');
      rg.addColorStop(0.5, 'rgba(190,226,246,' + (alpha * 0.32) + ')');
      rg.addColorStop(1, 'rgba(160,200,235,0)');
      g.fillStyle = rg;
      g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
    }
    return c;
  }

  function makeGlow(rgb) {
    var s = 256;
    var c = document.createElement('canvas');
    c.width = c.height = s;
    var g = c.getContext('2d');
    var rg = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    rg.addColorStop(0, 'rgba(' + rgb + ',0.5)');
    rg.addColorStop(0.38, 'rgba(' + rgb + ',0.19)');
    rg.addColorStop(0.72, 'rgba(' + rgb + ',0.05)');
    rg.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = rg; g.fillRect(0, 0, s, s);
    return c;
  }

  function buildClouds() {
    puffs = [makePuff(320, 0.5), makePuff(230, 0.44), makePuff(170, 0.4)];
    if (!glowCyan) glowCyan = makeGlow('56,189,248');
    if (!glowGold) glowGold = makeGlow('255,208,122');
    if (!glowDark) glowDark = makeGlow('130,155,200');

    clouds = [];
    var scale = Math.min(W, H) / 900;
    var count = Math.round(QUAL.clouds * (W * H > 2200000 ? 0.75 : 1));
    for (var i = 0; i < count; i++) {
      var layer = i % 3;
      clouds.push({
        x: rand(-0.15, 1.15) * W,
        y: rand(-0.05, 1.05) * H,
        s: [1.7, 1.15, 0.78][layer] * rand(0.8, 1.4) * scale,
        sp: [3.5, 7, 12][layer] * rand(0.7, 1.3),
        a: [0.34, 0.42, 0.5][layer],
        depth: [0.25, 0.55, 0.9][layer],
        ph: rand(0, TAU),
        img: puffs[layer]
      });
    }
  }

  /* ================= target sprites ================= */
  function addCloudPath(g, cx, cy, R, kind) {
    g.beginPath();
    if (kind === 'storm') {
      g.moveTo(cx + R * 0.60, cy); g.arc(cx, cy, R * 0.60, 0, TAU);
      for (var i = 0; i < 8; i++) {
        var a = -Math.PI / 2 + i * TAU / 8;
        var x = cx + Math.cos(a) * R * 0.58, y = cy + Math.sin(a) * R * 0.58;
        g.moveTo(x + R * 0.27, y); g.arc(x, y, R * 0.27, 0, TAU);
      }
      g.moveTo(cx - R * 0.24, cy + R * 0.40);
      g.lineTo(cx + R * 0.24, cy + R * 0.40);
      g.lineTo(cx + R * 0.03, cy + R * 1.06);
      g.closePath();
    } else {
      g.moveTo(cx + R * 0.58, cy); g.arc(cx, cy, R * 0.58, 0, TAU);
      for (var j = 0; j < 9; j++) {
        var ang = -Math.PI / 2 + j * TAU / 9;
        var lx = cx + Math.cos(ang) * R * 0.60, ly = cy + Math.sin(ang) * R * 0.60;
        g.moveTo(lx + R * 0.30, ly); g.arc(lx, ly, R * 0.30, 0, TAU);
      }
    }
  }

  function makeSprite(kind) {
    var S = 300, R = 104, c0 = S / 2;
    var mask = document.createElement('canvas');
    mask.width = mask.height = S;
    var mg = mask.getContext('2d');
    mg.fillStyle = '#fff';
    addCloudPath(mg, c0, c0, R, kind);
    mg.fill();

    function tint(fill) {
      var t = document.createElement('canvas');
      t.width = t.height = S;
      var tg = t.getContext('2d');
      tg.drawImage(mask, 0, 0);
      tg.globalCompositeOperation = 'source-in';
      fill(tg);
      return t;
    }

    var body = tint(function (g) {
      var lg = g.createLinearGradient(0, S * 0.16, 0, S * 0.9);
      if (kind === 'crit') {
        lg.addColorStop(0, '#FFFFFF'); lg.addColorStop(0.40, '#BFF4FF');
        lg.addColorStop(0.74, '#54D4F8'); lg.addColorStop(1, '#1AA7DC');
      } else if (kind === 'storm') {
        lg.addColorStop(0, '#4C5B80'); lg.addColorStop(0.42, '#2B3550'); lg.addColorStop(1, '#151D31');
      } else {
        lg.addColorStop(0, '#F4FCFF'); lg.addColorStop(0.38, '#9DE7FC');
        lg.addColorStop(0.72, '#41C0F0'); lg.addColorStop(1, '#0C7FB8');
      }
      g.fillStyle = lg; g.fillRect(0, 0, S, S);
    });

    var rim = tint(function (g) {
      g.fillStyle = kind === 'storm' ? 'rgba(150,170,205,0.9)'
                  : (kind === 'crit' ? 'rgba(255,255,255,1)' : 'rgba(216,246,255,0.95)');
      g.fillRect(0, 0, S, S);
    });

    var out = document.createElement('canvas');
    out.width = out.height = S;
    var g = out.getContext('2d');

    g.save();
    g.translate(c0, c0); g.scale(1.05, 1.05); g.translate(-c0, -c0);
    g.globalAlpha = kind === 'storm' ? 0.5 : 0.7;
    g.drawImage(rim, 0, 0);
    g.restore();
    g.globalAlpha = 1;
    g.drawImage(body, 0, 0);

    g.globalCompositeOperation = 'source-atop';
    var hl = g.createRadialGradient(c0 - R * 0.34, c0 - R * 0.48, 0, c0 - R * 0.34, c0 - R * 0.48, R * 1.2);
    hl.addColorStop(0, 'rgba(255,255,255,0.55)');
    hl.addColorStop(0.45, 'rgba(255,255,255,0.10)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl; g.fillRect(0, 0, S, S);

    var sh = g.createLinearGradient(0, S * 0.48, 0, S * 0.96);
    sh.addColorStop(0, 'rgba(3,12,26,0)');
    sh.addColorStop(1, kind === 'storm' ? 'rgba(0,0,0,0.36)' : 'rgba(4,22,42,0.30)');
    g.fillStyle = sh; g.fillRect(0, 0, S, S);

    if (kind === 'crit') {
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.lineWidth = 3.2; g.lineCap = 'round';
      for (var i = 0; i < 9; i++) {
        var a = -Math.PI / 2 + i * TAU / 9;
        g.beginPath();
        g.moveTo(c0 + Math.cos(a) * R * 0.90, c0 + Math.sin(a) * R * 0.90);
        g.lineTo(c0 + Math.cos(a) * R * 1.14, c0 + Math.sin(a) * R * 1.14);
        g.stroke();
      }
    }
    if (kind === 'storm') {
      g.strokeStyle = 'rgba(190,210,240,0.20)';
      g.lineWidth = 6; g.lineCap = 'round';
      for (var k = 0; k < 2; k++) {
        g.beginPath();
        g.moveTo(c0 - R * 0.42, c0 - R * 0.10 + k * R * 0.28);
        g.quadraticCurveTo(c0, c0 - R * 0.26 + k * R * 0.28, c0 + R * 0.42, c0 - R * 0.06 + k * R * 0.28);
        g.stroke();
      }
    }

    g.globalCompositeOperation = 'source-atop';
    g.font = '800 ' + Math.round(S * 0.24) + 'px "Sora NP", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = kind === 'storm' ? 'rgba(220,235,255,0.16)' : 'rgba(5,32,54,0.16)';
    g.fillText('9', c0, c0 + S * 0.012);

    return out;
  }

  function buildSprites() {
    SPR.normal = makeSprite('normal');
    SPR.crit = makeSprite('crit');
    SPR.storm = makeSprite('storm');
  }

  /* ================= state ================= */
  var G = {
    mode: 'attract',
    t: 0,
    state: Store.load(),
    targets: [],
    parts: [],
    rings: [],
    floats: [],
    waveIdx: 0,
    waveT: 0,
    spawnAcc: 0,
    runElapsed: 0,
    run: null,
    lastResult: null,
    idle: 0,
    banner: null,
    celeT: 0,
    demoAcc: 0,
    tickAcc: 0,
    lastPointer: null,
    parallax: { x: 0, y: 0 },
    fps: 0,
    frames: 0,
    fpsT: 0
  };

  var els = {};
  function cacheEls() {
    ['attract', 'attStrip', 'ready', 'resultScreen', 'hud', 'hudScore', 'hudCombo', 'hudComboFill',
     'hudWaveNum', 'hudWaveName', 'hudTeam', 'hudTeamFill', 'hudGhost', 'runFill',
     'w1', 'w2', 'w3', 'rcScore', 'rcRank', 'rcSub', 'rcCombo', 'rcAcc', 'rcCrit', 'rcBonus',
     'rcContrib', 'rcBar', 'rcNote', 'rcNameWrap', 'rcTimer', 'btnName', 'btnMute', 'btnMute2',
     'btnFull', 'btnFull2', 'celebrate', 'celKicker', 'celMain', 'celSub', 'keypad', 'kpGrid',
     's0', 's1', 's2', 'kpDone', 'kpDel', 'debug', 'attTeam', 'attRuns', 'attGhost',
     'attGhostSub', 'attBest', 'attBestSub', 'attNote', 'attCorner'].forEach(function (id) { els[id] = $(id); });
  }

  function setMode(m) {
    G.mode = m;
    G.t = 0;
    document.body.setAttribute('data-mode', m);
    if (els.attract) els.attract.classList.toggle('on', m === 'attract');
    if (els.ready) els.ready.classList.toggle('on', m === 'ready');
    if (els.resultScreen) els.resultScreen.classList.toggle('on', m === 'result');
    if (els.hud) els.hud.classList.toggle('on', m === 'play');
    var att = (m === 'attract');
    if (els.attStrip) { els.attStrip.style.opacity = att ? '1' : '0'; els.attStrip.style.pointerEvents = 'none'; }
    if (els.attNote) els.attNote.style.opacity = att ? '1' : '0';
    if (els.attCorner) els.attCorner.style.opacity = att ? '1' : '0';
    if (att) { measureUI(); Sfx.music.setMood('attract'); } else Sfx.music.setMood('play');
  }

  /* ================= run lifecycle ================= */
  function startRun() {
    Sfx.init(); Sfx.resume();
    Sfx.music.start('play');

    G.targets.length = 0; G.parts.length = 0; G.rings.length = 0; G.floats.length = 0;
    G.state = Store.load();
    G.run = {
      id: 'r' + Date.now().toString(36) + C.randi(10, 99),
      seq: G.state.totalRuns + 1,
      score: 0, combo: 0, bestCombo: 0, hits: 0, crit: 0, miss: 0, storms: 0,
      bonus: 0, waveMiss: 0, waveHit: 0, perfectWaves: 0,
      teamBefore: G.state.team, startedAt: Date.now(), name: C.autoCallsign()
    };
    G.waveIdx = 0; G.waveT = 0; G.spawnAcc = 0; G.tickAcc = 0; G.runElapsed = 0;
    G.idle = 0; G.banner = null;
    els.resultScreen.classList.remove('deferred');

    setMode('ready');
    Sfx.start();
    paintHud(true);
    Store.post({ t: 'live', id: G.run.id, seq: G.run.seq, phase: 'start', name: G.run.name,
                 score: 0, combo: 1, wave: 0, waveT: 0, waveDur: C.WAVES[0].dur, acc: 100, ts: Date.now() });
  }

  function beginWaves() {
    setMode('play');
    G.waveIdx = 0; G.waveT = 0;
    G.spawnAcc = C.WAVES[0].interval;   /* first cloud lands immediately */
    announceWave(0);
  }

  function announceWave(i) {
    G.banner = { text: 'WAVE ' + (i + 1) + '   ' + C.WAVES[i].label, sub: ['STEADY', 'FASTER', 'MAX SPEED'][i], t0: performance.now(), dur: 1700 };
    Sfx.wave(i);
    paintHud(true);
  }

  function endRun() {
    if (G.mode !== 'play' || !G.run) return;
    var r = G.run;
    var acc = (r.hits + r.miss) > 0 ? r.hits / (r.hits + r.miss) : 0;
    var res = Store.commitRun(r, acc);
    var st = res.st;

    G.state = st;
    G.lastResult = {
      score: Math.round(r.score), combo: r.bestCombo, acc: acc, crit: r.crit, bonus: r.bonus,
      rank: res.rank, name: r.name, id: res.entry.id, seq: r.seq,
      teamAfter: st.team, ghostsBefore: res.ghostsBefore, ghostsAfter: st.ghosts,
      contrib: Math.round(r.score), storms: r.storms
    };

    /* let remaining clouds fade instead of vanishing */
    for (var i = 0; i < G.targets.length; i++) {
      var t = G.targets[i];
      t.life = Math.min(t.life, (performance.now() - t.born) + 260);
    }

    setMode('result');
    paintResult(G.lastResult);
    Sfx.result();
    Sfx.music.setMood('attract');

    if (st.ghosts > res.ghostsBefore) {
      /* the ghost moment plays first; the card arrives after it */
      els.resultScreen.classList.add('deferred');
      showCelebration(st.ghosts);
      setTimeout(function () { els.resultScreen.classList.remove('deferred'); }, 2050);
      Store.post({ t: 'celebrate', ghost: st.ghosts, ts: Date.now() });
    }
    Store.post({ t: 'live', id: r.id, seq: r.seq, phase: 'end', score: Math.round(r.score),
                 combo: r.bestCombo, wave: 3, waveT: 0, waveDur: C.WAVES[0].dur * 3,
                 acc: Math.round(acc * 100), name: r.name, ts: Date.now(), rank: res.rank });
    Store.post({ t: 'state', state: st });
  }

  function resetToAttract() {
    if ((G.mode === 'play' || G.mode === 'ready') && G.run) {
      if (G.mode === 'ready') setMode('play');
      endRun();
      return;
    }
    G.targets.length = 0; G.parts.length = 0; G.rings.length = 0; G.floats.length = 0;
    G.run = null; G.lastResult = null; G.banner = null;
    hideCelebration();
    els.resultScreen.classList.remove('deferred');
    G.idle = 0; G.demoAcc = 0;
    G.state = Store.load();
    setMode('attract');
    Sfx.music.setMood('attract');
    paintAttractStats();
    Store.post({ t: 'live', id: null, phase: 'idle', ts: Date.now() });
  }

  /* ================= spawning ================= */
  function pickPos(r) {
    var best = null, bestD = -1e9;
    for (var i = 0; i < 26; i++) {
      var x = rand(area.x0 + r, area.x1 - r);
      var y = rand(area.y0 + r, area.y1 - r);
      var d = 1e9;
      for (var j = 0; j < G.targets.length; j++) {
        var t = G.targets[j];
        var dd = Math.hypot(t.x - x, t.y - y) - (t.r + r);
        if (dd < d) d = dd;
      }
      if (d > bestD) { bestD = d; best = { x: x, y: y }; }
      if (d > 30) break;
    }
    return best;
  }

  function pickDemoPos(r) {
    var best = null, bestD = -1e9;
    for (var i = 0; i < 40; i++) {
      var x = rand(area.x0 + r, area.x1 - r);
      var y = rand(area.y0 + r, area.y1 - r);
      /* stay outside the attract copy box */
      var inside = (x > attRect.x0 - r && x < attRect.x1 + r && y > attRect.y0 - r && y < attRect.y1 + r);
      var d = inside ? -1 : 1;
      for (var j = 0; j < G.targets.length && d > 0; j++) {
        var t = G.targets[j];
        var dd = Math.hypot(t.x - x, t.y - y) - (t.r + r);
        if (dd < d) d = dd;
      }
      if (d > bestD) { bestD = d; best = { x: x, y: y }; }
      if (d > 30) break;
    }
    return best;
  }

  function spawnTarget(kind, life, drift, demo) {
    var r = targetR() * (kind === 'crit' ? 0.92 : 1) * (kind === 'storm' ? 0.98 : 1);
    var p = demo ? pickDemoPos(r) : pickPos(r);
    if (!p) return null;
    var t = {
      x: p.x, y: p.y, r: r, kind: kind,
      born: performance.now(), life: life,
      vx: rand(-drift, drift), vy: rand(-drift * 0.6, drift * 0.6),
      seed: rand(0, TAU), alpha: demo ? 0.62 : 1, auto: 0
    };
    if (demo) t.auto = performance.now() + rand(520, 1250);
    G.targets.push(t);
    return t;
  }

  function offerTarget() {
    var w = C.WAVES[G.waveIdx];
    var alive = G.targets.length;
    if (alive >= 6) return;
    var count = 1;
    if (Math.random() < w.burst && alive < 5) count = 2;
    for (var i = 0; i < count; i++) {
      var roll = Math.random();
      var kind = 'normal';
      if (roll < w.storm) kind = 'storm';
      else if (roll > 1 - w.crit) kind = 'crit';
      spawnTarget(kind, w.life * (kind === 'storm' ? 0.92 : 1) * rand(0.94, 1.06), w.drift, false);
    }
  }

  function demoOffer() {
    var roll = Math.random();
    var kind = roll < 0.22 ? 'crit' : 'normal';
    spawnTarget(kind, 3400, 10, true);
  }

  /* ================= scoring ================= */
  function hitTarget(t, x, y) {
    var r = G.run;
    if (!r) return;
    var idx = G.targets.indexOf(t);
    if (idx < 0) return;
    G.targets.splice(idx, 1);

    if (t.kind === 'storm') {
      r.combo = 0; r.storms += 1;
      Sfx.storm();
      addRing(x, y, t.r * 1.0, t.r * 2.2, '255,180,140', 420);
      addFloat(x, y, 'STORM', 'rgba(255,190,150,0.95)', 0.95);
      burst(x, y, 8, '255,190,150', 120);
      paintHud();
      return;
    }

    r.combo += 1;
    r.bestCombo = Math.max(r.bestCombo, r.combo);
    r.hits += 1; r.waveHit += 1;
    if (t.kind === 'crit') r.crit += 1;

    var mult = C.multFor(r.combo);
    var pts = 10 * mult * (t.kind === 'crit' ? C.CRIT_MULT : 1);
    r.score += pts;

    Sfx.hit(mult, t.kind === 'crit');
    addRing(x, y, t.r * 0.45, t.r * 2.6, t.kind === 'crit' ? '255,255,255' : '139,240,255', 560);
    if (t.kind === 'crit') addRing(x, y, 4, t.r * 3.6, '255,214,150', 780);
    addFloat(x, y, (t.kind === 'crit' ? '+' + pts + '  CRIT' : '+' + pts),
             t.kind === 'crit' ? '#FFE0A8' : '#EAF7FF', t.kind === 'crit' ? 1.22 : 1);
    burst(x, y, t.kind === 'crit' ? 16 : 10,
          t.kind === 'crit' ? '255,224,168' : '139,240,255',
          t.kind === 'crit' ? 190 : 145);
    paintHud(true);
  }

  function expireTarget(t) {
    var idx = G.targets.indexOf(t);
    if (idx >= 0) G.targets.splice(idx, 1);
    var r = G.run;
    if (!r) return;
    if (t.kind === 'storm') return;   /* letting a storm pass is correct play */
    r.miss += 1; r.waveMiss += 1; r.combo = 0;
    addRing(t.x, t.y, t.r * 0.9, t.r * 1.5, '150,170,200', 360);
    Sfx.miss();
    paintHud();
  }

  /* ================= effects ================= */
  function addRing(x, y, r0, r1, rgb, dur) {
    G.rings.push({ x: x, y: y, r0: r0, r1: r1, rgb: rgb, t0: performance.now(), dur: dur });
    if (G.rings.length > 44) G.rings.shift();
  }
  function burst(x, y, n, rgb, spd) {
    if (C.reduced) n = Math.ceil(n / 2);
    for (var i = 0; i < n; i++) {
      var a = rand(0, TAU), s = rand(spd * 0.3, spd);
      G.parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 18,
                     r: rand(1.3, 3.4), rgb: rgb, t0: performance.now(), dur: rand(500, 1050) });
    }
    if (G.parts.length > 240) G.parts.splice(0, G.parts.length - 240);
  }
  function addFloat(x, y, text, color, scale) {
    G.floats.push({ x: x, y: y, text: text, color: color, t0: performance.now(), dur: 900, scale: scale || 1 });
    if (G.floats.length > 28) G.floats.shift();
  }

  /* ================= drawing ================= */
  function drawBackground(t, dt) {
    bgx.drawImage(skyCache, 0, 0, W, H);
    var slow = C.reduced ? 0.35 : 1;
    var px = G.parallax.x, py = G.parallax.y;

    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i];
      c.x += c.sp * (dt / 1000) * slow;
      if (c.x - 460 > W) c.x = -460;
      var x = c.x + Math.sin(t / 11500 + c.ph) * 20 * slow + px * c.depth * 26;
      var y = c.y + Math.cos(t / 15000 + c.ph) * 11 * slow + py * c.depth * 14;
      var wpx = 430 * c.s;
      bgx.globalAlpha = c.a * 0.45;
      bgx.drawImage(c.img, x - wpx / 2, y - wpx * 0.31, wpx, wpx * 0.62);
    }
    bgx.globalAlpha = 1;
  }

  function drawCrest(cx, cy, R, t, ghosts) {
    var rot = C.reduced ? 0 : t * 0.000035;
    fx.save();
    fx.translate(cx, cy);
    fx.globalAlpha = 0.4;
    fx.drawImage(glowCyan, -R * 1.5, -R * 1.5, R * 3.0, R * 3.0);
    fx.globalAlpha = 1;
    fx.rotate(rot);

    fx.beginPath(); fx.arc(0, 0, R, 0, TAU);
    fx.strokeStyle = 'rgba(139,240,255,0.16)'; fx.lineWidth = 1.4; fx.stroke();
    fx.beginPath(); fx.arc(0, 0, R * 0.70, 0, TAU);
    fx.strokeStyle = 'rgba(139,240,255,0.08)'; fx.lineWidth = 1; fx.stroke();

    for (var i = 0; i < 9; i++) {
      var a = -Math.PI / 2 + i * TAU / 9;
      var x = Math.cos(a) * R, y = Math.sin(a) * R;
      var lit = i < ghosts;
      if (lit) {
        fx.beginPath(); fx.arc(x, y, R * 0.075, 0, TAU);
        fx.fillStyle = 'rgba(255,210,122,0.14)'; fx.fill();
      }
      fx.beginPath(); fx.arc(x, y, lit ? Math.max(5, R * 0.028) : Math.max(3.4, R * 0.016), 0, TAU);
      fx.fillStyle = lit ? '#FFD27A' : 'rgba(139,240,255,0.34)';
      fx.fill();
      fx.beginPath();
      fx.moveTo(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86);
      fx.lineTo(Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94);
      fx.strokeStyle = 'rgba(139,240,255,0.16)'; fx.lineWidth = 1; fx.stroke();
    }
    fx.restore();
  }

  function drawTarget(t, tNow) {
    var age = tNow - t.born;
    var k = clamp(age / 160, 0, 1);
    var ease = 1 - Math.pow(1 - k, 3);
    var remain = clamp(1 - age / t.life, 0, 1);
    var pulse = 1 + 0.016 * Math.sin(tNow / 300 + t.seed);
    var r = t.r * (0.84 + 0.16 * ease) * pulse;
    var fade = (remain < 0.2) ? (0.5 + 0.5 * (remain / 0.2)) : 1;
    var alpha = Math.min(1, age / 110) * fade * t.alpha;

    var spr = SPR[t.kind] || SPR.normal;
    var size = r * 3.2;
    var gl = t.kind === 'storm' ? glowDark : (t.kind === 'crit' ? glowGold : glowCyan);

    fx.globalAlpha = alpha * (t.kind === 'storm' ? 0.16 : 0.4);
    fx.drawImage(gl, t.x - r * 2.1, t.y - r * 2.1, r * 4.2, r * 4.2);

    fx.globalAlpha = alpha;
    fx.save();
    fx.translate(t.x, t.y);
    if (!C.reduced) fx.rotate(Math.sin(tNow / 2400 + t.seed) * 0.05);
    fx.drawImage(spr, -size / 2, -size / 2, size, size);
    fx.restore();

    /* life ring: quiet track + bright remaining arc */
    var lw = Math.max(2, r * 0.045);
    fx.beginPath();
    fx.arc(t.x, t.y, Math.max(0.1, r * 1.13), 0, TAU);
    fx.strokeStyle = 'rgba(139,240,255,0.10)';
    fx.lineWidth = lw * 0.75;
    fx.stroke();
    fx.beginPath();
    fx.arc(t.x, t.y, Math.max(0.1, r * 1.13), -Math.PI / 2, -Math.PI / 2 + TAU * remain);
    fx.strokeStyle = t.kind === 'storm'
      ? 'rgba(184,198,228,' + (0.25 + 0.5 * remain) + ')'
      : 'rgba(255,255,255,' + (0.3 + 0.55 * remain) + ')';
    fx.lineWidth = lw;
    fx.lineCap = 'round';
    fx.stroke();
    fx.globalAlpha = 1;
  }

  function drawGhostHand(x, y, t) {
    var a = 0.5 + 0.2 * Math.sin(t / 260);
    fx.beginPath(); fx.arc(x, y, 18, 0, TAU);
    fx.fillStyle = 'rgba(248,250,252,' + (a * 0.18) + ')'; fx.fill();
    fx.beginPath(); fx.arc(x, y, 28, 0, TAU);
    fx.strokeStyle = 'rgba(248,250,252,' + (a * 0.45) + ')'; fx.lineWidth = 2; fx.stroke();
    fx.beginPath(); fx.arc(x, y, 6, 0, TAU);
    fx.fillStyle = 'rgba(248,250,252,' + (a * 0.85) + ')'; fx.fill();
  }

  function drawEffects(tNow) {
    var i;
    for (i = G.rings.length - 1; i >= 0; i--) {
      var rg = G.rings[i];
      var k = (tNow - rg.t0) / rg.dur;
      if (k >= 1) { G.rings.splice(i, 1); continue; }
      var e = 1 - Math.pow(1 - k, 3);
      fx.beginPath();
      fx.arc(rg.x, rg.y, Math.max(0.1, lerp(rg.r0, rg.r1, e)), 0, TAU);
      fx.strokeStyle = 'rgba(' + rg.rgb + ',' + (0.5 * (1 - k)) + ')';
      fx.lineWidth = 2.4 * (1 - k) + 0.6;
      fx.stroke();
    }
    for (i = G.parts.length - 1; i >= 0; i--) {
      var p = G.parts[i];
      var pk = (tNow - p.t0) / p.dur;
      if (pk >= 1) { G.parts.splice(i, 1); continue; }
      p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.vy += 24 * 0.016;
      fx.beginPath(); fx.arc(p.x, p.y, Math.max(0.1, p.r * (1 - pk * 0.45)), 0, TAU);
      fx.fillStyle = 'rgba(' + p.rgb + ',' + (0.72 * (1 - pk)) + ')';
      fx.fill();
    }
    for (i = G.floats.length - 1; i >= 0; i--) {
      var fl = G.floats[i];
      var fk = (tNow - fl.t0) / fl.dur;
      if (fk >= 1) { G.floats.splice(i, 1); continue; }
      var y = fl.y - 46 * (1 - Math.pow(1 - fk, 2));
      fx.globalAlpha = (1 - fk) * 0.97;
      fx.font = '800 ' + Math.round(21 * fl.scale) + 'px "Sora NP", Arial, sans-serif';
      fx.textAlign = 'center';
      fx.textBaseline = 'middle';
      fx.shadowColor = 'rgba(6,16,31,0.8)';
      fx.shadowBlur = 12;
      fx.fillStyle = fl.color;
      fx.fillText(fl.text, fl.x, y);
      fx.shadowBlur = 0;
    }
    fx.globalAlpha = 1;
  }

  function drawBanner(tNow) {
    if (!G.banner) return;
    var k = (tNow - G.banner.t0) / G.banner.dur;
    if (k >= 1) { G.banner = null; return; }
    var a = k < 0.12 ? k / 0.12 : (k > 0.78 ? (1 - k) / 0.22 : 1);
    var cy = H * 0.30;
    var h = Math.min(96, H * 0.11);
    var grd = fx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
    grd.addColorStop(0, 'rgba(6,14,28,0)');
    grd.addColorStop(0.5, 'rgba(6,14,28,' + (0.55 * a) + ')');
    grd.addColorStop(1, 'rgba(6,14,28,0)');
    fx.fillStyle = grd;
    fx.fillRect(0, cy - h / 2, W, h);

    fx.globalAlpha = a * 0.9;
    fx.strokeStyle = 'rgba(139,240,255,' + (0.4 * a) + ')';
    fx.lineWidth = 1;
    fx.beginPath(); fx.moveTo(W * 0.1, cy - h / 2 + 8); fx.lineTo(W * 0.9, cy - h / 2 + 8); fx.stroke();
    fx.beginPath(); fx.moveTo(W * 0.1, cy + h / 2 - 8); fx.lineTo(W * 0.9, cy + h / 2 - 8); fx.stroke();

    fx.font = '800 ' + Math.round(Math.min(W * 0.026, Math.min(W, H) * 0.036, 42)) + 'px "Sora NP", Arial, sans-serif';
    fx.textAlign = 'center';
    fx.textBaseline = 'middle';
    fx.fillStyle = '#EAF7FF';
    fx.fillText(G.banner.text, W / 2, cy - 4);
    fx.globalAlpha = a * 0.75;
    fx.font = '600 ' + Math.round(Math.min(W, H) * 0.016) + 'px "Inter NP", Arial, sans-serif';
    fx.fillStyle = '#8BF0FF';
    fx.fillText(G.banner.sub, W / 2, cy + h * 0.22);
    fx.globalAlpha = 1;
  }

  /* ================= loop ================= */
  var last = performance.now();

  function update(tNow, dt) {
    G.t += dt;

    if (G.celeT > 0) { G.celeT -= dt; if (G.celeT <= 0) hideCelebration(); }

    if (G.mode === 'attract') {
      G.demoAcc += dt;
      if (G.demoAcc > 720 && G.targets.length < 3) { G.demoAcc = 0; demoOffer(); }
      G.idle += dt;
    } else if (G.mode === 'ready') {
      if (G.t >= C.READY_MS) beginWaves();
    } else if (G.mode === 'play') {
      var w = C.WAVES[G.waveIdx];
      G.waveT += dt;
      G.runElapsed += dt;
      G.spawnAcc += dt;
      if (G.spawnAcc >= w.interval) { G.spawnAcc = 0; offerTarget(); }

      if (G.waveT >= w.dur) {
        if (G.run && G.run.waveMiss === 0 && G.run.waveHit > 0) {
          G.run.bonus += C.FLAWLESS;
          G.run.score += C.FLAWLESS;
          addFloat(W / 2, H * 0.42, 'FLAWLESS  +' + C.FLAWLESS, '#FFE0A8', 1.1);
          Sfx.ui();
        }
        if (G.run) { G.run.waveMiss = 0; G.run.waveHit = 0; }
        if (G.waveIdx < C.WAVES.length - 1) {
          G.waveIdx += 1; G.waveT = 0; G.spawnAcc = 0;
          announceWave(G.waveIdx);
          paintHud(true);
        } else {
          endRun();
          return;
        }
      }

      G.tickAcc += dt;
      if (G.tickAcc > 110) {
        G.tickAcc = 0;
        var r = G.run;
        if (r) {
          Store.post({ t: 'live', id: r.id, seq: r.seq, phase: 'tick', name: r.name, score: Math.round(r.score),
                       combo: C.multFor(r.combo), wave: G.waveIdx + 1, waveT: G.waveT, waveDur: w.dur,
                       acc: (r.hits + r.miss) > 0 ? Math.round(100 * r.hits / (r.hits + r.miss)) : 100, ts: Date.now() });
        }
      }
      if (els.runFill) els.runFill.style.width = clamp(G.runElapsed / (C.WAVES[0].dur * 3), 0, 1) * 100 + '%';
    } else if (G.mode === 'result') {
      G.idle += dt;
      if (els.rcTimer) {
        els.rcTimer.textContent = (G.t < C.IDLE_MS) ? ('AUTO RESET IN ' + Math.ceil(Math.max(0, C.IDLE_MS - G.t) / 1000) + 's') : 'RESETTING…';
      }
      if (G.idle > C.IDLE_MS) resetToAttract();
    }

    /* demo ghost taps */
    if (G.mode === 'attract') {
      for (var i = G.targets.length - 1; i >= 0; i--) {
        var dt2 = G.targets[i];
        if (dt2.auto && tNow >= dt2.auto) {
          addRing(dt2.x, dt2.y, dt2.r * 0.4, dt2.r * 1.7, dt2.kind === 'crit' ? '255,224,168' : '139,240,255', 560);
          burst(dt2.x, dt2.y, 8, dt2.kind === 'crit' ? '255,224,168' : '139,240,255', 110);
          G.lastPointer = { x: dt2.x, y: dt2.y, t: tNow };
          G.targets.splice(i, 1);
          if (G.targets.length === 0) G.demoAcc = 560;
        }
      }
    }

    /* cloud life & drift */
    for (var j = G.targets.length - 1; j >= 0; j--) {
      var tg = G.targets[j];
      tg.x += tg.vx * (dt / 1000);
      tg.y += tg.vy * (dt / 1000);
      if (tg.x < area.x0 + tg.r) { tg.x = area.x0 + tg.r; tg.vx = Math.abs(tg.vx); }
      if (tg.x > area.x1 - tg.r) { tg.x = area.x1 - tg.r; tg.vx = -Math.abs(tg.vx); }
      if (tg.y < area.y0 + tg.r) { tg.y = area.y0 + tg.r; tg.vy = Math.abs(tg.vy); }
      if (tg.y > area.y1 - tg.r) { tg.y = area.y1 - tg.r; tg.vy = -Math.abs(tg.vy); }
      if (tNow - tg.born >= tg.life) {
        if (G.mode === 'play') expireTarget(tg);
        else G.targets.splice(j, 1);
      }
    }

    /* parallax easing */
    G.parallax.x = lerp(G.parallax.x, G.px || 0, 0.06);
    G.parallax.y = lerp(G.parallax.y, G.py || 0, 0.06);
  }

  function render(tNow, dt) {
    drawBackground(tNow, dt);
    fx.clearRect(0, 0, W, H);

    if (G.mode === 'attract') {
      var cx = W / 2, cy = H * 0.42, R = Math.min(W, H) * 0.26;
      if (titleRect) {
        cx = titleRect.cx;
        cy = titleRect.cy;
        R = Math.max(titleRect.w * 0.62, Math.min(W, H) * 0.2);
      }
      drawCrest(cx, cy, Math.min(R, Math.min(W, H) * 0.34), tNow, G.state.ghosts);
      for (var i = 0; i < G.targets.length; i++) drawTarget(G.targets[i], tNow);
      if (G.lastPointer && tNow - G.lastPointer.t < 500) drawGhostHand(G.lastPointer.x, G.lastPointer.y, tNow);
    } else if (G.mode === 'play') {
      for (var k = 0; k < G.targets.length; k++) drawTarget(G.targets[k], tNow);
    } else if (G.mode === 'result') {
      for (var m = 0; m < G.targets.length; m++) drawTarget(G.targets[m], tNow);
    }

    drawEffects(tNow);
    drawBanner(tNow);
  }

  function frame(tNow) {
    var dt = Math.min(60, tNow - last);
    last = tNow;

    G.frames++;
    G.fpsT += dt;
    if (G.fpsT > 1000) {
      G.fps = Math.round(G.frames * 1000 / G.fpsT);
      G.frames = 0;
      G.fpsT = 0;
      /* low-end device or a heavy 4K panel: thin the sky out instead of dropping frames */
      G.upT = (G.upT || 0) + 1000;
      if (G.upT > 3500) {
        if (G.fps < 34) { G.lowT = (G.lowT || 0) + 1; } else { G.lowT = 0; }
        if (G.lowT >= 3 && !QUAL.lite) { QUAL.lite = true; QUAL.clouds = 9; buildClouds(); }
      }
    }

    update(tNow, dt);
    render(tNow, dt);
    requestAnimationFrame(frame);
  }

  /* ================= HUD ================= */
  function paintHud(bump) {
    if (!G.run) return;
    var r = G.run;
    els.hudScore.textContent = fmt(r.score);
    var mult = C.multFor(r.combo);
    els.hudCombo.textContent = '×' + mult;
    els.hudCombo.classList.toggle('max', mult >= C.COMBO_CAP);
    els.hudComboFill.style.width = (C.comboFrac(r.combo) * 100) + '%';
    els.hudComboFill.classList.toggle('max', mult >= C.COMBO_CAP);
    if (bump) {
      els.hudCombo.classList.add('bump');
      setTimeout(function () { els.hudCombo.classList.remove('bump'); }, 120);
    }
    var w = G.waveIdx + 1;
    els.hudWaveNum.textContent = w;
    els.hudWaveName.textContent = C.WAVES[G.waveIdx].label;
    for (var i = 0; i < 3; i++) {
      els['w' + (i + 1)].className = (i < G.waveIdx) ? 'done' : (i === G.waveIdx ? 'now' : '');
    }
    paintTeamHud();
  }

  function paintTeamHud() {
    if (!G.run) return;
    var liveTeam = G.state.team + G.run.score;
    var gp = C.ghostProgress(liveTeam);
    els.hudTeam.textContent = fmt(liveTeam);
    els.hudTeamFill.style.width = (gp.pct * 100).toFixed(1) + '%';
    els.hudGhost.textContent = gp.overflow > 0 ? 'NINTH ASCENDED · +' + fmt(gp.overflow)
                                              : gp.label + ' · ' + fmt(gp.next);
  }

  /* ================= attract stats ================= */
  function paintAttractStats() {
    var st = G.state;
    var gp = C.ghostProgress(st.team);
    els.attTeam.textContent = fmt(st.team);
    els.attRuns.textContent = st.totalRuns + (st.totalRuns === 1 ? ' player' : ' players');
    if (gp.overflow > 0) {
      els.attGhost.textContent = 'NINTH';
      els.attGhostSub.textContent = 'ascended · +' + fmt(gp.overflow);
    } else {
      els.attGhost.textContent = C.GHOSTS[gp.idx].name;
      els.attGhostSub.textContent = 'target ' + fmt(gp.next) + ' · ' + Math.round(gp.pct * 100) + '%';
    }
    els.attBest.textContent = st.best ? fmt(st.best) : '—';
    els.attBestSub.textContent = st.totalRuns ? 'today · ' + st.totalRuns + ' runs' : 'today';
  }

  /* ================= result ================= */
  function paintResult(res) {
    els.rcScore.textContent = '0';
    countUp(els.rcScore, res.score);
    els.rcRank.textContent = res.rank ? ('#' + res.rank + ' TODAY') : '';
    els.rcSub.textContent = 'POINTS · ' + (res.name || '');
    els.rcCombo.textContent = '×' + res.combo;
    els.rcAcc.textContent = Math.round(res.acc * 100) + '%';
    els.rcCrit.textContent = res.crit;
    els.rcBonus.textContent = fmt(res.bonus);
    els.rcContrib.textContent = '+' + fmt(res.contrib);
    els.rcNameWrap.hidden = !res.rank;
    paintResultTeam(res);
  }

  function paintResultTeam(res) {
    var st = G.state;
    var gp = C.ghostProgress(st.team);
    els.rcBar.style.width = (gp.pct * 100).toFixed(1) + '%';
    var note;
    if (res.ghostsAfter > res.ghostsBefore) {
      note = 'PRO GHOST DEFEATED — ' + C.GHOSTS[res.ghostsAfter - 1].name + ' cleared. Next: ' + gp.label + ' at ' + fmt(gp.next);
    } else if (gp.overflow > 0) {
      note = 'All nine ghosts cleared. Team ' + fmt(st.team) + ' — the line keeps climbing.';
    } else {
      note = 'TEAM ' + fmt(st.team) + ' · ' + gp.label + ' — ' + Math.round(gp.pct * 100) + '% of the way to ' + fmt(gp.next);
    }
    els.rcNote.textContent = note;
  }

  var countRAF = null;
  function countUp(el, to) {
    if (countRAF) cancelAnimationFrame(countRAF);
    var t0 = performance.now(), dur = 700;
    function step() {
      var k = clamp((performance.now() - t0) / dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(lerp(0, to, e));
      if (k < 1) countRAF = requestAnimationFrame(step);
    }
    countRAF = requestAnimationFrame(step);
  }

  /* ================= celebration ================= */
  function showCelebration(ghostCount) {
    var g = C.GHOSTS[Math.min(ghostCount, C.GHOSTS.length) - 1];
    els.celKicker.textContent = ghostCount >= C.GHOSTS.length ? 'ALL NINE GHOSTS CLEARED' : 'PRO GHOST DEFEATED';
    els.celMain.textContent = 'GHOST ' + g.n + ' · ' + g.name;
    els.celSub.textContent = 'TEAM ' + fmt(G.state.team);
    els.celebrate.classList.add('on');
    G.celeT = 2700;
    Sfx.ghost();
    for (var i = 0; i < 30; i++) {
      G.parts.push({ x: rand(0, W), y: H + rand(0, 70), vx: rand(-22, 22), vy: rand(-150, -70),
                     r: rand(1.2, 3), rgb: '255,214,150', t0: performance.now() + i * 24, dur: rand(1800, 2600) });
    }
  }
  function hideCelebration() { els.celebrate.classList.remove('on'); }

  /* ================= input ================= */
  function onPointerDown(e) {
    var tgt = e.target;
    function within(sel) { return !!(tgt && tgt.closest && tgt.closest(sel)); }
    if (within('#keypad') || within('#debug') || within('.iconbtn') || within('#btnName')) return;

    Sfx.init(); Sfx.resume();
    var x = e.clientX, y = e.clientY;
    G.lastPointer = { x: x, y: y, t: performance.now() };
    G.px = (x / W - 0.5) * 2;
    G.py = (y / H - 0.5) * 2;
    G.idle = 0;

    if (G.mode === 'attract') { startRun(); return; }
    if (G.mode === 'result') { if (G.t > 900) startRun(); return; }
    if (G.mode !== 'play' || !G.run) return;

    var best = null, bestD = 1e9;
    for (var i = 0; i < G.targets.length; i++) {
      var t = G.targets[i];
      var d = Math.hypot(t.x - x, t.y - y);
      var pad = Math.max(18, t.r * 0.5);
      if (d <= t.r + pad && d < bestD) { bestD = d; best = t; }
    }
    if (best) {
      hitTarget(best, x, y);
    } else {
      G.run.combo = 0;
      addRing(x, y, 5, 34, '150,170,200', 300);
      Sfx.miss();
      paintHud();
    }
  }

  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    G.px = (e.clientX / W - 0.5) * 2;
    G.py = (e.clientY / H - 0.5) * 2;
  }

  /* ================= keyboard ================= */
  function onKey(e) {
    var k = (e.key || '').toLowerCase();
    if (k === 'm') Sfx.setMuted(!Sfx.muted);
    else if (k === 'f') toggleFull();
    else if (k === 'd') els.debug.classList.toggle('on');
    else if (k === 'e') exportCsv();
    else if (k === 'escape') {
      if (els.keypad.classList.contains('on')) { closeKeypad(); return; }
      if (G.mode !== 'attract') resetToAttract();
    } else if (k === ' ' && G.mode === 'attract') { e.preventDefault(); startRun(); }
  }

  /* ================= fullscreen / mute ================= */
  function toggleFull() {
    var d = document.documentElement;
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (d.requestFullscreen) d.requestFullscreen().catch(function () {});
        else if (d.webkitRequestFullscreen) d.webkitRequestFullscreen();
      } else {
        if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (err) {}
  }

  function paintMute() {
    var on = !Sfx.muted;
    ['btnMute', 'btnMute2'].forEach(function (id) {
      var el = els[id];
      if (!el) return;
      el.textContent = on ? '♪' : '✕';
      el.classList.toggle('muted', !on);
      el.setAttribute('aria-label', on ? 'Mute sound' : 'Unmute sound');
    });
  }

  /* ================= call sign keypad ================= */
  var kpLetters = [], kpTargetId = '';

  function openKeypad() {
    kpLetters = [];
    kpTargetId = (G.lastResult && G.lastResult.id) || '';
    paintKeypad();
    els.keypad.classList.add('on');
  }
  function closeKeypad() { els.keypad.classList.remove('on'); }
  function paintKeypad() {
    for (var i = 0; i < 3; i++) {
      var el = els['s' + i];
      var L = kpLetters[i];
      el.textContent = L || '–';
      el.classList.toggle('empty', !L);
    }
  }
  function kpPress(ch) {
    if (ch === 'DEL') { kpLetters.pop(); paintKeypad(); return; }
    if (kpLetters.length >= 3) return;
    kpLetters.push(ch);
    paintKeypad();
    Sfx.ui();
  }
  function kpSave() {
    if (!kpTargetId) { closeKeypad(); return; }
    var name = (kpLetters.join('') || C.autoCallsign()).toUpperCase();
    G.state = Store.rename(kpTargetId, name);
    Store.post({ t: 'state', state: G.state });
    if (G.lastResult) {
      G.lastResult.name = name;
      els.rcSub.textContent = 'POINTS · ' + name;
    }
    closeKeypad();
    paintAttractStats();
  }

  /* ================= export ================= */
  function exportCsv() {
    var st = Store.load();
    var lines = ['seq,id,name,score,combo,accuracy,crit,time'];
    for (var i = 0; i < st.runs.length; i++) {
      var r = st.runs[i];
      lines.push([r.seq || '', r.id || '', (r.name || '').replace(/,/g, ' '), r.score || 0,
                  r.combo || 0, r.acc || 0, r.crit || 0, new Date(r.ts || Date.now()).toISOString()].join(','));
    }
    var blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'ninth-player-runs.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================= bus ================= */
  Store.onMessage(function (msg) {
    if (!msg || !msg.t) return;
    if (msg.t === 'hello' && !msg.reply) {
      Store.post({ t: 'state', state: Store.load(), reply: true });
      return;
    }
    if (msg.t === 'state' && msg.state) {
      G.state = Store.normalize(msg.state);
      paintAttractStats();
      if (G.mode === 'play') paintTeamHud();
      return;
    }
    if (msg.t === 'reset') { G.state = Store.load(); paintAttractStats(); }
  });
  Store.watchStorage(function () {
    G.state = Store.load();
    paintAttractStats();
  });

  /* ================= boot ================= */
  function boot() {
    cacheEls();
    resize();
    buildSprites();
    paintMute();

    window.addEventListener('resize', function () { clearTimeout(boot._rz); boot._rz = setTimeout(resize, 80); });
    window.addEventListener('orientationchange', function () { setTimeout(resize, 250); });

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('dragstart', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', onKey);

    els.btnMute.addEventListener('click', function () { Sfx.init(); Sfx.setMuted(!Sfx.muted); });
    els.btnMute2.addEventListener('click', function () { Sfx.init(); Sfx.setMuted(!Sfx.muted); });
    els.btnFull.addEventListener('click', toggleFull);
    els.btnFull2.addEventListener('click', toggleFull);
    els.btnName.addEventListener('click', function (e) { e.stopPropagation(); openKeypad(); });
    els.kpDone.addEventListener('click', kpSave);
    els.kpDel.addEventListener('click', function () { kpPress('DEL'); });
    els.keypad.addEventListener('pointerdown', function (e) { e.stopPropagation(); });

    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (L) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = L;
      b.addEventListener('click', function () { kpPress(L); });
      els.kpGrid.appendChild(b);
    });

    Sfx.onMute = paintMute;

    /* debug toolbar (keyboard D) */
    var dbg = els.debug;
    [['SCENE', function () { if (G.mode === 'attract') startRun(); else resetToAttract(); }],
     ['END RUN', function () { if (G.mode === 'play') G.waveT = 1e9; }],
     ['+5k TEAM', function () { G.state = Store.addTeam(5000); paintAttractStats(); Store.post({ t: 'state', state: G.state }); }],
     ['CSV', exportCsv],
     ['RESET DAY', function () {
        if (!confirm("Reset today's team score and leaderboard?")) return;
        Store.resetDay();
        G.state = Store.load();
        paintAttractStats();
        Store.post({ t: 'state', state: G.state });
      }]
    ].forEach(function (row) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = row[0];
      b.addEventListener('click', row[1]);
      dbg.appendChild(b);
    });

    paintAttractStats();
    setMode('attract');
    requestAnimationFrame(frame);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { measureUI(); }).catch(function () {});
    }

    /* automation / QA surface */
    window.__ninth = {
      G: G,
      start: startRun,
      end: function () { if (G.mode === 'play') endRun(); },
      reset: resetToAttract,
      state: function () { return Store.load(); },
      seed: function (team) { G.state = Store.seedTeam(team); paintAttractStats(); Store.post({ t: 'state', state: G.state }); return G.state; },
      targets: function () { return G.targets.map(function (t) { return { x: t.x, y: t.y, r: t.r, kind: t.kind }; }); },
      mode: function () { return G.mode; },
      fps: function () { return G.fps; },
      addTeam: function (n) { G.state = Store.addTeam(n); paintAttractStats(); },
      ui: function () { return { attRect: attRect, titleRect: titleRect, area: area }; },
      channel: Store.channelOk
    };

    setTimeout(function () { Store.post({ t: 'hello' }); }, 150);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})(window);
