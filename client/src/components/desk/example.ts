import { useMemo } from 'react'
import type { Chain } from '@/lib/types'
import { useTerms } from './terms'

/** One bid of the example order. */
export interface ExampleBid {
  /** Stable key: "a", "b" or "c". */
  id: 'a' | 'b' | 'c'
  /** Only ever "Trader A", "Trader B" or "Trader C": no names, no avatars. */
  trader: string
  /** USDT the trader promises to deliver. */
  delivers: number
}

/** The one example order used everywhere on the page: order #42, Ethereum to Solana, 1,000 USDT. */
export interface ExampleOrder {
  /** 42 */
  id: number
  /** "ORDER #42" */
  ref: string
  /** The chain the user sends from (ethereum) and receives on (solana). */
  from: Chain
  to: Chain
  /** Order amount A: 1,000. */
  amount: number
  /** The live platform fee in percent, as used here. */
  feePercent: number
  /** Platform fee F = A × feePercent ÷ 100 (5.00 at 0.5%). */
  fee: number
  /** The least the user will accept: winning bid − 7 (985.00). */
  minimum: number
  /** The three final bids, highest first: Trader C (992.00), Trader A (990.50), Trader B (989.00). */
  bids: ExampleBid[]
  /** The bids in the order they arrive, including Trader A's first bid that is later improved: A 988, B 989, A 990.50, C 992. */
  history: ExampleBid[]
  /** The winning bid, bids[0] (Trader C). */
  winner: ExampleBid
  /** What the user receives: the accepted bid (992.00). */
  accepted: number
  /** What escrow pays the trader: A − F (995.00). */
  traderPaid: number
  /** What the trader keeps: A − F − accepted (3.00). */
  traderKeeps: number
  /** What the swap costs the user: A − accepted (8.00). */
  userCost: number
  /** The same as a percentage of A (0.80). */
  userCostPercent: number
  /** A shortened Solana address for the destination field. */
  destination: string
  /** The cost of any bid to the user: [USDT, percent of the order amount]. */
  costOf: (delivers: number) => [cost: number, percent: number]
}

const AMOUNT = 1000
const cents = (n: number) => Math.round(n * 100) / 100

/**
 * Derives the example order from a fee percentage (amendment 6 of the spec): A = 1,000; F = A × fee ÷ 100;
 * winning bid = A − F − 3; the other two bids are 1.50 and 3.00 lower; minimum = winning bid − 7.
 * The fee is clamped to 0–20% for the example only, so the bids stay positive and in order however the
 * setting is changed. With the usual 0.5%: fee 5.00, bids 992.00 / 990.50 / 989.00, minimum 985.00.
 */
export function exampleOrder(feePercentSetting: number): ExampleOrder {
  const feePercent = Math.min(20, Math.max(0, Number.isFinite(feePercentSetting) ? feePercentSetting : 0.5))
  const fee = cents((AMOUNT * feePercent) / 100)
  const traderPaid = cents(AMOUNT - fee)
  const accepted = cents(traderPaid - 3)
  const minimum = cents(accepted - 7)
  const c: ExampleBid = { id: 'c', trader: 'Trader C', delivers: accepted }
  const a: ExampleBid = { id: 'a', trader: 'Trader A', delivers: cents(accepted - 1.5) }
  const b: ExampleBid = { id: 'b', trader: 'Trader B', delivers: cents(accepted - 3) }
  const costOf = (delivers: number): [number, number] => [cents(AMOUNT - delivers), cents(((AMOUNT - delivers) / AMOUNT) * 100)]
  return {
    id: 42,
    ref: 'ORDER #42',
    from: 'ethereum',
    to: 'solana',
    amount: AMOUNT,
    feePercent,
    fee,
    minimum,
    bids: [c, a, b],
    history: [{ ...a, delivers: cents(accepted - 4) }, b, a, c],
    winner: c,
    accepted,
    traderPaid,
    traderKeeps: cents(traderPaid - accepted),
    userCost: cents(AMOUNT - accepted),
    userCostPercent: cents(((AMOUNT - accepted) / AMOUNT) * 100),
    destination: '7xKX…gAsU',
    costOf,
  }
}

/** The example order (#42), derived from the live fee so its numbers always add up. Use it instead of typing numbers. */
export function useExampleOrder(): ExampleOrder {
  const { feePercent } = useTerms()
  return useMemo(() => exampleOrder(feePercent), [feePercent])
}
