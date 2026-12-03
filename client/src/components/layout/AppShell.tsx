import {
  ChevronDown, CirclePlus, ClipboardList, LayoutDashboard, LogOut, ShieldCheck, SlidersHorizontal,
  UserRound, Users, type LucideIcon,
} from 'lucide-react'
import { Suspense } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useDemoMode, useLogout, useUser } from '@/hooks/use-session'
import { initials } from '@/lib/format'
import { LiveProvider, useLive } from '@/lib/live'
import { errorMessage } from '@/lib/query'
import type { Role } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Logo } from '../brand/Logo'
import { Badge } from '../ui/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { Skeleton } from '../ui/skeleton'
import { Tooltip } from '../ui/tooltip'

interface NavItem { to: string; label: string; icon: LucideIcon; active: (path: string) => boolean }

const ordersActive = (path: string) => path === '/dashboard' || (/^\/orders\/\d+/.test(path))
const NAV: Record<Role, NavItem[]> = {
  user: [
    { to: '/dashboard', label: 'My orders', icon: LayoutDashboard, active: ordersActive },
    { to: '/orders/new', label: 'New order', icon: CirclePlus, active: (p) => p === '/orders/new' },
  ],
  trader: [
    { to: '/dashboard', label: 'Trader desk', icon: LayoutDashboard, active: ordersActive },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, active: (p) => p === '/admin' },
    { to: '/admin/orders', label: 'Orders', icon: ClipboardList, active: (p) => p.startsWith('/admin/orders') || /^\/orders\/\d+/.test(p) },
    { to: '/admin/users', label: 'Users', icon: Users, active: (p) => p.startsWith('/admin/users') },
    { to: '/admin/settings', label: 'Settings', icon: SlidersHorizontal, active: (p) => p.startsWith('/admin/settings') },
  ],
}
const ROLE_LABEL: Record<Role, string> = { user: 'User', trader: 'Trader', admin: 'Admin' }

/** The frame around every signed-in page: the desk bar, navigation, live connection, footer. Plain graphite throughout. */
export default function AppShell() {
  const user = useUser()
  return (
    <LiveProvider key={user.id} role={user.role}>
      <div className="relative isolate flex min-h-dvh flex-col bg-background">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-ledger px-4 py-2 text-sm font-medium text-ledger-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5 pb-28 pt-6 sm:px-6 md:pb-16 md:pt-10">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="border-t border-rule max-md:hidden">
          <p className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-5 text-[13px] text-ink-3">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            Funds are held in platform escrow until delivery is confirmed. Always verify addresses before sending.
          </p>
        </footer>
        <MobileNav />
      </div>
    </LiveProvider>
  )
}

function Header() {
  const user = useUser()
  const demo = useDemoMode()
  const { pathname } = useLocation()
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-5 sm:gap-8 sm:px-6">
        <Logo to="/dashboard" markClass="size-6" />
        <nav aria-label="Main" className="hidden items-stretch gap-6 self-stretch md:flex">
          {NAV[user.role].map((item) => {
            const active = item.active(pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                // The current page is underlined in ink on the bar's own rule; ledger green is kept for "your move".
                className={cn(
                  '-mb-px inline-flex items-center border-b-2 text-sm font-medium transition-colors duration-[120ms] focus-visible:-outline-offset-2',
                  active ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink',
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          {demo && (
            <Tooltip label="The server runs with MOCK_CHAIN=true: transaction hashes are not checked on-chain." side="bottom">
              <Badge tone="caution" dashed tabIndex={0}>Demo</Badge>
            </Tooltip>
          )}
          <LiveDot />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

/** Shows whether live updates are flowing: a still ledger dot and LIVE, or RECONNECTING in caution. */
function LiveDot() {
  const live = useLive()
  return (
    <Tooltip label={live ? 'Live: this page updates by itself.' : 'Reconnecting… the page may be out of date until this turns green.'} side="bottom">
      <span tabIndex={0} role="status" className={cn('mono-caps inline-flex h-[22px] items-center gap-2 rounded-sm', live ? 'text-ink-2' : 'text-caution')}>
        <span className={cn('size-1.5 rounded-full', live ? 'bg-ledger' : 'bg-caution')} aria-hidden />
        <span className="max-sm:sr-only">{live ? 'Live' : 'Reconnecting'}</span>
      </span>
    </Tooltip>
  )
}

function UserMenu() {
  const user = useUser()
  const navigate = useNavigate()
  const logout = useLogout()
  const signOut = () => logout.mutate(undefined, {
    onSuccess: () => navigate('/', { replace: true }),
    onError: (e) => toast.error(errorMessage(e)),
  })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group relative flex h-9 items-center gap-2 rounded-md border border-rule py-1 pl-1 pr-2 transition-colors duration-[120ms] after:absolute after:inset-x-0 after:-inset-y-1 hover:bg-surface-2 data-[state=open]:bg-surface-2 sm:pr-2.5">
        <span className="num grid size-7 place-items-center rounded-sm bg-surface-3 text-[11px] font-medium text-ink">
          {initials(user.name)}
        </span>
        <span className="max-w-32 truncate text-sm font-medium max-sm:hidden">{user.name}</span>
        <ChevronDown className="size-4 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
        <span className="sr-only">Account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs font-normal text-ink-2">{user.email}</p>
          <Badge className="mt-2.5">{ROLE_LABEL[user.role]}</Badge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/profile"><UserRound /> Profile</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut} disabled={logout.isPending}><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Thumb-reach navigation on phones. */
function MobileNav() {
  const user = useUser()
  const { pathname } = useLocation()
  const items: NavItem[] = [...NAV[user.role], { to: '/profile', label: 'Profile', icon: UserRound, active: (p) => p === '/profile' }]
  return (
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-background md:hidden">
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active = item.active(pathname)
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors duration-[120ms] focus-visible:-outline-offset-2',
                  active ? 'text-ink' : 'text-ink-3',
                )}
              >
                {active && <span className="absolute inset-x-0 -top-px h-0.5 bg-ink" aria-hidden />}
                <item.icon className="size-[18px]" aria-hidden />
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** Placeholder while a page's code is being fetched. */
export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full" />
      <Skeleton className="mt-8 h-[5.5rem] rounded-lg" />
      <Skeleton className="mt-8 h-72 rounded-lg" />
    </div>
  )
}
