import { useQuery } from '@tanstack/react-query'
import { Activity, ArrowLeftRight, BellRing, ChevronRight, CircleCheck, Coins, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { Countdown } from '@/components/Countdown'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { OrderStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { TabCount, Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useNow } from '@/hooks/use-now'
import { api } from '@/lib/api'
import { fmt, fmtCompact, plural, timeAgo } from '@/lib/format'
import { keys } from '@/lib/query'
import { hasDeadline, isActive } from '@/lib/status'
import type { OrderRow } from '@/lib/types'
import { cn } from '@/lib/utils'

/** What the owner should do next on an order, if anything. */
function nextStep(o: OrderRow): string | null {
  if (o.status === 'OPEN' && (o.bidCount ?? 0) > 0) return `Review ${plural(o.bidCount ?? 0, 'bid')}`
  if (o.status === 'ACCEPTED') return 'Lock funds'
  if (o.status === 'DELIVERED') return 'Confirm receipt'
  return null
}

type Filter = 'all' | 'active' | 'finished'

export default function UserDashboard() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: keys.myOrders, queryFn: api.myOrders })
  const [filter, setFilter] = useState<Filter>('all')
  const orders = data?.orders ?? []
  const active = orders.filter((o) => isActive(o.status))
  const finished = orders.filter((o) => !isActive(o.status))
  const completed = orders.filter((o) => o.status === 'COMPLETED')
  const todo = orders.filter(nextStep).length
  const shown = filter === 'active' ? active : filter === 'finished' ? finished : orders

  return (
    <div className="animate-page-in">
      <Title>Your orders</Title>
      <PageHeader
        title="Your orders"
        description="Post a swap, compare bids from traders, and settle through escrow."
        actions={<Button asChild><Link to="/orders/new"><Plus /> New order</Link></Button>}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Active orders" value={active.length} icon={Activity} loading={isPending} />
        <StatCard label="Need your action" value={todo} icon={BellRing} attention={todo > 0} loading={isPending} />
        <StatCard label="Completed swaps" value={completed.length} icon={CircleCheck} loading={isPending} />
        <StatCard label="Total swapped" value={fmtCompact(completed.reduce((sum, o) => sum + o.amount, 0))} unit="USDT" icon={Coins} loading={isPending} />
      </div>

      <div className="mt-8">
        {error ? <LoadError error={error} onRetry={() => refetch()} />
          : isPending ? <ListSkeleton />
          : orders.length === 0 ? (
            <Card>
              <EmptyState icon={ArrowLeftRight} title="You have no orders yet" action={<Button asChild><Link to="/orders/new"><Plus /> Post an order</Link></Button>}>
                Post one and traders will start bidding within minutes. Nothing is locked until you accept a bid.
              </EmptyState>
            </Card>
          ) : (
            <>
              <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="mb-4">
                <TabsList aria-label="Filter orders">
                  <TabsTrigger value="all">All <TabCount>{orders.length}</TabCount></TabsTrigger>
                  <TabsTrigger value="active">Active <TabCount attention={todo > 0}>{active.length}</TabCount></TabsTrigger>
                  <TabsTrigger value="finished">Finished <TabCount>{finished.length}</TabCount></TabsTrigger>
                </TabsList>
              </Tabs>
              {shown.length === 0
                ? <Card><p className="px-6 py-10 text-center text-sm text-muted-foreground">No {filter} orders.</p></Card>
                : <OrderList orders={shown} />}
            </>
          )}
      </div>
    </div>
  )
}

function OrderList({ orders }: { orders: OrderRow[] }) {
  const now = useNow()
  return (
    <>
      {/* Table from tablet up */}
      <Card className="hidden overflow-hidden md:block">
        <Table>
          <THead>
            <Tr>
              <Th>Order</Th><Th>Route</Th><Th className="text-right">Amount</Th><Th className="text-right">Bids</Th>
              <Th className="text-right">Best bid</Th><Th>Status</Th><Th>Next step</Th><Th><span className="sr-only">Open</span></Th>
            </Tr>
          </THead>
          <TBody>
            {orders.map((o) => {
              const step = nextStep(o)
              return (
                <Tr key={o.id} className="group relative hover:bg-white/[0.035]">
                  <Td>
                    <Link to={`/orders/${o.id}`} className="font-semibold outline-none after:absolute after:inset-0 focus-visible:underline">#{o.id}</Link>
                    <p className="text-xs text-muted-foreground">{timeAgo(o.createdAt, now)}</p>
                  </Td>
                  <Td><RoutePair from={o.fromChain} to={o.toChain} compact /></Td>
                  <Td className="text-right font-medium tabular-nums">{fmt(o.amount)}</Td>
                  <Td className="text-right tabular-nums">{o.bidCount ?? 0}</Td>
                  <Td className="text-right tabular-nums">{o.best ? fmt(o.best) : <span className="text-muted-foreground">–</span>}</Td>
                  <Td><OrderStatusBadge status={o.status} /></Td>
                  <Td><NextStep order={o} step={step} /></Td>
                  <Td className="w-10 text-right"><ChevronRight className="ml-auto size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden /></Td>
                </Tr>
              )
            })}
          </TBody>
        </Table>
      </Card>

      {/* Cards on phones */}
      <ul className="grid gap-3 md:hidden">
        {orders.map((o) => {
          const step = nextStep(o)
          return (
            <li key={o.id}>
              <Link to={`/orders/${o.id}`} className={cn('glass block rounded-xl p-4 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50', step && 'border-primary/45')}>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold">Order #{o.id}</span>
                  <OrderStatusBadge status={o.status} />
                </div>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <div>
                    <RoutePair from={o.fromChain} to={o.toChain} className="text-sm" />
                    <p className="mt-1.5 text-xl font-bold tabular-nums">{fmt(o.amount)} <span className="text-sm font-medium text-muted-foreground">USDT</span></p>
                  </div>
                  <div className="text-right text-xs text-muted-foreground">
                    <p>{plural(o.bidCount ?? 0, 'bid')}</p>
                    {o.best ? <p className="mt-0.5">best <span className="font-semibold tabular-nums text-foreground">{fmt(o.best)}</span></p> : null}
                  </div>
                </div>
                {(step || hasDeadline(o.status)) && (
                  <div className="mt-3 flex items-center justify-between border-t pt-3 text-sm"><NextStep order={o} step={step} /><ChevronRight className="size-4 text-muted-foreground" aria-hidden /></div>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function NextStep({ order: o, step }: { order: OrderRow; step: string | null }) {
  if (step) {
    return (
      <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-primary">
        <span className="size-1.5 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" aria-hidden />
        {step}
        {hasDeadline(o.status) && o.status !== 'OPEN' && <Countdown to={o.expiresAt} className="font-medium text-foreground/80" />}
      </span>
    )
  }
  if (hasDeadline(o.status)) {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground">
        {o.status === 'OPEN' ? 'Closes in' : 'Deadline'} <Countdown to={o.expiresAt} doneLabel="closing…" className="font-medium text-foreground/90" />
      </span>
    )
  }
  return <span className="text-muted-foreground">–</span>
}

function ListSkeleton() {
  return (
    <Card className="divide-y divide-border/60" aria-busy="true" aria-label="Loading orders">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-6 px-6 py-4">
          <Skeleton className="w-10" /><Skeleton className="w-40" /><Skeleton className="ml-auto w-20" /><Skeleton className="h-6 w-24 rounded-full" />
        </div>
      ))}
    </Card>
  )
}
