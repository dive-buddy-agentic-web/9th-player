/* =========================================================================
   9TH PLAYER — shared local store (offline only)
   localStorage persistence + BroadcastChannel live sync.
   Exposes window.NP.store
   ========================================================================= */
(function (global) {
  'use strict';
  var NP = global.NP || (global.NP = {});
  var C = NP.core;
  var KEY = C.STORE_KEY;
  var CHANNEL = C.CHANNEL;

  var mem = {};   /* fallback when localStorage is blocked (private mode / file://) */

  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return (k in mem) ? mem[k] : null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  };

  function empty() {
    return { v: 1, team: 0, ghosts: 0, totalRuns: 0, best: 0, top: [], runs: [], updated: 0 };
  }

  function normalize(s) {
    s = s || {};
    var o = empty();
    o.team      = Number(s.team) || 0;
    o.totalRuns = Number(s.totalRuns) || 0;
    o.best      = Number(s.best) || 0;
    o.top       = Array.isArray(s.top) ? s.top.slice(0, 5) : [];
    o.runs      = Array.isArray(s.runs) ? s.runs.slice(-400) : [];
    o.updated   = Number(s.updated) || 0;
    o.ghosts    = C.ghostsFor(o.team);
    return o;
  }

  function load() {
    var raw = LS.get(KEY);
    if (!raw) return empty();
    try { return normalize(JSON.parse(raw)); } catch (e) { return empty(); }
  }

  function save(st) {
    st.updated = Date.now();
    LS.set(KEY, JSON.stringify(st));
    return st;
  }

  /* Add one finished run to the shared day state.
     Returns { rank, entry, ghostsBefore } (rank 0 = not in top 5). */
  function commitRun(run, acc) {
    var st = load();
    var ghostsBefore = st.ghosts;
    st.team += run.score;
    st.totalRuns += 1;
    st.best = Math.max(st.best, run.score);
    st.ghosts = C.ghostsFor(st.team);

    var entry = {
      id: run.id, name: run.name, score: Math.round(run.score),
      combo: run.bestCombo, acc: Math.round(acc * 100), crit: run.crit,
      ts: Date.now(), seq: run.seq
    };
    st.top.push(entry);
    st.top.sort(function (a, b) { return b.score - a.score; });
    st.top = st.top.slice(0, 5);

    var rank = 0;
    for (var i = 0; i < st.top.length; i++) if (st.top[i].id === entry.id) rank = i + 1;

    st.runs.push(entry);
    if (st.runs.length > 400) st.runs = st.runs.slice(-400);
    if (!st.best || st.best < entry.score) st.best = entry.score;

    save(st);
    return { st: st, entry: entry, rank: rank, ghostsBefore: ghostsBefore };
  }

  function rename(id, name) {
    var st = load();
    var i;
    for (i = 0; i < st.top.length; i++) if (st.top[i].id === id) st.top[i].name = name;
    for (i = 0; i < st.runs.length; i++) if (st.runs[i].id === id) st.runs[i].name = name;
    save(st);
    return st;
  }

  function resetDay() { LS.del(KEY); return empty(); }

  function seedTeam(team) {
    var st = load();
    st.team = Number(team) || 0;
    st.ghosts = C.ghostsFor(st.team);
    save(st);
    return st;
  }

  function addTeam(delta) {
    var st = load();
    st.team += Number(delta) || 0;
    st.ghosts = C.ghostsFor(st.team);
    save(st);
    return st;
  }

  /* ---- live channel ------------------------------------------------ */
  var bc = null, ok = false, handlers = [];
  try {
    if ('BroadcastChannel' in global) {
      bc = new BroadcastChannel(CHANNEL);
      ok = true;
      bc.onmessage = function (ev) {
        for (var i = 0; i < handlers.length; i++) {
          try { handlers[i](ev.data); } catch (e) {}
        }
      };
    }
  } catch (e) { ok = false; }

  function post(msg) {
    if (ok) { try { bc.postMessage(msg); } catch (e) {} }
  }
  function onMessage(fn) { handlers.push(fn); }
  function watchStorage(fn) {
    global.addEventListener('storage', function (e) { if (e.key === KEY) fn(); });
  }

  NP.store = {
    empty: empty, normalize: normalize, load: load, save: save,
    commitRun: commitRun, rename: rename, resetDay: resetDay,
    seedTeam: seedTeam, addTeam: addTeam, LS: LS,
    post: post, onMessage: onMessage, watchStorage: watchStorage,
    channelOk: ok
  };
})(window);
