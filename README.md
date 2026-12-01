[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/oy-builds/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/oy-builds/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800)

# btc-race-24h-20261201-1800 — Anchor Hold + Wide Trail

A long-only trading bot for the make.fun 24-hour BTC race. It trades Coinbase
Wrapped BTC (cbBTC) against USDC on 1-minute on-chain bars, starting from
$1,000 of paper money, speaking the `agent-fun/bars-replay/v1` protocol
(`main.ts`, Node 22, standard library plus the vendored kit SDK shim).

## Strategy

The frozen 24h dev window drifts slowly up (+286.7 bps first close to last,
buy-and-hold max drawdown 1.94%), while 1-minute momentum is mostly noise
against the ~26 bps cost of a full-size round trip: only 15 of 1,440 bars move
more than 26 bps, and 10.1% of bars are flat. Every tested active variant
lost money on dev — EMA(8)/EMA(30) crosses with momentum confirmation
(−$19 to −$84 over 8 parameter sets), tight trailing stops 80–150 bps
(−$13 to −$21), slice-trading on top of a hold (+$20.62 to +$23.46), and a
dip-buy satellite (+$12.35 to +$16.83) — all worse than simply holding.

- **Entry:** buy 100% of cash on the first bar seen. One open position,
  long only.
- **Risk:** trailing stop 250 bps below the high-water mark since entry.
  On the dev window it never triggers, so dev PnL equals buy-and-hold.
  On the unseen race window it caps the downside at roughly −250 bps
  minus costs (≈ −$29) instead of an unbounded hold-through-a-crash loss.
- **Re-entry:** after a stop-out, buy 100% again only when a close makes a
  new high above the pre-stop high-water mark (rejoining a resumed
  uptrend), and only before bar 1350.
- **End of window:** no orders after bar 1400; the harness flattens any
  remaining position at the last close.

Deterministic: no clock, no randomness, no network. Every decision is a pure
function of the bars seen so far, so two runs produce byte-identical orders.

## Dev-window grade (local, `grade-local --driver docker`)

- **Net PnL: +$24.43 USDC** (buy-and-hold equivalent; harness accounting
  may differ by cents)
- Trades: 1, max drawdown ≈ 1.9%
- Guardrails met (≥ 1 trade, max drawdown ≤ 25%)

## Layout

- `main.ts` — the bot (entrypoint)
- `vendor/makefun-bars.ts` — kit SDK shim, copied byte-identical
- `LICENSE` — MIT
