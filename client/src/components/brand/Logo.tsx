import { Link } from 'react-router'
import { cn } from '@/lib/utils'

/** The P2P Swap mark. */
export function LogoMark({ className }: { className?: string }) {
  return <svg className={cn('size-9', className)} aria-hidden><use href="#logo" /></svg>
}

/** Mark + wordmark, linking home. The wordmark can hide on small screens to save room. */
export function Logo({ to = '/', className, markClass, hideNameOnMobile }: { to?: string; className?: string; markClass?: string; hideNameOnMobile?: boolean }) {
  return (
    <Link
      to={to}
      className={cn('flex items-center gap-2.5 whitespace-nowrap rounded-lg text-lg font-bold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', className)}
    >
      <LogoMark className={markClass} />
      <span className={cn(hideNameOnMobile && 'max-sm:sr-only')}>P2P Swap</span>
    </Link>
  )
}
