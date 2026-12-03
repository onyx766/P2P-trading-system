import type { ComponentProps } from 'react'
import { TONE_CLASS, TONE_DOT, type Tone } from '@/lib/status'
import { cn } from '@/lib/utils'

interface BadgeProps extends ComponentProps<'span'> {
  tone?: Tone
  /** Show a small coloured dot before the label. */
  dot?: boolean
  /** Make the dot pulse, for states that are in progress. */
  pulse?: boolean
}

export function Badge({ tone = 'slate', dot, pulse, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn('inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-semibold', TONE_CLASS[tone], className)}
      {...props}
    >
      {dot && (
        <span className="relative flex size-1.5" aria-hidden>
          {pulse && <span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-70', TONE_DOT[tone])} />}
          <span className={cn('relative inline-flex size-1.5 rounded-full', TONE_DOT[tone])} />
        </span>
      )}
      {children}
    </span>
  )
}
