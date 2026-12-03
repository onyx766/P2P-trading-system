import { useMemo } from 'react'
import { clock, useExampleOrder, useTerms } from '@/components/desk'
import type { Chain, OrderStatus } from '@/lib/types'

// The example rows of the two product fragments in § 6. Nothing here is typed in as a finished figure: every
// amount is derived from the live fee (the same way amendment 6 derives order #42), so a winning bid is always
// below what the trader is paid, and every clock is a share of the live window. With the default terms
// (0.5% fee, 20-minute lock window, 60-minute order lifetime) they read exactly as sides.md lists them.

const cents = (n: number) => Math.round(n * 100) / 100

/** A bid that leaves the trader `margin` USDT after the fee on an order of `amount`. */
const bidFor = (amount: number, feePercent: number, margin: number) => cents(amount - (amount * feePercent) / 100 - margin)

/** One row of "Your orders" (the user's dashboard). */
export interface UserRow {
  id: number
  from: Chain
  to: Chain
  amount: number
  best: number
  status: OrderStatus
  /** The next step, in the app's words. */
  step: string
  /** The running clock printed after the step, if any. */
  clock?: string
}

/** One row of "Trader desk" (open orders). */
export interface TraderRow {
  id: number
  from: Chain
  to: Chain
  amount: number
  minimum: number
  /** The best bid before and after the outbid demo (the same on rows the demo does not touch). */
  bestBefore: number
  best: number
  yours: number
  closes: string
  /** Whether this row plays the outbid demo. */
  demo: boolean
}

/** The rows of both fragments, from the live terms and the example order. */
export function useSidesRows(): { user: UserRow[]; trader: TraderRow[] } {
  const { lockMinutes, orderMinutes } = useTerms()
  const ex = useExampleOrder()
  return useMemo(() => {
    const fee = ex.feePercent
    const user: UserRow[] = [
      { id: ex.id, from: ex.from, to: ex.to, amount: ex.amount, best: ex.accepted, status: 'OPEN', step: `Review ${ex.bids.length}\u00a0bids` },
      // 35 seconds into the lock window (19:25 of 20:00).
      { id: 41, from: 'solana', to: 'ethereum', amount: 400, best: bidFor(400, fee, 1.6), status: 'ACCEPTED', step: 'Lock funds', clock: clock(lockMinutes * (1 - 35 / 60 / 20)) },
      { id: 39, from: 'ethereum', to: 'solana', amount: 5000, best: bidFor(5000, fee, 13), status: 'DELIVERED', step: 'Confirm receipt' },
    ]
    const best44 = bidFor(2000, fee, 5)
    const best43 = bidFor(250, fee, 0.95)
    const trader: TraderRow[] = [
      // The demo row: your bid is the best one until another trader offers 1 USDT more.
      { id: 44, from: 'ethereum', to: 'solana', amount: 2000, minimum: cents(best44 - 15), bestBefore: cents(best44 - 1), best: best44, yours: cents(best44 - 1), closes: clock(orderMinutes * ((41 + 7 / 60) / 60)), demo: true },
      { id: 43, from: 'solana', to: 'ethereum', amount: 250, minimum: cents(best43 - 1.3), bestBefore: best43, best: best43, yours: best43, closes: clock(orderMinutes * (12.5 / 60)), demo: false },
    ]
    return { user, trader }
  }, [ex, lockMinutes, orderMinutes])
}
