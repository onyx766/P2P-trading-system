import { useId } from 'react'
import { CHAINS, otherChain } from '@/lib/chains'
import type { Chain } from '@/lib/types'
import { cn } from '@/lib/utils'

// Flat marks for 10 to 20px use beside text. Chain colours live only inside these marks and the 3D coins.
// Marks are decorative by default (the chain's name is printed next to them); pass `title` when one stands alone.

export interface MarkProps {
  /** Width and height in pixels. Default 16. */
  size?: number
  /** Accessible name, for a mark that is not followed by the name in text. */
  title?: string
  className?: string
}

export interface ChainMarkProps extends MarkProps {
  /** Which chain: the Ethereum diamond or the Solana bars. */
  chain: Chain
}

/** The flat mark of a chain: the Ethereum diamond in one flat colour, or the Solana bars in the mark's own gradient. */
export function ChainMark({ chain, size = 16, title, className }: ChainMarkProps) {
  const gradient = useId()
  const a11y = title ? { role: 'img' as const, 'aria-label': title } : { 'aria-hidden': true as const }
  if (chain === 'ethereum') {
    return (
      <svg width={size} height={size} viewBox="-80.5 0 417 417" className={cn('shrink-0', className)} fill="var(--coin-eth)" {...a11y}>
        <path opacity=".62" d="M127.96 0 0 212.32l127.96 75.64z" />
        <path d="m127.96 0 127.96 212.32-127.96 75.64z" />
        <path opacity=".62" d="M127.96 416.9V312.19L0 236.59z" />
        <path d="M127.96 312.19V416.9L256 236.59z" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 -43 398 398" className={cn('shrink-0', className)} {...a11y}>
      <defs>
        {/* The Solana mark's own gradient: the only gradient anywhere in the system. */}
        <linearGradient id={gradient} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="var(--coin-sol-a)" />
          <stop offset="1" stopColor="var(--coin-sol-b)" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gradient})`}>
        <path d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z" />
        <path d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z" />
        <path d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z" />
      </g>
    </svg>
  )
}

/** The flat USDT mark: the Tether "T" in steel on a Tether-green disc (a coin, so the one permitted circle). */
export function UsdtMark({ size = 16, title, className }: MarkProps) {
  const a11y = title ? { role: 'img' as const, 'aria-label': title } : { 'aria-hidden': true as const }
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={cn('shrink-0', className)} {...a11y}>
      <circle cx="50" cy="50" r="50" fill="var(--coin-usdt)" />
      <path
        fill="var(--coin-steel)"
        fillRule="evenodd"
        d="M24 24h52v12H56v8.3c11 .9 19 3.6 19 6.7s-8 5.8-19 6.7V78H44V57.7c-11-.9-19-3.6-19-6.7s8-5.8 19-6.7V36H24zm20 23.4c-7.5.6-12.6 2-12.6 3.6 0 2.1 8.3 3.8 18.6 3.8S68.6 53.1 68.6 51c0-1.6-5.1-3-12.6-3.6V53c-1.9.1-3.9.2-6 .2s-4.1-.1-6-.2z"
      />
    </svg>
  )
}

export interface RouteProps {
  /** The chain the user sends from. */
  from: Chain
  /** The chain the user receives on. Default: the other one. */
  to?: Chain
  /** Size of the two chain marks in pixels. Default 16. */
  size?: number
  /** Show the chain names next to the marks. Default true. */
  names?: boolean
  className?: string
}

/** "Ethereum → Solana" with the two flat chain marks. Inherits the font and colour of where it is used. */
export function Route({ from, to = otherChain(from), size = 16, names = true, className }: RouteProps) {
  return (
    <span className={cn('inline-flex items-center gap-x-2 whitespace-nowrap', className)}>
      <span className="inline-flex items-center gap-x-1.5">
        <ChainMark chain={from} size={size} title={names ? undefined : CHAINS[from].label} />
        {names && CHAINS[from].label}
      </span>
      <span aria-hidden className="text-ink-3">→</span>
      <span className="sr-only">to</span>
      <span className="inline-flex items-center gap-x-1.5">
        <ChainMark chain={to} size={size} title={names ? undefined : CHAINS[to].label} />
        {names && CHAINS[to].label}
      </span>
    </span>
  )
}
