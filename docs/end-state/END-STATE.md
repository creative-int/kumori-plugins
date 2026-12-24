# End state

This file says what "done" means for kumori plugins. The work is in [ITEMS.md](./ITEMS.md), the progress in [PROGRESS.md](./PROGRESS.md).

## What this is for

kumori turns a photo into a die-cut sticker: **image + style in → sticker out.** There is no prompt.

This repo is the way in for people who work with an agent. Someone finds kumori in Claude Code, Codex, Cursor, VS Code or another client, installs it, signs in once, hands over a photo and gets a sticker. The repo holds the plugin, the setup files for each client and one skill that teaches the agent the loop. The server lives elsewhere.

## When it is done

1. **Every printed step works.** Someone follows the README in their client, signs in and gets a sticker, without searching for a missing step and without losing settings they already had.
2. **The person decides about their photo.** They are told that it is sent to kumori, they read the consent text themselves, and nobody accepts for them.
3. **Nobody pays twice.** A slow, lost or refused answer never leads to a second paid sticker by accident.
4. **The skill is enough.** An agent that has read nothing else completes the loop, stops when it should, and says plainly what kumori cannot do.
5. **What is written is what the server offers.** Tool names, inputs and sign-in are compared with a record of the real server, and the record with the server itself.
6. **A wrong change is refused with its reason.** That covers a broken manifest, a hand edit, a stray file, a credential, a prompt, and a fix without a new version.
7. **People receive only the plugin.** One folder is installed. Everything else stays here.
8. **A fix reaches the people who installed.** The version changes with every change to that folder, and the update is rehearsed.
9. **A contributor needs one page.** AGENTS.md has the rules, the map, the gates and the release steps.

## How it is proven

| Word in the items | What it means here |
|---|---|
| unit, contract | A named test in `pnpm verify`. A run in which no test ran is a failure. |
| sim | The real client program, or a fresh agent that has read only the skill, against a local model of the server. |
| e2e | An install of this checkout with the real client program in a throwaway home. |
| visual | A picture that somebody other than the author looked at. |
| live, human | The real server, GitHub, or a person. These cannot be settled on this branch. |

A proof against the model shows that these files are right for a server that behaves as recorded. It does not show that the real server behaves that way. KUMORI-PLUGINS-002 closes that gap, and its first step takes a minute.

Whoever builds something does not sign it off. Every receipt names the commit, the command and who ran it.

## Decisions taken

| Decision | Reason |
|---|---|
| Install one folder, `plugins/kumori/` | The repository root also holds tests, tools and these documents, and today all of it is installed. The sibling atoi-plugins repo has the same shape. |
| Keep each client's own manifest inside that folder | Newer clients read the portable file, older ones only their own. The files are generated, so keeping them costs nothing. |
| Stay on Agent Plugins 1.0.0 | Codex 0.180.0 refuses a manifest that names 1.1.0. |
| Use a standard schema validator | The hand-written copy of the rules missed two invalid manifests. |
| Do not copy Cursor's schema into the repo | It carries no licence. The allowed fields are tested instead. |
| Keep the record of the server's offer free of anything that is not public | This repository is public. |

## Decisions for the owner

| Question | Recommendation |
|---|---|
| Release the address fix alone, as version 0.1.1, once the first step of KUMORI-PLUGINS-002 matches | Yes, now. It is three commits: 4923aed, 5603bd6 and ee90ddf. They apply to main as it is, and all gates pass. Without them nobody can sign in from Claude Code. |
| Merge the rest of the branch as version 0.2.0 when it is finished | Yes. The new folder, the checks and the new words belong together, so people update once more and not three times. |
| Close pull request 1 | Yes. It moves the checks of a public repository to a self-hosted machine, and the checks here take seconds on GitHub's own. |
| Require the `verify` check on main (KUMORI-PLUGINS-019) | Yes. People install from main. |
| Switch on private vulnerability reporting (KUMORI-PLUGINS-055) | Yes. |
| Publish the registry entry from this repository (KUMORI-PLUGINS-045) | Yes, after 0.2.0 is on main. The file and its checks are here. |
| The icon with transparent corners (KUMORI-PLUGINS-047) | Take the candidate, which changes only the corners. |
| `No prompts` in plugin lists (KUMORI-PLUGINS-051) | Leave it out of the short text and keep it everywhere else. A list should say what you get. |

Two texts for the last question, each short enough for every store:

- "Turn a photo into a die-cut sticker. Send a picture, pick a kumori style, get the sticker back."
- "Turn a photo into a die-cut sticker: send a picture, pick a style, get it back. No prompts."

## Work in flight elsewhere

Pull request 1 is the only open one. It edits `.github/workflows/verify.yml` and nothing else. Nothing from it is taken over here.

## Order of work

1. **The address.** KUMORI-PLUGINS-001 alone, with a new version, so that it can be released before everything else.
2. **The ground.** Functions with tests, the folder, client data in one place, real schemas (018, 021, 038, 016 and the smaller items on the generator).
3. **The proof.** The record, the local model and the install proof (007, 022, 008).
4. **The words.** The skill, the README and the listings, rehearsed with fresh agents (003, 004, 005, 014 and the P2 items on the skill).
5. **The release.** Version gate, CI, toolchain, guide, registry workflow (009, 054, 048, 052).
6. **The close.** A fresh reader scores all twelve dimensions, a sample of receipts is run again, and what waits on others is listed with its exact step.
