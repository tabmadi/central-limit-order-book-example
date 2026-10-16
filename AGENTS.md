# Agent guide

This guide is for any coding agent that works in this repo. **[README.md](README.md) ranks above this file.** It explains what the example shows and why.

- This repo is an example. It teaches one idea. Keep it small, and do not add what the README lists as deliberately missing. That list is a set of exercises, not a backlog.
- Every text follows Simple English: common words, short sentences, no emoji, no em dash, semicolon, or parentheses in prose. The full rules are [ADR-0001 in github-project-template](https://github.com/tabmadi/github-project-template/blob/master/docs/adr/0001-documentation-conventions.md).
- Run every command as `mise run <task>`. Before you finish a change, run `mise run check`.
- Commit messages are a Conventional Commits title only, with no body. Never push unless asked to.

## This example

- **Readability is the feature.** Choose the clear data structure over the fast one. Keep the comments, the worked example, and the `curl` steps in the README true when the behaviour changes.
- The engine in `src/orderbook/` is pure: no I/O, no clock, and no randomness. Input checks live in `validation.ts`, and the HTTP adapter is `src/server.ts`. Neither holds trading logic.
- Prices and quantities are positive integers. Never add a floating-point price.
- Only `src/config.ts` reads environment variables.
- Add no dependency without a teaching reason. `Bun.serve` is the HTTP layer, with no framework, database, or auth.
- Bun runs TypeScript directly, with no build step. The Bun version is in `.mise.toml` and in `packageManager` in `package.json`. Change both together.
