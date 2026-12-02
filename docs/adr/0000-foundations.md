# ADR-0000: Foundations

- **Status:** Accepted
- **Decides:** This repo is a small example of a central limit order book and its matching engine, and readability is its feature.

## Context

A central limit order book matches buy and sell orders by price, then by time. Real engines hide the idea under speed work. A reader learns the idea faster from code that is small enough to read in one sitting.

## Decision drivers

1. **A reader understands the engine in one sitting.**
2. **The engine is testable without a server.**

## Considered options

| Option | Driver 1 | Driver 2 | Verdict |
| --- | --- | --- | --- |
| **A pure engine with clear data structures, and a thin HTTP adapter** | met | met | **Chosen** |
| A fast engine with tuned data structures | unmet. The speed work hides the idea | met | Rejected |

## Decision

| Path | Holds |
| --- | --- |
| `src/orderbook/` | the engine. It has no I/O, no clock, and no randomness |
| `src/server.ts` | the HTTP adapter on `Bun.serve`. It holds no trading logic |
| `src/config.ts` | the configuration. Only this file reads the environment |
| `src/__tests__/` | the tests |

The README lists what the example leaves out on purpose. That list is a set of exercises.

**The recipe names are a contract.** The recipes `setup`, `format`, `lint`, `test`, `check`, and `ci` always exist, per [ADR-0103](0103-tasks.md).

**An ADR has a fixed shape.** It has a `Status` and a one-sentence `Decides` line. Its sections are `Context`, `Decision drivers`, `Considered options`, `Decision`, `Consequences`, and `Rules`. `_template.md` holds the shape.

## Consequences

- The engine is slower than a production engine. Accepted: readability is the feature.

## Rules

- The engine has no I/O, no clock, and no randomness.
- Prices and quantities are positive integers.
- Only `src/config.ts` reads environment variables.
- A dependency needs a teaching reason.
- Every ADR has a `Status`, a one-sentence `Decides` line, and the sections of `_template.md`.
- The recipes `setup`, `format`, `lint`, `test`, `check`, and `ci` exist, and their names do not change.
