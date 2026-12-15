# 9TH PLAYER

**A 40-second booth mini game where the queue becomes the team.**
Sky's the Limit Hackathon 2026 — Category III (Event Mini Game).

Cloud9 fields five. This one field nine: every person who taps the screen becomes the next player,
and their score never disappears with them — it stacks into one shared **TEAM** meter that the whole
line pushes against nine **PRO GHOST** targets, on a second screen everyone can see.

No accounts, no network, no install. Open the page and play.

▶ **Play it now:** [**dive-buddy-agentic-web.github.io/9th-player**](https://dive-buddy-agentic-web.github.io/9th-player/) — the player screen, live on GitHub Pages ·
**Booth board (second screen):** [board.html](https://dive-buddy-agentic-web.github.io/9th-player/board.html) — open it beside the game in the same browser to watch the team meter move ·
**Source:** [github.com/dive-buddy-agentic-web/9th-player](https://github.com/dive-buddy-agentic-web/9th-player)

▶ **Watch the demo:** [**YouTube**](https://youtu.be/z65xNnOJjCc) — 2:21, 1080p30, English narration (same cut as [`docs/9th_player_demo.mp4`](docs/9th_player_demo.mp4)).

---

## What it does

| | |
|---|---|
| **Loop** | `READY 1.5 s → 3 waves × 12 s → RESULT 3 s → auto reset` ≈ **40 s per person** |
| **Waves** | `FIRST LIGHT` (cloud every 1.2 s) → `CLOUD BREAK` (0.9 s) → `FINAL SURGE` (0.65 s) |
| **Input** | One finger / one click. No tutorial, no button hunting. |
| **Scoring** | 10 pts × combo multiplier (×1…×9) · critical cloud ×3 · +250 flawless wave |
| **Combo** | +1 per cloud, resets on a miss, an empty tap, or a storm hit. No score penalty — kids welcome. |
| **Storms** | Dark funnel clouds: tapping one breaks the combo, ignoring one is correct play. |
| **Team meter** | Every run adds to one shared score, persisted locally. Nine ghost tiers, 15,000 → 450,000. |
| **Second screen** | `board.html` mirrors the live run, the team gauge and today's Top 5 — over a local channel, no Wi-Fi. |
| **Result card** | Personal score, best combo, accuracy, criticals, team contribution, rank — and a 3-letter call sign for the Top 5. |

Attract mode plays itself (a ghost hand taps clouds), so a screen with nobody in front of it still
sells the game. 20 seconds without input returns it to attract for the next person in line.

---

## Run it

**Hosted:** <https://dive-buddy-agentic-web.github.io/9th-player/> — the GitHub Pages build is this same folder, unchanged.

**Fastest locally:** double-click `index.html`. Everything is local files; no build step, no server, no CDN.

**Recommended (enables the PWA/offline install):** serve the folder over HTTP.

```bash
cd 9th-player
python3 -m http.server 8000
# player screen   → http://localhost:8000/index.html
# booth board     → http://localhost:8000/board.html
```

`index.html?mode=board` also redirects to the board, for kiosk launchers that take one URL.

### Booth setup

1. Player screen on the booth tablet/monitor (touch or mouse), press **F** for fullscreen.
2. Second screen / TV on `board.html` — same browser profile or the same machine, second display.
3. Both pages share one `localStorage` store and one `BroadcastChannel('ninth-player-sync')`;
   no router, no internet, no pairing.
4. Before doors open, press **D** and use `RESET DAY` to zero the board.
5. At the end of the day, `CSV` exports every run (`seq, id, call sign, score, combo, accuracy, criticals, time`).

### Controls

| Key | Action |
|---|---|
| tap / click | start, play, replay |
| `M` | mute (sound and music) |
| `F` | fullscreen |
| `Esc` | back to attract (a live run is still credited) |
| `D` | booth debug bar (reset day / +5,000 team / CSV) |
| `E` | export run log CSV |

---

## Screens

| | |
|---|---|
| `index.html` | attract → ready → play → result, canvas game, Web Audio |
| `board.html` | team gauge, nine-ghost crest, live run, Top 5 — the second screen |

---

## Structure

```
9th-player/
├── index.html               player screen (markup only)
├── board.html               booth board (markup only)
├── css/
│   ├── app.css              tokens, HUD, attract, result, keypad, responsive
│   └── board.css            second-screen layout
├── js/
│   ├── core.js              constants (ghosts, waves, tiers), math, formatting
│   ├── store.js             localStorage day state + BroadcastChannel sync
│   ├── audio.js             synthesised SFX and generative music (no audio files)
│   ├── game.js              player screen: loop, spawning, scoring, rendering
│   ├── board.js             board: gauge, crest, live feed, Top 5
│   └── pwa.js               service worker registration + install hook
├── fonts/                   Sora + Inter (variable, latin) with OFL licences
├── icons/                   SVG app icon + rendered PNGs (192/512/maskable/touch)
├── manifest.webmanifest     installable app metadata
├── sw.js                    offline app shell (19 precached assets)
├── capacitor.config.json    wrapper template for iOS/Android packaging
├── METHODOLOGY.md           design decisions and their evidence
├── AI_SHOWCASE.md           the Junie CLI sessions, stated plainly
├── LICENSE                  MIT
├── .nojekyll                serve the folder as-is on GitHub Pages
├── .junie/                  Junie CLI session evidence (transcripts, patch, no credentials)
└── docs/
    ├── 9th_player_demo.mp4  demo video (2:21, 1080p30)
    ├── 9th_player_demo.srt  the same captions as a subtitle file
    ├── DEVPOST_SUBMISSION.md  the submission text, field by field
    ├── JUNIE_CHECK.md       CLI install/feasibility note
    └── screenshots/         verification captures
```

Both variable fonts are under the SIL Open Font License 1.1 and are **not** covered by the MIT
licence above: `fonts/sora-var.woff2` is Sora, `fonts/inter-var.woff2` is Inter, and their licence
texts sit beside them as `fonts/OFL-Sora.txt` and `fonts/OFL-Inter.txt`.

Classic scripts, one namespace (`window.NP`), **zero dependencies**, zero build step.
Every file also works from `file://`; service worker and install metadata simply go quiet there.

---

## Fair play and accessibility

- **No flashing.** Nothing strobes; light changes are slow gradients, hits are soft expanding rings.
  `prefers-reduced-motion` slows the sky and calms the particles.
- **Shapes, not just colours.** Clouds, critical clouds (white spikes) and storms (dark funnel) differ
  in silhouette, so the game still reads for colour-blind players.
- **Forgiving hit boxes** — a tap counts within the cloud plus a 50 % halo, sized for fingers on a touchscreen.
- **Big targets on phones** — the target radius scales with the viewport, and the playfield is measured
  between the HUD bars on every resize, so nothing hides under a notch or a title bar.
- **No penalty for missing.** A child mashing the screen only loses their combo.

## Performance notes

Canvas uses `devicePixelRatio` (capped at 2), pre-rendered sprites for clouds and glows, one static
sky layer, and a fixed-cost background (18 drifting puffs). Verified at 60 fps at 1920×1080 in
headless Chromium; a 5-minute unattended soak (below) keeps a flat heap.

---

## PWA and app-store packaging

The game ships as an installable PWA already (`manifest.webmanifest` + `sw.js`, offline-first).

To wrap it for the App Store / Play Store with Capacitor:

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios
npx cap init "9TH PLAYER" com.ninthplayer.app --web-dir .
npx cap add ios
npx cap sync
npx cap open ios
```

`capacitor.config.json` is included with these values. Notes for the wrapper build:

- `display: fullscreen` in the manifest matches the booth intent; keep the status bar hidden in `Info.plist`.
- Fullscreen button is hidden below 560 px wide (iOS Safari has no element fullscreen); the Capacitor shell is already fullscreen.
- The Web Audio context is created on the first touch — required by both iOS and Android.

## Original art

All visuals are drawn in code (Canvas 2D paths, gradients, glows) and every sound is synthesised at
runtime. There are no image, font-ripped, or audio assets from any game, no Riot Games names,
characters, maps or terminology, and no Cloud9 marks. The design language is a sky: nine-lobed cloud
targets, cobalt and electric-cyan, a nine-node crest where each lit node is one ghost defeated.

## Documents

| | |
|---|---|
| [`METHODOLOGY.md`](METHODOLOGY.md) | Problem, 40-second loop, two-screen no-Wi-Fi architecture, original art, 60 fps and packaging decisions |
| [`AI_SHOWCASE.md`](AI_SHOWCASE.md) | What Junie CLI actually did, what it could not do, where it was wrong |
| [`docs/9th_player_demo.mp4`](docs/9th_player_demo.mp4) | 2:21 English demo, 1920×1080 / 30 fps, narrated and captioned (captions also as [`docs/9th_player_demo.srt`](docs/9th_player_demo.srt)) |
| [`docs/DEVPOST_SUBMISSION.md`](docs/DEVPOST_SUBMISSION.md) | The Devpost submission text: name, elevator pitch, About the project, Built with, Tooling explanation |
| [`LICENSE`](LICENSE) | MIT, © 2026 Jongbin Oh (@jenn) |

## JetBrains tooling

**Junie CLI 26.12.2** ran two non-interactive sessions against this project on 2026-12-16 and the
readable transcripts are committed in [`.junie/`](.junie/):

1. a static audit of pages, manifest, service worker and modules — 54 local references, 0 broken;
   DOM ids resolved; all seven scripts parsed; the one real finding was that
   `icons/apple-touch-icon.png` was missing from the `sw.js` precache list;
2. the fix for exactly that (one array, one entry, `sw.js` only) plus a re-verification sweep of
   **56 references, 0 missing**.

The agent could not launch a browser here, and the transcripts say so; the runtime checks in
`Tested` below were run outside Junie. No placeholder folder, no invented usage — see
[`AI_SHOWCASE.md`](AI_SHOWCASE.md) for the full account, including the false positive it reported
and the sessions it could not complete.

## Tested

Headless Chromium 159 (Playwright, software rendering) served over HTTP:

| Check | Result |
|---|---|
| Full run, ready → 3 waves → result | 38.6 s wall clock, 2,340 pts, rank #3 |
| 28-step acceptance suite (loop, combo, waves, keypad, auto-reset, mute, board sync, storage fallback, `?mode=board`, SW registration, offline reload, touch tap) | **28/28 pass, 0 console errors** |
| Unattended soak, 3.4 min, board open, 5 runs + idle resets | 0 errors, JS heap flat at 2–3 MB |
| Viewports 390×844, 820×1180, 1440×900, 1920×1080, 2560×1440 | no horizontal overflow, no clipped UI |
| Frame rate, 1920×1080, single page | 53–60 fps (software rasteriser, no GPU) |

Two animating pages in one *software-rendered* browser share the rasteriser and settle around 25 fps
each; the player alone at 1080p holds 53–60 fps. On GPU-compositing hardware both screens are cheap —
the adaptive quality step (thinner sky below 34 fps) is only there for weak panels.

Screenshots of every state are in `docs/screenshots/`. The captures show a **seeded demo day**
(48,210 team points / 23 runs) so the shared meter and the board look like a real afternoon;
the simulator's own run is the one marked `#3 TODAY 2,340`.
