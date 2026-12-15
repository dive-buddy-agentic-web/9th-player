# AI showcase — Junie CLI, what it actually did

This is the honest record of where an AI agent touched **9TH PLAYER**, with the sessions kept in
[`.junie/`](.junie/). Nothing here is a plan or a claim about what an agent *could* do: every
statement below is visible in a transcript in this repository.

The game's code was written by hand in a shell workspace, not by an agent. What the agent did was
**audit a finished front end and fix the one defect the audit found** — the unglamorous half of
shipping, which is where a coding agent is genuinely useful.

---

## Setup

| | |
|---|---|
| Tool | **Junie CLI 26.12.2** (build 4327.4), linux-amd64, headless, non-interactive |
| Licence | JetBrains All Products Pack / AI Ultimate, from the hackathon registration |
| Auth | token from <https://junie.jetbrains.com/cli>, passed as `--auth="$JUNIE_CLI_TOKEN"` from the shell environment. **The token is not in this repository**; the session transcripts were reviewed for secrets before being committed |
| Invocation | `junie --project …/9th-player --trust-project --max-steps 10 --task "…"` |
| Install note | the installer script aborts in this container on a missing `unzip`; the release archive was unpacked with Python's `zipfile` instead, and `--version` then reported the CLI normally |

## Session 1 — the audit (`session-261216-060102-1sii`)

**Task given:** *"Inspect the 9th-player codebase structure, check that index.html, board.html,
manifest.webmanifest, sw.js and js/\*.js modules are consistent with no broken references, and
report a concise audit."*

What it did, in order, from the transcript:

1. Read the two markup pages, the manifest, the service worker, the README and five of six `js/`
   modules — then wrote a Python script of its own to collect **every local reference** in the
   pages, the manifest and the `sw.js` list and resolve each one on disk: **54 references, 0
   missing**.
2. Cross-checked the DOM ids the scripts reach for against the ids in the markup (0 missing) and
   looked for helpers called across modules. This produced one **false positive**
   (`Sfx.onMute` is assigned inside `audio.js`, not exported as a key) and one **real finding**:
   `icons/apple-touch-icon.png` exists in the folder but is **not in the `sw.js` precache list**.
3. Tried `node --check` for syntax — no Node in the container. It then located the JavaScript
   engine bundled with Playwright and parsed all seven scripts with it: clean.
4. Tried a runtime smoke test in Chromium (service worker, shared storage, offline reload). It
   **failed**, and the session did not paper over it: the image's Chromium was missing
   `libnspr4.so` / `libnss3.so`, which it confirmed with `ldd` before reporting. It fell back to
   an HTTP check (all pages and scripts return 200) and finished with the static results.

That last point is the part worth keeping: the agent produced a **map of what it could and could
not verify**, including its own failed checks. A tool that only reports successes is worse than
useless for a submission like this.

## Session 2 — the fix (`session-261216-060343-4oyq`)

**Task given:** *"Add `./icons/apple-touch-icon.png` to the ASSETS precache array in `sw.js`,
immediately after `./icons/maskable-512.png`. Then re-verify the app shell: check that every local
reference in `index.html`, `board.html`, `manifest.webmanifest`, `sw.js` ASSETS and css `url()`
resolves to an existing file, and report the total reference count and any missing ones. Change
only `sw.js`. Report concisely."*

The change it made — the whole diff, [`sw.js` +2 −1](.junie/sw-precache-apple-touch-icon.patch):

```diff
-  './icons/maskable-512.png'
+  './icons/maskable-512.png',
+  './icons/apple-touch-icon.png'
```

Before editing it confirmed with `file` that the icon is a real 180×180 PNG and re-read the
markup so the check ran against current files; after editing it re-ran the reference sweep across
six sources — now **56 occurrences** (pages 21, manifest 8, `sw.js` 19, css 8) — and asserted both
that the new entry sits directly after the maskable icon and that it appears exactly once.
Result: **0 missing**. `node --check` was attempted and again unavailable; it said so.

## Where the agent was not used, and where it did not work

- **No IDE agent work.** Junie was not used inside an IDE, and JetBrains Air was not used for diff
  review in this build; the one file it changed was reviewed by hand in a terminal diff. The
  submission claims the CLI sessions only, because that is what exists.
- **No design or gameplay authorship.** Wave cadence, the ghost ladder, the nine-lobed cloud, the
  scoring, the colour/legibility rules: chosen by hand and by play-testing, not generated.
- **Runtime verification was not the agent's.** It could not launch a browser in this container.
  The service-worker and frame-rate checks in `docs/` were run afterwards from the shell by
  pointing `LD_LIBRARY_PATH` at a local copy of the missing shared libraries — a fix a human made
  after reading the agent's failure report.
- **One false positive** (`Sfx.onMute`) is left in the record rather than tidied away: cross-module
  call checking without executing the code will sometimes guess wrong, and the transcript shows
  the guess.

## What a human still had to bring

Knowing *what to ask*. "Audit the structure" produced a genuine defect only because the prompt
named the app shell and the offline list; a vaguer request would have produced a summary of the
README. The second session then had to be narrow — one array, one entry, one file — because a
broad "fix the service worker" invites a rewrite of working code in a project whose value is that
it has no dependencies and no build step.

## Reproduce

```bash
# archive unpacked once into tmp_9p/junie/junie-app
./junie-app/bin/junie --version            # Junie version: 26.12.2 (4327.4)
./junie-app/bin/junie --auth="$JUNIE_CLI_TOKEN" \
  --project ./9th-player --trust-project --max-steps 10 \
  --task "Add './icons/apple-touch-icon.png' to the ASSETS precache array in sw.js, immediately \
after './icons/maskable-512.png'. Then re-verify … Change only sw.js. Report concisely."
```

Sessions land in `~/.junie/sessions/<id>/` as `events.jsonl`, `state.json`, `summary.json` and a
readable `transcript.md`. The transcripts are what is committed under `.junie/sessions/`; the
event logs and state files were left out because they carry harness internals and no extra
evidence about the code.
