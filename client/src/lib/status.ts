import type { AccountStatus, BidStatus, OrderStatus } from './types'

/** What a tag or status may say with colour. Most states are neutral: colour is kept for the few that need it.
    neutral = an ordinary state, ledger = leading or accepted, caution = waiting on someone or running out,
    negative = a problem, muted = over and done without a trade. */
export type Tone = 'neutral' | 'ledger' | 'caution' | 'negative' | 'muted'

/** Tag colours (border + text). Written out in full so Tailwind can see every class. */
export const TONE_CLASS: Record<Tone, string> = {
  neutral: 'border-rule-strong text-ink-2',
  ledger: 'border-ledger-dim text-ledger',
  caution: 'border-rule-strong text-caution',
  negative: 'border-rule-strong text-negative',
  muted: 'border-rule text-ink-3',
}
export const TONE_DOT: Record<Tone, string> = {
  neutral: 'bg-ink-2', ledger: 'bg-ledger', caution: 'bg-caution', negative: 'bg-negative', muted: 'bg-ink-3',
}
/** Text colour of a status label and its progress pips. */
export const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-ink', ledger: 'text-ledger', caution: 'text-caution', negative: 'text-negative', muted: 'text-ink-3',
}

/** `pips`: how many of the five steps (Posted, Bid accepted, Funds locked, Delivered, Completed) the status stands
    for. For orders that stopped early it is the least the status implies (a dispute needs locked funds, so 3);
    the order page knows the exact step and passes it to the badge. */
export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone; hint: string; live: boolean; pips: number }> = {
  OPEN: { label: 'Open', tone: 'neutral', hint: 'Taking bids from traders', live: true, pips: 1 },
  ACCEPTED: { label: 'Accepted', tone: 'neutral', hint: 'Waiting for funds to be locked', live: true, pips: 2 },
  LOCKED: { label: 'Locked', tone: 'neutral', hint: 'Funds in escrow, trader is delivering', live: true, pips: 3 },
  DELIVERED: { label: 'Delivered', tone: 'neutral', hint: 'Waiting for the user to confirm', live: true, pips: 4 },
  COMPLETED: { label: 'Completed', tone: 'neutral', hint: 'Trade finished', live: false, pips: 5 },
  DISPUTED: { label: 'Disputed', tone: 'negative', hint: 'An admin is reviewing', live: true, pips: 3 },
  REFUNDED: { label: 'Refunded', tone: 'muted', hint: 'Funds returned to the user', live: false, pips: 3 },
  CANCELLED: { label: 'Cancelled', tone: 'muted', hint: 'Cancelled before funds were locked', live: false, pips: 1 },
  EXPIRED: { label: 'Expired', tone: 'muted', hint: 'No bid was accepted in time', live: false, pips: 1 },
}
export const ORDER_STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[]

/** Statuses with a running deadline. */
export const hasDeadline = (status: OrderStatus) => status === 'OPEN' || status === 'ACCEPTED' || status === 'LOCKED'
/** Statuses where the trade is still going. */
export const isActive = (status: OrderStatus) => ORDER_STATUS[status].live

export const BID_STATUS: Record<BidStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: 'Active', tone: 'neutral' },
  ACCEPTED: { label: 'Accepted', tone: 'ledger' },
  REJECTED: { label: 'Not selected', tone: 'muted' },
}

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'neutral' },
  pending: { label: 'Pending approval', tone: 'caution' },
  banned: { label: 'Suspended', tone: 'negative' },
}
