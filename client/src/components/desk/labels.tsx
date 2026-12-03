import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Rule } from './reveal'
import { typo } from './typo'

type LabelTag = 'span' | 'p' | 'div' | 'dt' | 'th' | 'label' | 'figcaption' | 'h3' | 'h4'

export interface MonoLabelProps extends Omit<ComponentProps<'span'>, 'ref'> {
  /** The element to render. Default span. */
  as?: LabelTag
}

/** The label of a form: Plex Mono caps, 11.5px (11px on phones), +0.07em, in ink-3. Field labels, table heads, captions. */
export function MonoLabel({ as = 'span', className, ...props }: MonoLabelProps) {
  const Tag = as as 'span'
  return <Tag className={cn(typo.label, className)} {...props} />
}

export interface KickerProps {
  children: ReactNode
  /** Put a 48px hairline in front that draws left to right once (the hero eyebrow). */
  rule?: boolean
  className?: string
}

/** The mono caps line above a headline, for example "STEPS 01–03". */
export function Kicker({ children, rule, className }: KickerProps) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      {rule && <Rule draw strong delay={100} className="w-12" />}
      <p className={cn(typo.label, 'min-w-0')}>{children}</p>
    </div>
  )
}

export type TagVariant = 'solid' | 'dashed' | 'ledger' | 'caution' | 'negative'

const TAG_VARIANT: Record<TagVariant, string> = {
  solid: 'border-rule-strong text-ink-2',
  dashed: 'border-dashed border-rule-strong text-ink-2',
  // The border is a stroke at rest, so it takes the dim accent; the word is the accent itself. Same as the app's Badge.
  ledger: 'border-ledger-dim text-ledger',
  caution: 'border-caution text-caution',
  negative: 'border-negative text-negative',
}

export interface TagProps extends Omit<ComponentProps<'span'>, 'ref'> {
  /** solid = a real state (OPEN, LOCKED). dashed = illustrative data (EXAMPLE, DEMO). ledger = leading / live / your move. caution, negative = states. */
  variant?: TagVariant
  /** Give the tag the surface-2 fill, for tags that float over a figure. */
  filled?: boolean
  /** Stamp in once when the tag appears (scale 1.12 to 1 in 160ms). */
  stamp?: boolean
}

/** A mono 11px caps tag in a 2px-radius box. A solid border is a real state; a dashed border marks made-up data. */
export function Tag({ variant = 'solid', filled, stamp, className, ...props }: TagProps) {
  return (
    <span
      className={cn(
        'desk-tag inline-flex shrink-0 items-center whitespace-nowrap rounded-sm border px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase leading-[14px] tracking-[0.07em]',
        TAG_VARIANT[variant],
        filled && 'bg-surface-2',
        className,
      )}
      data-stamp={stamp || undefined}
      {...props}
    />
  )
}

/** The dashed EXAMPLE tag: the only way made-up orders, bids, times and hashes are ever marked. */
export function ExampleTag({ children = 'Example', ...props }: Omit<TagProps, 'variant'>) {
  return <Tag variant="dashed" {...props}>{children}</Tag>
}
