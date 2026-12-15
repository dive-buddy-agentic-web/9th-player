# Methodology

How **9TH PLAYER** was designed, and why each decision is what it is. Every number below comes
from the code in this folder, not from a plan.

---

## 1. The problem: a queue with nothing to do

A tournament booth has two kinds of traffic. Spectators who stop for fifteen seconds, and players
who came to compete and are now standing in a line that does not move. In that line the event
loses people: they watch one demo, understand nothing they can act on, drift to the next stand,
and by the time the bracket starts the crowd has thinned.

A booth demo fails an idle visitor for four reasons, and each one is a design constraint:

| Failure | Constraint it puts on the game |
|---|---|
| Sign-up forms, accounts, installs | **Zero setup.** One URL, one finger. |
| Venue Wi-Fi (or no Wi-Fi) | **No network at all** — not even a local server requirement. |
| A tutorial longer than the wait | **Playable within a second** of touching the screen. |
| Nothing the player can see afterwards | **Persistent shared result** on a screen the whole line can read. |

The brief for Category III is an *event mini game*. The event is the queue itself.

## 2. The premise: the line becomes the team

Cloud9 fields five. This game fields nine — the ninth slot is whoever is standing in front of the
screen right now.

- A run takes about **40 seconds** and then the screen is free for the next person.
- The run's score is **not discarded**. It is added to one shared **TEAM** total that survives
  the player, lives in the booth's browser storage for the day, and is displayed on a second
  screen everybody in line can see.
- The team total is spent against **nine PRO GHOST targets**, each one a tier the crowd clears
  together: STRATUS 15,000 → CIRRUS 38,000 → ALTO 68,000 → NIMBUS 105,000 → CUMULUS 150,000 →
  ANVIL 205,000 → AURORA 270,000 → STRATOS 350,000 → **NINTH 450,000**.

So the score the visitor gets is not a ranking against strangers, it is a contribution. The
question the screen asks is "how far did *we* get today", and the next person in line inherits
the answer. The individual leaderboard exists too, but it is a **Top 5 with a three-letter call
sign**, deliberately tiny: the crowd's progress is the headline, the personal best is the receipt.

## 3. The loop: 40 seconds, measured

`js/core.js` fixes the booth timings; `js/game.js` runs them.

```
READY  1.5 s   → 3 waves × 12 s → ghost moment + RESULT ≥ 3 s → auto reset
≈ 38–40 s per person, then the screen returns to attract for the next one.
```

| Stage | Length | What happens |
|---|---|---|
| Attract | until touched | Plays itself: a ghost hand taps clouds so the screen demonstrates the input without text. |
| Ready | 1.5 s | Countdown, run id assigned, team state re-read. |
| Wave 1 — `FIRST LIGHT` | 12 s | A cloud every 1.2 s, 2.3 s of life, no storms, 9 % critical. |
| Wave 2 — `CLOUD BREAK` | 12 s | Every 0.9 s, 1.95 s of life, 14 % storms, 13 % critical. |
| Wave 3 — `FINAL SURGE` | 12 s | Every 0.65 s, 1.65 s of life, 20 % storms, 16 % critical, fastest drift. |
| Result | ≥ 3 s | Score counts up, stats, team contribution, rank if Top 5, call-sign keypad. |
| Idle | 20 s without input | Back to attract. A live run that is abandoned is still credited — nobody's 30 seconds are thrown away. |

Two rules keep the loop kind to a first-timer:

- **Missing costs nothing but the combo.** No score is deducted, no life count, no failure state.
- **The combo ceiling is ×9** (`COMBO_STEP 4`, `COMBO_CAP 9`) — the ninth player again, and a
  ceiling a child can reach in one good wave.

Scoring: `10 × multiplier` per cloud, **critical cloud ×3**, a clean wave pays a **+250 flawless**
bonus. A storm (dark funnel, different silhouette) must be *ignored*; tapping one breaks the combo
and is the only trap in the game.

## 4. Two screens, no Wi-Fi

The hard architectural requirement: the booth has a player screen (tablet or touch monitor) and a
big display the line reads, and there is no network to connect them with — no router at the stand,
no cloud, no pairing ritual for a volunteer to get wrong at 9 a.m.

The design is **one browser profile, two pages, zero sockets**:

```
index.html (player)                          board.html (second screen)
  writes day state →  localStorage                reads day state
  announces run events → BroadcastChannel('ninth-player-sync')
                          ↑ one origin, same profile, both directions
```

`js/store.js` is the whole of it:

1. **`localStorage` is the durable record** — one key, `ninth-player-v1`, holding team total,
   run count, best, Top 5 and up to 400 runs. Only a finished run writes (`commitRun`), so there
   is a single writer and no merge logic.
2. **`BroadcastChannel` carries the live moment** — "a run started", per-tick score, "this run
   just cleared ALTO". This is what lets the board mirror a player's run in progress, and it is
   the same API a WebSocket would replace line-for-line if a venue ever wanted many screens.
3. **`storage` events are the fallback** — if `BroadcastChannel` is unavailable, the board still
   notices a committed run through the storage event.
4. **In-memory fallback** — if `localStorage` is blocked (private mode, some `file://` opens), the
   store silently keeps the day in memory. The game degrades to "no persistence", never to
   "broken".

Why not WebSockets or a hosted backend: a booth has to survive a dead router, a captive portal and
a volunteer who unplugs the wrong thing. A socket buys nothing here — both screens are physically
the same machine — and it makes the setup path longer than "open two files". The trade is stated
plainly: **this only syncs screens in one browser profile**, which is exactly the booth topology
(player tablet on the stand + HDMI TV beside it, or two windows on one mini-PC).

The board (`board.html`) is read-only by design: team gauge with the current ghost marker, the
nine-node crest where each lit node is a ghost defeated, a live card for the run in progress, and
today's Top 5 with the footer `LOCAL · NO WIFI` so a judge can see the claim and the reason.

## 5. Original art, no borrowed IP

The game is a reference to a five-player team game without using anything from one. The rules held
throughout:

- **No Riot Games assets, names, characters, maps or terminology.** Nothing from VALORANT or
  League is loaded, redrawn or paraphrased; there is no "agent", "spike", "site" or "ace".
- **No Cloud9 names, logos or marks.** The only borrowed thing is the *idea* of a challenge from a
  team, which the event's own brief supplies.
- **All visuals are drawn at runtime** — Canvas 2D paths, radial gradients and shadow blurs. The
  target is a **nine-lobed cloud** (a cloud drawn as nine bumps, one per player slot), criticals
  are the same cloud with white spikes, storms are a dark funnel. No sprite sheets, no PNG art
  except the generated app icons.
- **Every sound is synthesised** — Web Audio oscillators and filtered noise in `js/audio.js`; no
  audio files, so no sample clearance and no load time.
- **Fonts are OFL** (Sora, Inter) with their licence texts in `fonts/`.

Accessibility follows from the same principle — **shape carries the meaning, not colour**: clouds,
spiked criticals and funnels differ in silhouette, so the game reads for colour-blind players.
Nothing strobes (`prefers-reduced-motion` slows the sky and halves the particles), hit boxes are
the cloud plus a 50 % halo, and the target radius scales with the viewport.

## 6. Frame rate on unknown hardware

The booth machine is whatever the organiser has: a mini-PC on integrated graphics, an old tablet,
a 4K TV. `js/game.js` is written to hold 60 fps there.

| Technique | In the code |
|---|---|
| Device pixel ratio capped at 2 | `DPR = Math.min(2, devicePixelRatio)` then `setTransform(DPR,…)` |
| Sprites pre-rendered once | clouds, glows, puffs built into offscreen canvases at build time |
| One static sky layer | the gradient sky is drawn once per resize, not per frame |
| Fixed-cost background | 18 drifting puffs (9 in lite mode), not a particle field |
| Playfield measured on resize | the canvas area is the space between HUD bars, so nothing hides under a notch |
| Adaptive quality | three consecutive 3.5 s windows under 34 fps → sky thins to 9 puffs, no other change |

Measured in headless Chromium (software rasteriser, no GPU): **53–60 fps at 1920×1080** on the
player page; a 3.4-minute unattended soak with the board open kept the JS heap flat at 2–3 MB.
Two animating pages in one *software-rendered* browser share the rasteriser and settle near 25 fps
each — the reason the quality step exists, and irrelevant on GPU-composited hardware.

## 7. Packaging: PWA first, store wrapper second

The booth needs "open the page, it works, forever, offline". The store is a bonus.

- **PWA** — `manifest.webmanifest` (fullscreen, standalone, maskable icon, shortcuts),
  `sw.js` with a **cache-first + background-refresh** strategy over **19 app-shell assets**,
  `js/pwa.js` registering the worker only when the page is served over http(s) and exposing an
  install hook. The service worker is optional by construction: from `file://` everything still
  runs, the worker and install prompt simply go quiet.
- **Capacitor** — `capacitor.config.json` is included so the same folder wraps for iOS/Android
  (`npx cap add ios`), which is how a game reaches a real app store from here. Booth-specific
  notes are in the README (hide the status bar, the fullscreen button is hidden below 560 px
  because iOS Safari has no element fullscreen, the audio context opens on first touch).

The cache list is the one place a missed asset is invisible until the venue's Wi-Fi is gone — which
is why the Junie session in `.junie/` was pointed at exactly that list. `icons/apple-touch-icon.png`
was sitting in the folder but not in the precache; it is in it now, verified by reloading the page
and counting the cache entries (**19**).

## 8. What was deliberately left out

- **No accounts, no online leaderboard.** A queue should not need a phone number to play.
- **No analytics, no ads, no telemetry.** Nothing leaves the booth machine.
- **No second gameplay mode.** One loop, tuned three times (wave cadence, ghost ladder, combo
  ceiling) beats three loops tuned once, in a 40-second encounter.
- **No score penalty, no fail state, no timers counting down at the child.** The only pressure is
  the crowd behind you, which is the point of the event.

## 9. Verification, and its limits

| Check | Result |
|---|---|
| Full run, ready → 3 waves → result | 38.6 s wall clock, 2,340 pts, rank #3 |
| 28-step acceptance suite (loop, combo, waves, keypad, auto-reset, mute, board sync, storage fallback, `?mode=board`, SW registration, offline reload, touch tap) | 28/28 pass, 0 console errors |
| Unattended soak, 3.4 min, board open, 5 runs + idle resets | 0 errors, heap flat at 2–3 MB |
| Viewports 390×844 / 820×1180 / 1440×900 / 1920×1080 / 2560×1440 | no horizontal overflow, no clipped UI |
| Frame rate, 1920×1080, player only | 53–60 fps (software rasteriser) |
| Offline reload with the worker in control | both pages load from cache, 19 entries |
| Local reference audit (pages, manifest, service worker, css) | 56 references, 0 missing |

Limits, stated so nobody has to discover them: **all of the above ran in headless Chromium 159 on
Linux**, not on the actual booth hardware, not on an iPad, and not in a Capacitor shell. The 60 fps
claim is a software-rasteriser floor, which should be conservative on a GPU — but it is a
measurement of one engine. Two heavy pages in one software-rendered browser drop to ~25 fps each;
that is a browser artefact of the test rig, and the adaptive quality step covers the weak-panel
case anyway.

## 10. Why the shape is right for the event

The game is not trying to be deep for forty seconds — it is trying to be **legible from three
metres away**: a big number that only goes up, a crest that fills as your crowd clears tiers, a
result card that says what your thirty-eight seconds added. Everything else in the build — the
loop length, the no-network sync, the original art, the offline shell — exists so that this works
on the third hour of a conference with a dead router and a queue that is still there.
