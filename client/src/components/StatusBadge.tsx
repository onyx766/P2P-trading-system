import { ACCOUNT_STATUS, BID_STATUS, ORDER_STATUS } from '@/lib/status'
import type { AccountStatus, BidStatus, OrderStatus } from '@/lib/types'
import { Badge } from './ui/badge'
import { Tooltip } from './ui/tooltip'

/** Order status pill. With `hint`, hovering or focusing it explains what the status means (leave it off inside
    clickable rows, where the whole row is already a link). */
export function OrderStatusBadge({ status, hint, className }: { status: OrderStatus; hint?: boolean; className?: string }) {
  const s = ORDER_STATUS[status]
  const pulse = s.live && status !== 'DISPUTED'
  if (!hint) return <Badge tone={s.tone} dot pulse={pulse} className={className}>{s.label}</Badge>
  return (
    <Tooltip label={s.hint}>
      <Badge tone={s.tone} dot pulse={pulse} className={className} tabIndex={0}>{s.label}</Badge>
    </Tooltip>
  )
}

export function BidStatusBadge({ status }: { status: BidStatus }) {
  const s = BID_STATUS[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const s = ACCOUNT_STATUS[status]
  return <Badge tone={s.tone} dot>{s.label}</Badge>
}
