import { Gavel, Trophy } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/feedback'
import { BidStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { useLast } from '@/hooks/use-last'
import { useNow } from '@/hooks/use-now'
import { useUser } from '@/hooks/use-session'
import { api } from '@/lib/api'
import { CHAINS } from '@/lib/chains'
import { fmt, fmtPercent, formatMinutes, initials, timeAgo } from '@/lib/format'
import { errorMessage, refreshOrders } from '@/lib/query'
import type { Bid, OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

/** Bids on the order: all of them for the owner and admins, only their own for a trader. */
export function BidsCard({ data }: { data: OrderDetail }) {
  const user = useUser()
  const now = useNow()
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
  const cost = (b: Bid) => Number((o.amount - b.receiveAmount).toFixed(6))
  const costPercent = (b: Bid) => (o.amount > 0 ? (cost(b) / o.amount) * 100 : 0)
  const isBest = (i: number) => i === 0 && o.status === 'OPEN' && bids.length > 1

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          {mine ? 'Your bid' : 'Bids'}
          {!mine && <span className="rounded-full bg-foreground/10 px-2 text-xs font-semibold tabular-nums leading-5 text-foreground/80">{bids.length}</span>}
        </CardTitle>
        {canAccept && bids.length > 1 && <p className="text-[13px] text-muted-foreground">Best offer first</p>}
      </CardHeader>

      {bids.length === 0 ? (
        <EmptyState icon={Gavel} title={mine ? 'You have not bid on this order' : 'No bids yet'} className="border-t py-10">
          {mine ? (o.status === 'OPEN' ? 'Use the form above to make your offer.' : undefined) : o.status === 'OPEN' ? 'Traders are emailed about every new order. Bids usually arrive within minutes.' : undefined}
        </EmptyState>
      ) : (
        <>
          <div className="hidden border-t sm:block">
            <Table>
              <THead>
                <Tr>
                  <Th>Trader</Th><Th className="text-right">Delivers</Th><Th className="text-right">{isOwner ? 'Cost to you' : 'Spread'}</Th>
                  <Th>Status</Th>{canAccept && <Th><span className="sr-only">Accept</span></Th>}
                </Tr>
              </THead>
              <TBody>
                {bids.map((b, i) => (
                  <Tr key={b.id} className={cn(isBest(i) && 'bg-primary/[0.05]')}>
                    <Td className="w-full max-w-0">
                      <div className="flex items-center gap-3">
                        <Avatar name={b.traderName} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-medium"><span className="truncate">{b.traderName}</span>{isBest(i) && <BestTag />}</p>
                          <p className="mt-0.5 truncate text-[13px] text-muted-foreground" title={b.note || undefined}>
                            {timeAgo(b.createdAt, now)}{b.note && <> · “{b.note}”</>}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td className="whitespace-nowrap text-right text-base font-semibold tabular-nums">{fmt(b.receiveAmount)}</Td>
                    <Td className="whitespace-nowrap text-right tabular-nums text-muted-foreground">{fmt(cost(b))} <span className="text-xs">({fmtPercent(costPercent(b))}%)</span></Td>
                    <Td><BidStatusBadge status={b.status} /></Td>
                    {canAccept && <Td className="text-right"><Button size="sm" variant={i === 0 ? 'default' : 'outline'} onClick={() => setAccepting(b)}>Accept</Button></Td>}
                  </Tr>
                ))}
              </TBody>
            </Table>
          </div>

          <ul className="divide-y divide-border/60 border-t sm:hidden">
            {bids.map((b, i) => (
              <li key={b.id} className={cn('grid gap-3 p-4', isBest(i) && 'bg-primary/[0.05]')}>
                <div className="flex items-center gap-3">
                  <Avatar name={b.traderName} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-medium"><span className="truncate">{b.traderName}</span>{isBest(i) && <BestTag />}</p>
                    <p className="text-xs text-muted-foreground">{timeAgo(b.createdAt, now)}</p>
                  </div>
                  <BidStatusBadge status={b.status} />
                </div>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Delivers</p>
                    <p className="text-xl font-bold tabular-nums">{fmt(b.receiveAmount)} <span className="text-sm font-medium text-muted-foreground">USDT</span></p>
                    <p className="text-xs text-muted-foreground">{isOwner ? 'costs you' : 'spread'} {fmt(cost(b))} ({fmtPercent(costPercent(b))}%)</p>
                  </div>
                  {canAccept && <Button size="sm" variant={i === 0 ? 'default' : 'outline'} onClick={() => setAccepting(b)}>Accept</Button>}
                </div>
                {b.note && <p className="break-words rounded-lg bg-background/40 px-3 py-2 text-[13px] text-muted-foreground">{b.note}</p>}
              </li>
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={accepting !== null} onOpenChange={(open) => { if (!open) setAccepting(null) }}
        title={`Accept ${shown?.traderName ?? 'this trader'}'s bid?`}
        description={shown && (
          <>
            {shown.traderName} will deliver <b className="text-foreground">{fmt(shown.receiveAmount)} USDT</b> to your {CHAINS[o.toChain].label} address.
            You then have <b className="text-foreground">{formatMinutes(lockMinutes)}</b> to lock {fmt(o.amount)} USDT in escrow. All other bids are turned down.
          </>
        )}
        confirmLabel="Accept bid" loading={pending} onConfirm={accept}
      />
    </Card>
  )
}

function Avatar({ name }: { name: string }) {
  return <span className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-br from-blue-500 to-indigo-600 text-xs font-bold text-white" aria-hidden>{initials(name)}</span>
}

function BestTag() {
  return <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-1.5 text-[11px] font-semibold text-amber-300"><Trophy className="size-3" aria-hidden /> Best</span>
}
