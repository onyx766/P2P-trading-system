import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError } from './api'
import type { Session } from './types'

/** Cache keys, in one place so invalidation never misses by a typo. */
export const keys = {
  session: ['session'] as const,
  myOrders: ['orders', 'mine'] as const,
  orderConfig: ['orders', 'config'] as const,
  order: (id: number) => ['orders', 'detail', id] as const,
  traderDesk: ['trader-desk'] as const,
  adminOverview: ['admin', 'overview'] as const,
  adminUsers: ['admin', 'users'] as const,
  adminOrders: (status: string) => ['admin', 'orders', status] as const,
  adminSettings: ['admin', 'settings'] as const,
}

// A 401 on anything but the session check means the session ended (expired, signed out elsewhere, suspended).
// Marking the cached session as signed-out makes the route guards send the visitor to the sign-in page.
function onError(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 401) return
  const session = queryClient.getQueryData<Session>(keys.session)
  if (!session?.user) return
  queryClient.setQueryData<Session>(keys.session, { ...session, user: null })
  toast.error('Your session has ended. Please sign in again.')
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError: (error, _v, _c, mutation) => { if (!mutation.meta?.auth) onError(error) } }),
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      // Do not hammer the server for answers that will not change (4xx); do retry flaky network errors.
      retry: (failures, error) => failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

/** Refetch every order list and the given order page after something changed. */
export function refreshOrders(id?: number) {
  void queryClient.invalidateQueries({ queryKey: keys.myOrders })
  void queryClient.invalidateQueries({ queryKey: keys.traderDesk })
  void queryClient.invalidateQueries({ queryKey: ['admin'] })
  if (id !== undefined) void queryClient.invalidateQueries({ queryKey: keys.order(id) })
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.'
