import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { keys, queryClient } from '@/lib/query'
import type { Session, User } from '@/lib/types'

/** Who is signed in. Loaded once at start-up; everything else reads it from the cache. */
export function useSession() {
  return useQuery({ queryKey: keys.session, queryFn: api.session, staleTime: 5 * 60_000, refetchOnWindowFocus: true })
}

/** The signed-in user. Only call inside the signed-in part of the app, where one is guaranteed. */
export function useUser(): User {
  const { data } = useSession()
  if (!data?.user) throw new Error('useUser() was called on a page that is not behind sign-in')
  return data.user
}

export const useSite = () => useSession().data?.site
export const useDemoMode = () => useSession().data?.demo ?? false

/** Drop everything cached for the previous account, so one user never sees another's data. */
function resetCache(session: Session) {
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== keys.session[0] })
  queryClient.setQueryData(keys.session, session)
}

// True after the visitor pressed "Sign out", so the route guard sends them home instead of to the
// sign-in page with a "come back here" link (that is for sessions that ended on their own).
let signedOutOnPurpose = false
export const leftOnPurpose = () => signedOutOnPurpose

export function useLogin() {
  return useMutation({
    mutationFn: api.login,
    meta: { auth: true }, // a 401 here means "wrong password", not "session ended"
    onSuccess: (session) => {
      signedOutOnPurpose = false
      resetCache(session)
    },
  })
}

export function useLogout() {
  return useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      signedOutOnPurpose = true
      const current = queryClient.getQueryData<Session>(keys.session)
      if (current) resetCache({ ...current, user: null, demo: false })
    },
  })
}
