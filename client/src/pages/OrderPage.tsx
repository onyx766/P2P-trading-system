import { useQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { DemoNotice, EmptyState, LoadError } from '@/components/feedback'
import { ActionPanel } from '@/components/order/ActionPanel'
import { BidsCard } from '@/components/order/BidsCard'
import { DetailsCard, TimelineCard } from '@/components/order/OrderInfo'
import { ProgressSteps } from '@/components/order/ProgressSteps'
import { PageHeader, Title } from '@/components/PageHeader'
import { OrderStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/hooks/use-session'
import { api, ApiError } from '@/lib/api'
import { fmt } from '@/lib/format'
import { useWatchOrder } from '@/lib/live'
import { keys } from '@/lib/query'
import type { OrderStatus, Role } from '@/lib/types'

const BACK: Record<Role, { to: string; label: string }> = {
  user: { to: '/dashboard', label: 'My orders' },
  trader: { to: '/dashboard', label: 'Trader desk' },
  admin: { to: '/admin/orders', label: 'All orders' },
}
const DEADLINE_LABEL: Partial<Record<OrderStatus, string>> = { OPEN: 'Bidding closes in', ACCEPTED: 'Lock funds within', LOCKED: 'Delivery due in' }

export default function OrderPage() {
  const user = useUser()
  const id = Number(useParams().id)
  const valid = Number.isInteger(id) && id > 0
  useWatchOrder(valid ? id : NaN)
  const { data, error, isPending, refetch } = useQuery({ queryKey: keys.order(id), queryFn: () => api.order(id), enabled: valid })
  const back = BACK[user.role]

  if (!valid || (error instanceof ApiError && error.status === 404)) {
    return (
      <Card className="mx-auto mt-10 max-w-lg">
        <Title>Order not found</Title>
        <EmptyState icon={SearchX} title="Order not found" action={<Button asChild><Link to={back.to}>Back to {back.label.toLowerCase()}</Link></Button>}>
          This order does not exist, or it belongs to someone else.
        </EmptyState>
      </Card>
    )
  }
  if (error) return <LoadError error={error} onRetry={() => refetch()} className="mt-10" />
  if (isPending) return <OrderSkeleton />

  const o = data.order
  // For an order that stopped early, how many of the five steps it completed (the rail below shows the same).
  const stopped = o.status === 'DISPUTED' || o.status === 'REFUNDED' || o.status === 'CANCELLED' || o.status === 'EXPIRED'
  const stoppedAt = !stopped ? undefined : o.deliverTx ? 4 : o.lockTx ? 3 : data.win ? 2 : 1
  return (
    <div>
      <Title>{`Order #${o.id}`}</Title>
      <PageHeader
        back={back}
        title={<span className="flex flex-wrap items-center gap-x-4 gap-y-2"><span>Order <span className="num tracking-normal [font-stretch:100%]">#{o.id}</span></span> <OrderStatusBadge status={o.status} hint pips={stoppedAt} /></span>}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <RoutePair from={o.fromChain} to={o.toChain} className="text-ink" />
            <span className="text-ink-3" aria-hidden>·</span>
            <span className="num font-medium text-ink">{fmt(o.amount)} {o.token}</span>
          </span>
        }
      />

      <div className="mb-8"><ProgressSteps data={data} deadlineLabel={DEADLINE_LABEL[o.status]} /></div>
      {data.demo && <DemoNotice className="mb-6" />}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 gap-6">
          <ActionPanel data={data} />
          <BidsCard data={data} />
        </div>
        <div className="grid min-w-0 gap-6">
          <DetailsCard data={data} />
          <TimelineCard data={data} />
        </div>
      </div>
    </div>
  )
}

function OrderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading order">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-4 h-9 w-64" />
      <Skeleton className="mt-3 h-5 w-72 max-w-full" />
      <Skeleton className="mt-6 h-16 rounded-lg" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-6"><Skeleton className="h-56 rounded-lg" /><Skeleton className="h-48 rounded-lg" /></div>
        <div className="grid gap-6"><Skeleton className="h-80 rounded-lg" /><Skeleton className="h-40 rounded-lg" /></div>
      </div>
    </div>
  )
}
