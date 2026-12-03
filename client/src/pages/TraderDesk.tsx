import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Inbox, ListChecks, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { Countdown } from '@/components/Countdown'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { StatCard, StatStrip } from '@/components/StatCard'
import { BidStatusBadge, OrderStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { figureClass as figure, rowLinkClass as rowLink, Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { TabCount, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/lib/api'
import { fmt, fmtCompact } from '@/lib/format'
import { keys } from '@/lib/query'
import type { MyBidRow, OrderRow } from '@/lib/types'
import { cn } from '@/lib/utils'

const dash = <span className="text-ink-3">–</span>
/** A trader's own bid: ledger green while it leads, caution once someone has offered more. */
const bidTone = (o: OrderRow) => (o.best && o.myBid && o.myBid >= o.best ? 'text-ledger' : 'text-caution')
/** A won order whose funds are locked: the trader has to deliver before the deadline. */
const mustDeliver = (b: MyBidRow) => b.status === 'ACCEPTED' && b.orderStatus === 'LOCKED'

export default function TraderDesk() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: keys.traderDesk, queryFn: api.traderDesk })
  const [tab, setTab] = useState('open')
  const open = data?.open ?? [], mine = data?.mine ?? []
  const deliveries = mine.filter(mustDeliver)
  const activeBids = mine.filter((b) => b.status === 'ACTIVE' && b.orderStatus === 'OPEN').length
  const fresh = useFreshIds(data?.open)

  return (
    <div>
      <Title>Trader desk</Title>
      <PageHeader title="Trader desk" description="Bid on open orders. New ones appear here the moment they are posted." />

      <StatStrip>
        <StatCard label="Open orders" value={open.length} loading={isPending} />
        <StatCard label="Your active bids" value={activeBids} loading={isPending} />
        <StatCard label="Completed trades" value={data?.won.count ?? 0} loading={isPending} />
        <StatCard label="Volume filled" value={fmtCompact(data?.won.volume ?? 0)} unit="USDT" loading={isPending} />
      </StatStrip>

      {deliveries.length > 0 && (
        <section className="mt-6 grid gap-3" aria-label="Deliveries due">
          {deliveries.map((b) => (
            <Link
              key={b.id} to={`/orders/${b.orderId}`}
              className="group flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-l-2 border-rule border-l-ledger bg-surface-1 px-4 py-3.5 transition-colors duration-[120ms] hover:bg-surface-2 sm:px-5"
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-start gap-2 font-medium text-ink"><Send className="mt-1 size-4 shrink-0 text-ink-3" aria-hidden /><span>Deliver <span className="num">{fmt(b.receiveAmount)} USDT</span> for order <span className="num">#{b.orderId}</span></span></span>
                <span className="mt-0.5 block text-[13px] text-ink-2">The user's funds are locked in escrow. Time left: <Countdown to={b.orderExpiresAt} className="font-medium text-ink" /></span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ledger">Open order <ArrowRight className="size-4" aria-hidden /></span>
            </Link>
          ))}
        </section>
      )}

      <div className="mt-8">
        {error ? <LoadError error={error} onRetry={() => refetch()} />
          : isPending ? <Skeleton className="h-72 rounded-lg" />
          : (
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList aria-label="Trader desk sections" className="mb-4">
                <TabsTrigger value="open">Open orders <TabCount attention={open.length > 0}>{open.length}</TabCount></TabsTrigger>
                <TabsTrigger value="mine">My bids <TabCount attention={deliveries.length > 0}>{mine.length}</TabCount></TabsTrigger>
              </TabsList>
              <TabsContent value="open">
                {open.length === 0
                  ? <Card><EmptyState icon={Inbox} title="No open orders right now">You will get an email when a new one arrives, and it shows up here by itself.</EmptyState></Card>
                  : <OpenOrders orders={open} fresh={fresh} />}
              </TabsContent>
              <TabsContent value="mine">
                {mine.length === 0
                  ? <Card><EmptyState icon={ListChecks} title="You have not bid yet" action={open.length > 0 && <Button variant="outline" onClick={() => setTab('open')}>See open orders</Button>}>Your bids and how they turned out will be listed here.</EmptyState></Card>
                  : <MyBids bids={mine} />}
              </TabsContent>
            </Tabs>
          )}
      </div>
    </div>
  )
}

/** Ids of orders that arrived after the page first loaded, so their rows can flash once. */
function useFreshIds(orders: OrderRow[] | undefined) {
  const seen = useRef<Set<number> | null>(null)
  const [fresh, setFresh] = useState<ReadonlySet<number>>(new Set())
  useEffect(() => {
    if (!orders) return
    const known = seen.current
    if (known === null) {
      seen.current = new Set(orders.map((o) => o.id)) // first load: nothing counts as new
      return
    }
    const added = orders.filter((o) => !known.has(o.id)).map((o) => o.id)
    if (added.length === 0) return
    added.forEach((id) => known.add(id))
    setFresh((prev) => new Set([...prev, ...added]))
  }, [orders])
  return fresh
}

function OpenOrders({ orders, fresh }: { orders: OrderRow[]; fresh: ReadonlySet<number> }) {
  return (
    <>
      <Card className="hidden overflow-hidden md:block">
        <Table>
          <THead>
            <Tr>
              <Th>Order</Th><Th>Route</Th><Th className="text-right">Amount</Th><Th className="text-right">Min accepted</Th>
              <Th className="text-right">Best bid</Th><Th className="text-right">Your bid</Th><Th>Closes in</Th><Th><span className="sr-only">Bid</span></Th>
            </Tr>
          </THead>
          <TBody>
            {orders.map((o) => (
              <Tr key={o.id} className={cn('group relative hover:bg-surface-2', fresh.has(o.id) && 'animate-row-flash')}>
                <Td><Link to={`/orders/${o.id}`} className={rowLink}>#{o.id}</Link></Td>
                <Td><RoutePair from={o.fromChain} to={o.toChain} compact /></Td>
                <Td className={cn(figure, 'text-ink')}>{fmt(o.amount)}</Td>
                <Td className={cn(figure, 'text-ink-2')}>{fmt(o.minReceive)}</Td>
                <Td className={cn(figure, 'text-ink-2')}>{o.best ? fmt(o.best) : dash}</Td>
                <Td className={figure}>
                  {o.myBid ? <span className={cn('font-medium', bidTone(o))}>{fmt(o.myBid)}</span> : dash}
                </Td>
                <Td><Countdown to={o.expiresAt} doneLabel="closing…" className="text-[13.5px] text-ink" /></Td>
                {/* Looks like a button, but the whole row is the link (see rowLinkClass). */}
                <Td className="text-right"><span className="inline-flex h-8 items-center whitespace-nowrap rounded-md border border-rule-strong px-3 text-[13px] font-medium text-ink transition-colors duration-[120ms] group-hover:bg-surface-3">{o.myBid ? 'Update bid' : 'Bid'}</span></Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>

      <ul className="grid gap-3 md:hidden">
        {orders.map((o) => (
          <li key={o.id}>
            <Link to={`/orders/${o.id}`} className={cn('block rounded-lg border border-rule bg-surface-1 p-4 active:bg-surface-2', fresh.has(o.id) && 'animate-row-flash')}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-ink">Order <span className="num">#{o.id}</span></span>
                <span className="text-xs text-ink-2">closes in <Countdown to={o.expiresAt} doneLabel="a moment" className="text-[13px] font-medium text-ink" /></span>
              </div>
              <RoutePair from={o.fromChain} to={o.toChain} className="mt-3 text-sm text-ink-2" />
              <p className="num mt-1.5 text-[19px] font-medium text-ink">{fmt(o.amount)} <span className="mono-caps text-ink-3">USDT</span></p>
              <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-rule pt-3">
                <div><dt className="mono-caps text-ink-3">Min accepted</dt><dd className="num mt-1 text-sm text-ink">{fmt(o.minReceive)}</dd></div>
                <div><dt className="mono-caps text-ink-3">Best bid</dt><dd className="num mt-1 text-sm text-ink">{o.best ? fmt(o.best) : '–'}</dd></div>
                <div><dt className="mono-caps text-ink-3">Your bid</dt><dd className={cn('num mt-1 text-sm font-medium', o.myBid ? bidTone(o) : 'text-ink-3')}>{o.myBid ? fmt(o.myBid) : '–'}</dd></div>
              </dl>
            </Link>
          </li>
        ))}
      </ul>
      {/* The colour words name the colours actually used: the lead colour is ledger green now, no longer teal. */}
      <p className="mt-3 text-xs text-ink-3">Your bid is <span className="font-medium text-ledger">green</span> when it is the best one and <span className="font-medium text-caution">amber</span> when someone has offered more.</p>
    </>
  )
}

function MyBids({ bids }: { bids: MyBidRow[] }) {
  return (
    <>
      <Card className="hidden overflow-hidden md:block">
        <Table>
          <THead>
            <Tr><Th>Order</Th><Th>Route</Th><Th className="text-right">Order amount</Th><Th className="text-right">My bid</Th><Th>Bid</Th><Th>Order</Th></Tr>
          </THead>
          <TBody>
            {bids.map((b) => (
              <Tr key={b.id} className={cn('group relative hover:bg-surface-2', mustDeliver(b) && 'bg-ledger-wash')}>
                <Td className={cn(mustDeliver(b) && 'shadow-[inset_2px_0_0_0_var(--ledger)]')}><Link to={`/orders/${b.orderId}`} className={rowLink}>#{b.orderId}</Link></Td>
                <Td><RoutePair from={b.fromChain} to={b.toChain} compact /></Td>
                <Td className={cn(figure, 'text-ink-2')}>{fmt(b.amount)}</Td>
                <Td className={cn(figure, 'text-ink')}>{fmt(b.receiveAmount)}</Td>
                <Td><BidStatusBadge status={b.status} /></Td>
                <Td><OrderStatusBadge status={b.orderStatus} /></Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>

      <ul className="grid gap-3 md:hidden">
        {bids.map((b) => (
          <li key={b.id}>
            <Link to={`/orders/${b.orderId}`} className={cn('block rounded-lg border border-rule bg-surface-1 p-4 active:bg-surface-2', mustDeliver(b) && 'border-l-2 border-l-ledger')}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium text-ink">Order <span className="num">#{b.orderId}</span></span>
                <OrderStatusBadge status={b.orderStatus} />
              </div>
              <RoutePair from={b.fromChain} to={b.toChain} className="mt-3 text-sm text-ink-2" />
              <div className="mt-3 flex items-end justify-between gap-3 border-t border-rule pt-3">
                <div><p className="mono-caps text-ink-3">My bid</p><p className="num mt-1 text-[17px] font-medium text-ink">{fmt(b.receiveAmount)} <span className="text-xs font-normal text-ink-3">of {fmt(b.amount)} USDT</span></p></div>
                <BidStatusBadge status={b.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
