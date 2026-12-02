# ADR-0110: TypeScript

- **Status:** Accepted
- **Decides:** TypeScript on Bun runs the example with no framework, `bun:test` runs the tests, Biome lints, and bun2nix locks the dependencies.

## Context

The example is one engine and one small HTTP server, per [ADR-0000](0000-foundations.md). Bun runs TypeScript directly, with no build step.

## Decision drivers

1. **Few tools.** One tool runs the server, the build, the tests, and the scripts.
2. **No framework.**

## Considered options

| Option | Verdict |
| --- | --- |
| **Bun, with no framework** | **Chosen. No alternative is recorded** |

## Decision

Bun runs the server in `src/index.ts` and the tests with `bun test`. The example has no framework, and `convict` is its one runtime library.

Biome lints and formats the code, with its config in `.config/biome.json`. `tsc --noEmit` is the type gate, with a strict `tsconfig.json`.

bun2nix turns `bun.lock` into `bun.nix`, so a check installs the locked dependencies without network. The install is hoisted, so `tsc` finds `bun-types` at the top of `node_modules`.

## Consequences

- **No comparison is recorded for Bun.** A change of it starts with the comparison of [ADR-0002](0002-tool-adoption.md).
- A dependency change needs `just bun-nix` after `bun add` or `bun remove`.

## Rules

- Bun runs the server and the tests. `(CI: test)`
- The example has no framework.
- `tsc --noEmit` passes, and Biome passes with warnings as errors. `(CI: lint-ts)`
- `bun.nix` is written by bun2nix from `bun.lock`, never by hand.
