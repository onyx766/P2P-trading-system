import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: ReactNode
  /** One line under the title. */
  description?: ReactNode
  /** Buttons on the right. */
  actions?: ReactNode
  /** A "back" link above the title. */
  back?: { to: string; label: string }
  className?: string
}

export function PageHeader({ title, description, actions, back, className }: PageHeaderProps) {
  return (
    <header className={cn('mb-6', className)}>
      {back && (
        <Link
          to={back.to}
          className="-ml-1 mb-3 inline-flex items-center gap-1.5 rounded-sm px-1 text-[13px] text-ink-3 transition-colors duration-[120ms] hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="page-title text-[1.5rem] text-ink sm:text-[1.75rem]">{title}</h1>
          {description && <p className="mt-1.5 max-w-2xl text-sm leading-normal text-ink-2">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  )
}

/** Sets the browser tab title. React 19 hoists <title> into <head>. */
export function Title({ children }: { children: string }) {
  return <title>{`${children} · P2P Swap`}</title>
}
