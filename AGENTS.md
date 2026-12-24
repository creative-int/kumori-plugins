# kumori plugins - agent guide

Public distribution repo for kumori: the portable [Agent Plugins 1.0.0](https://agent-plugins.org) package in `plugins/kumori/` (`plugin.json`, `mcp.json`, `skills/` and the manifests of Claude Code, Codex and Cursor), the catalogs that point to it, generated setup for Codex, Claude Code, Cursor, Windsurf, VS Code, and generic Streamable HTTP clients, and MCP Registry `server.json`. External agents connect to kumori's remote MCP endpoint and run the sticker loop.

## The one product rule

**kumori is always image + style in → sticker out. There is no prompt.**
Never introduce prompt language, subject descriptions, or free-text style
instructions into the skill, the config copy, or any manifest. The image is
the subject; the style slug is the only creative decision.

## The one repo rule: generate, don't hand-edit

`kumori.config.ts` is the single source of truth. Everything in
`plugins/kumori/` except `SKILL.md` and `assets/`, the three catalogs
(`.claude-plugin/`, `.agents/plugins/` and `.cursor-plugin/`), `server.json`,
`clients/*`, and the README `AUTO-GENERATED` blocks are emitted by
`tooling/generate.ts`:

```sh
pnpm generate
pnpm verify
```

CI runs `check:generated` and fails on drift. Never hand-edit generated files.

`plugins/kumori/` is all that people install. A file added there reaches
everyone who has the plugin; tests, tools and notes belong elsewhere.

## Agent Plugins conformance

- `plugin.json` and `mcp.json` follow the closed 1.0.0 schemas; `skills/`
  follows the Agent Skills spec. `tooling/check.ts` validates each manifest
  against the vendored schema it names. `tooling/manifest-fields.ts` lists the
  fields of the clients that publish no schema to copy.
- `tooling/check.ts` also refuses files that nobody listed, credential fields,
  wrong server addresses, a skill that cannot be read, and prompt language.
  A new guard needs a row in `test/broken-trees.test.ts`.
- `schemas/` holds unchanged copies with their licence and source, so that
  validation needs no network. Never edit them.
- Auth is client-owned OAuth against the user's kumori account. The endpoint
  answers 401 with OAuth discovery metadata until the client authorizes.
  Never add tokens, headers, or credential fields anywhere in this repo.

## Scope

- v0: portable Agent Plugins core, six client setups, three plugin-system
  manifests and catalogs, `server.json`, and one sticker skill.
- Live endpoint: `https://mcp.kumori.camera/mcp` (POST). OAuth clients compare
  this address with the `resource` in the server's metadata, so never shorten it.
- The server source lives in the kumori monorepo (`apps/mcp`); this repo is
  distribution only — no product runtime surface.

## Platform posture

Tooling-only companion repo; no product runtime surface.

## Companion plugin profile

This repo intentionally uses the `agent-plugin-companion` profile rather than
the full app-family turborepo profile: no `apps/`, `packages/`,
`pnpm-workspace.yaml`, or `turbo.json` until the pack grows into a workspace.
The companion relationship is recorded in `package.json`
(`repoProfile: agent-plugin-companion`, `companionOf: kumori`).

CLAUDE.md is a symlink to this file.
