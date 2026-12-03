import { Gavel } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Ladder, type LadderBid } from '@/components/desk'
import { EmptyState } from '@/components/feedback'
import { BidStatusBadge } from '@/components/StatusBadge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useLast } from '@/hooks/use-last'
import { useNow } from '@/hooks/use-now'
import { useUser } from '@/hooks/use-session'
import { api } from '@/lib/api'
import { CHAINS } from '@/lib/chains'
import { fmt, fmtPercent, formatMinutes, timeAgo } from '@/lib/format'
import { errorMessage, refreshOrders } from '@/lib/query'
import type { Bid, OrderDetail } from '@/lib/types'

/** Bids on the order: all of them for the owner and admins, only their own for a trader. The rows are the same
    bid ladder the landing page shows, with each bid's status, age and note on a second line. */
export function BidsCard({ data }: { data: OrderDetail }) {
  const user = useUser()
  const { order: o, bids, isOwner, lockMinutes } = data
  const [accepting, setAccepting] = useState<Bid | null>(null)
  const shown = useLast(accepting)
  const [pending, setPending] = useState(false)
  const canAccept = isOwner && o.status === 'OPEN'
  const mine = user.role === 'trader'

  const accept = async () => {
    if (!accepting) return
    setPending(true)
    try {
      toast.success((await api.acceptBid(o.id, accepting.id)).message)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      refreshOrders(o.id)
      setPending(false)
      setAccepting(null)
    }
  }
  const rows: LadderBid[] = bids.map((b) => ({
    id: String(b.id),
    trader: b.traderName,
    delivers: b.receiveAmount,
    status: <BidStatusBadge status={b.status} />,
    time: <Ago iso={b.createdAt} />,
    note: b.note || undefined,
  }))
  const accepted = bids.find((b) => b.status === 'ACCEPTED')

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {mine ? 'Your bid' : 'Bids'}
          {!mine && <span className="num rounded-sm bg-surface-2 px-1.5 text-[11px] font-medium leading-[18px] text-ink-3">{bids.length}</span>}
        </CardTitle>
        {canAccept && bids.length > 1 && <p className="mono-caps text-ink-3">Best offer first</p>}
      </CardHeader>

      {bids.length === 0 ? (
        <EmptyState icon={Gavel} title={mine ? 'You have not bid on this order' : 'No bids yet'} className="py-10">
          {mine ? (o.status === 'OPEN' ? 'Use the form above to make your offer.' : undefined) : o.status === 'OPEN' ? 'Traders are emailed about every new order. Bids usually arrive within minutes.' : undefined}
        </EmptyState>
      ) : (
        <Ladder
          // The bleed equals the card's padding, so the leading row's wash and its rule run to the card's edges.
          className="px-4 pb-5 pt-4 [--ladder-bleed:16px] sm:px-5 sm:[--ladder-bleed:20px]"
          label={mine ? 'Your bid' : 'Bids, best offer first'}
          bids={rows}
          amount={o.amount}
          minimum={o.minReceive}
          acceptedId={accepted ? String(accepted.id) : null}
          // While the order is open the highest bid leads; an order that closed without a winner has no leader.
          leadId={o.status === 'OPEN' ? undefined : null}
          bestTag={bids.length > 1}
          onAccept={canAccept ? (row) => setAccepting(bids.find((b) => String(b.id) === row.id) ?? null) : undefined}
          format={fmt}
          formatPercent={(n) => `${fmtPercent(n)}%`}
          words={{
            cost: isOwner ? 'Cost to you' : 'Spread',
            costInline: isOwner ? 'costs you' : 'spread',
            unit: o.token,
            bar: isOwner ? 'Above your minimum' : 'Above the minimum',
            minimum: isOwner ? 'Your minimum' : 'Minimum accepted',
          }}
        />
      )}

      <ConfirmDialog
        open={accepting !== null} onOpenChange={(open) => { if (!open) setAccepting(null) }}
        title={`Accept ${shown?.traderName ?? 'this trader'}'s bid?`}
        description={shown && (
          <>
            {shown.traderName} will deliver <b className="num font-medium text-ink">{fmt(shown.receiveAmount)} USDT</b> to your {CHAINS[o.toChain].label} address.
            You then have <b className="num font-medium text-ink">{formatMinutes(lockMinutes)}</b> to lock {fmt(o.amount)} USDT in escrow. All other bids are turned down.
          </>
        )}
        confirmLabel="Accept bid" loading={pending} onConfirm={accept}
      />
    </Card>
  )
}

/** "54 min ago", ticking by itself so the ladder is not re-rendered every second. */
function Ago({ iso }: { iso: string }) {
  const now = useNow()
  return <time dateTime={iso}>{timeAgo(iso, now)}</time>
}
