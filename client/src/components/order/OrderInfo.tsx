import type { ReactNode } from 'react'
import { RoutePair } from '@/components/brand/tokens'
import { CopyValue } from '@/components/CopyValue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip } from '@/components/ui/tooltip'
import { useNow } from '@/hooks/use-now'
import { CHAINS, txUrl } from '@/lib/chains'
import { fmt, formatDateTime, formatFull, timeAgo } from '@/lib/format'
import { hasDeadline } from '@/lib/status'
import type { OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

/** One fact. Short values sit on the right of their label; `wide` ones (addresses, free text) get their own line. */
function Row({ term, wide, children }: { term: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cn('py-2.5', wide ? 'grid gap-1' : 'flex items-baseline justify-between gap-4')}>
      <dt className="shrink-0 text-[13px] text-muted-foreground">{term}</dt>
      <dd className={cn('min-w-0 text-sm font-medium', !wide && 'text-right')}>{children}</dd>
    </div>
  )
}

/** Every fact about the order: amounts, addresses, fee, transaction hashes. */
export function DetailsCard({ data }: { data: OrderDetail }) {
  const { order: o, win, payout, network, adminInfo } = data
  const tx = (hash: string, chain: typeof o.fromChain) => <CopyValue value={hash} what="transaction hash" short href={txUrl(chain, hash, network)} />
  const sub = 'block text-[13px] font-normal text-muted-foreground'
  return (
    <Card>
      <CardHeader><CardTitle>Details</CardTitle></CardHeader>
      <CardContent className="pt-2">
        <dl className="divide-y divide-border/50">
          <Row term="Route"><RoutePair from={o.fromChain} to={o.toChain} /></Row>
          <Row term="Amount"><span className="tabular-nums">{fmt(o.amount)} {o.token}</span></Row>
          <Row term="Minimum accepted"><span className="tabular-nums">{fmt(o.minReceive)} {o.token}</span></Row>
          <Row term={`Deliver to (${CHAINS[o.toChain].label})`} wide><CopyValue value={o.destAddress} what="destination address" /></Row>
          {o.userName && <Row term="Posted by">{o.userName}{adminInfo && <span className={sub}>{adminInfo.userEmail}</span>}</Row>}
          {win && (
            <>
              <Row term="Winning bid">
                <span className="tabular-nums">{fmt(win.receiveAmount)} {o.token}</span>
                <span className={sub}>by {win.traderName}</span>
                {adminInfo?.traderEmail && <span className={sub}>{adminInfo.traderEmail}</span>}
              </Row>
              <Row term="Platform fee"><span className="tabular-nums">{fmt(o.fee)} {o.token}</span></Row>
              <Row term="Trader payout"><span className="tabular-nums">{fmt(payout)} {o.token}</span></Row>
            </>
          )}
          {hasDeadline(o.status) && <Row term="Deadline"><Tooltip label={formatFull(o.expiresAt)}><time dateTime={o.expiresAt} tabIndex={0}>{formatDateTime(o.expiresAt)}</time></Tooltip></Row>}
          {o.lockTx && <Row term="Lock tx">{tx(o.lockTx, o.fromChain)}</Row>}
          {o.deliverTx && <Row term="Delivery tx">{tx(o.deliverTx, o.toChain)}</Row>}
          {o.payoutTx && <Row term="Payout tx">{tx(o.payoutTx, o.fromChain)}</Row>}
          {o.refundTx && <Row term="Refund tx">{tx(o.refundTx, o.fromChain)}</Row>}
          {o.disputeReason && <Row term="Dispute reason" wide><span className="break-words font-normal text-orange-200">{o.disputeReason}</span></Row>}
          <Row term="Created"><Tooltip label={formatFull(o.createdAt)}><time dateTime={o.createdAt} tabIndex={0}>{formatDateTime(o.createdAt)}</time></Tooltip></Row>
        </dl>
      </CardContent>
    </Card>
  )
}

/** The order's history, newest first. */
export function TimelineCard({ data }: { data: OrderDetail }) {
  const now = useNow()
  return (
    <Card>
      <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
      <CardContent>
        <ol className="relative grid gap-5">
          <span className="absolute bottom-2 left-[5px] top-2 w-px bg-border" aria-hidden />
          {data.events.map((e, i) => (
            <li key={e.id} className="relative pl-6">
              <span className={cn('absolute left-0 top-1.5 size-[11px] rounded-full border-2', i === 0 ? 'border-primary bg-primary shadow-[0_0_10px_var(--primary)]' : 'border-slate-500 bg-background')} aria-hidden />
              <p className={cn('break-words text-sm leading-snug', i === 0 ? 'font-medium text-foreground' : 'text-foreground/80')}>{e.message}</p>
              <Tooltip label={formatFull(e.createdAt)}>
                <time dateTime={e.createdAt} tabIndex={0} className="mt-0.5 inline-block text-xs text-muted-foreground">{timeAgo(e.createdAt, now)}</time>
              </Tooltip>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
