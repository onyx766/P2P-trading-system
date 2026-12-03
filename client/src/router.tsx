import { RefreshCw } from 'lucide-react'
import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, ScrollRestoration } from 'react-router'
import { LogoMark } from './components/brand/Logo'
import { PublicOnly, RequireAuth, RequireRole } from './components/layout/guards'
import { Button } from './components/ui/button'
import { useSession } from './hooks/use-session'
import { errorMessage } from './lib/query'
import Landing from './pages/Landing'
import NotFound, { RouteError } from './pages/NotFound'

// Only the landing page ships in the first download. Sign-in, sign-up and the signed-in app are fetched when
// they are needed (the landing page warms up the first two in the background, see pages/Landing.tsx).
// Development only: /__preview?c=landing/Hero shows one component on its own (see dev/Preview.tsx).
const Preview = import.meta.env.DEV ? lazy(() => import('./dev/Preview')) : null
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const AppShell = lazy(() => import('./components/layout/AppShell'))
const UserDashboard = lazy(() => import('./pages/UserDashboard'))
const TraderDesk = lazy(() => import('./pages/TraderDesk'))
const OrderNew = lazy(() => import('./pages/OrderNew'))
const OrderPage = lazy(() => import('./pages/OrderPage'))
const Profile = lazy(() => import('./pages/Profile'))
const AdminOverview = lazy(() => import('./pages/admin/Overview'))
const AdminOrders = lazy(() => import('./pages/admin/Orders'))
const AdminUsers = lazy(() => import('./pages/admin/Users'))
const AdminSettings = lazy(() => import('./pages/admin/Settings'))

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-background" role="status" aria-label="Loading P2P Swap">
      <LogoMark className="size-10 animate-pulse" />
    </div>
  )
}

/** Wraps every route: waits for "who is signed in?" before showing anything, so pages never flash the wrong state. */
function Root() {
  const session = useSession()
  if (session.isPending) return <Splash />
  if (session.isError) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background px-6">
        <div className="w-full max-w-sm rounded-lg border border-l-2 border-rule border-l-negative bg-surface-1 p-6">
          <LogoMark className="size-8" />
          <h1 className="mt-5 text-lg font-semibold text-ink">P2P Swap is not responding</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">{errorMessage(session.error)}</p>
          <Button className="mt-5" onClick={() => session.refetch()} loading={session.isFetching}><RefreshCw /> Try again</Button>
        </div>
      </div>
    )
  }
  return (
    <Suspense fallback={<Splash />}>
      <ScrollRestoration />
      <Outlet />
    </Suspense>
  )
}

/** /dashboard means something different for each role. */
function Dashboard() {
  const role = useSession().data?.user?.role
  if (role === 'admin') return <Navigate to="/admin" replace />
  return role === 'trader' ? <TraderDesk /> : <UserDashboard />
}

const admin = (page: ReactNode) => <RequireRole role="admin">{page}</RequireRole>

export const router = createBrowserRouter([
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <PublicOnly><Landing /></PublicOnly> },
      { path: '/login', element: <PublicOnly><Login /></PublicOnly> },
      { path: '/register', element: <PublicOnly><Register /></PublicOnly> },
      {
        element: <RequireAuth><AppShell /></RequireAuth>,
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          { path: '/orders/new', element: <RequireRole role="user"><OrderNew /></RequireRole> },
          { path: '/orders/:id', element: <OrderPage /> },
          { path: '/profile', element: <Profile /> },
          { path: '/admin', element: admin(<AdminOverview />) },
          { path: '/admin/orders', element: admin(<AdminOrders />) },
          { path: '/admin/users', element: admin(<AdminUsers />) },
          { path: '/admin/settings', element: admin(<AdminSettings />) },
        ],
      },
      ...(Preview ? [{ path: '/__preview', element: <Preview /> }] : []),
      { path: '*', element: <NotFound /> },
    ],
  },
])
