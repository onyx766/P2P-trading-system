import {
  ChevronDown, CirclePlus, ClipboardList, FlaskConical, LayoutDashboard, LogOut, ShieldCheck, SlidersHorizontal,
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

/** The frame around every signed-in page: header, navigation, live connection, footer. */
export default function AppShell() {
  const user = useUser()
  return (
    <LiveProvider key={user.id} role={user.role}>
      <div className="relative isolate flex min-h-dvh flex-col">
        <div className="bg-app pointer-events-none fixed inset-0 -z-10" aria-hidden />
        <a
          href="#main"
          className="sr-only z-50 rounded-lg bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Header />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-14 md:pt-9">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
        <footer className="border-t border-border/50 max-md:hidden">
          <p className="mx-auto flex max-w-6xl items-center gap-2 px-6 py-5 text-[13px] text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-primary/80" aria-hidden />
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
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
        <Logo to="/dashboard" markClass="size-8" />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV[user.role].map((item) => {
            const active = item.active(pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  active ? 'bg-accent/80 text-foreground shadow-[inset_0_1px_0_0_oklch(1_0_0/0.06)]' : 'text-muted-foreground hover:bg-accent/40 hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {demo && (
            <Tooltip label="The server runs with MOCK_CHAIN=true: transaction hashes are not checked on-chain." side="bottom">
              <span tabIndex={0} className="inline-flex h-7 items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 text-xs font-semibold text-amber-300">
                <FlaskConical className="size-3.5" aria-hidden /> Demo
              </span>
            </Tooltip>
          )}
          <LiveDot />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

/** Shows whether live updates are flowing. */
function LiveDot() {
  const live = useLive()
  return (
    <Tooltip label={live ? 'Live: this page updates by itself.' : 'Reconnecting… the page may be out of date until this turns green.'} side="bottom">
      <span tabIndex={0} role="status" className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium text-muted-foreground">
        <span className="relative flex size-2" aria-hidden>
          {live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
          <span className={cn('relative inline-flex size-2 rounded-full', live ? 'bg-emerald-400' : 'bg-slate-500')} />
        </span>
        <span className="max-sm:sr-only">{live ? 'Live' : 'Offline'}</span>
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
      <DropdownMenuTrigger className="group flex items-center gap-2 rounded-full border bg-background/40 py-1 pl-1 pr-2 outline-none transition-colors hover:border-primary/45 focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:border-primary/45 sm:pr-3">
        <span className="grid size-8 place-items-center rounded-full bg-linear-to-br from-primary/90 to-cyan-600 text-xs font-bold text-primary-foreground">
          {initials(user.name)}
        </span>
        <span className="max-w-32 truncate text-sm font-medium max-sm:hidden">{user.name}</span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden />
        <span className="sr-only">Account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs font-normal text-muted-foreground">{user.email}</p>
          <span className="mt-2 inline-flex h-5 items-center rounded-full bg-primary/15 px-2 text-[11px] font-semibold uppercase tracking-wide text-primary">{ROLE_LABEL[user.role]}</span>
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
    <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/85 backdrop-blur-xl md:hidden">
      <ul className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active = item.active(pathname)
          return (
            <li key={item.to} className="flex-1">
              <Link
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-[60px] flex-col items-center justify-center gap-1 text-[11px] font-medium outline-none transition-colors focus-visible:bg-accent/50',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-primary shadow-[0_0_10px_var(--primary)]" aria-hidden />}
                <item.icon className="size-5" aria-hidden />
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
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-xl" /><Skeleton className="h-24 rounded-xl" /><Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="mt-4 h-72 rounded-xl" />
    </div>
  )
}
