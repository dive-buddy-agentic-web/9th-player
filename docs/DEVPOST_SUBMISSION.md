# Devpost submission — 9TH PLAYER

Copy-paste text for the Cloud9 × JetBrains *Sky's the Limit* Hackathon 2026 submission form
(https://cloud9.devpost.com/). Every field below matches the order of the Devpost form.

**Every link is filled in — no placeholders left.**

> **Submitted 2026-12-16** — https://devpost.com/software/9th-player (submission id `1351425`, `draft: false`, Category 3 + JetBrains bonus). Editable until the deadline (2027-01-12 14:00 EST / 2027-01-13 04:00 KST).

| Field | Value |
|---|---|
| Demo video (YouTube, public, 2:21) | `https://youtu.be/z65xNnOJjCc` |
| Live player | `https://dive-buddy-agentic-web.github.io/9th-player/` |
| Board (2nd screen) | `https://dive-buddy-agentic-web.github.io/9th-player/board.html` |
| Source | `https://github.com/dive-buddy-agentic-web/9th-player` |

Category to select: **Category 3 — Event Mini Game** (one category only).

---

## Project name

```
9TH PLAYER
```

## Elevator pitch (200 characters max)

```
A 40-second booth game where the queue becomes the team: every visitor's score stacks into one shared TEAM meter on a second screen. No accounts, no Wi-Fi, no install — open the page and tap.
```

## Thumbnail / video

Upload `docs/screenshots/01_attract.jpg` or `docs/screenshots/09_celebration.jpg` as the thumbnail.
Video URL: `https://youtu.be/z65xNnOJjCc` (public on YouTube, 2:21 — the local master is `docs/9th_player_demo.mp4`, 2:21, 1080p30, English narration, captions in `docs/9th_player_demo.srt`).

## About the project

Paste the block below into the *About the project* field (Markdown is rendered).

```markdown
### Inspiration

Every esports booth has the same thirty minutes: a demo that a visitor understands in fifteen seconds and cannot do anything with, and a queue of people who came to compete and are now standing still. In that line the event loses people — they watch one demo, drift to the next stand, and by the time the bracket starts the crowd has thinned.

The Category 3 brief asks for a game for the queue. So the queue became the game's subject. Cloud9 fields five; this one fields nine — the ninth slot is whoever is standing in front of the screen right now.

### What it does

**9TH PLAYER** is a 40-second, one-finger booth mini game. You tap clouds, you leave storms alone, and the run ends by itself.

- **The loop:** `READY 1.5 s → 3 waves × 12 s → RESULT ≥ 3 s → auto reset` — about 40 seconds per person, then the screen is free for the next one in line. No tutorial: the first screen says *TAP THE CLOUDS*, and attract mode plays itself with a ghost hand so the input is demonstrated without any text.
- **Three waves, rising pressure:** `FIRST LIGHT` (a cloud every 1.2 s) → `CLOUD BREAK` (0.9 s, storms appear) → `FINAL SURGE` (0.65 s, fastest drift).
- **Scoring:** 10 points × a combo multiplier that climbs from ×1 to ×9, critical clouds (white spikes) are worth ×3, a clean wave pays a +250 flawless bonus. Storms are dark funnels — tapping one breaks your combo, ignoring one is the correct play. Missing costs you the combo and nothing else: no score penalty, no lives, no fail state, so a child mashing the screen still has a good time.
- **The team meter (the point of the game):** your score is not thrown away when you walk off. It is added to one shared **TEAM** total that lives in the booth's browser storage for the day and is displayed on a second screen everyone in line can see. That total is spent against **nine PRO GHOST targets** — STRATUS 15,000 → CIRRUS 38,000 → ALTO 68,000 → NIMBUS 105,000 → CUMULUS 150,000 → ANVIL 205,000 → AURORA 270,000 → STRATOS 350,000 → **NINTH 450,000**. The question the screen asks is not "where do I rank" but "how far did *we* get today", and the next person inherits the answer.
- **The receipt:** the result card shows your score, best combo, accuracy, criticals, what you added to the team, your rank if you made today's Top 5, and a three-letter call sign you enter on an on-screen keypad. The individual leaderboard is deliberately tiny — the crowd's progress is the headline.
- **Booth manners:** 20 seconds without input returns to attract for the next visitor; a run abandoned mid-way is still credited; `M` mutes everything for a loud hall; `D` opens a booth bar with *RESET DAY* and a CSV export of every run; `F` goes fullscreen.

### How we built it

**No accounts, no network, no install, no build step.** The whole game is static files: two HTML pages, two stylesheets, six small ES5-friendly modules on one namespace (`window.NP`), Sora and Inter as variable fonts, and SVG/PNG icons. Zero dependencies, zero bundler — it also runs straight from `file://`.

**Two screens with no Wi-Fi.** The booth topology is a player tablet on the stand and an HDMI TV beside it, on the same machine, at a venue whose router may be dead by hour three. So the sync is *one browser profile, two pages, zero sockets*: `localStorage` (one key, `ninth-player-v1`) is the durable day record written only when a run is committed, and `BroadcastChannel('ninth-player-sync')` carries the live moment — run start, per-tick score, "this run just cleared ALTO" — to `board.html`. `storage` events are the fallback when `BroadcastChannel` is unavailable, and if `localStorage` is blocked the store falls back to memory: the game degrades to "no persistence", never to "broken". A socket would buy nothing here (both screens are the same machine) and would make the setup path longer than "open two files".

**Original art, synthesised sound.** Everything is drawn at runtime in Canvas 2D: gradients, paths, shadow blurs, pre-rendered sprites. The target is a nine-lobed cloud — one bump per player slot; criticals are the same cloud with white spikes; storms are a dark funnel, a different silhouette, so the game still reads for colour-blind players. Every sound effect and the generative music are Web Audio oscillators and filtered noise — no audio files, nothing to clear, nothing to load. There are no Riot Games or Cloud9 assets, names, characters, maps or terminology anywhere in the build: no agent, no spike, no site, no ace. The design language is a sky.

**Holding 60 fps on unknown hardware.** Device pixel ratio capped at 2, sprites pre-rendered once, one static sky layer drawn on resize rather than per frame, a fixed-cost background of 18 drifting puffs, the playfield measured between the HUD bars on every resize (so nothing hides under a notch), and an adaptive step that thins the sky if three consecutive 3.5-second windows fall under 34 fps.

**Packaging.** It is already an installable PWA: a manifest (fullscreen, maskable icons, shortcuts), a service worker with cache-first + background refresh over a 19-asset app shell, and `js/pwa.js` registering the worker only over http(s) so `file://` still works. `capacitor.config.json` is included so the same folder wraps for iOS/Android and reaches a real app store.

### Challenges we ran into

- **The two-screen constraint was the whole design.** Every sync mechanism that needs a server, a router, or a pairing ritual adds one more thing a volunteer can get wrong at 9 a.m. Committing to `localStorage` + `BroadcastChannel` meant accepting a real limit — it syncs screens in one browser profile — and then stating that limit in the docs instead of hiding it.
- **Making a 40-second game legible from three metres away.** Early builds explained too much in text. The fix was to stop explaining: attract mode demonstrates the tap with a ghost hand, the team number only ever goes up, and the crest fills node by node so the crowd can see progress without reading a word.
- **Tuning for a first-timer without making it boring.** Three waves with different spawn cadence, life and drift; a combo ceiling of ×9 that a child can reach in one good wave; storms that punish greed but never the newcomer. We tuned one loop three times rather than shipping three loops tuned once.
- **The unglamorous bug:** the app-shell precache was missing `icons/apple-touch-icon.png`. A missing asset there is invisible until the venue's Wi-Fi is gone — exactly when it matters. It is in the list now, verified by reloading offline and counting the 19 cache entries.

### Accomplishments we're proud of

- A complete run — attract → ready → 3 waves → result → auto reset — measured at **38.6 s wall clock**, with a result card and a persistent team meter.
- A **28-step acceptance suite** (loop, combo, waves, keypad, auto-reset, mute, board sync, storage fallback, `?mode=board`, service-worker registration, offline reload, touch tap) passing **28/28 with 0 console errors** in headless Chromium.
- A 3.4-minute unattended soak with the board open — 5 runs plus idle resets — with **0 errors and a flat 2–3 MB JS heap**.
- **53–60 fps at 1920×1080** on a software rasteriser with no GPU, across viewports from 390×844 to 2560×1440 with no horizontal overflow and no clipped UI.
- Zero dependencies, zero build step, zero third-party assets, and a booth that works with the router unplugged.

### What we learned

A booth game is not a small game; it is a game with a different success condition. Depth does not matter — legibility at distance, a clean reset, and something to look at after your turn does. The team meter was the design decision that turned a personal score into a reason to stay in line and watch the next person play.

### What's next for 9TH PLAYER

- A booth kit: a launcher page, a printable setup card, and a second-display layout that a volunteer can set up in two minutes.
- Optional many-screen mode — the same `BroadcastChannel` calls replaced line-for-line with a WebSocket, for venues that do have a network and want a wall of screens.
- A day's-memory export for organisers (the CSV run log already exists) and a season mode that carries the ghost ladder across an event weekend.
- Capacitor builds for tablet-first booths, so the kiosk is an installed app rather than a browser tab someone can close.

### Try it out

- **Play (player screen):** https://dive-buddy-agentic-web.github.io/9th-player/
- **Second screen (booth board):** https://dive-buddy-agentic-web.github.io/9th-player/board.html — open it beside the game in the same browser to watch the live run, the team gauge and today's Top 5 mirror themselves with no network.
- **Source, docs and demo video:** https://github.com/dive-buddy-agentic-web/9th-player
- **Demo video (YouTube):** https://youtu.be/z65xNnOJjCc

A note for judges: the two-screen sync is a same-profile feature by design. To see it, open the player screen and `board.html` as two tabs or two windows of the same browser — the board follows a live run tick by tick, with no server and no Wi-Fi.

### Built with

`html5` `css3` `javascript` `canvas-api` `web-audio-api` `service-worker` `pwa` `broadcastchannel` `localstorage` `github-pages` `capacitor` `junie-cli` `jetbrains`
```

## Built with (tag list for the Devpost "Built with" field)

```
HTML5, CSS3, JavaScript, Canvas API, Web Audio API, Service Worker, Progressive Web App, BroadcastChannel API, localStorage, GitHub Pages, Capacitor, Junie CLI (JetBrains), JetBrains AI
```

## "Try it out" links

| Field | Value |
|---|---|
| Live demo | `https://dive-buddy-agentic-web.github.io/9th-player/` |
| Second screen | `https://dive-buddy-agentic-web.github.io/9th-player/board.html` |
| Code repository | `https://github.com/dive-buddy-agentic-web/9th-player` |
| Demo video (YouTube, public, ≤ 3 min) | `https://youtu.be/z65xNnOJjCc` |
| Methodology write-up | `https://github.com/dive-buddy-agentic-web/9th-player/blob/main/METHODOLOGY.md` |
| AI showcase (bonus entry) | `https://github.com/dive-buddy-agentic-web/9th-player/blob/main/AI_SHOWCASE.md` |
| Junie session transcripts | `https://github.com/dive-buddy-agentic-web/9th-player/tree/main/.junie` |

## Tooling explanation (JetBrains tools — required field)

Paste this block as the answer to *"Which JetBrains tools did you use, and what did you use each one for?"*

```markdown
**Junie CLI 26.12.2 (build 4327.4), headless and non-interactive — two sessions on 2026-12-16.**
Licence: JetBrains All Products Pack / AI Ultimate from the hackathon registration. The readable
session transcripts are committed in `.junie/`; the full account, including what the agent got
wrong, is in `AI_SHOWCASE.md`.

**Session 1 — audit of the finished front end.** The task asked Junie to check that `index.html`,
`board.html`, `manifest.webmanifest`, `sw.js` and the `js/` modules were consistent and free of
broken references. It read the pages, the manifest, the service worker and the modules, wrote its
own Python script to resolve **every local reference** in the pages, the manifest and the precache
list on disk (54 references, 0 missing), cross-checked the DOM ids the scripts reach for against
the markup, and tried `node --check` (no Node in the container) before parsing all seven scripts
with the JavaScript engine bundled with Playwright. Two results came back: one **false positive**
(`Sfx.onMute` is assigned inside `audio.js`, not exported as a key) and one **real defect** —
`icons/apple-touch-icon.png` existed in the folder but was missing from the `sw.js` precache list.
It then tried a runtime smoke test in Chromium, failed because that image's Chromium was missing
`libnspr4.so` / `libnss3.so` shared libraries, confirmed the cause with `ldd`, and reported the
limitation instead of papering over it.

**Session 2 — the fix.** A deliberately narrow task: add `./icons/apple-touch-icon.png` to the
`ASSETS` array in `sw.js` immediately after `./icons/maskable-512.png`, change only `sw.js`, and
re-verify the app shell. The agent verified with `file` that the icon is a real 180×180 PNG,
applied the one-entry patch (the whole diff is committed as
`.junie/sw-precache-apple-touch-icon.patch`), re-ran the reference sweep across six sources
(**56 occurrences: pages 21, manifest 8, `sw.js` 19, css 8**) and asserted the new entry appears
exactly once in the right position. Result: 0 missing.

**Where Junie was not used, and where it did not work — stated because the transcripts show it.**
The game itself was written by hand in a shell workspace: the 40-second loop, the nine-ghost
ladder, the scoring and combo rules, the nine-lobed cloud, the colour/legibility rules and the
two-screen sync were designed and play-tested by a human, not generated. Junie did not run inside
an IDE, and JetBrains Air was not used for the diff review — the one changed file was reviewed by
hand in a terminal diff. The runtime verification (service worker, frame rate, the 28-step suite)
was run from the shell afterwards, after a human fixed the missing shared libraries the agent had
reported. And the value of the sessions came from knowing what to ask: "audit the structure" only
found something because the prompt named the app shell and the offline list, and the second session
had to be one array, one entry, one file, because a broad "fix the service worker" invites a
rewrite of code whose whole value is that it has no dependencies and no build step.

**Everything else in the toolchain:** vanilla HTML/CSS/JavaScript with no framework or bundler,
Canvas 2D and the Web Audio API for all art and sound, a hand-written service worker and web app
manifest for offline play, and GitHub Pages for the live demo. JetBrains IDEs were not part of this
build; the JetBrains tool in this submission is Junie CLI, used for the audit and the fix above.
```

## Bonus prize entry (optional field)

Direct URL: `https://github.com/dive-buddy-agentic-web/9th-player/blob/main/AI_SHOWCASE.md` — the in-repository document of the two Junie CLI sessions, written to be read by JetBrains engineers: what the agent did, the false positive it produced, the browser it could not launch, and where a human still had to choose.

## Submission checklist

- [ ] Live demo URL returns HTTP 200 and the game is playable in a normal browser tab
- [ ] `board.html` opens beside it in the same browser and mirrors a run
- [ ] Repository is public, `LICENSE` (MIT) sits in the root and shows in the About panel
- [x] Demo video uploaded to YouTube as **public**, **≤ 3 minutes**, English narration — https://youtu.be/z65xNnOJjCc (2:21)
- [x] All placeholders in this file replaced and the file re-read once for leftovers
- [ ] Category 3 (Event Mini Game) selected — one category only
- [ ] Account and team details on Devpost filled in; submission made before **2027-01-12 11:00 PST (2027-01-13 04:00 KST)**, target 1/10 for buffer
