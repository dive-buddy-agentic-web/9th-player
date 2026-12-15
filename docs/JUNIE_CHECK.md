# Junie CLI — feasibility check (2026-12-16)

> **Status later the same day:** the hackathon licence and a CLI token arrived, and this folder is
> no longer the record of the tooling — two real sessions ran against this project. Read
> [`../AI_SHOWCASE.md`](../AI_SHOWCASE.md) and the transcripts in [`../.junie/`](../.junie/) for
> what Junie actually did. The note below is kept as written, as the install log that made those
> sessions possible.

Light check before the hackathon's JetBrains code arrives. No credentials were available,
so nothing here claims a Junie session: this only establishes whether the CLI can run in this
build environment at all.

## What was checked

| Step | Result |
|---|---|
| `which junie` | not installed |
| `node` / `npm` / `npx` | not present — no Node toolchain in this container |
| `java` | not present |
| `unzip` / `zip` | **not present** (only `tar`) |
| `curl -fsSL https://junie.jetbrains.com/install.sh` | downloads (38 KB script), but aborts: *"'unzip' is required to install Junie"* |
| Release metadata `update-info.jsonl` | reachable; latest **26.12.2 (build 4327.4)**, `linux-amd64` zip ≈ 136 MB |
| Download + extract with Python `zipfile` (bypassing `unzip`) | **works** |
| `./junie-app/bin/junie --version` | **`Junie version: 26.12.2 (4327.4)`**, exit code 0 |
| `./junie-app/bin/junie --help` | full CLI is there: `--task`, `--plan`, `--session-id`, `--resume`, `--fork-session`, `--max-steps`, `--allowed-tools`, `--project`, `--trust-project` |

So: **the Junie CLI is installable and runnable in this environment** once the archive is
unpacked without `unzip`. The installer script itself fails only on that missing tool.

## What blocks a real session

Authentication. `--help` lists:

```
-a, --auth=<text>   Authentication token, visit https://junie.jetbrains.com/cli to generate a token.
--service-account-id=<text>   JetBrains Console service account client ID.
```

A token needs a JetBrains account with an active licence — for this entry that means the
All Products Pack / AI Ultimate code that the hackathon issues **within 5 business days of
registering on Devpost**. Until then the CLI can start but cannot run a task.

## To do next (after the code arrives)

1. Generate the token at <https://junie.jetbrains.com/cli>.
2. From `9th-player/`: `junie --auth="$JUNIE_API_KEY" --task "…"` (or interactive `junie`).
3. Real sessions write `.junie/` **inside the project** — commit that folder as the tooling
   evidence the submission specifics ask for (`.idea` / `.junie` / `.air`).
4. Only then write the *Tooling explanation* and `AI_SHOWCASE.md`, describing what the agent
   actually did — no placeholder folder, no invented usage.

## Note for whoever runs this next

The unpacked CLI from this check lives at `tmp_9p/junie/junie-app/bin/junie` in the session
workspace (not part of this project, and not guaranteed to survive). Re-running the check costs
one download of a 136 MB zip.
