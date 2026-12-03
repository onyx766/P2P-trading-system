import { ArrowRight } from 'lucide-react'
import { CHAINS } from '@/lib/chains'
import type { Chain } from '@/lib/types'
import { cn } from '@/lib/utils'

/** A round chain badge: the Ethereum diamond or the Solana bars. */
export function ChainIcon({ chain, className }: { chain: Chain; className?: string }) {
  return (
    <span
      className={cn(
        'grid size-6 shrink-0 place-items-center rounded-full ring-1 ring-inset',
        chain === 'ethereum' ? 'bg-indigo-400/15 ring-indigo-300/25' : 'bg-[#0b1324] ring-white/10',
        className,
      )}
      aria-hidden
    >
      <svg className={chain === 'ethereum' ? 'h-[62%] w-[40%]' : 'h-[42%] w-[56%]'}><use href={chain === 'ethereum' ? '#eth' : '#sol'} /></svg>
    </span>
  )
}

export function UsdtIcon({ className }: { className?: string }) {
  return <svg className={cn('size-6 shrink-0', className)} aria-hidden><use href="#usdt" /></svg>
}

/** "Ethereum → Solana" with chain badges. `compact` hides the names on narrow screens. */
export function RoutePair({ from, to, compact, className }: { from: Chain; to: Chain; compact?: boolean; className?: string }) {
  const label = `${CHAINS[from].label} to ${CHAINS[to].label}`
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap', className)} aria-label={label} role="img">
      <ChainIcon chain={from} />
      <span className={cn(compact && 'max-lg:hidden')} aria-hidden>{CHAINS[from].label}</span>
      <ArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <ChainIcon chain={to} />
      <span className={cn(compact && 'max-lg:hidden')} aria-hidden>{CHAINS[to].label}</span>
    </span>
  )
}
