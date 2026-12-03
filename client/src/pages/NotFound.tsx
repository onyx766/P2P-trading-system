import { Compass, RotateCw } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { LogoMark } from '@/components/brand/Logo'
import { Title } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

function Shell({ code, title, text, retry }: { code: string; title: string; text: string; retry?: boolean }) {
  return (
    <div className="bg-space relative isolate grid min-h-dvh place-items-center px-6 py-16">
      <Title>{title}</Title>
      <div className="glass w-full max-w-md rounded-2xl p-8 text-center sm:p-10">
        <LogoMark className="mx-auto size-11" />
        <p className="text-shimmer mt-5 text-6xl font-extrabold tracking-tight tabular-nums">{code}</p>
        <h1 className="mt-3 text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {retry && <Button variant="outline" onClick={() => window.location.reload()}><RotateCw /> Reload</Button>}
          <Button asChild><Link to="/"><Compass /> Back to start</Link></Button>
        </div>
      </div>
    </div>
  )
}

export default function NotFound() {
  return <Shell code="404" title="Page not found" text="That page does not exist, or it has moved. Check the address or head back to the start." />
}

/** Shown if a page crashes while rendering, instead of a blank screen. */
export function RouteError() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />
  console.error(error)
  return <Shell code="Oops" title="Something went wrong" text="This page hit an unexpected problem. Reloading usually fixes it." retry />
}
