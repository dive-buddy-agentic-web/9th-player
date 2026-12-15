# `.junie/` — session evidence

Junie CLI sessions run against this project on **2026-12-16**, kept here as the tooling
evidence for the Sky's the Limit 2026 submission (Category III).

- CLI: **Junie 26.12.2 (build 4327.4)**, linux-amd64, non-interactive `--task` mode
- Run from the workspace shell with `--project …/9th-player --trust-project --max-steps 10`
- Authentication came from the environment (`$JUNIE_CLI_TOKEN`, issued at
  <https://junie.jetbrains.com/cli> after the hackathon's All Products Pack / AI Ultimate
  licence was registered). **No token, API key or credential is stored in this folder** — the
  transcripts below were copied from `~/.junie/sessions/<id>/transcript.md` and checked for
  secrets before being added.

| Session | Task | Outcome |
|---|---|---|
| [`session-261216-060102-1sii`](sessions/session-261216-060102-1sii/SESSION.md) | *Audit 9th-Player Codebase Structure and References* | 54 local references, 0 missing; DOM ids resolved; JS syntax parsed with Playwright's bundled engine; found `icons/apple-touch-icon.png` missing from the `sw.js` precache list |
| [`session-261216-060343-4oyq`](sessions/session-261216-060343-4oyq/SESSION.md) | *Add Apple Touch Icon to Precache and Verify App Shell References* | Edited **`sw.js` only** (+2 / −1, see [`sw-precache-apple-touch-icon.patch`](sw-precache-apple-touch-icon.patch)); re-checked 56 references, 0 missing |

Each session folder holds a short `SESSION.md` (what was asked, what changed, what it could and
could not verify) and the full `transcript.md`.

Both sessions finished `COMPLETED` with a single task each. The full `events.jsonl`,
`state.json` and checkpoints are **not** copied here: they carry the harness's internal
prompt/state payloads and are not needed to show what the agent did. The transcripts are the
complete human-readable record (every read, edit, command and result).

Verification done outside Junie, on the edited tree (headless Chromium via Playwright, served
over HTTP): service worker registers and takes control, the precache holds **19 entries**
including `./icons/apple-touch-icon.png`, and the page logs no console or page errors.
