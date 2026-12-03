import { Link } from 'react-router'
import { cn } from '@/lib/utils'

/** The P2P Swap mark: flat, ledger green on graphite. Pass a text colour (e.g. text-paper-ink) to print it on paper. */
export function LogoMark({ className }: { className?: string }) {
  return <svg className={cn('size-9 shrink-0 text-ledger', className)} aria-hidden><use href="#logo" /></svg>
}

/** Mark + wordmark, linking home. The wordmark can hide on small screens to save room. */
export function Logo({ to = '/', className, markClass, hideNameOnMobile }: { to?: string; className?: string; markClass?: string; hideNameOnMobile?: boolean }) {
  return (
    <Link
      to={to}
      className={cn('flex items-center gap-2 whitespace-nowrap rounded-sm text-[17px] font-semibold tracking-[-0.01em] text-ink', className)}
    >
      <LogoMark className={markClass} />
      <span className={cn(hideNameOnMobile && 'max-sm:sr-only')}>P2P Swap</span>
    </Link>
  )
}
