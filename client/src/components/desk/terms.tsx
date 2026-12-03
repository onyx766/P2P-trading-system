import type { CSSProperties, ReactNode } from 'react'
import { useSite } from '@/hooks/use-session'
import { fmt } from '@/lib/format'
import { cn } from '@/lib/utils'
import { MonoLabel } from './labels'
import { RailNote } from './layout'
import { plain } from './numbers'
import { Wipe } from './reveal'
import { typo } from './typo'

/** The platform's terms as numbers: what every figure on the page is derived from. */
export interface Terms {
  /** Platform fee, in percent of the order amount (0.5 = 0.5%). */
  feePercent: number
  /** Minutes the user has to lock funds after accepting a bid. */
  lockMinutes: number
  /** Minutes the trader has to deliver once funds are locked. */
  deliveryMinutes: number
  /** Smallest order, in USDT. */
  minOrder: number
  /** Largest order, in USDT. */
  maxOrder: number
  /** Minutes a new order stays open by default. */
  orderMinutes: number
}

/** Shown only until the first response from the server (the app waits for it before rendering pages). */
const DEFAULT_TERMS: Terms = { feePercent: 0.5, lockMinutes: 20, deliveryMinutes: 30, minOrder: 10, maxOrder: 100000, orderMinutes: 60 }

const positive = (value: unknown, fallback: number) => (typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback)

/** The live site settings (fee, windows, order size, default lifetime), with default values while loading. */
export function useTerms(): Terms {
  const site = useSite()
  return {
    feePercent: positive(site?.feePercent, DEFAULT_TERMS.feePercent),
    lockMinutes: positive(site?.lockMinutes, DEFAULT_TERMS.lockMinutes),
    deliveryMinutes: positive(site?.deliveryMinutes, DEFAULT_TERMS.deliveryMinutes),
    minOrder: positive(site?.minOrder, DEFAULT_TERMS.minOrder),
    maxOrder: positive(site?.maxOrder, DEFAULT_TERMS.maxOrder),
    orderMinutes: positive(site?.orderMinutes, DEFAULT_TERMS.orderMinutes),
  }
}

/** One cell of the terms strip. */
export interface TermCell {
  /** Mono caps label, for example "LOCK WINDOW". */
  label: string
  /** A shorter label for the one-line variant (the footer prints ORDERS where the hero prints ORDER SIZE). */
  short?: string
  /** The value, for example "20" or "10–100,000". */
  value: string
  /** The unit printed small after the value, for example "MIN". */
  unit?: string
  /** One line under the value (cells only). */
  note?: ReactNode
}

/** The four cells of the hero's terms strip, with the hero's wording and the live values. */
export function termCells(terms: Terms): TermCell[] {
  return [
    { label: 'Fee', value: `${plain(terms.feePercent)}%`, note: 'of the order amount, taken from the trader’s payout' },
    { label: 'Lock window', value: plain(terms.lockMinutes), unit: 'min', note: 'to send your USDT to escrow after you accept a bid' },
    { label: 'Delivery window', value: plain(terms.deliveryMinutes), unit: 'min', note: 'for the trader to deliver once your funds are locked' },
    { label: 'Order size', short: 'Orders', value: `${fmt(terms.minOrder)}–${fmt(terms.maxOrder)}`, unit: 'USDT', note: 'per order, open for 5 minutes to 24 hours' },
  ]
}

export interface TermsStripProps {
  /** cells (default): ruled cells with label, value and note (hero). line: one mono caps line (footer). */
  variant?: 'cells' | 'line'
  /** The cells to print. Default: the four live terms (fee, lock window, delivery window, order size). */
  items?: TermCell[]
  /** A label printed in the margin rail beside the strip from 1280px, and above it below that ("CURRENT TERMS"). Needs the strip to be a direct child of a Section. */
  railLabel?: ReactNode
  /** Reveal the values left to right, as if printed: 320ms each, 90ms apart, starting 300ms after the strip is in view. */
  wipe?: boolean
  className?: string
}

/**
 * The platform's current terms, read from the live settings.
 * cells: four equal ruled cells (a 2 by 2 ruled grid on phones). line: FEE 0.5% · LOCK WINDOW 20 MIN · …
 */
export function TermsStrip({ variant = 'cells', items, railLabel, wipe, className }: TermsStripProps) {
  const terms = useTerms()
  const cells = items ?? termCells(terms)

  if (variant === 'line') {
    // Separators hang in each item's left padding and the first one of every line is clipped away,
    // so a wrapped line never starts with a dot.
    return (
      <p className={cn(typo.label, 'overflow-hidden', className)}>
        <span className="-ml-[25px] flex flex-wrap gap-y-1.5">
          {cells.map((cell) => (
            <span key={cell.label} className="relative whitespace-nowrap pl-[25px] before:absolute before:left-[9px] before:content-['·']">
              {cell.short ?? cell.label} <span className="tabular-nums text-ink-2">{cell.value}{cell.unit ? ` ${cell.unit}` : ''}</span>
            </span>
          ))}
        </span>
      </p>
    )
  }

  const grid = (
    <dl
      className={cn(
        'grid grid-cols-2 md:grid-cols-[repeat(var(--n),minmax(0,1fr))]',
        railLabel == null && 'border-y border-rule',
        railLabel == null && className,
      )}
      style={{ '--n': cells.length } as CSSProperties}
    >
      {cells.map((cell, i) => (
        <div
          key={cell.label}
          className={cn(
            'min-w-0 border-rule py-4 md:px-6 md:py-5 md:first:pl-0 md:last:pr-0',
            // Phones: a 2 by 2 ruled grid. From tablet: one row with a rule between cells.
            i % 2 === 0 ? 'max-md:pr-4' : 'max-md:border-l max-md:pl-4',
            i >= 2 && 'max-md:border-t',
            i > 0 && 'md:border-l',
          )}
        >
          <MonoLabel as="dt" className="block">{cell.label}</MonoLabel>
          <dd className="mt-2.5">
            <span className="block font-mono text-[22px] font-medium leading-[1.15] tracking-[-0.02em] tabular-nums text-ink lg:text-2xl xl:text-[28px]">
              {wipe ? (
                <Wipe delay={300 + i * 90} amount={0}>
                  <TermValue cell={cell} />
                </Wipe>
              ) : (
                <TermValue cell={cell} />
              )}
            </span>
            {cell.note && <span className="mt-2 block font-sans text-sm leading-[1.45] text-ink-2">{cell.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )

  if (railLabel == null) return grid
  return <RailNote label={railLabel} ruled className={className}>{grid}</RailNote>
}

function TermValue({ cell }: { cell: TermCell }) {
  // A wrapping flex row: on a narrow cell the unit drops under the value instead of pushing the cell wider.
  return (
    <span className="inline-flex max-w-full flex-wrap items-baseline gap-x-2">
      <span className="whitespace-nowrap">{cell.value}</span>
      {cell.unit && <span className="text-sm font-normal uppercase tracking-[0.04em] text-ink-3">{cell.unit}</span>}
    </span>
  )
}
