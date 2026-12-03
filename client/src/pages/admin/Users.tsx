import { useMutation, useQuery } from '@tanstack/react-query'
import { Ban, Check, RotateCcw, Search, UserX } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EmptyState, LoadError } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { AccountStatusBadge } from '@/components/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TBody, Td, Th, THead, Tr } from '@/components/ui/table'
import { TabCount, Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLast } from '@/hooks/use-last'
import { api } from '@/lib/api'
import { formatDate, initials } from '@/lib/format'
import { errorMessage, keys, queryClient } from '@/lib/query'
import type { AccountStatus, AdminUserRow } from '@/lib/types'
import { cn } from '@/lib/utils'

type Filter = 'all' | AccountStatus

export default function UsersPage() {
  const { data, isPending, error, refetch } = useQuery({ queryKey: keys.adminUsers, queryFn: api.adminUsers })
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')
  const [suspending, setSuspending] = useState<AdminUserRow | null>(null)
  const suspendingShown = useLast(suspending)

  const act = useMutation({
    mutationFn: ({ user, action }: { user: AdminUserRow; action: 'approve' | 'ban' | 'unban' }) => api.adminUserAction(user.id, action),
    onSuccess: (result) => toast.success(result.message),
    onError: (e) => toast.error(errorMessage(e)),
    onSettled: () => {
      setSuspending(null)
      void queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
  const busy = (u: AdminUserRow) => act.isPending && act.variables?.user.id === u.id

  const users = data?.users ?? []
  const count = (s: AccountStatus) => users.filter((u) => u.status === s).length
  const q = search.trim().toLowerCase()
  const shown = users.filter((u) => (filter === 'all' || u.status === filter) && (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)))

  // The same buttons in the table and in the phone cards.
  const actions = (u: AdminUserRow) => (
    <>
      {u.status === 'pending' && <Button size="sm" loading={busy(u)} onClick={() => act.mutate({ user: u, action: 'approve' })}><Check /> Approve</Button>}
      {u.status === 'banned'
        ? <Button size="sm" variant="outline" loading={busy(u)} onClick={() => act.mutate({ user: u, action: 'unban' })}><RotateCcw /> Restore</Button>
        : <Button size="sm" variant="ghost" className="hover:text-negative" disabled={busy(u)} onClick={() => setSuspending(u)}><Ban /> Suspend</Button>}
    </>
  )

  return (
    <div>
      <Title>Users</Title>
      <PageHeader title="Users and traders" description="Approve new traders and suspend accounts that break the rules." />
      {error ? <LoadError error={error} onRetry={() => refetch()} /> : isPending ? <Skeleton className="h-96 rounded-lg" /> : (
        <>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)} className="min-w-0 flex-1">
              <TabsList aria-label="Filter accounts">
                <TabsTrigger value="all">All <TabCount>{users.length}</TabCount></TabsTrigger>
                <TabsTrigger value="pending">Pending <TabCount attention={count('pending') > 0} tone="caution">{count('pending')}</TabCount></TabsTrigger>
                <TabsTrigger value="active">Active <TabCount>{count('active')}</TabCount></TabsTrigger>
                <TabsTrigger value="banned">Suspended <TabCount>{count('banned')}</TabCount></TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
              <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email" aria-label="Search accounts" className="pl-9 text-sm" />
            </div>
          </div>

          {shown.length === 0 ? (
            <Card><EmptyState icon={UserX} title="No accounts match">{users.length === 0 ? 'Nobody has signed up yet.' : 'Try a different filter or search.'}</EmptyState></Card>
          ) : (
            <>
            <Card className="hidden overflow-hidden md:block">
              <Table>
                <THead><Tr><Th>Account</Th><Th>Role</Th><Th>Status</Th><Th>Joined</Th><Th className="text-right">Actions</Th></Tr></THead>
                <TBody>
                  {shown.map((u) => (
                    <Tr key={u.id}>
                      {/* An account waiting for approval carries the caution rule on its left edge. */}
                      <Td className={cn('py-2.5', u.status === 'pending' && 'shadow-[inset_2px_0_0_0_var(--caution)]')}>
                        <div className="flex items-center gap-3">
                          <span className="num grid size-8 shrink-0 place-items-center rounded-md bg-surface-3 text-[11px] font-medium text-ink-2" aria-hidden>{initials(u.name)}</span>
                          <div className="min-w-0">
                            <p className="max-w-64 truncate font-medium text-ink">{u.name}</p>
                            <p className="max-w-64 truncate text-[13px] text-ink-2">{u.email}</p>
                          </div>
                        </div>
                      </Td>
                      <Td><Badge>{u.role === 'trader' ? 'Trader' : 'User'}</Badge></Td>
                      <Td><AccountStatusBadge status={u.status} /></Td>
                      <Td className="num whitespace-nowrap text-[13px] text-ink-2">{formatDate(u.createdAt)}</Td>
                      <Td>
                        <div className="flex justify-end gap-2">{actions(u)}</div>
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </Table>
            </Card>

            {/* Cards on phones, as on the dashboards: the table would hide the actions off to the right. */}
            <ul className="grid gap-3 md:hidden">
              {shown.map((u) => (
                <li key={u.id} className={cn('rounded-lg border border-rule bg-surface-1 p-4', u.status === 'pending' && 'border-l-2 border-l-caution')}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{u.name}</p>
                      <p className="truncate text-[13px] text-ink-2">{u.email}</p>
                    </div>
                    <span className="num shrink-0 pt-0.5 text-[13px] text-ink-3">{formatDate(u.createdAt)}</span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge>{u.role === 'trader' ? 'Trader' : 'User'}</Badge>
                    <AccountStatusBadge status={u.status} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-rule pt-3">
                    {actions(u)}
                  </div>
                </li>
              ))}
            </ul>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={suspending !== null} onOpenChange={(open) => { if (!open) setSuspending(null) }}
        title={`Suspend ${suspendingShown?.name ?? 'this account'}?`}
        description={<>They are signed out at once and cannot sign in again until you restore the account. Their open orders and bids stay as they are.</>}
        confirmLabel="Suspend account" variant="destructive" cancelLabel="Keep active"
        loading={act.isPending} onConfirm={() => { if (suspending) act.mutate({ user: suspending, action: 'ban' }) }}
      />
    </div>
  )
}
