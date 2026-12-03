import { ACCOUNT_STATUS, BID_STATUS, ORDER_STATUS, TONE_TEXT } from '@/lib/status'
import type { AccountStatus, BidStatus, OrderStatus } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Badge } from './ui/badge'
import { Tooltip } from './ui/tooltip'

/** Five pips, one per step of a trade (Posted, Bid accepted, Funds locked, Delivered, Completed), filled as far as
    the order has got. Decorative: the label next to it says the same thing in words. */
function Pips({ filled }: { filled: number }) {
  return (
    <svg width="23" height="10" viewBox="0 0 23 10" className="shrink-0" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => i < filled
        ? <rect key={i} x={i * 5} width="3" height="10" fill="currentColor" />
        : <rect key={i} x={i * 5 + 0.5} y="0.5" width="2" height="9" fill="none" stroke="var(--rule-strong)" />)}
    </svg>
  )
}

/** Order status: a mono label with its progress pips. Colour only where it means something (negative for Disputed,
    dimmed for orders that ended without a trade). With `hint`, hovering or focusing it explains the status (leave
    it off inside clickable rows, where the whole row is already a link). `pips` overrides how many pips are filled,
    for places that know exactly how far a stopped order got; lists only know the status, so they show the least
    a status implies. */
export function OrderStatusBadge({ status, hint, pips, className }: { status: OrderStatus; hint?: boolean; pips?: number; className?: string }) {
  const s = ORDER_STATUS[status]
  const badge = (
    <span className={cn('inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm', TONE_TEXT[s.tone], className)} tabIndex={hint ? 0 : undefined}>
      <Pips filled={pips ?? s.pips} />
      {/* Shown in capitals; the plain-case copy is the one read aloud and found by text search. */}
      <span className="mono-caps" aria-hidden>{s.label}</span>
      <span className="sr-only">{s.label}</span>
    </span>
  )
  return hint ? <Tooltip label={s.hint}>{badge}</Tooltip> : badge
}

export function BidStatusBadge({ status }: { status: BidStatus }) {
  const s = BID_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const s = ACCOUNT_STATUS[status]
  return <Badge tone={s.tone} dot>{s.label}</Badge>
}
