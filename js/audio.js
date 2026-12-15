/* =========================================================================
   9TH PLAYER — audio engine
   All sound is synthesised at runtime with the Web Audio API: zero assets,
   zero licensing. Gentle, photosensitive-safe, loopable for long booth days.
   Exposes window.NP.audio
   ========================================================================= */
(function (global) {
  'use strict';
  var NP = global.NP || (global.NP = {});
  var C = NP.core;

  var A = {
    ctx: null,
    master: null,
    sfxBus: null,
    musicBus: null,
    noiseBuf: null,
    ready: false,
    muted: false,
    started: false
  };

  try { A.muted = (NP.store.LS.get(C.MUTE_KEY) === '1'); } catch (e) { A.muted = false; }

  function now() { return A.ctx ? A.ctx.currentTime : 0; }

  A.init = function () {
    if (A.ctx) return;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain();
      A.master.gain.value = A.muted ? 0 : 0.34;
      A.master.connect(A.ctx.destination);

      A.sfxBus = A.ctx.createGain();   A.sfxBus.gain.value = 1.0;   A.sfxBus.connect(A.master);
      A.musicBus = A.ctx.createGain(); A.musicBus.gain.value = 0.0; A.musicBus.connect(A.master);

      var len = Math.floor(A.ctx.sampleRate * 0.5);
      A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
      var d = A.noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);

      A.ready = true;
    } catch (e) { A.ready = false; }
  };

  A.resume = function () {
    if (!A.ctx) return;
    if (A.ctx.state === 'suspended') { A.ctx.resume().catch(function () {}); }
  };

  A.setMuted = function (m) {
    A.muted = !!m;
    try { NP.store.LS.set(C.MUTE_KEY, A.muted ? '1' : '0'); } catch (e) {}
    if (A.master) {
      var t = now();
      A.master.gain.cancelScheduledValues(t);
      A.master.gain.setTargetAtTime(A.muted ? 0 : 0.34, t, 0.04);
    }
    if (A.onMute) A.onMute(A.muted);
  };

  /* ---- primitives --------------------------------------------------- */
  function tone(o) {
    if (!A.ready || A.muted) return;
    var t0 = now() + (o.delay || 0);
    var dur = o.dur || 0.2;
    var osc = A.ctx.createOscillator();
    var g = A.ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.freq, t0);
    if (o.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(24, o.glide), t0 + dur);
    var peak = (o.gain === undefined ? 0.3 : o.gain);
    var atk = (o.attack === undefined ? 0.008 : o.attack);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (o.lp) {
      var f = A.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.6;
      osc.connect(f); f.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(o.bus || A.sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.06);
  }

  function noise(o) {
    if (!A.ready || A.muted || !A.noiseBuf) return;
    var t0 = now() + (o.delay || 0);
    var dur = o.dur || 0.12;
    var src = A.ctx.createBufferSource(); src.buffer = A.noiseBuf;
    var f = A.ctx.createBiquadFilter();
    f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1800; f.Q.value = (o.q === undefined ? 1.2 : o.q);
    var g = A.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(o.gain === undefined ? 0.1 : o.gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(o.bus || A.sfxBus);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  /* ---- sound effects ------------------------------------------------ */
  var SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];   /* major pentatonic, rises with combo */

  A.hit = function (mult, crit) {
    var base = 523.25 * Math.pow(2, SCALE[Math.min(SCALE.length - 1, mult)] / 12);
    tone({ freq: base,        dur: 0.17, type: 'triangle', gain: 0.19, lp: 4200 });
    tone({ freq: base * 2,    dur: 0.10, type: 'sine',     gain: 0.075, delay: 0.006 });
    noise({ freq: 5200, q: 0.9, gain: 0.032, dur: 0.055 });
    if (crit) {
      tone({ freq: base * 1.5, dur: 0.24, type: 'sine', gain: 0.12, delay: 0.028 });
      tone({ freq: base * 3,   dur: 0.28, type: 'sine', gain: 0.06, delay: 0.05 });
      noise({ freq: 7400, q: 1.6, gain: 0.03, dur: 0.12, delay: 0.03 });
    }
  };

  A.miss = function () { tone({ freq: 210, glide: 140, dur: 0.11, type: 'sine', gain: 0.055, lp: 900 }); };

  A.storm = function () {
    tone({ freq: 132, glide: 58, dur: 0.36, type: 'sine', gain: 0.20, lp: 460 });
    noise({ freq: 380, q: 0.6, gain: 0.06, dur: 0.32, type: 'lowpass' });
  };

  A.wave = function (i) {
    var base = [392, 466.16, 523.25][Math.min(2, i)];
    tone({ freq: base,       dur: 1.0, type: 'sine', gain: 0.085, attack: 0.16, lp: 2600 });
    tone({ freq: base * 1.5, dur: 1.0, type: 'sine', gain: 0.05,  attack: 0.2, delay: 0.06, lp: 2600 });
    noise({ freq: 2400, q: 0.7, gain: 0.026, dur: 0.55, type: 'bandpass' });
  };

  A.start = function () {
    tone({ freq: 261.63, dur: 0.5, type: 'sine', gain: 0.09 });
    tone({ freq: 392.00, dur: 0.55, type: 'sine', gain: 0.07, delay: 0.085 });
    tone({ freq: 523.25, dur: 0.7, type: 'sine', gain: 0.06, delay: 0.17 });
  };

  A.result = function () {
    var seq = [523.25, 659.25, 783.99];
    for (var i = 0; i < seq.length; i++) tone({ freq: seq[i], dur: 0.55, type: 'sine', gain: 0.07, delay: i * 0.07, lp: 3400 });
  };

  A.ghost = function () {
    var chord = [261.63, 329.63, 392.00, 493.88, 587.33];
    for (var i = 0; i < chord.length; i++) {
      tone({ freq: chord[i], dur: 1.7, type: 'sine', gain: 0.07, delay: i * 0.05, attack: 0.07, lp: 3200 });
    }
    noise({ freq: 3000, q: 0.5, gain: 0.026, dur: 0.9, delay: 0.04, type: 'bandpass' });
  };

  A.ui = function () { tone({ freq: 880, dur: 0.08, type: 'sine', gain: 0.05, lp: 5000 }); };

  /* ---- generative music --------------------------------------------- */
  /* Four-chord airy loop; a pad plus sparse bells (attract) and a soft
     pulse layer under play. Everything is low-gain and slowly evolving. */
  var PROG = [
    [110.00, 164.81, 261.63, 329.63, 392.00],  /* Am7  */
    [ 87.31, 130.81, 220.00, 261.63, 349.23],  /* Fmaj7*/
    [130.81, 196.00, 246.94, 329.63, 392.00],  /* Cmaj7*/
    [ 98.00, 146.83, 246.94, 293.66, 392.00]   /* G6   */
  ];
  var BELLS = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];

  var Music = {
    on: false,
    mood: 'attract',
    beat: 0,
    nextTime: 0,
    timer: null,
    tempo: 84
  };

  function scheduleBeat(t, beat, mood) {
    var bar = Math.floor(beat / 4) % PROG.length;
    var chord = PROG[bar];
    var inBar = beat % 4;

    /* pad: one long chord per bar */
    if (inBar === 0) {
      var dur = (60 / Music.tempo) * 4 * 1.02;
      for (var i = 0; i < chord.length; i++) {
        var f = chord[i] * (mood === 'play' ? 1 : 1);
        tone({ freq: f, dur: dur, type: (i === 0 ? 'sine' : 'triangle'),
               gain: (i === 0 ? 0.055 : 0.022), attack: Math.min(1.1, dur * 0.42), lp: 1400, delay: 0, bus: A.musicBus });
        /* gentle detune shimmer */
        tone({ freq: f * 1.004, dur: dur * 0.96, type: 'sine',
               gain: 0.012, attack: dur * 0.5, lp: 1900, bus: A.musicBus });
      }
    }

    /* bells — sparse melody, pentatonic */
    var p = (mood === 'play' ? 0.42 : 0.3);
    if (Math.random() < p) {
      var n = BELLS[Math.floor(Math.random() * BELLS.length)];
      tone({ freq: n, dur: 1.5, type: 'sine', gain: mood === 'play' ? 0.045 : 0.038,
             attack: 0.01, lp: 4200, bus: A.musicBus });
      tone({ freq: n * 2, dur: 1.0, type: 'sine', gain: 0.012, attack: 0.01, lp: 6000, bus: A.musicBus });
    }

    /* pulse layer only while playing */
    if (mood === 'play') {
      tone({ freq: chord[0] * 2, dur: 0.24, type: 'sine', gain: 0.045, attack: 0.01, lp: 520, bus: A.musicBus });
      if (inBar === 2) noise({ freq: 6800, q: 0.9, gain: 0.014, dur: 0.06, bus: A.musicBus });
    }
  }

  function tick() {
    if (!A.ready || !Music.on) return;
    var lookahead = 1.0;
    var spb = 60 / Music.tempo;
    while (Music.nextTime < A.ctx.currentTime + lookahead) {
      scheduleBeat(Music.nextTime, Music.beat, Music.mood);
      Music.nextTime += spb;
      Music.beat++;
    }
  }

  A.music = {
    start: function (mood) {
      A.init(); A.resume();
      Music.mood = mood || 'attract';
      Music.tempo = (Music.mood === 'play') ? 100 : 84;
      if (Music.on) return;
      Music.on = true;
      Music.nextTime = now() + 0.15;
      A.musicBus.gain.cancelScheduledValues(now());
      A.musicBus.gain.setValueAtTime(A.musicBus.gain.value, now());
      A.musicBus.gain.linearRampToValueAtTime(1.0, now() + 2.4);
      Music.timer = setInterval(tick, 200);
      tick();
    },
    setMood: function (mood) {
      if (Music.mood === mood) return;
      Music.mood = mood;
      Music.tempo = (mood === 'play') ? 100 : 84;
    },
    stop: function () {
      if (!Music.on) return;
      Music.on = false;
      if (Music.timer) { clearInterval(Music.timer); Music.timer = null; }
      if (A.ready) {
        A.musicBus.gain.cancelScheduledValues(now());
        A.musicBus.gain.setValueAtTime(A.musicBus.gain.value, now());
        A.musicBus.gain.linearRampToValueAtTime(0, now() + 1.2);
      }
    }
  };

  A.isMusicOn = function () { return Music.on; };

  global.addEventListener('visibilitychange', function () {
    if (!A.ctx) return;
    if (document.hidden) { A.ctx.suspend().catch(function () {}); }
    else { A.ctx.resume().catch(function () {}); }
  });

  NP.audio = A;
})(window);
