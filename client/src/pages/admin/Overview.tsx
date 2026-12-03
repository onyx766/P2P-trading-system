import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BadgeDollarSign, CircleCheck, Coins, HandCoins, Scale, Store, UserCheck, Users } from 'lucide-react'
import { Link } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { OrderStatusBadge } from '@/components/StatusBadge'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { fmt, fmtCompact } from '@/lib/format'
import { keys } from '@/lib/query'

export default function Overview() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: keys.adminOverview, queryFn: api.adminOverview })
  const s = data?.stats
  const attention = data?.attention ?? []

  return (
    <div className="animate-page-in">
      <Title>Admin</Title>
      <PageHeader title="Overview" description="The state of the marketplace, and anything waiting on you." />
      {error ? <LoadError error={error} onRetry={() => refetch()} /> : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Disputes" value={s?.disputes ?? 0} icon={Scale} attention={!!s?.disputes} to="/admin/orders?status=DISPUTED" loading={isPending} />
            <StatCard label="Payouts due" value={s?.payouts ?? 0} icon={HandCoins} attention={!!s?.payouts} to="/admin/orders?status=COMPLETED" loading={isPending} />
            <StatCard label="Traders to approve" value={s?.pending ?? 0} icon={UserCheck} attention={!!s?.pending} to="/admin/users" loading={isPending} />
            <StatCard label="Open orders" value={s?.open ?? 0} icon={Store} to="/admin/orders?status=OPEN" loading={isPending} />
            <StatCard label="Users" value={s?.users ?? 0} icon={Users} to="/admin/users" loading={isPending} />
            <StatCard label="Active traders" value={s?.traders ?? 0} icon={BadgeDollarSign} to="/admin/users" loading={isPending} />
            <StatCard label="Volume completed" value={fmtCompact(s?.volume ?? 0)} unit="USDT" icon={Coins} loading={isPending} />
            <StatCard label="Fees earned" value={fmtCompact(s?.fees ?? 0)} unit="USDT" icon={CircleCheck} loading={isPending} />
          </div>

          <Card className="mt-8 overflow-hidden">
            <CardHeader className="pb-4">
              <CardTitle>Needs your attention</CardTitle>
              {attention.length > 0 && <span className="text-[13px] text-muted-foreground">Disputes to resolve and payouts to send</span>}
            </CardHeader>
            {isPending ? <div className="grid gap-3 border-t p-6"><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
              : attention.length === 0 ? <EmptyState icon={CircleCheck} title="Nothing waiting" className="border-t">No disputes and no unpaid payouts.</EmptyState>
              : (
                <ul className="divide-y divide-border/60 border-t">
                  {attention.map((o) => (
                    <li key={o.id}>
                      <Link to={`/orders/${o.id}`} className="group flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3.5 outline-none transition-colors hover:bg-white/[0.035] focus-visible:bg-white/[0.05] sm:px-6">
                        <span className="w-12 font-semibold">#{o.id}</span>
                        <RoutePair from={o.fromChain} to={o.toChain} compact className="text-sm" />
                        <span className="font-medium tabular-nums">{fmt(o.amount)} <span className="text-xs text-muted-foreground">USDT</span></span>
                        <OrderStatusBadge status={o.status} />
                        <span className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                          {o.status === 'DISPUTED' ? 'Resolve dispute' : 'Record payout'}
                          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
          </Card>
        </>
      )}
    </div>
  )
}
