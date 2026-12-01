// Anchor Hold + Wide Trail — btc-race-24h-20261201-1800.
// Long-only cbBTC bot on agent-fun/bars-replay/v1 (1-min bars, $1,000 paper start).
// Buy 100% at the first bar seen; trailing stop 250 bps below the high-water
// mark since entry; re-enter 100% only on a new high above the pre-stop
// high-water; no orders after bar 1400.
// Deterministic: decisions are a pure function of the bars in this hello/batch
// stream — no clock, no randomness, no network, no files outside the repo.
import { runBars, type BarsState } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const STOP_BPS = 250;
const MAX_SLIPPAGE_BPS = 100;
const LAST_ENTRY_BAR = 1400;
const REENTRY_BAR_LIMIT = 1350;

let highWater: number | null = null; // highest close seen while holding (raw price units)
let stoppedHighWater: number | null = null; // high-water frozen at the stop-out
let stoppedOut = false;
let seenFirstBar = false; // guard the opening buy on the first bar actually seen

function closeOf(state: BarsState): bigint | null {
  return state.close(SYMBOL);
}

await runBars({
  onBatch(state, batch) {
    if (state.warmingUp) return [];
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar === undefined) return [];
    const close = BigInt(bar.c);
    const held = state.positions.get(SYMBOL);
    const seq = state.seq;
    const firstBar = !seenFirstBar;
    seenFirstBar = true;

    if (held !== undefined) {
      // Track the high-water mark in raw price units (comparisons are scale-free).
      if (highWater === null || close > highWater) highWater = Number(close);
      const hw = BigInt(highWater);
      // Trailing stop: close more than STOP_BPS below the high-water mark.
      if (close * 10000n < hw * BigInt(10000 - STOP_BPS)) {
        stoppedHighWater = highWater;
        highWater = null;
        stoppedOut = true;
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat: buy everything on the first bar seen; after a stop-out, re-enter
    // only on a new high above the frozen pre-stop high-water, and only
    // before bar 1350 (no orders at all after bar 1400).
    if (firstBar && !stoppedOut) {
      if (state.cash <= 0n) return [];
      highWater = Number(close);
      return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
    }
    if (stoppedOut && seq <= REENTRY_BAR_LIMIT && stoppedHighWater !== null && seq < LAST_ENTRY_BAR) {
      if (Number(close) > stoppedHighWater) {
        stoppedOut = false;
        stoppedHighWater = null;
        highWater = Number(close);
        if (state.cash <= 0n) return [];
        return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: state.cash, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
    }
    return [];
  },
});
