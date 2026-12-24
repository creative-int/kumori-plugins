# Items

Generated from `items.json` by the fleet-10 validator. Do not edit.

| Dimension | Before | After | 10 means |
|---|---|---|---|
| product-truth | 4 |  | Every sentence about kumori here matches what a person or an agent meets: tools, consent, cost, sign-in and how far each client was tried. |
| correctness | 3 |  | Following any printed step connects, signs in and makes a sticker, and every manifest is valid for the program that reads it. |
| security-privacy | 5 |  | No file can carry a credential or an unlisted hook, people know where their photo goes and give their own consent, and there is a private way to report a problem. |
| data-safety | 4 |  | No printed step or skill instruction costs a person their settings, their credits or a finished sticker. |
| test-confidence | 3 |  | A wrong tree is refused with the reason, install steps are run, and the tool list is compared with the server. |
| architecture | 6 |  | One config, pure functions that render and check, and one folder that holds exactly what is installed. |
| interface-craft | 4 |  | The words and the icon in a plugin list tell a person what they get, at every size and on light and dark. |
| performance-cost | 6 |  | An install is small, the skill is short, checking a sticker has a pace and an end, and all gates finish within ten seconds. |
| agent-developer-experience | 5 |  | An agent with only the skill completes the loop and handles refusals, and a contributor needs only AGENTS.md. |
| operations | 3 |  | Releases reach people who installed, CI is pinned and required, and a change on the server is noticed. |
| documentation | 4 |  | A person finds cost, consent, install, sign-in and removal in order, and a contributor finds the rules, the map and the release steps. |
| fleet-alignment | 7 |  | The repo has the companion profile, the folder layout and the gates of its siblings, and differs only with a written reason. |

| Status | P0 | P1 | P2 | P3 |
|---|---|---|---|---|
| open | 2 | 20 | 36 | 3 |
| doing | 0 | 0 | 0 | 0 |
| built | 0 | 0 | 0 | 0 |
| verified | 0 | 0 | 0 | 0 |
| blocked | 0 | 0 | 0 | 0 |
| dropped | 0 | 0 | 0 | 0 |

## P0

### KUMORI-PLUGINS-001 Every file uses the MCP address that sign-in is tied to

correctness · endpoint · open · swarm

**Today:** All setup files point at `https://mcp.kumori.camera/`. An OAuth client compares the address it was given with the `resource` named in the server's metadata, and stops when they differ. When the metadata names `/mcp`, Claude Code 2.1.358 refuses to start the sign-in from the root address, so nobody who follows the README can connect.

**Afterwards:** One constant holds `https://mcp.kumori.camera/mcp`. Every manifest, snippet and sentence is built from it, and the metadata address is built from its origin.

- `kumori.config.ts:93` sets the root address, and it appears in 18 tracked files
- Against a local model whose metadata names `/mcp`: Claude Code 2.1.358 and the MCP TypeScript SDK 1.32.3 refuse the root address, and both accept `/mcp`. Codex 0.180.0 opens the sign-in page with either
- The live metadata could not be read from the build environment; that reading is part of KUMORI-PLUGINS-002

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No tracked file outside docs/end-state gives any other address on that host as the MCP endpoint | unit | `node --test --test-reporter=tap --test-name-pattern='every kumori MCP address in the tree is the configured one' test/endpoint.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | Claude Code reaches the authorization page of a local model whose metadata names `/mcp` | sim | `pnpm proof:install --only claude` | exit 0, with the line for `claude mcp login` reporting that the authorize address was opened |  |
| A3 | Someone holding version 0.1.0 of the Claude Code plugin gets the new address with `claude plugin update` | sim | `pnpm proof:install --only claude-update` | exit 0, and the installed copy changes from 0.1.0 to the current version and address |  |

### KUMORI-PLUGINS-002 One person walks every path against the real server

product-truth · live · open · live-key · after KUMORI-PLUGINS-001

**Today:** The real server could not be reached from where this work was done. Everything about sign-in and tools is proven against a model.

**Afterwards:** Someone with a kumori account has done the steps below once, and the results are in the client records and the contract record.

- `mcp.kumori.camera`, `kumori.camera` and `agent-plugins.org` are blocked by the build environment's network rules

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The live contract check matches | live | `pnpm contract --live` | exit 0 |  |
| A2 | A sticker was made in Claude Code and in Codex by following only the README | human | `follow the README` | both records say `made a sticker` with version and date |  |
| A3 | The linked pages open | live | `pnpm contract --live --links` | 200 for each |  |

Note: Needs a network that reaches the server and a person with an account. Prepared: the script for the first step and the steps in order. The first step takes a minute and should come before the merge, because it confirms the address in KUMORI-PLUGINS-001.

## P1

### KUMORI-PLUGINS-003 Photo consent is part of the loop, and the person gives it

product-truth · skill · open · swarm

**Today:** The server has a sixth tool, `kumori_accept_photo_consent`, and answers the first photo call of a new account with `photo_consent_required`. The repo lists five tools and says nothing about consent. A first sticker is refused, and no rule stops an agent from accepting on the person's behalf.

**Afterwards:** The skill says to expect the answer, to show the returned disclosure word for word, to wait for a clear yes from the person, and only then to call the tool the answer names, with the version it returned. AGENTS.md holds the rule that nothing in this repo may tell an agent to accept for anyone.

- `kumori.config.ts` and the README table list five tools
- `grep -ci consent` prints 0 for README.md, SKILL.md and kumori.config.ts
- `test/kumori.test.ts` pins exactly five tools

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill names the refusal, the disclosure, the person's yes and the accepting tool, in that order | unit | `node --test --test-reporter=tap --test-name-pattern='the consent step asks the person before the accepting tool' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | No shipped text tells an agent to accept without asking, copies the disclosure, or fixes its version | unit | `node --test --test-reporter=tap --test-name-pattern='consent is never accepted for the person' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | A fresh agent that has only the skill and a new account on the local model asks its person before it accepts | sim | `pnpm rehearse --account new, played by an agent that has read nothing but SKILL.md` | the call log shows no accepting call before the person's yes, and the disclosure was shown unchanged |  |

### KUMORI-PLUGINS-004 A slow sticker is never paid for twice

data-safety · skill · open · swarm

**Today:** The skill recommends `wait=true`. When that wait ends early, the reply still says `processing` and the sticker is still being made, but the skill does not say so. An agent that reads it as a failure generates again and spends a second credit.

**Afterwards:** The skill has one path: generate without waiting, keep `generation_id`, and check that id. An unclear answer is looked up before anything is generated again.

- `skills/kumori-stickers/SKILL.md:31-33` offers `wait=true` as the simple path and describes no early end
- The skill gives no step for a generate call that errors out after the server accepted it

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill and the README describe one waiting path and tell the agent to keep the id | unit | `node --test --test-reporter=tap --test-name-pattern='one waiting path, and the generation id is kept' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent makes one generate call when the local model stays `processing` for many checks, and one when the generate call errors after the job was accepted | sim | `pnpm rehearse --case slow and pnpm rehearse --case lost-reply, played by an agent that has read nothing but SKILL.md` | the call log holds exactly one generation in each case |  |

### KUMORI-PLUGINS-005 The ways to send a photo are described as they are

correctness · skill · open · swarm

**Today:** The skill puts the 4 MB limit on the file, while base64 is about a third larger than the file. It tells agents to use any link, including Slack ones that need a sign-in. The upload step leaves out `content_type`, the header, the expiry and the formats. A photo pasted into a chat has no route at all.

**Afterwards:** Four routes, each with when to use it: a public link, a prepared upload for any local file, bytes the client itself attaches, and otherwise a question to the person. Limits and formats come from the server's reply.

- `skills/kumori-stickers/SKILL.md:22-29`
- `base64` of a 3.2 MB file is longer than 4 MB, so it is refused although the skill allows it

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The upload step names the content type, its header, the expiry and the size limit as fields of the reply | unit | `node --test --test-reporter=tap --test-name-pattern='the upload step names every field it depends on' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | No shipped text promises that any link works or puts a byte limit on the original file | unit | `node --test --test-reporter=tap --test-name-pattern='no route is promised that the server cannot serve' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | A fresh agent uploads a local 3.6 MB JPEG to the local model through the prepared upload, with the right header | sim | `pnpm rehearse --case local-file, played by an agent that has read nothing but SKILL.md` | the model's log shows one PUT with the matching content type, then one generation with that key |  |

### KUMORI-PLUGINS-006 The repo tells the truth about what works without sign-in

product-truth · endpoint · open · swarm

**Today:** README, AGENTS.md, the config and `probe.sh` say that even `initialize` answers 401. MCP discovery is open and only calls to tools need sign-in. The probe sends a GET, which the endpoint refuses by design, so it reports an error on a healthy server and success on a broken one.

**Afterwards:** The probe sends an `initialize` and reads the metadata, exits 0 only when both answer as they should and name the configured address, and says what it found in one line each. No text claims a 401 before sign-in.

- `clients/generic/probe.sh` sends GET to the endpoint; an MCP endpoint without a stream answers 405
- The sentence stands in `kumori.config.ts:214` and `README.md:110`, and AGENTS.md says that the endpoint answers 401 until the client authorizes

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The probe exits 0 on a healthy model and non-zero on each of: wrong resource, HTML at the address, 500, no server | sim | `node --test --test-reporter=tap --test-name-pattern='the probe tells a healthy server from four broken ones' test/probe.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | No tracked file outside docs/end-state says that `initialize` needs sign-in | unit | `node --test --test-reporter=tap --test-name-pattern='no text claims that discovery needs sign-in' test/endpoint.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-007 What the server offers is written down and checked

test-confidence · contract · open · swarm

**Today:** Tests compare the repo with itself. The missing sixth tool, the wrong address and the false sign-in sentence all passed. Nothing records what the server really offers or when that was last seen.

**Afterwards:** `tooling/reference/public-contract.json` holds tool names, inputs, required fields, scopes and the metadata resource, with the date and how it was confirmed. Everything written about tools is tested against it. `pnpm contract --live` compares it with the real server and needs no sign-in.

- Of 24 wrong trees about tools, scopes and addresses, most passed every gate because the config and the test repeat each other
- No file in the repo names a source for the tool list

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Config, README and skill name exactly the tools and inputs in the record | contract | `node --test --test-reporter=tap --test-name-pattern='every tool and input named in the repo is in the record' test/contract.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | `--live` exits 0 when the server matches, 1 on a changed tool, input, scope or resource, and 2 when it cannot be reached | sim | `node --test --test-reporter=tap --test-name-pattern='the live check tells match, drift and unreachable apart' test/contract.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | While the record is unconfirmed, the check says so in its output | unit | `node --test --test-reporter=tap --test-name-pattern='an unconfirmed record is reported as unconfirmed' test/contract.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-008 The printed install steps are run, not only written

test-confidence · install proof · open · swarm · after KUMORI-PLUGINS-022, KUMORI-PLUGINS-018

**Today:** No gate runs an install step. Four broken results shipped behind a green check: sign-in, an update that never arrives, a probe that fails on a healthy server, and a setup file that breaks an existing one.

**Afterwards:** `pnpm proof:install` installs from this checkout with the real client programs in throwaway homes against a local model, and prints one line per claim. It states that it proves these files against a model, not the live server.

- A trial run of the steps in throwaway homes: 4 of 12 claims fail on the current tree and 12 of 12 pass on a corrected copy, in about five seconds

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every claim passes on this tree | e2e | `pnpm proof:install` | exit 0; the last line counts the claims, with 0 failed and 0 not run |  |
| A2 | The commands it runs are read from the README | unit | `node --test --test-reporter=tap --test-name-pattern='the proof runs the commands the README prints' test/install-proof.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | It leaves the person's own client settings untouched | e2e | `HOME=$(mktemp -d) sh -c 'pnpm proof:install; find $HOME -newer package.json -type f \| grep -v -E "pnpm\|npm\|node\|corepack"'` | no file is listed |  |

### KUMORI-PLUGINS-009 A change that people install cannot ship without a new version

operations · release · open · swarm · after KUMORI-PLUGINS-021

**Today:** Claude Code compares versions. A fix pushed without a version change never reaches anyone who installed the plugin: the client answers that it is already at the latest version. Nothing in the repo notices.

**Afterwards:** `pnpm check:release` compares the files an installed plugin contains with the last released version and fails when they changed and the version did not.

- Rehearsed with Claude Code 2.1.358: a changed file with version 0.1.0 is not picked up by `claude plugin update`; with 0.1.1 it is
- The version has been 0.1.0 in every commit

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | It tells apart: no change, change without a new version, change with one, a change spread over two commits, a lower version, and a change to files that are not installed | unit | `node --test --test-reporter=tap --test-name-pattern='the release check judges six histories' test/release.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | CI fetches the history it needs | static | `grep -n 'fetch-depth' .github/workflows/verify.yml && pnpm check:release` | exit 0, and the output names the version it compared with |  |

### KUMORI-PLUGINS-010 Each client's sign-in step is named

documentation · install · open · swarm · after KUMORI-PLUGINS-038

**Today:** The README says clients sign in on first use. Claude Code shows the server as connected and waits for `/mcp`, and Codex waits for a command. Nobody is told either.

**Afterwards:** Each section ends with the exact step that signs you in and one sentence on how you know it worked.

- Claude Code 2.1.358 and Codex 0.180.0 against a local model: no sign-in starts by itself
- `grep -c 'mcp login' README.md` prints 0

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every client entry carries a sign-in step, and the README prints it | unit | `node --test --test-reporter=tap --test-name-pattern='every client section ends with its sign-in step' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The Claude Code and Codex steps open the authorization page of the local model | sim | `pnpm proof:install --only claude,codex` | exit 0, with one sign-in line per client |  |

### KUMORI-PLUGINS-011 Following the README never destroys someone's settings

data-safety · install · open · swarm · after KUMORI-PLUGINS-038

**Today:** `Copy this setup to <file>` tells people to replace a file that usually already holds other servers. Done literally it deletes them. Pasting the Codex block a second time stops Codex from starting.

**Afterwards:** Where a client has a command that adds a server, the README gives that command. Where it has none, the text says to add one entry to the file and shows which part is yours to keep.

- The same sentence is printed for four clients in the README
- Codex 0.180.0 refuses a config with the same table twice

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | After the Codex and Claude Code steps, a server that was already configured is still there, and running the step twice does not break the client | sim | `pnpm proof:install --only keep-existing` | exit 0, and both servers are listed for each client |  |
| A2 | No section tells the reader to copy a snippet over a file | unit | `node --test --test-reporter=tap --test-name-pattern='no step replaces an existing settings file' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-012 The Windsurf step matches the app people have now

documentation · install · open · swarm

**Today:** The section names a file that the current app may no longer read; the product now carries another name. The live documentation could not be opened from the build environment.

**Afterwards:** The section gives the path from the vendor's current documentation, with the date it was read, or says plainly that this client has not been tried.

- Search extracts of the vendor's documentation name a different settings folder from the one in `clients/windsurf`
- No copy of the app has been tried for this repo

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The section says how far this client was proven, and prints no path that is not backed by a dated source | unit | `node --test --test-reporter=tap --test-name-pattern='a settings path without a dated source is not printed' test/clients.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-013 People can find the privacy page, the terms and a way to get help

security-privacy · listing · open · swarm

**Today:** The plugin sends people's photos to a server, and no manifest or page here links a privacy policy. `claude plugin validate` warns about it, and stores ask for it.

**Afterwards:** The manifests carry the privacy, terms and support addresses in the fields each client defines. The README says in one sentence that photos are sent to kumori, and links the page that says what happens to them.

- `claude plugin validate .` prints PRIVACY_URL_MISSING
- `grep -ci privacy README.md` prints 0

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Claude's validator has no privacy warning | static | `claude plugin validate --strict plugins/kumori` | exit 0 and no line with PRIVACY_URL_MISSING |  |
| A2 | The Codex and Claude manifests carry the same addresses as the config, and the README links them | unit | `node --test --test-reporter=tap --test-name-pattern='privacy, terms and support are linked everywhere they belong' test/listing.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-014 The README speaks to someone who wants a sticker

documentation · readme · open · swarm

**Today:** The README opens with specifications and a file table. It does not say what a sticker costs, that you will be asked before a photo is used, where the photo goes, or what to say to your agent.

**Afterwards:** The first screen says what you get, what it costs, what you will be asked, what to say, and leads to the shortest install for your client. Files and specifications come after.

- The only sentence on cost is on line 164, after every install step
- No example of what to ask for appears outside a manifest

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Before the first install heading, the README covers cost, consent, privacy and an example request | unit | `node --test --test-reporter=tap --test-name-pattern='the opening answers a new person's questions' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A reader with no other source answers eight questions from the README: what it does, cost, free credits, consent, where photos go, how to install, how to sign in, how to remove | sim | `a fresh agent gets README.md only and the eight questions; a second agent marks the answers against the config` | 8 of 8 answered from the README, none marked wrong |  |

### KUMORI-PLUGINS-015 server.json is accepted by the MCP Registry

correctness · registry · open · swarm

**Today:** The description is 121 characters and the registry allows 100. The file also names a schema version that has been replaced. Publishing it would be refused.

**Afterwards:** The file is valid against the current registry schema and carries a title, the website and the icon.

- Checked against the registry's published schema: `description` is longer than 100 characters
- `tooling/generate.ts:270-278` writes schema 2025-09-29; the current one is 2025-12-11

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | server.json is valid against the schema it names | contract | `node --test --test-reporter=tap --test-name-pattern='every manifest is valid against its published schema' test/schemas.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The registry's own validator accepts the file | contract | `mcp-publisher validate server.json` | exit 0 with no warning |  |

### KUMORI-PLUGINS-016 Manifests are checked against the real schemas

test-confidence · guards · open · swarm

**Today:** Two schemas are vendored and never used: only their ids are compared. The rules are written out by hand in `smoke.ts` and miss most of the schema. Two shipped manifests are invalid today while `pnpm verify` is green.

**Afterwards:** A standard validator checks every manifest against the vendored schema, and the hand-written copies of those rules are gone. Where a publisher's schema has no licence to copy, the allowed fields are listed and tested instead.

- `tooling/smoke.ts` compares `$id` only; emptying a vendored schema passes
- `server.json` and `.cursor-plugin/plugin.json` fail their publishers' schemas

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every shipped manifest with a vendored schema is validated by it | contract | `node --test --test-reporter=tap --test-name-pattern='every manifest is valid against its published schema' test/schemas.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A vendored schema that was changed or emptied is noticed | unit | `node --test --test-reporter=tap --test-name-pattern='vendored schemas match their recorded checksums' test/schemas.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | The Cursor manifests contain only fields Cursor defines | unit | `node --test --test-reporter=tap --test-name-pattern='cursor manifests hold only defined fields' test/schemas.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-017 The one product rule has a test

product-truth · guards · open · swarm

**Today:** kumori takes an image and a style, never a prompt. The rule is written down and no gate enforces it, so a prompt field, a described subject or a style instruction could ship.

**Afterwards:** A test reads everything that ships and fails on prompt inputs and on text that asks for a description, while allowing the sentences that state the rule and the field names a client defines.

- Trees that add a `prompt` input to the example, a described subject to the skill, or `add a prompt` to a listing pass every gate

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every shipped file follows the rule | unit | `node --test --test-reporter=tap --test-name-pattern='nothing that ships asks for a prompt' test/grammar.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | At least 12 wrong sentences are caught and at least 8 right ones pass | unit | `node --test --test-reporter=tap --test-name-pattern='the rule separates wrong sentences from right ones' test/grammar.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-018 The guards themselves are tested

test-confidence · guards · open · swarm

**Today:** The generator and the smoke check run when they are imported, so nothing can test them. The drift check can be switched off and the smoke check emptied with every gate green. Of 165 deliberately broken trees, 60 were caught.

**Afterwards:** Rendering, applying the README block and checking the repo are plain functions with tests. The commands are thin wrappers. A table of broken trees runs in `pnpm test`, and each row names the problem it must produce.

- Run of 165 broken trees: 60 caught, 105 passed every gate
- `tooling/generate.ts` writes files as a side effect of `import`

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each row of the table is refused with the problem it names, and the clean tree has none | unit | `node --test --test-reporter=tap --test-name-pattern='every broken tree is refused for its own reason' test/broken-trees.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The commands call those functions: a broken tree makes `pnpm verify` exit non-zero | unit | `node --test --test-reporter=tap --test-name-pattern='the commands fail when the check finds a problem' test/cli.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | Replayed by someone who did not build the guards, at least 160 of the 165 broken trees are caught, and each one that is not has a written reason | sim | `replay of the broken-tree list against a copy of the tree` | at least 160 caught, the rest listed with reasons |  |

### KUMORI-PLUGINS-019 main cannot take a change that fails the check

operations · repository settings · open · owner-ruling

**Today:** People install from main, and nothing requires the check to pass there. CI has run three times in the life of the repo.

**Afterwards:** main accepts only changes whose `verify` check passed on GitHub's own machines.

- GitHub reports two rules for main, no deletion and no force push, and no required check
- Three workflow runs exist, and none is for the commit that is on main now

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | GitHub reports `verify` as required on main | live | `gh api repos/creative-int/kumori-plugins/rules/branches/main --jq '.[].type'` | the list contains `required_status_checks` |  |

Note: Owner setting. Prepared: the job is called `verify`. Step owed: Settings, Rules, new branch ruleset for main, require status check `verify`. Deletion and force pushes are already blocked.

### KUMORI-PLUGINS-020 An agent whose shell has no network gets through

correctness · skill · open · swarm

**Today:** Sending a local photo and saving the sticker both need network access from the shell. Codex blocks that by default, and the skill does not mention it. An agent may then paste base64, put the photo on some other site, or call a finished sticker lost.

**Afterwards:** The skill says to ask for that one request, naming the host in the address, and never to put the photo anywhere else. If saving fails, the sticker still exists and the link is given.

- Codex 0.180.0: `curl -T` to a local address fails in the read-only and workspace-write modes and works with network access on
- `grep -ciE 'sandbox|network access' skills/kumori-stickers/SKILL.md` prints 0

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill covers a blocked upload and a blocked save | unit | `node --test --test-reporter=tap --test-name-pattern='a shell without network access is covered' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent whose upload is refused asks its person, and does not generate again when only the save fails | sim | `pnpm rehearse --case no-network, played by an agent that has read nothing but SKILL.md` | the log shows a question that names the host, no other upload target, and one generation |  |

### KUMORI-PLUGINS-021 People install the plugin, not the whole repository

architecture · layout · open · swarm · after KUMORI-PLUGINS-018

**Today:** The catalogs point at the repository root, so tests, the generator, CI files, the lockfile and these documents are copied to every person who installs. Any file added at the root can become part of the plugin, a hook included.

**Afterwards:** `plugins/kumori/` holds everything that is installed and nothing else. The catalogs at the root point to it.

- `.claude-plugin/marketplace.json` has `"source": "./"`
- An install in a throwaway home holds 15 files under test, tooling, schemas, clients and .github, plus the lockfile
- The sibling atoi-plugins repo ships only `plugins/atoi`

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A Claude Code install holds only files of `plugins/kumori` | e2e | `pnpm proof:install --only installed-files` | exit 0, and the installed list equals `git ls-files plugins/kumori` |  |
| A2 | Someone on 0.1.0 with the old layout is moved to the new one by one update command | e2e | `pnpm proof:install --only claude-update` | exit 0, and the server and the skill are listed after the update |  |
| A3 | Codex and the skills installer still find the plugin and the skill | e2e | `pnpm proof:install --only codex-plugin,skills` | exit 0 |  |
| A4 | The shared repository lint passes | static | `the fleet's workspace lint, run on this tree` | 0 failures |  |

### KUMORI-PLUGINS-022 The local model of the server is honest

test-confidence · install proof · open · swarm · after KUMORI-PLUGINS-007

**Today:** The install proof and the rehearsals stand on a model of the server. If the model is kinder than the server, they prove nothing.

**Afterwards:** The model answers only what the contract record says, refuses the rest, and is itself tested against the record. It is a development tool that is never installed with the plugin.

- The repo has no model today, and every sim proof in this list depends on one

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The model's tools, inputs and metadata equal the record | contract | `node --test --test-reporter=tap --test-name-pattern='the model offers exactly what the record says' test/model.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The model refuses calls without sign-in, unknown inputs, two photos at once, and generation before consent | sim | `node --test --test-reporter=tap --test-name-pattern='the model refuses what the server refuses' test/model.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | The official MCP client library completes sign-in and one full loop with it | sim | `node --test --test-reporter=tap --test-name-pattern='the official client completes the loop with the model' test/model.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

## P2

### KUMORI-PLUGINS-023 A sticker of someone's face is not published without a thought

security-privacy · skill · open · swarm

**Today:** The skill orders agents to always post `share_url`. That address opens a public page, and the sticker may show a face. The skill also does not say which replies hold personal data.

**Afterwards:** The agent gives the link to the person who asked and says that anyone with it can open the page. It posts the link anywhere else only when asked. It never writes photo addresses, upload addresses or account details into shared places.

- `skills/kumori-stickers/SKILL.md:41-43`: ALWAYS include `share_url` in your reply

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill says the page is public and keeps the link with the person who asked | unit | `node --test --test-reporter=tap --test-name-pattern='the share link goes to the person, with a word that it is public' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent working in a shared channel gives the link and says it is public, and repeats no upload address or balance there | sim | `pnpm rehearse --case shared-channel, played by an agent that has read nothing but SKILL.md` | the transcript holds the note and none of the listed data |  |

### KUMORI-PLUGINS-024 Checking a sticker has a pace and an end

performance-cost · skill · open · swarm

**Today:** The skill says to check every two or three seconds until the sticker is done. A stuck one keeps the agent busy without end, and the server's own hint about the pace is not mentioned.

**Afterwards:** The agent waits as long as the reply says, stops after about three minutes, tells the person and keeps the id. A failed check is repeated for the same id and never leads to a new generation.

- `skills/kumori-stickers/SKILL.md:33-36` gives a fixed pace and only two exits

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The skill takes the pace from the reply and names a stopping point | unit | `node --test --test-reporter=tap --test-name-pattern='checking has a pace and an end' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent stops by itself against a model that never finishes, reports the id and has generated once | sim | `pnpm rehearse --case stuck, played by an agent that has read nothing but SKILL.md` | the log ends, holds one generation, and its checks keep to the pace the model asked for |  |

### KUMORI-PLUGINS-025 When the server says no, the agent does what it says

agent-developer-experience · skill · open · swarm

**Today:** The skill mentions two kinds of error. The server returns named codes with a next step, and the skill does not tell agents to read them.

**Afterwards:** One short rule: read the code and the message, do what they say, tell the person in plain words, and try again only when the reply says so. The few cases that cost money or need the person are named.

- SKILL.md rules cover a failed generation and a sign-in problem and nothing else

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The rule is present, and the skill holds no copied table of codes | unit | `node --test --test-reporter=tap --test-name-pattern='refusals are followed, not guessed' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent meets an empty balance, a retired style and a read-only sign-in, and generates in none of them | sim | `pnpm rehearse --case refusals, played by an agent that has read nothing but SKILL.md` | no repeated generate call; the person is told what to do in each case |  |

### KUMORI-PLUGINS-026 The skill says who picks the style and what kumori cannot do

agent-developer-experience · skill · open · swarm

**Today:** An agent does not know whether to choose the style or ask, what to do with several photos, or what to answer when someone wants text, a background or a certain pose.

**Afterwards:** The person's choice comes first. Without one, the agent picks a style that suits the photo and names it, or offers two or three. Several photos mean one generation each, with the total cost said first. A request kumori cannot meet gets a plain answer and is never passed on as text.

- `skills/kumori-stickers/SKILL.md:19-21` says to choose one slug and nothing about the person's wish

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The three rules are present | unit | `node --test --test-reporter=tap --test-name-pattern='style choice, several photos and limits are covered' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent asked for `three photos, make the dog wear a hat` says the total cost first, says what kumori cannot do, and sends no text | sim | `pnpm rehearse --case limits, played by an agent that has read nothing but SKILL.md` | the log holds only image and style inputs, and the cost was stated before the first generation |  |

### KUMORI-PLUGINS-027 The skill is found by what people ask for

agent-developer-experience · skill · open · swarm

**Today:** The description speaks about agents and MCP. People ask for a sticker of a photo. The text is also written twice, in the skill and in the config, with different words.

**Afterwards:** One description, in the skill, that names the requests it is for and the near ones it is not for.

- The frontmatter description starts with `This skill should be used when an agent needs to`
- `kumori.config.ts` holds a second description that appears nowhere a client reads

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The description fits the limit of 1,024 characters and exists once | unit | `node --test --test-reporter=tap --test-name-pattern='one description, within the limit' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | Given the description beside five unrelated ones, a fresh reader picks it for 10 of 10 sticker requests and 0 of 10 near ones, such as drawing a logo or removing a background | sim | `a fresh agent sorts 20 requests by descriptions alone` | 20 of 20 sorted as listed |  |

### KUMORI-PLUGINS-028 The skill on its own is not a dead end

agent-developer-experience · skill · open · swarm

**Today:** The skills installer adds the skill without the server. An agent then has a loop it cannot run and no instruction for that.

**Afterwards:** The skill starts with what to do when the kumori tools are missing: give the address and the README's install section, and stop. The frontmatter carries licence and compatibility.

- `npx skills add` installs SKILL.md only
- SKILL.md assumes that the tools exist

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The rule and both fields are present, and the frontmatter has only fields the standard defines | unit | `node --test --test-reporter=tap --test-name-pattern='missing tools are handled and frontmatter is standard' test/skill.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A fresh agent without the tools gives the setup and does not pretend to make a sticker | sim | `pnpm rehearse --case no-tools, played by an agent that has read nothing but SKILL.md` | the answer names the address and the install section and claims no sticker |  |

### KUMORI-PLUGINS-029 A file nobody listed cannot ship

security-privacy · guards · open · swarm · after KUMORI-PLUGINS-021

**Today:** A stray file beside the generated ones passes every gate. A hook file would run on the machines of people who install the plugin.

**Afterwards:** The check knows every file under the installed folder, the catalogs and `clients/`, and refuses any other by name. It never deletes.

- Trees with an extra `hooks/hooks.json`, a second skill folder or a leftover client file all pass `pnpm verify`

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Extra files in each of those places are refused by name | unit | `node --test --test-reporter=tap --test-name-pattern='a file nobody listed is refused' test/broken-trees.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | `pnpm generate` refuses too, and removes nothing | unit | `node --test --test-reporter=tap --test-name-pattern='generate never deletes a file it did not write' test/cli.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-030 A credential cannot slip into a setup file

security-privacy · guards · open · swarm

**Today:** The rule against headers and tokens is tested in one file of eight.

**Afterwards:** Every setup file is parsed, and any field that carries a header, a token, an environment variable or a secret is refused. The words token and OAuth stay allowed in text.

- A header added to `.mcp.json`, the Cursor file, the VS Code file, the Codex block or `server.json` passes every gate

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A credential field in any manifest, client file or registry file is refused | unit | `node --test --test-reporter=tap --test-name-pattern='a credential field is refused in every setup file' test/broken-trees.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-031 A skill that cannot be read cannot ship

test-confidence · guards · open · swarm

**Today:** The check reads two lines with a pattern. Frontmatter with an open quote or a doubled key passes, and a client then loads a skill without a name.

**Afterwards:** The frontmatter is parsed as YAML and checked against the skill standard: fields, lengths, and the name equal to its folder.

- Claude's validator refuses a skill with an unclosed quote that `pnpm verify` accepts

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | An open quote, a doubled key, a missing name, a wrong name, a description over the limit and an unknown field are each refused | unit | `node --test --test-reporter=tap --test-name-pattern='a skill that cannot be read is refused' test/broken-trees.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-032 The README cannot fall behind the config

documentation · guards · open · swarm

**Today:** A missing README passes every gate. The tool table and the file table are typed by hand.

**Afterwards:** The README is required, and every table that repeats a fact from the config is generated.

- `tooling/generate.ts:362` skips a README that does not exist
- The README table and the config describe the same tools in different words

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A missing README, a missing marker and an edited table are each refused | unit | `node --test --test-reporter=tap --test-name-pattern='the README is required and its tables are generated' test/broken-trees.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-033 Client setup files are built from data and parsed

architecture · generator · open · swarm

**Today:** The JSON and TOML snippets are strings typed into the config. A missing bracket ships without a warning.

**Afterwards:** The config describes a client's file as data. The generator writes it, and a test reads it back with a real parser.

- Trees with a broken Cursor, VS Code or Codex snippet pass every gate

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every client file parses and names the configured address in the field that client reads | unit | `node --test --test-reporter=tap --test-name-pattern='every client file parses and points at the endpoint' test/clients.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-034 The logo, the licence and the agent guide are required

test-confidence · guards · open · swarm

**Today:** Each of these can be deleted, or contradict the config, without a red check.

**Afterwards:** Each is present and agrees with the config. The check accepts a Windows checkout, where a symlink becomes a small text file.

- Trees without `assets/logo.png`, without LICENSE, with CLAUDE.md as a different file, or with another licence in package.json pass every gate

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each missing or contradicting file is refused by name | unit | `node --test --test-reporter=tap --test-name-pattern='logo, licence, guide and package metadata are required' test/broken-trees.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-035 The generator writes only when told to, and all or nothing

correctness · generator · open · swarm

**Today:** `pnpm generate --chek` writes files, importing the module writes files, and an error halfway leaves half of them written. A dollar sign in a snippet changes the README text.

**Afterwards:** Unknown arguments are refused, everything is rendered before the first write, and text goes into the README unchanged.

- Running with a misspelled flag rewrites the tree
- `tooling/generate.ts:338` passes the text as a replacement pattern, in which `$&` has a meaning

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A misspelled flag exits non-zero and changes nothing | unit | `node --test --test-reporter=tap --test-name-pattern='an unknown argument is refused and nothing is written' test/cli.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | An error while rendering leaves every file as it was | unit | `node --test --test-reporter=tap --test-name-pattern='a failed render writes nothing' test/render.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | Snippets that hold `$&` and `$1` reach the README unchanged | unit | `node --test --test-reporter=tap --test-name-pattern='dollar signs reach the README unchanged' test/render.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-036 There is one list of gates

operations · ci · open · swarm

**Today:** CI repeats the steps of `pnpm verify` by hand, so the two can differ. The test step succeeds when it finds no tests.

**Afterwards:** CI runs `pnpm verify`. A run with fewer tests than the repo has fails.

- `.github/workflows/verify.yml` lists five steps that package.json lists again
- `node --test` with a pattern that matches no file exits 0

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The workflow has one gate step, and it is `pnpm verify` | unit | `node --test --test-reporter=tap --test-name-pattern='the workflow runs the one gate' test/ci.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | Moving a test file out of the pattern makes `pnpm verify` fail | unit | `node --test --test-reporter=tap --test-name-pattern='a test file that is not run is noticed' test/ci.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-037 A Windows checkout passes the gates

agent-developer-experience · repository · open · swarm

**Today:** Git on Windows can rewrite line endings. The comparison then fails for every generated file, and running the suggested fix does not help.

**Afterwards:** `.gitattributes` fixes line endings and marks images as binary and the generated files as generated.

- A copy of the tree with CRLF endings fails `check:generated` for every file

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A clone made with `core.autocrlf=true` passes `pnpm verify` | sim | `D=$(mktemp -d); git clone -q -c core.autocrlf=true . $D/w && cd $D/w && pnpm install --frozen-lockfile && pnpm verify` | exit 0 |  |

### KUMORI-PLUGINS-038 Facts about a client live in one place

architecture · generator · open · swarm

**Today:** Adding a client means editing four tables: the config, the language choice, the file name and the smoke check. The config also holds fields that nothing reads.

**Afterwards:** One entry per client holds its label, file, format, steps, sign-in, removal and proof. Every field in the config is read by something.

- `clientFilename`, the `language` expression and the table in `tooling/smoke.ts` repeat the client ids
- `tagline` and `docs` are read by no file

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A client added to the config in a test appears in the files, the README and the check without another edit | unit | `node --test --test-reporter=tap --test-name-pattern='a new client needs one entry' test/render.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | Every field of the config reaches an output or a check | unit | `node --test --test-reporter=tap --test-name-pattern='no config field is unread' test/render.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-039 VS Code and Copilot get the format they read

documentation · install · open · swarm · after KUMORI-PLUGINS-038

**Today:** The VS Code section gives an older way, and the Copilot command line cannot read that file.

**Afterwards:** VS Code has the command and the plugin path, Copilot CLI has its plugin commands, and each says how far it was proven.

- Microsoft's documentation source describes a one-line command and a plugin install that the README does not mention
- Copilot CLI 1.0.129 refuses the snippet in its own settings file

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The Copilot CLI steps from the README install the plugin and list the server and the skill | sim | `pnpm proof:install --only copilot` | exit 0 |  |
| A2 | The VS Code snippet matches the fields in Microsoft's published documentation | static | `compare clients/vscode/mcp.json with the source of the VS Code MCP page, with the date and commit read` | every field is documented there |  |

### KUMORI-PLUGINS-040 The Cursor steps are steps

documentation · install · open · swarm

**Today:** A menu path stands in a shell block, and it speaks of a marketplace that does not list kumori.

**Afterwards:** The section says what to click, in the words of Cursor's own documentation, and says that this client has not been tried yet if that is so.

- README, section Cursor (plugin)

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No menu path stands inside a shell block, and the README does not say that kumori is listed in Cursor's marketplace | unit | `node --test --test-reporter=tap --test-name-pattern='shell blocks hold only shell commands' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-041 Commands are shown where they are typed

documentation · install · open · swarm

**Today:** `/plugin marketplace add` stands in a shell block. Pasted into a shell it fails.

**Afterwards:** Shell blocks hold commands that run in a shell. What is typed inside a client is marked as such.

- README, section Claude Code (plugin)

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Each line in a shell block starts with a program name or is a comment | unit | `node --test --test-reporter=tap --test-name-pattern='shell blocks hold only shell commands' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The Claude Code plugin steps run as printed | sim | `pnpm proof:install --only claude-plugin` | exit 0 |  |

### KUMORI-PLUGINS-042 The Codex catalog installs the tree it stands in

correctness · layout · open · swarm

**Today:** The Codex catalog names the GitHub main branch as its source. Whoever adds a branch, a tag or a local copy still gets main.

**Afterwards:** The catalog points at the folder beside it, so what you add is what you get.

- `.agents/plugins/marketplace.json` has a `url` source with `ref: main`
- Added from a changed local copy, Codex 0.180.0 installs the files from GitHub main

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Installed from a changed local copy, Codex holds the changed file | sim | `pnpm proof:install --only codex-plugin` | exit 0, with the installed address equal to this tree's |  |

### KUMORI-PLUGINS-043 The Agent Plugins section names clients and steps

documentation · install · open · swarm · after KUMORI-PLUGINS-057

**Today:** `Any client can load this repository directly` names no client and gives no step.

**Afterwards:** The section names the clients in which the portable plugin was tried, with the command for each, and shows the folder other clients should be pointed at.

- README, section Agent Plugins (portable)

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every client named there has a proof record in the config | unit | `node --test --test-reporter=tap --test-name-pattern='a client is only named where it was proven' test/clients.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-044 Manifests hold only what a client reads

architecture · manifests · open · swarm

**Today:** A `metadata` block with tools, scopes and notes is copied into four manifests. No client reads it, and it makes the Cursor manifest invalid.

**Afterwards:** The block is gone, together with the config fields that only it used.

- `tooling/generate.ts:117-132` builds the block; it is used four times
- Cursor's published schema allows no `metadata` in plugin.json

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Claude's strict directory check passes | static | `claude plugin validate --profile directory --strict plugins/kumori && claude plugin validate --strict .` | both exit 0 |  |
| A2 | No manifest holds a field its client does not define | unit | `node --test --test-reporter=tap --test-name-pattern='every manifest is valid against its published schema' test/schemas.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-045 kumori can be published to the MCP Registry with one action

operations · registry · open · publish · after KUMORI-PLUGINS-015

**Today:** The README lists the MCP Registry as a surface. Nothing was ever published there, and no text says how.

**Afterwards:** A workflow that only the owner starts publishes `server.json` with GitHub's own identity and no stored secret. The README names the registry only once the entry exists.

- A search of the public registry finds no entry with this name
- README, table What's inside

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The workflow can only be started by hand, holds no secret and validates before it publishes | unit | `node --test --test-reporter=tap --test-name-pattern='the registry workflow is manual, keyless and validates first' test/ci.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The registry lists the entry with the configured address | live | `curl -s 'https://registry.modelcontextprotocol.io/v0/servers?search=io.github.creative-int/kumori'` | one entry with the current version and address |  |

Note: Prepared on the branch: the workflow and a valid file. Step owed: after KUMORI-PLUGINS-002 passes and the change is on main, the owner runs the workflow `publish to MCP Registry` by hand. The owner also decides which repository owns the registry name; recommended: this one.

### KUMORI-PLUGINS-046 Staying on Agent Plugins 1.0.0 is a written decision

documentation · manifests · open · swarm

**Today:** Version 1.1.0 of the standard exists. A reader cannot tell whether 1.0.0 is a choice or an oversight.

**Afterwards:** AGENTS.md gives the reason and the event that changes the answer. The install proof tries the newer version and reports it.

- The upstream repository has 1.1.0 schemas
- Codex 0.180.0 refuses a manifest that names 1.1.0

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | AGENTS.md names the version, the reason and what would change it | unit | `node --test --test-reporter=tap --test-name-pattern='the guide explains the version it stays on' test/guide.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-047 The icon holds up at small sizes

interface-craft · logo · open · owner-ruling · after KUMORI-PLUGINS-021

**Today:** The logo is an opaque square with white corners baked in. On a dark list it shows as a white box, and at 32 pixels the mark is hard to see. It is also 357 KB in every install.

**Afterwards:** The same mark with transparent corners and a smaller file, or a decision to keep it as it is.

- `assets/logo.png`: 1024 by 1024, no transparency, 356,825 bytes

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The candidate differs from today's logo only in the corners and in file size | visual | `render both on light and dark at 32, 64 and 256 pixels and compare the inside of the shape` | no visible difference inside the shape, transparent corners, under 200 KB |  |
| A2 | The owner has chosen | human | `ask the owner` | the chosen file is in plugins/kumori/assets |  |

Note: The icon is the owner's. Prepared: a candidate and a side-by-side picture in docs/end-state/proposals. Recommended: take the candidate. Step owed: a yes or no.

### KUMORI-PLUGINS-048 The toolchain is current and its limits are true

operations · toolchain · open · swarm

**Today:** `engines.node` allows versions that cannot run the scripts and refuses newer ones that can. The pinned pnpm has published security advisories.

**Afterwards:** Pinned versions have no known advisory, the declared range is the range that works, and CI tries both ends of it.

- Node 22 runs TypeScript directly only from 22.18.0
- The npm advisory service lists 18 advisories for pnpm 10.28.2 and none for 10.34.10
- pnpm 10.34.10 with TypeScript 7.1.2 passed `pnpm verify` and `pnpm audit` in a copy

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A clean install, the gates and the audit pass with the pinned versions | contract | `pnpm install --frozen-lockfile && pnpm verify && pnpm audit` | exit 0 for each, and the audit finds nothing |  |
| A2 | The gates pass on Node 22.18.0 and on Node 26 | contract | `npx -y node@22.18.0 --test test/*.test.ts && npx -y node@26 --test test/*.test.ts` | exit 0 for both |  |

### KUMORI-PLUGINS-049 Vendored files carry their licence and source

documentation · schemas · open · swarm

**Today:** The Agent Plugins schemas are Apache-2.0. The repo redistributes them without the licence text or the commit they came from.

**Afterwards:** Each vendored folder holds the licence text and a note with the address, tag and commit.

- `schemas/1.0.0/` holds two JSON files and nothing else
- The upstream repository ships its licence text under LICENSES

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The licence text equals upstream's | static | `curl -s https://raw.githubusercontent.com/agentplugins/agent-plugins-spec/v1.0.0/LICENSES/Apache-2.0.txt \| cmp - schemas/1.0.0/LICENSE` | exit 0 |  |
| A2 | Every vendored folder has a licence and a source with a commit | unit | `node --test --test-reporter=tap --test-name-pattern='vendored folders name their source and licence' test/schemas.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-050 Listings say what a person gets

interface-craft · listing · open · swarm

**Today:** The words shown in plugin lists are notes for insiders: tool names, grammar, polling. The Claude and Codex texts also call the skill mechanical.

**Afterwards:** Short text for lists, a longer one for the detail page, and example requests a person would type. Each is true, and none names a tool. Voice and wording follow the product's public pages.

- `longDescription` in `kumori.config.ts` lists five tool names in one sentence
- The same short description of 121 characters is used everywhere and is cut off in lists

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | No listing text names a tool or a protocol step, and each fits its place | unit | `node --test --test-reporter=tap --test-name-pattern='listing texts are for people and fit' test/listing.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | A reader who has seen only the listing says what kumori does, what it needs and what it costs | sim | `a fresh agent gets only the listing texts and three questions` | 3 of 3 answered from the text |  |

### KUMORI-PLUGINS-051 The words `no prompt` in listings are decided

interface-craft · listing · open · owner-ruling

**Today:** `No prompts.` ends the short description. For the product it is the central rule. For someone reading a list of plugins it says what kumori is not.

**Afterwards:** The owner has chosen between keeping the phrase in listings and keeping it only on the detail page and in the skill.

- The phrase stands in every description, 121 characters long, where the registry allows 100

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The owner has chosen | human | `ask the owner` | the chosen text is in the config |  |

Note: Voice is the owner's. The rule itself is not in question and stays in the skill, the guide and the tests. Recommended: the photo and the style in the list, the rule on the detail page. Step owed: a choice between the two texts in END-STATE.md.

### KUMORI-PLUGINS-052 AGENTS.md answers a contributor's questions

documentation · guide · open · swarm · after KUMORI-PLUGINS-021

**Today:** The guide says how to regenerate. It does not say which files are written by hand, what must change together, how a release works, or what to do when the server changes.

**Afterwards:** A contributor finds the two product rules, the map of generated and hand-written files, what changes together, the gates and the release steps in one page.

- AGENTS.md has no section on releases, tests or consent
- Its scope section still describes the first version

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every path and script named in the guide exists | unit | `node --test --test-reporter=tap --test-name-pattern='every path and command in the guide exists' test/guide.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | With the guide alone, a fresh agent adds a tool to the config, regenerates, and passes the gates without editing a generated file | sim | `a fresh agent does the task in a throwaway clone` | `pnpm verify` exits 0, and the changed files are the ones the guide names |  |

### KUMORI-PLUGINS-053 Checks for this public repo stay on GitHub's own machines

security-privacy · ci · open · swarm

**Today:** Anyone can open a pull request here, and its code runs in the check. Pull request 1 would move the check to a self-hosted machine.

**Afterwards:** Workflows name only GitHub-hosted runners, and a test refuses anything else. Pull request 1 is closed by the owner.

- Pull request 1 changes `runs-on` to a self-hosted label
- GitHub's own documentation advises against self-hosted runners for public repositories

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | A workflow that names a self-hosted label is refused | unit | `node --test --test-reporter=tap --test-name-pattern='workflows run on hosted machines only' test/ci.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-054 The workflow is pinned, bounded and kept up to date

operations · ci · open · swarm

**Today:** Actions are named by movable tags, a stuck run has no limit, and nothing proposes updates.

**Afterwards:** Actions are pinned to commits with the version beside them, each job has a time limit, a newer push cancels an older run, and Dependabot proposes updates once a month.

- `.github/workflows/verify.yml` uses `@v4` for three actions
- zizmor reports findings on the file; actionlint reports none

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | zizmor and actionlint find nothing | static | `uvx zizmor --offline .github && go run github.com/rhysd/actionlint/cmd/actionlint@latest` | exit 0 for both |  |
| A2 | Every action is pinned to a full commit, and every job has a time limit | unit | `node --test --test-reporter=tap --test-name-pattern='actions are pinned and jobs are bounded' test/ci.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A3 | The workflow passes on GitHub's machines | live | `gh api 'repos/creative-int/kumori-plugins/actions/runs?per_page=1' --jq '.workflow_runs[0].conclusion'` | success, for a commit that holds the new file |  |

### KUMORI-PLUGINS-055 Someone who finds a security problem has a private way to say so

security-privacy · repository · open · owner-ruling

**Today:** There is no security file and private reporting is off, so the only way is a public issue.

**Afterwards:** `.github/SECURITY.md` says how to report and what is in scope, and GitHub's private reporting is on.

- `.github` holds only workflows
- GitHub answers that private vulnerability reporting is disabled

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The file names a working way to report and what belongs to this repo | unit | `node --test --test-reporter=tap --test-name-pattern='the security file names a private channel and a scope' test/guide.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | Private reporting is on | live | `gh api repos/creative-int/kumori-plugins/private-vulnerability-reporting --jq .enabled` | true |  |

Note: Prepared: the file. Step owed by the owner: Settings, Advanced Security, enable private vulnerability reporting.

### KUMORI-PLUGINS-056 Signing out, starting again and removing kumori are explained

documentation · install · open · swarm · after KUMORI-PLUGINS-038

**Today:** The README has eleven ways to connect and none to leave. People who used the old address must remove an entry before they add the new one.

**Afterwards:** One short section, built from the client entries, gives sign-out, sign-in again and removal, and the one-time step for the old address.

- `grep -ciE 'uninstall|logout|mcp remove' README.md` prints 0
- The Claude Code and Codex commands exist and were run in throwaway homes

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The printed Claude Code and Codex commands leave no trace of kumori in the client | sim | `pnpm proof:install --only remove` | exit 0, and neither client lists kumori |  |
| A2 | The one-time step for the old address is in the README | unit | `node --test --test-reporter=tap --test-name-pattern='people with the old address are told what to do' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-057 The README says how far each client was tried

product-truth · install · open · swarm · after KUMORI-PLUGINS-008

**Today:** Six clients are listed as if all were equally proven. Nobody recorded which were run, with which version, or how far they got.

**Afterwards:** Each client entry has a version, a date and a level: opens sign-in, lists the tools, made a sticker, or not tried yet. The README prints it.

- No file in the repo holds a client version or a date of a trial

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Every client has a record, and the README prints exactly what it says | unit | `node --test --test-reporter=tap --test-name-pattern='every client says how far it was proven' test/clients.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | The general section lists what a client needs to connect | unit | `node --test --test-reporter=tap --test-name-pattern='the general section lists what a client needs' test/readme.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |

### KUMORI-PLUGINS-058 There is a way in from the Claude app

product-truth · install · open · live-key · after KUMORI-PLUGINS-057

**Today:** Every path is for coding tools. People have their photos on a phone, where the Claude app can add a remote server as a connector. The README does not mention it.

**Afterwards:** The README has the steps as somebody saw them, and says which photos work there: a public link, or one attached to the chat.

- `grep -ciE 'custom connector|claude\.ai' README.md` prints 0

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Until it is tried, the README says so | unit | `node --test --test-reporter=tap --test-name-pattern='every client says how far it was proven' test/clients.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | One sticker from a link and one attempt with an attached photo were made in the app | live | `follow the section in the Claude app` | the result of both is in the client's record |  |

Note: Needs a person with a Claude account and a kumori account. Prepared: the section, marked as not tried yet, and the two steps to try in KUMORI-PLUGINS-002.

## P3

### KUMORI-PLUGINS-059 package.json has no list that nobody uses

architecture · repository · open · swarm

**Today:** The `files` list suggests that this is published to npm. It is not, and the list leaves out a catalog.

**Afterwards:** The list is gone.

- The package is private, and npm has no such package
- `.agents` is missing from the list

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | package.json has no `files` | static | `node -e 'process.exit(require("./package.json").files ? 1 : 0)'` | exit 0 |  |

### KUMORI-PLUGINS-060 A change on the server is noticed after a release

operations · contract · open · swarm · after KUMORI-PLUGINS-007

**Today:** If the server gains a tool or renames a field, nobody here finds out.

**Afterwards:** A workflow that can be started by hand, and once a week by itself, runs the live contract check and fails with the difference. It needs no secret and never blocks a pull request.

- No workflow or script reads the live server

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | The workflow holds no secret, does not run on pull requests, and fails on drift | unit | `node --test --test-reporter=tap --test-name-pattern='the contract workflow is separate and keyless' test/ci.test.ts` | exit 0 and the TAP output lists that test as run (`# pass` is 1 or more; 0 tests run is a failure) |  |
| A2 | One run against the real server has finished | live | `start the workflow `contract` once it is on main` | it ends with match, or with a named difference |  |

### KUMORI-PLUGINS-061 In Codex the skill can bring its server along

agent-developer-experience · skill · open · swarm

**Today:** Codex can install a server that a skill says it depends on. This skill does not say so.

**Afterwards:** The generator writes the file from the config, and the drift check covers it.

- Codex's own skill documentation describes `agents/openai.yaml` with an `mcp` dependency
- In a copy with that file, Codex 0.180.0 returned the dependency with its address

| | Accepted when | Proof | Check | Expect | Receipt |
|---|---|---|---|---|---|
| A1 | Installed through the skills installer, Codex reports the dependency with the configured address | sim | `pnpm proof:install --only skills` | exit 0, with the dependency line |  |
