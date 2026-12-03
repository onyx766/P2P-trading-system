import type { ReactNode } from 'react'
import { RoutePair } from '@/components/brand/tokens'
import { CopyValue } from '@/components/CopyValue'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Tooltip } from '@/components/ui/tooltip'
import { useNow } from '@/hooks/use-now'
import { CHAINS, txUrl } from '@/lib/chains'
import { fmt, formatDateTime, formatFull, timeAgo } from '@/lib/format'
import { hasDeadline } from '@/lib/status'
import type { OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

/** One fact, as a ruled row: a mono label on the left and the value on the right. `wide` values (addresses, free
    text) get their own line under the label. `center` aligns a value that is not plain text (chain marks) on the
    label's middle instead of its baseline. */
function Row({ term, wide, center, children }: { term: string; wide?: boolean; center?: boolean; children: ReactNode }) {
  return (
    <div className={cn('border-b border-rule px-5 py-2.5 last:border-b-0', wide ? 'grid gap-1' : cn('flex justify-between gap-4', center ? 'items-center' : 'items-baseline'))}>
      <dt className="mono-caps shrink-0 text-ink-3">{term}</dt>
      <dd className={cn('min-w-0 text-sm text-ink', !wide && 'text-right')}>{children}</dd>
    </div>
  )
}

/** Every fact about the order: amounts, addresses, fee, transaction hashes. */
export function DetailsCard({ data }: { data: OrderDetail }) {
  const { order: o, win, payout, network, adminInfo } = data
  const tx = (hash: string, chain: typeof o.fromChain) => <CopyValue value={hash} what="transaction hash" short href={txUrl(chain, hash, network)} className="-my-1" />
  const sub = 'block text-[13px] text-ink-2'
  const time = 'num rounded-sm text-[13px]'
  return (
    <Card>
      <CardHeader><CardTitle>Details</CardTitle></CardHeader>
      <dl>
        <Row term="Route" center><RoutePair from={o.fromChain} to={o.toChain} /></Row>
        <Row term="Amount"><span className="num">{fmt(o.amount)} {o.token}</span></Row>
        <Row term="Minimum accepted"><span className="num">{fmt(o.minReceive)} {o.token}</span></Row>
        <Row term={`Deliver to (${CHAINS[o.toChain].label})`} wide><CopyValue value={o.destAddress} what="destination address" /></Row>
        {o.userName && <Row term="Posted by">{o.userName}{adminInfo && <span className={sub}>{adminInfo.userEmail}</span>}</Row>}
        {win && (
          <>
            <Row term="Winning bid">
              <span className="num">{fmt(win.receiveAmount)} {o.token}</span>
              <span className={sub}>by {win.traderName}</span>
              {adminInfo?.traderEmail && <span className={sub}>{adminInfo.traderEmail}</span>}
            </Row>
            <Row term="Platform fee"><span className="num">{fmt(o.fee)} {o.token}</span></Row>
            <Row term="Trader payout"><span className="num">{fmt(payout)} {o.token}</span></Row>
          </>
        )}
        {hasDeadline(o.status) && <Row term="Deadline"><Tooltip label={formatFull(o.expiresAt)}><time dateTime={o.expiresAt} tabIndex={0} className={time}>{formatDateTime(o.expiresAt)}</time></Tooltip></Row>}
        {o.lockTx && <Row term="Lock tx">{tx(o.lockTx, o.fromChain)}</Row>}
        {o.deliverTx && <Row term="Delivery tx">{tx(o.deliverTx, o.toChain)}</Row>}
        {o.payoutTx && <Row term="Payout tx">{tx(o.payoutTx, o.fromChain)}</Row>}
        {o.refundTx && <Row term="Refund tx">{tx(o.refundTx, o.fromChain)}</Row>}
        {o.disputeReason && <Row term="Dispute reason" wide><span className="break-words text-negative">{o.disputeReason}</span></Row>}
        <Row term="Created"><Tooltip label={formatFull(o.createdAt)}><time dateTime={o.createdAt} tabIndex={0} className={time}>{formatDateTime(o.createdAt)}</time></Tooltip></Row>
      </dl>
    </Card>
  )
}

/** The order's history, newest first: a ruled tape with the time in mono beside each line. */
export function TimelineCard({ data }: { data: OrderDetail }) {
  const now = useNow()
  return (
    <Card>
      <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
      <ol>
        {data.events.map((e, i) => (
          <li key={e.id} className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-baseline gap-x-3 border-b border-rule px-5 py-2.5 last:border-b-0">
            <Tooltip label={formatFull(e.createdAt)}>
              <time dateTime={e.createdAt} tabIndex={0} className="num justify-self-start rounded-sm text-xs text-ink-3">{timeAgo(e.createdAt, now)}</time>
            </Tooltip>
            <p className={cn('break-words text-sm leading-snug', i === 0 ? 'text-ink' : 'text-ink-2')}>{e.message}</p>
          </li>
        ))}
      </ol>
    </Card>
  )
}
