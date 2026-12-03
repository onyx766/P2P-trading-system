import { useQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { Countdown } from '@/components/Countdown'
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
import { hasDeadline } from '@/lib/status'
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
  return (
    <div className="animate-page-in">
      <Title>{`Order #${o.id}`}</Title>
      <PageHeader
        back={back}
        title={<span className="flex flex-wrap items-center gap-x-3 gap-y-2">Order #{o.id} <OrderStatusBadge status={o.status} hint className="h-7 px-3 text-[13px]" /></span>}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <RoutePair from={o.fromChain} to={o.toChain} className="font-medium text-foreground" />
            <span aria-hidden>·</span>
            <span className="font-semibold tabular-nums text-foreground">{fmt(o.amount)} {o.token}</span>
          </span>
        }
        actions={hasDeadline(o.status) && (
          <div className="glass flex items-center gap-3 rounded-xl px-4 py-2">
            <span className="text-xs text-muted-foreground">{DEADLINE_LABEL[o.status]}</span>
            <Countdown to={o.expiresAt} icon tip className="text-lg font-bold" />
          </div>
        )}
      />

      <Card className="mb-6 px-3 py-5 sm:px-8"><ProgressSteps data={data} /></Card>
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
      <Skeleton className="mt-6 h-24 rounded-xl" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid gap-6"><Skeleton className="h-56 rounded-xl" /><Skeleton className="h-48 rounded-xl" /></div>
        <div className="grid gap-6"><Skeleton className="h-80 rounded-xl" /><Skeleton className="h-40 rounded-xl" /></div>
      </div>
    </div>
  )
}
