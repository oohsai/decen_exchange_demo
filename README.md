# dex

A demo HTTP API for a constant-product (`x * y = k`) ETH/USDC pool. It starts with 200 ETH and 790000 USDC.

## Limits

This is a simulation. Do not use it to hold or move real funds.

- The pool is in memory. A restart resets it, and more than one instance gives different prices.
- It has no authentication, user balances, fees, slippage protection or rate limit.
- It does not connect to a blockchain.

## Run

Node.js 20 or later is necessary.

```sh
npm ci
npm run build
npm start          # PORT defaults to 3000
npm test
```

With Docker:

```sh
docker build -t dex .
docker run -p 3000:3000 dex
```

## API

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/health` | | `{ "status": "ok" }` |
| GET | `/pool` | | `{ "eth", "usdc" }` |
| POST | `/quote` | `{ "side": "buy" \| "sell", "quantity" }` | `{ "side", "quantity", "usdcAmount" }` |
| POST | `/buy-asset` | `{ "quantity" }` | `{ "message", "usdcAmount" }` |
| POST | `/sell-asset` | `{ "quantity" }` | `{ "message", "usdcAmount" }` |
| POST | `/add-liquidity` | `{ "quantity" }` | `{ "message", "usdcAmount" }` |

`quantity` is an ETH amount: a number above 0 with at most 6 decimal places. Each reserve has a limit of 1000000000. `/add-liquidity` adds the matching USDC at the current price.

Errors return `{ "error": "..." }` with a 4xx or 5xx status.

```sh
curl -X POST localhost:3000/buy-asset -H 'content-type: application/json' -d '{"quantity": 1}'
```
