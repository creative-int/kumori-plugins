# Progress

Newest first. Times are UTC.

## 2026-12-24: the address

- Built: every file names the `/mcp` address, from one constant, with version 0.1.1 (4923aed, 5603bd6, ee90ddf).
- Checked by a second agent in throwaway homes against a local server whose metadata names `/mcp`. Claude Code 2.1.358 refuses to sign in at the old address and opens the sign-in page at the new one, both as a plugin and by command. Codex 0.180.0 opens it with either address. An installed 0.1.0 moves to 0.1.1 with the two commands in the README.
- Corrected on the way: 4923aed named a local test address in AGENTS.md. 5603bd6 repairs it and adds a test, so the two belong together.
- Not done: nobody has completed a sign-in, and the live metadata has not been read.

## 2026-12-24: definition

- Read all 35 tracked files, the pull request, the workflow runs and the public documentation of each client. Ten agents read, tried and cross-checked; every finding was checked by someone who had not made it.
- Baseline at `1065a86`: all gates pass, 60 of 165 deliberately broken trees are caught, and 4 of 12 install claims fail against a local model.
- Defined 61 items: 2 P0, 20 P1, 36 P2, 3 P3.
- Not possible here: `mcp.kumori.camera`, `kumori.camera` and `agent-plugins.org` are blocked by the network rules of the build environment. No statement in these documents rests on the live server.
