import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CircleCheck } from 'lucide-react'
import { Link } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { StatCard, StatStrip } from '@/components/StatCard'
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
    <div>
      <Title>Admin</Title>
      <PageHeader title="Overview" description="The state of the marketplace, and anything waiting on you." />
      {error ? <LoadError error={error} onRetry={() => refetch()} /> : (
        <>
          <StatStrip>
            <StatCard label="Disputes" value={s?.disputes ?? 0} attention={!!s?.disputes} to="/admin/orders?status=DISPUTED" loading={isPending} />
            <StatCard label="Payouts due" value={s?.payouts ?? 0} attention={!!s?.payouts} to="/admin/orders?status=COMPLETED" loading={isPending} />
            <StatCard label="Traders to approve" value={s?.pending ?? 0} attention={!!s?.pending} to="/admin/users" loading={isPending} />
            <StatCard label="Open orders" value={s?.open ?? 0} to="/admin/orders?status=OPEN" loading={isPending} />
            <StatCard label="Users" value={s?.users ?? 0} to="/admin/users" loading={isPending} />
            <StatCard label="Active traders" value={s?.traders ?? 0} to="/admin/users" loading={isPending} />
            <StatCard label="Volume completed" value={fmtCompact(s?.volume ?? 0)} unit="USDT" loading={isPending} />
            <StatCard label="Fees earned" value={fmtCompact(s?.fees ?? 0)} unit="USDT" loading={isPending} />
          </StatStrip>

          <Card className="mt-8 overflow-hidden">
            <CardHeader>
              <CardTitle>Needs your attention</CardTitle>
              {attention.length > 0 && <span className="text-[13px] text-ink-2">Disputes to resolve and payouts to send</span>}
            </CardHeader>
            {isPending ? <div className="grid gap-3 p-5"><Skeleton className="h-8" /><Skeleton className="h-8" /></div>
              : attention.length === 0 ? <EmptyState icon={CircleCheck} title="Nothing waiting">No disputes and no unpaid payouts.</EmptyState>
              : (
                <ul className="divide-y divide-rule">
                  {attention.map((o) => (
                    <li key={o.id}>
                      <Link to={`/orders/${o.id}`} className="group flex min-h-11 flex-wrap items-center gap-x-5 gap-y-2 px-5 py-2.5 transition-colors duration-[120ms] hover:bg-surface-2 focus-visible:-outline-offset-2">
                        <span className="num w-12 text-sm font-medium text-ink">#{o.id}</span>
                        <RoutePair from={o.fromChain} to={o.toChain} compact className="text-sm" />
                        {/* A fixed right-aligned cell, so the digits of different amounts line up from row to row. */}
                        <span className="num w-32 shrink-0 text-right text-[13.5px] text-ink">{fmt(o.amount)} <span className="mono-caps text-ink-3">USDT</span></span>
                        <OrderStatusBadge status={o.status} />
                        <span className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-ledger">
                          {o.status === 'DISPUTED' ? 'Resolve dispute' : 'Record payout'}
                          <ArrowRight className="size-4" aria-hidden />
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
