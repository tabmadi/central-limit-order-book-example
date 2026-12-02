# Central Limit Order Book Example

A small, fully tested order book and matching engine in TypeScript. Every stock and crypto exchange runs on the same idea. Here it is a few hundred commented lines that you can read in one sitting and try with `curl`.

## What it shows

### The order book

A market has buyers and sellers who do not agree on a price. An order book is the list of everyone who **waits** to trade. It is sorted so that the best offers are on top:

```text
            ASKS (sellers)                    lowest ask = best price to buy at
      price   quantity  orders
       103       4         1
       102       7         2
       101       5         1   <-- best ask
     ------------------------  spread = 101 - 99 = 2
        99       3         1   <-- best bid
        98      10         3
            BIDS (buyers)                     highest bid = best price to sell at
```

| Term | Meaning |
| --- | --- |
| Bid | An offer to buy |
| Ask | An offer to sell |
| Spread | The gap between the best ask and the best bid. While it is positive, nobody agrees on a price, and nothing trades |
| Limit order | Buy or sell up to a quantity, at a price or better. The part that cannot trade now **rests** on the book and waits |
| Market order | Trade a quantity now, at any available price. It never rests: the part that cannot fill is discarded |

*Central* means one shared book that every participant trades against. *Limit* means that the book is built from limit orders.

### Matching: price-time priority

When a new order arrives, the engine checks whether it **crosses** the other side. A buy at 102 crosses any ask at 102 or lower. While the order crosses, the engine trades against the other side in a strict order:

1. **Price priority**: the best price fills first. For a buyer, that is the lowest ask. For a seller, it is the highest bid.
2. **Time priority**: at the same price, the oldest order fills first.

Each trade happens at the price of the order that **already rested**, the *maker*. The incoming order, the *taker*, does not set the price. A buyer who pays up to 102 and meets an ask at 101 pays 101.

### A worked example

Start from the book above, and submit a limit order to **buy 8 at 102**:

| Step | Best ask | Trade | Buyer still wants |
| --- | --- | --- | --- |
| 1 | 101 × 5 | 5 at 101 | 3 |
| 2 | 102 × 7 | 3 at 102 | 0, **filled** |

Inside the 102 level, the oldest order fills first. The 101 level is gone, and the 102 level shrinks to 4.

The same order for 20 takes all 12 at 101 and 102. It stops at 103, which is above its limit. The remaining 8 **rest** as the new best bid at 102. As a **market** order for 20, it also takes the 4 at 103, and the last 4 are discarded.

### Integer prices

Prices are in **ticks**, such as cents, and quantities are in **lots**. Both are whole numbers. In floating point, `0.1 + 0.2 !== 0.3`, and an exchange cannot accept rounding drift.

## Run it

1. Install [Nix](https://nixos.org/download/) with flakes.
2. Enter the dev shell, install the dependencies and hooks, then start the server:

   ```bash
   git clone git@github.com:tabmadi/central-limit-order-book-example.git
   cd central-limit-order-book-example
   nix develop
   just setup
   just dev
   ```

3. Trade against it with `curl`:

   ```bash
   # Build an ask side
   curl -s -XPOST localhost:3000/orders -d '{"type":"limit","side":"sell","price":101,"quantity":5}'
   curl -s -XPOST localhost:3000/orders -d '{"type":"limit","side":"sell","price":102,"quantity":7}'

   # And a bid
   curl -s -XPOST localhost:3000/orders -d '{"type":"limit","side":"buy","price":99,"quantity":3}'

   # Look at the book: the spread is 2
   curl -s localhost:3000/book

   # Cross the spread: fills 5 at 101 and 3 at 102
   curl -s -XPOST localhost:3000/orders -d '{"type":"limit","side":"buy","price":102,"quantity":8}'

   # A market sell hits the best bid
   curl -s -XPOST localhost:3000/orders -d '{"type":"market","side":"sell","quantity":1}'

   # See what traded, then cancel the rest of order 3, the bid at 99
   curl -s localhost:3000/trades
   curl -s -XDELETE localhost:3000/orders/3
   ```

### HTTP API

| Method | Path | Body or query | Response |
| --- | --- | --- | --- |
| `POST` | `/orders` | `{ type, side, price, quantity }` | `201` with the status, the filled, resting, and cancelled quantities, and the trades. `400` with a reason |
| `DELETE` | `/orders/:id` | none | `200` with the cancelled order. `404` when the order does not rest on the book |
| `GET` | `/book` | `?depth=N`, default `BOOK_DEPTH` | `{ bids, asks, spread }`, best levels first |
| `GET` | `/trades` | `?limit=N`, default `TRADE_LIMIT` | The most recent trades, oldest first |
| `GET` | `/health` | none | A liveness check |

`type` is `limit` or `market`, and `side` is `buy` or `sell`. `quantity` is a positive integer. `price` is a positive integer, and only a limit order has one.

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | The port the server binds | `3000` |
| `BOOK_DEPTH` | The default number of levels that `/book` returns | `10` |
| `TRADE_LIMIT` | The default number of trades that `/trades` returns | `50` |

## How it works

Read the files in this order. Each file builds on the one before it.

| File | Teaches |
| --- | --- |
| [`src/orderbook/types.ts`](src/orderbook/types.ts) | The vocabulary: sides, order types, trades, and results |
| [`src/orderbook/price-level.ts`](src/orderbook/price-level.ts) | A FIFO queue at one price: **time priority** |
| [`src/orderbook/book-side.ts`](src/orderbook/book-side.ts) | Levels sorted best first: **price priority** |
| [`src/orderbook/order-book.ts`](src/orderbook/order-book.ts) | **The matching engine**: `submit`, `match`, `cancel`, and `snapshot` |
| [`src/orderbook/validation.ts`](src/orderbook/validation.ts) | The input check at the edge, so the engine can trust its own data |
| [`src/server.ts`](src/server.ts) | A thin HTTP adapter with no trading logic |

The tests in [`src/__tests__/`](src/__tests__) are also examples that run. [`order-book.test.ts`](src/__tests__/order-book.test.ts) shows resting orders, partial fills, sweeps across levels, priority, market orders, and cancels.

## What is deliberately missing

A real exchange adds much more. Each item is a good exercise:

- **Time in force**: IOC fills what it can now and cancels the rest. FOK fills everything now, or nothing. Both are small changes to `submit`.
- **Faster levels**: a balanced tree or a heap in `book-side.ts` in place of the sorted array, and a linked list in `price-level.ts` for cancels in O(1).
- **Self-trade prevention**: a trader's buy does not match the same trader's sell.
- **Many symbols**: one `OrderBook` for each instrument, routed by `/books/:symbol`.
- **Accounts and balances**: an order that the trader cannot pay for is rejected.
- **A market data feed**: trades and book updates pushed over WebSocket.
- **Persistence and recovery**: every order appended to a log and replayed on start.
- **Stop orders, iceberg orders, order amendment, and fees.**

## Tasks

| Task | Does |
| --- | --- |
| `just setup` | Installs the locked dependencies and the git hooks |
| `just dev` | Starts the server and reloads on change |
| `just start` | Starts the server |
| `just test` | Runs the tests |
| `just lint` | Runs every linter: Biome with warnings as errors, `tsc --noEmit`, the prose, Markdown, and secret checks |
| `just format` | Applies every formatter |
| `just check` | Runs `lint` and `test`. Run it before you finish a change |
| `just ci` | Runs every check of `flake.nix` in the Nix sandbox, as CI does |
| `just bun-nix` | Writes `bun.nix` again after a dependency change |

## License

Apache License 2.0. See [LICENSE](LICENSE).
