import { Compass, RotateCw } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { LogoMark } from '@/components/brand/Logo'
import { Title } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'

/** A full-page message on plain graphite: the mark, the code in mono, what happened, and the ways out. */
function Shell({ code, title, text, retry }: { code: string; title: string; text: string; retry?: boolean }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-6 py-16">
      <Title>{title}</Title>
      <div className="w-full max-w-md">
        <LogoMark className="size-8" />
        <p className="num mt-10 text-[3.5rem] font-medium leading-none tracking-[-0.04em] text-ink">{code}</p>
        <h1 className="page-title mt-5 border-t border-rule pt-5 text-[1.75rem] text-ink">{title}</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild><Link to="/"><Compass /> Back to start</Link></Button>
          {retry && <Button variant="outline" onClick={() => window.location.reload()}><RotateCw /> Reload</Button>}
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
