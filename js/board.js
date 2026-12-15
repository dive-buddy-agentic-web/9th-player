/* =========================================================================
   9TH PLAYER — booth board (second screen)
   Reads the shared local store + BroadcastChannel; never needs a network.
   ========================================================================= */
(function (global) {
  'use strict';

  var NP = global.NP, C = NP.core, Store = NP.store;
  var $ = C.$, TAU = C.TAU, clamp = C.clamp, rand = C.rand, fmt = C.fmt;

  /* ---------------- background ---------------- */
  var cv = $('bg'), g = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1, sky = null, puffs = [], glow = null, clouds = [];
  var t0 = performance.now();

  function makePuff(size, alpha) {
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var x = c.getContext('2d');
    var blobs = [[0.5, 0.55, 0.27], [0.31, 0.6, 0.2], [0.69, 0.58, 0.21],
                 [0.43, 0.41, 0.18], [0.61, 0.43, 0.17], [0.5, 0.66, 0.16]];
    for (var i = 0; i < blobs.length; i++) {
      var b = blobs[i], cx = b[0] * size, cy = b[1] * size, r = b[2] * size;
      var rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, 'rgba(226,244,255,' + (alpha * 0.85) + ')');
      rg.addColorStop(0.5, 'rgba(190,226,246,' + (alpha * 0.3) + ')');
      rg.addColorStop(1, 'rgba(160,200,235,0)');
      x.fillStyle = rg;
      x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
    }
    return c;
  }
  function makeGlow(rgb) {
    var s = 256, c = document.createElement('canvas');
    c.width = c.height = s;
    var x = c.getContext('2d');
    var rg = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    rg.addColorStop(0, 'rgba(' + rgb + ',0.45)');
    rg.addColorStop(0.42, 'rgba(' + rgb + ',0.15)');
    rg.addColorStop(0.78, 'rgba(' + rgb + ',0.04)');
    rg.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = rg; x.fillRect(0, 0, s, s);
    return c;
  }

  function resize() {
    W = Math.max(320, window.innerWidth);
    H = Math.max(320, window.innerHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);

    sky = document.createElement('canvas');
    sky.width = Math.round(W);
    sky.height = Math.round(H);
    var s = sky.getContext('2d');
    var lg = s.createLinearGradient(0, 0, W * 0.3, H);
    lg.addColorStop(0, '#050B16');
    lg.addColorStop(0.34, '#0B132B');
    lg.addColorStop(0.70, '#0D2745');
    lg.addColorStop(1, '#050D19');
    s.fillStyle = lg; s.fillRect(0, 0, W, H);

    var lobes = [[W * 0.16, H * 0.2, W * 0.6, 'rgba(0,174,239,0.15)'],
                 [W * 0.88, H * 0.12, W * 0.46, 'rgba(56,189,248,0.11)'],
                 [W * 0.6, H * 1.02, W * 0.8, 'rgba(18,84,142,0.2)']];
    for (var i = 0; i < lobes.length; i++) {
      var L = lobes[i];
      var rg = s.createRadialGradient(L[0], L[1], 0, L[0], L[1], L[2]);
      rg.addColorStop(0, L[3]);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      s.fillStyle = rg; s.fillRect(0, 0, W, H);
    }
    s.strokeStyle = 'rgba(139,240,255,0.035)';
    s.lineWidth = 1;
    var step = Math.max(60, H / 12);
    for (var y = step; y < H; y += step) { s.beginPath(); s.moveTo(0, y); s.lineTo(W, y); s.stroke(); }

    var vg = s.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.18, W * 0.5, H * 0.5, Math.max(W, H) * 0.82);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.62)');
    s.fillStyle = vg; s.fillRect(0, 0, W, H);

    puffs = [makePuff(320, 0.5), makePuff(230, 0.44), makePuff(170, 0.4)];
    glow = makeGlow('56,189,248');
    clouds = [];
    var scale = Math.min(W, H) / 900;
    for (var k = 0; k < 11; k++) {
      var layer = k % 3;
      clouds.push({ x: rand(-200, W), y: rand(0, H),
        s: [1.7, 1.15, 0.8][layer] * rand(0.8, 1.4) * scale,
        sp: [2.5, 5, 9][layer] * rand(0.7, 1.3),
        a: [0.3, 0.38, 0.46][layer],
        ph: rand(0, TAU), img: puffs[layer] });
    }
  }

  function drawBg(t) {
    g.drawImage(sky, 0, 0, W, H);

    /* watermark crest, very quiet */
    g.save();
    g.translate(W * 0.5, H * 0.54);
    g.rotate((C.reduced ? 0 : -0.000014) * t);
    g.globalAlpha = 0.45;
    g.drawImage(glow, -W * 0.44, -W * 0.44, W * 0.88, W * 0.88);
    g.globalAlpha = 0.055;
    g.strokeStyle = '#8BF0FF';
    g.lineWidth = 1.4;
    var R = Math.min(W, H) * 0.46;
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    g.beginPath(); g.arc(0, 0, R * 0.74, 0, TAU); g.stroke();
    for (var i = 0; i < 9; i++) {
      var a = -Math.PI / 2 + i * TAU / 9;
      g.beginPath();
      g.moveTo(Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74);
      g.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      g.stroke();
    }
    g.restore();
    g.globalAlpha = 1;

    var slow = C.reduced ? 0.3 : 1;
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c];
      cl.x += cl.sp * 0.016 * slow;
      if (cl.x - 460 > W) cl.x = -460;
      var x = cl.x + Math.sin(t / 13000 + cl.ph) * 18;
      var y = cl.y + Math.cos(t / 17000 + cl.ph) * 10;
      var wpx = 460 * cl.s;
      g.globalAlpha = cl.a * 0.42;
      g.drawImage(cl.img, x - wpx / 2, y - wpx * 0.31, wpx, wpx * 0.62);
    }
    g.globalAlpha = 1;
  }

  /* ---------------- crest (svg) ---------------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var nodeDots = [], nodeHalos = [], crestGroup = null;

  function el(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) if (attrs.hasOwnProperty(k)) e.setAttribute(k, attrs[k]);
    return e;
  }

  function buildCrest() {
    var svg = $('crestSvg');
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var cx = 170, cy = 170, R = 152;
    var defs = el('defs');
    var grad = el('radialGradient', { id: 'cg', cx: '50%', cy: '50%', r: '50%' });
    grad.appendChild(el('stop', { offset: '0', 'stop-color': '#38BDF8', 'stop-opacity': '0.16' }));
    grad.appendChild(el('stop', { offset: '1', 'stop-color': '#38BDF8', 'stop-opacity': '0' }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(el('circle', { cx: cx, cy: cy, r: R * 0.92, fill: 'url(#cg)' }));

    crestGroup = el('g', {});
    /* rings */
    crestGroup.appendChild(el('circle', { cx: cx, cy: cy, r: R, fill: 'none', stroke: 'rgba(139,240,255,0.20)', 'stroke-width': '1.4' }));
    crestGroup.appendChild(el('circle', { cx: cx, cy: cy, r: R * 0.72, fill: 'none', stroke: 'rgba(139,240,255,0.09)', 'stroke-width': '1' }));
    crestGroup.appendChild(el('circle', { cx: cx, cy: cy, r: R * 0.40, fill: 'none', stroke: 'rgba(139,240,255,0.06)', 'stroke-width': '1' }));

    for (var i = 0; i < 9; i++) {
      var a = -Math.PI / 2 + i * TAU / 9;
      var x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      var xi = cx + Math.cos(a) * R * 0.72, yi = cy + Math.sin(a) * R * 0.72;
      crestGroup.appendChild(el('line', {
        x1: xi, y1: yi, x2: x, y2: y,
        stroke: 'rgba(139,240,255,0.13)', 'stroke-width': '1'
      }));
      var halo = el('circle', { cx: x, cy: y, r: 15, fill: 'rgba(255,210,122,0.16)', opacity: '0' });
      var dot = el('circle', { cx: x, cy: y, r: 5.4, fill: 'rgba(139,240,255,0.32)', stroke: 'rgba(139,240,255,0.4)', 'stroke-width': '1' });
      crestGroup.appendChild(halo);
      crestGroup.appendChild(dot);
      nodeHalos.push(halo);
      nodeDots.push(dot);
    }
    svg.appendChild(crestGroup);
  }

  function paintCrest(ghosts) {
    for (var i = 0; i < 9; i++) {
      var lit = i < ghosts;
      nodeDots[i].setAttribute('fill', lit ? '#FFD27A' : 'rgba(139,240,255,0.32)');
      nodeDots[i].setAttribute('stroke', lit ? '#FFE1A8' : 'rgba(139,240,255,0.4)');
      nodeDots[i].setAttribute('r', lit ? '7' : '5.4');
      nodeHalos[i].setAttribute('opacity', lit ? '1' : '0');
    }
  }

  /* ---------------- render state ---------------- */
  var lastTeam = -1, lastUpdated = -1, topKey = '';

  function renderState(st) {
    st = st || Store.load();
    var gp = C.ghostProgress(st.team);

    var tv = $('teamVal');
    tv.textContent = fmt(st.team);
    if (lastTeam >= 0 && st.team !== lastTeam) {
      tv.classList.remove('bump');
      void tv.offsetWidth;
      tv.classList.add('bump');
    }
    lastTeam = st.team;

    $('teamFill').style.width = (gp.pct * 100).toFixed(2) + '%';
    $('gaugePct').textContent = Math.round(gp.pct * 100) + '%';
    $('gaugeBase').textContent = fmt(gp.base);
    $('gaugeNext').textContent = fmt(gp.next);

    if (gp.overflow > 0) {
      $('ghostBadge').innerHTML = '<span class="n"></span>NINTH · ASCENDED';
      $('cNum').textContent = '09';
      $('cName').textContent = 'NINTH';
      $('cTarget').textContent = 'ALL CLEARED · +' + fmt(gp.overflow);
    } else {
      var gh = C.GHOSTS[gp.idx];
      $('ghostBadge').innerHTML = '<span class="n"></span>GHOST ' + gh.n + ' · ' + gh.name;
      $('cNum').textContent = gh.n;
      $('cName').textContent = gh.name;
      $('cTarget').textContent = 'AT ' + fmt(gh.target);
    }

    paintCrest(st.ghosts);

    $('kRuns').textContent = fmt(st.totalRuns);
    var avg = (st.runs && st.runs.length)
      ? st.runs.reduce(function (a, r) { return a + (r.score || 0); }, 0) / st.runs.length
      : (st.totalRuns ? st.team / st.totalRuns : 0);
    $('kAvg').textContent = st.totalRuns ? fmt(avg) : '0';
    $('kBest').textContent = st.best ? fmt(st.best) : '—';

    var key = JSON.stringify(st.top.map(function (e) { return [e.id, e.name, e.score]; }));
    if (key !== topKey) {
      topKey = key;
      var ol = $('topList');
      ol.innerHTML = '';
      for (var i = 0; i < 5; i++) {
        var e = st.top[i];
        var li = document.createElement('li');
        var rk = document.createElement('span');
        rk.className = 'rk';
        rk.textContent = C.pad2(i + 1);
        if (e) {
          if (i === 0) li.className = 'top';
          var nmw = document.createElement('div');
          var nm = document.createElement('div');
          nm.className = 'nm';
          nm.textContent = (e.name || 'ANON').toUpperCase();
          var meta = document.createElement('div');
          meta.className = 'meta';
          meta.textContent = 'COMBO ×' + (e.combo || 0) + ' · ACC ' + (e.acc || 0) + '% · ' + (e.crit || 0) + ' CRIT';
          nmw.appendChild(nm);
          nmw.appendChild(meta);
          var sc = document.createElement('span');
          sc.className = 'sc';
          sc.textContent = fmt(e.score);
          li.appendChild(rk); li.appendChild(nmw); li.appendChild(sc);
        } else {
          li.className = 'empty';
          var nm2 = document.createElement('div');
          nm2.className = 'nm';
          nm2.textContent = i === 0 ? 'BE THE FIRST OF NINE' : 'OPEN SLOT';
          var sc2 = document.createElement('span');
          sc2.className = 'sc';
          sc2.textContent = '—';
          li.appendChild(rk); li.appendChild(nm2); li.appendChild(sc2);
        }
        ol.appendChild(li);
      }
    }
    lastUpdated = st.updated;
  }

  /* ---------------- live ---------------- */
  var liveUntil = 0, lastLive = null;

  function renderLive() {
    var panel = $('livePanel');
    var alive = Date.now() < liveUntil && lastLive;
    panel.classList.toggle('on', !!alive);

    if (alive) {
      $('liveTagTxt').textContent = 'NOW PLAYING';
      $('liveName').textContent = '9TH PLAYER #' + (lastLive.seq || '—') + ' · ' + (lastLive.name || '');
      $('liveScore').textContent = fmt(lastLive.score || 0);
      $('liveWave').textContent = (lastLive.wave || 1) + '/3';
      $('liveCombo').textContent = '×' + (lastLive.combo || 1);
      $('liveAcc').textContent = (lastLive.acc === undefined ? '—' : lastLive.acc + '%');
      $('liveBarFill').style.width = (clamp((lastLive.waveT || 0) / (lastLive.waveDur || 12000), 0, 1) * 100).toFixed(1) + '%';
      $('liveIdle').textContent = 'ON THE BOOTH FLOOR NOW';
    } else {
      $('liveTagTxt').textContent = 'STANDBY';
      $('liveName').textContent = 'WAITING FOR THE 9TH PLAYER';
      $('liveScore').textContent = '0';
      $('liveWave').textContent = '–';
      $('liveCombo').textContent = '×1';
      $('liveAcc').textContent = '–';
      $('liveBarFill').style.width = '0%';
      $('liveIdle').textContent = 'TAP THE PLAYER SCREEN TO JOIN';
    }
  }

  /* ---------------- celebration ---------------- */
  var celTimer = null;
  function celebrate(n) {
    var gh = C.GHOSTS[Math.min(n, C.GHOSTS.length) - 1];
    $('celK').textContent = n >= C.GHOSTS.length ? 'ALL NINE GHOSTS CLEARED' : 'PRO GHOST DEFEATED';
    $('celM').textContent = 'GHOST ' + gh.n + ' · ' + gh.name;
    $('celS').textContent = 'TEAM ' + fmt(Store.load().team);
    $('celebrate').classList.add('on');
    clearTimeout(celTimer);
    celTimer = setTimeout(function () { $('celebrate').classList.remove('on'); }, 4200);
  }

  /* ---------------- sync ---------------- */
  Store.onMessage(function (msg) {
    if (!msg || !msg.t) return;
    if (msg.t === 'live') {
      if (msg.phase === 'idle') { liveUntil = 0; lastLive = null; renderLive(); return; }
      lastLive = msg;
      liveUntil = Date.now() + (msg.phase === 'end' ? 2600 : 3400);
      renderLive();
      return;
    }
    if (msg.t === 'state' && msg.state) { renderState(Store.normalize(msg.state)); return; }
    if (msg.t === 'celebrate') { celebrate(msg.ghost); return; }
  });
  Store.watchStorage(function () { renderState(Store.load()); });

  /* ---------------- clock ---------------- */
  function tickClock() {
    var d = new Date();
    $('clock').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  setInterval(tickClock, 15000);

  /* ---------------- loop ---------------- */
  var lastDraw = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - lastDraw < 96) return;   /* a slow-moving display: ~10 fps for the sky is plenty */
    lastDraw = now;
    var t = now - t0;
    drawBg(t);
    if (lastLive && Date.now() > liveUntil) { lastLive = null; renderLive(); }
    else if (lastLive) {
      $('liveBarFill').style.width =
        (clamp((lastLive.waveT || 0) / (lastLive.waveDur || 12000), 0, 1) * 100).toFixed(1) + '%';
    }
  }

  /* ---------------- boot ---------------- */
  resize();
  window.addEventListener('resize', function () { clearTimeout(resize._t); resize._t = setTimeout(resize, 80); });
  tickClock();
  buildCrest();

  var initial = Store.load();
  renderState(initial);
  renderLive();

  setInterval(function () {
    var st = Store.load();
    if (st.updated !== lastUpdated) renderState(st);
  }, 2000);

  setTimeout(function () { Store.post({ t: 'hello' }); }, 200);
  setInterval(function () { if (!lastLive) Store.post({ t: 'hello' }); }, 8000);

  $('syncTxt').textContent = Store.channelOk ? 'SYNC · LOCAL CHANNEL' : 'SYNC · STORAGE ONLY';
  $('syncTag').classList.toggle('off', !Store.channelOk);

  requestAnimationFrame(loop);

  window.__board = {
    state: function () { return Store.load(); },
    render: function (st) { renderState(st || Store.load()); },
    live: function () { return lastLive; }
  };
})(window);
