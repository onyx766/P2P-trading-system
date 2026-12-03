import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronRight, ClipboardList } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { RoutePair } from '@/components/brand/tokens'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { OrderStatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { figureClass as figure, rowLinkClass as rowLink, Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { api } from '@/lib/api'
import { fmt, formatDateTime, plural } from '@/lib/format'
import { keys } from '@/lib/query'
import { ORDER_STATUS, ORDER_STATUSES } from '@/lib/status'
import type { OrderStatus } from '@/lib/types'
import { cn } from '@/lib/utils'

const ALL = 'ALL'

export default function Orders() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('status') ?? ''
  const status = (ORDER_STATUSES as string[]).includes(raw) ? (raw as OrderStatus) : ''
  const { data, isPending, error, refetch, isPlaceholderData } = useQuery({
    queryKey: keys.adminOrders(status), queryFn: () => api.adminOrders(status), placeholderData: keepPreviousData,
  })
  const orders = data?.orders ?? []

  return (
    <div>
      <Title>All orders</Title>
      <PageHeader
        title="All orders"
        description={data ? `${plural(orders.length, 'order')}${status ? ` with status "${ORDER_STATUS[status].label}"` : ' in total'}` : 'Every order on the platform.'}
        actions={
          <Select value={status || ALL} onValueChange={(v) => setParams(v === ALL ? {} : { status: v }, { replace: true })}>
            <SelectTrigger className="w-48" aria-label="Filter by status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              {ORDER_STATUSES.map((s) => <SelectItem key={s} value={s}>{ORDER_STATUS[s].label}</SelectItem>)}
            </SelectContent>
          </Select>
        }
      />
      {error ? <LoadError error={error} onRetry={() => refetch()} />
        : isPending ? <Skeleton className="h-96 rounded-lg" />
        : orders.length === 0 ? (
          <Card><EmptyState icon={ClipboardList} title="No orders here">{status ? `There are no orders with status "${ORDER_STATUS[status].label}".` : 'No orders have been posted yet.'}</EmptyState></Card>
        ) : (
          <Card className={cn('overflow-hidden transition-opacity duration-200', isPlaceholderData && 'opacity-60')}>
            <Table>
              <THead>
                <Tr><Th>Order</Th><Th>User</Th><Th>Route</Th><Th className="text-right">Amount</Th><Th>Status</Th><Th>Created</Th><Th><span className="sr-only">Open</span></Th></Tr>
              </THead>
              <TBody>
                {orders.map((o) => (
                  <Tr key={o.id} className="group relative hover:bg-surface-2">
                    <Td><Link to={`/orders/${o.id}`} className={rowLink}>#{o.id}</Link></Td>
                    <Td className="max-w-56 truncate text-ink-2">{o.userEmail}</Td>
                    <Td><RoutePair from={o.fromChain} to={o.toChain} compact /></Td>
                    <Td className={cn(figure, 'text-ink')}>{fmt(o.amount)}</Td>
                    <Td>
                      <span className="flex items-center gap-3">
                        <OrderStatusBadge status={o.status} />
                        {o.status === 'COMPLETED' && !o.payoutTx && <Badge tone="caution">Payout due</Badge>}
                      </span>
                    </Td>
                    <Td className="num whitespace-nowrap text-[13px] text-ink-2">{formatDateTime(o.createdAt)}</Td>
                    <Td className="w-10 text-right"><ChevronRight className="ml-auto size-4 text-ink-3 transition-colors duration-[120ms] group-hover:text-ink" aria-hidden /></Td>
                  </Tr>
                ))}
              </TBody>
            </Table>
          </Card>
        )}
    </div>
  )
}
