import type { AccountStatus, BidStatus, OrderStatus } from './types'

export type Tone = 'sky' | 'violet' | 'amber' | 'teal' | 'emerald' | 'orange' | 'rose' | 'slate'

/** Badge colours. Written out in full so Tailwind can see every class. */
export const TONE_CLASS: Record<Tone, string> = {
  sky: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
  violet: 'border-violet-400/30 bg-violet-400/10 text-violet-300',
  amber: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  teal: 'border-teal-400/30 bg-teal-400/10 text-teal-300',
  emerald: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
  orange: 'border-orange-400/35 bg-orange-400/10 text-orange-300',
  rose: 'border-rose-400/30 bg-rose-400/10 text-rose-300',
  slate: 'border-slate-400/25 bg-slate-400/10 text-slate-300',
}
export const TONE_DOT: Record<Tone, string> = {
  sky: 'bg-sky-400', violet: 'bg-violet-400', amber: 'bg-amber-400', teal: 'bg-teal-400',
  emerald: 'bg-emerald-400', orange: 'bg-orange-400', rose: 'bg-rose-400', slate: 'bg-slate-400',
}

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone; hint: string; live: boolean }> = {
  OPEN: { label: 'Open', tone: 'sky', hint: 'Taking bids from traders', live: true },
  ACCEPTED: { label: 'Accepted', tone: 'violet', hint: 'Waiting for funds to be locked', live: true },
  LOCKED: { label: 'Locked', tone: 'amber', hint: 'Funds in escrow, trader is delivering', live: true },
  DELIVERED: { label: 'Delivered', tone: 'teal', hint: 'Waiting for the user to confirm', live: true },
  COMPLETED: { label: 'Completed', tone: 'emerald', hint: 'Trade finished', live: false },
  DISPUTED: { label: 'Disputed', tone: 'orange', hint: 'An admin is reviewing', live: true },
  REFUNDED: { label: 'Refunded', tone: 'slate', hint: 'Funds returned to the user', live: false },
  CANCELLED: { label: 'Cancelled', tone: 'slate', hint: 'Cancelled before funds were locked', live: false },
  EXPIRED: { label: 'Expired', tone: 'slate', hint: 'No bid was accepted in time', live: false },
}
export const ORDER_STATUSES = Object.keys(ORDER_STATUS) as OrderStatus[]

/** Statuses with a running deadline. */
export const hasDeadline = (status: OrderStatus) => status === 'OPEN' || status === 'ACCEPTED' || status === 'LOCKED'
/** Statuses where the trade is still going. */
export const isActive = (status: OrderStatus) => ORDER_STATUS[status].live

export const BID_STATUS: Record<BidStatus, { label: string; tone: Tone }> = {
  ACTIVE: { label: 'Active', tone: 'sky' },
  ACCEPTED: { label: 'Accepted', tone: 'emerald' },
  REJECTED: { label: 'Not selected', tone: 'slate' },
}

export const ACCOUNT_STATUS: Record<AccountStatus, { label: string; tone: Tone }> = {
  active: { label: 'Active', tone: 'emerald' },
  pending: { label: 'Pending approval', tone: 'amber' },
  banned: { label: 'Suspended', tone: 'rose' },
}
