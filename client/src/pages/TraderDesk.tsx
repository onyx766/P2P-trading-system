import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CircleCheck, Coins, Gavel, Inbox, ListChecks, Send, Store } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { Countdown } from '@/components/Countdown'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { BidStatusBadge, OrderStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { TabCount, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { api } from '@/lib/api'
import { fmt, fmtCompact } from '@/lib/format'
import { keys } from '@/lib/query'
import type { MyBidRow, OrderRow } from '@/lib/types'
import { cn } from '@/lib/utils'

const dash = <span className="text-muted-foreground">–</span>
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
    <div className="animate-page-in">
      <Title>Trader desk</Title>
      <PageHeader title="Trader desk" description="Bid on open orders. New ones appear here the moment they are posted." />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Open orders" value={open.length} icon={Store} loading={isPending} />
        <StatCard label="Your active bids" value={activeBids} icon={Gavel} loading={isPending} />
        <StatCard label="Completed trades" value={data?.won.count ?? 0} icon={CircleCheck} loading={isPending} />
        <StatCard label="Volume filled" value={fmtCompact(data?.won.volume ?? 0)} unit="USDT" icon={Coins} loading={isPending} />
      </div>

      {deliveries.length > 0 && (
        <section className="mt-6 grid gap-3" aria-label="Deliveries due">
          {deliveries.map((b) => (
            <Link
              key={b.id} to={`/orders/${b.orderId}`}
              className="glass flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border-primary/50 px-4 py-3.5 shadow-[0_0_40px_-18px_var(--primary)] outline-none transition-colors hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:px-5"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Send className="size-4" aria-hidden /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Deliver {fmt(b.receiveAmount)} USDT for order #{b.orderId}</span>
                <span className="block text-[13px] text-muted-foreground">The user's funds are locked in escrow. Time left: <Countdown to={b.orderExpiresAt} className="font-semibold text-foreground" /></span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">Open order <ArrowRight className="size-4" aria-hidden /></span>
            </Link>
          ))}
        </section>
      )}

      <div className="mt-8">
        {error ? <LoadError error={error} onRetry={() => refetch()} />
          : isPending ? <Skeleton className="h-72 rounded-xl" />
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
              <Tr key={o.id} className={cn('group relative hover:bg-white/[0.035]', fresh.has(o.id) && 'animate-row-flash')}>
                <Td><Link to={`/orders/${o.id}`} className="font-semibold outline-none after:absolute after:inset-0 focus-visible:underline">#{o.id}</Link></Td>
                <Td><RoutePair from={o.fromChain} to={o.toChain} compact /></Td>
                <Td className="text-right font-medium tabular-nums">{fmt(o.amount)}</Td>
                <Td className="text-right tabular-nums text-muted-foreground">{fmt(o.minReceive)}</Td>
                <Td className="text-right tabular-nums">{o.best ? fmt(o.best) : dash}</Td>
                <Td className="text-right tabular-nums">
                  {o.myBid ? <span className={cn('font-semibold', o.best && o.myBid >= o.best ? 'text-primary' : 'text-amber-300')}>{fmt(o.myBid)}</span> : dash}
                </Td>
                <Td><Countdown to={o.expiresAt} doneLabel="closing…" className="font-medium" /></Td>
                <Td className="text-right"><span className={cn('inline-flex h-8 items-center rounded-lg px-3 text-sm font-semibold transition-colors', o.myBid ? 'border border-input group-hover:border-primary/50' : 'bg-primary text-primary-foreground')}>{o.myBid ? 'Update bid' : 'Bid'}</span></Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      </Card>

      <ul className="grid gap-3 md:hidden">
        {orders.map((o) => (
          <li key={o.id}>
            <Link to={`/orders/${o.id}`} className={cn('glass block rounded-xl p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', fresh.has(o.id) && 'animate-row-flash')}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">Order #{o.id}</span>
                <span className="text-xs text-muted-foreground">closes in <Countdown to={o.expiresAt} doneLabel="a moment" className="font-semibold text-foreground" /></span>
              </div>
              <RoutePair from={o.fromChain} to={o.toChain} className="mt-3 text-sm" />
              <p className="mt-1.5 text-xl font-bold tabular-nums">{fmt(o.amount)} <span className="text-sm font-medium text-muted-foreground">USDT</span></p>
              <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-3 text-xs">
                <div><dt className="text-muted-foreground">Min accepted</dt><dd className="mt-0.5 text-sm font-medium tabular-nums">{fmt(o.minReceive)}</dd></div>
                <div><dt className="text-muted-foreground">Best bid</dt><dd className="mt-0.5 text-sm font-medium tabular-nums">{o.best ? fmt(o.best) : '–'}</dd></div>
                <div><dt className="text-muted-foreground">Your bid</dt><dd className={cn('mt-0.5 text-sm font-semibold tabular-nums', o.myBid && (o.best && o.myBid >= o.best ? 'text-primary' : 'text-amber-300'))}>{o.myBid ? fmt(o.myBid) : '–'}</dd></div>
              </dl>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Your bid is <span className="font-semibold text-primary">teal</span> when it is the best one and <span className="font-semibold text-amber-300">amber</span> when someone has offered more.</p>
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
              <Tr key={b.id} className={cn('group relative hover:bg-white/[0.035]', mustDeliver(b) && 'bg-primary/[0.05]')}>
                <Td><Link to={`/orders/${b.orderId}`} className="font-semibold outline-none after:absolute after:inset-0 focus-visible:underline">#{b.orderId}</Link></Td>
                <Td><RoutePair from={b.fromChain} to={b.toChain} compact /></Td>
                <Td className="text-right tabular-nums text-muted-foreground">{fmt(b.amount)}</Td>
                <Td className="text-right font-medium tabular-nums">{fmt(b.receiveAmount)}</Td>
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
            <Link to={`/orders/${b.orderId}`} className={cn('glass block rounded-xl p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', mustDeliver(b) && 'border-primary/50')}>
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold">Order #{b.orderId}</span>
                <OrderStatusBadge status={b.orderStatus} />
              </div>
              <RoutePair from={b.fromChain} to={b.toChain} className="mt-3 text-sm" />
              <div className="mt-3 flex items-end justify-between gap-3 border-t pt-3">
                <div><p className="text-xs text-muted-foreground">My bid</p><p className="text-lg font-bold tabular-nums">{fmt(b.receiveAmount)} <span className="text-xs font-medium text-muted-foreground">of {fmt(b.amount)} USDT</span></p></div>
                <BidStatusBadge status={b.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
