# Release 0.1.1: the address

For the owner. It takes about five minutes.

**What it fixes.** Every setup file named the server's root. Claude Code compares that address with the one in the server's metadata and refuses to sign in when they differ.

## 1. Look at one page

Open <https://mcp.kumori.camera/.well-known/oauth-protected-resource> and read the value of `resource`.

| It says | Do this |
|---|---|
| `https://mcp.kumori.camera/mcp` | Release. This is what the fix is for. |
| `https://mcp.kumori.camera` or `https://mcp.kumori.camera/` | Release. Sign-in at the old address works in that case too, and Claude Code, Codex and the official client library also accept `/mcp`. All three were tried with the form that ends in a slash, and the library reads both forms as the same address. |
| Another address, an error, or no page | Do not release. Something is different from what was tested. Send the page's text to whoever maintains this repo. |

## 2. Put three commits on main

```sh
git switch main && git pull
git cherry-pick 4923aed 5603bd6 ee90ddf
pnpm install --frozen-lockfile && pnpm verify
git push
```

Take all three. The first one alone names a local test address in the agent guide, and the second one repairs it. Tried on a clone of main at `1065a86`: no conflicts, all gates pass. Nothing has to be deployed, because people install from main.

## 3. Sign in once

Nobody has completed a sign-in with this version yet.

```sh
claude plugin marketplace add creative-int/kumori-plugins
claude plugin install kumori@kumori
claude mcp login plugin:kumori:kumori
```

Then ask Claude Code how many kumori credits you have. An answer closes the last open question.

## People who already installed

They do not get it by themselves. The README has the step for each kind of setup. A change on the server can also let the old address sign in. The two do not depend on each other, and either one alone breaks nobody. Release this first, because it needs no deploy.

## Undo

`git revert` the three commits and push. Tried in a throwaway home: after `claude plugin marketplace update kumori` and `claude plugin update kumori@kumori`, the installed plugin went back from 0.1.1 to 0.1.0.
