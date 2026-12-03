import { ArrowRight } from 'lucide-react'
import { CHAINS } from '@/lib/chains'
import type { Chain } from '@/lib/types'
import { cn } from '@/lib/utils'

/** The flat mark of a chain: the Ethereum diamond or the Solana bars. No badge around it. */
export function ChainIcon({ chain, className }: { chain: Chain; className?: string }) {
  return (
    <span className={cn('inline-grid size-4 shrink-0 place-items-center', className)} aria-hidden>
      <svg className="size-full"><use href={chain === 'ethereum' ? '#eth' : '#sol'} /></svg>
    </span>
  )
}

export function UsdtIcon({ className }: { className?: string }) {
  return <svg className={cn('size-4 shrink-0', className)} aria-hidden><use href="#usdt" /></svg>
}

/** "Ethereum → Solana" with chain marks. `compact` hides the names on narrow screens. */
export function RoutePair({ from, to, compact, className }: { from: Chain; to: Chain; compact?: boolean; className?: string }) {
  const label = `${CHAINS[from].label} to ${CHAINS[to].label}`
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap', className)} aria-label={label} role="img">
      <ChainIcon chain={from} />
      <span className={cn(compact && 'max-lg:hidden')} aria-hidden>{CHAINS[from].label}</span>
      <ArrowRight className="size-3.5 shrink-0 text-ink-3" aria-hidden />
      <ChainIcon chain={to} />
      <span className={cn(compact && 'max-lg:hidden')} aria-hidden>{CHAINS[to].label}</span>
    </span>
  )
}
