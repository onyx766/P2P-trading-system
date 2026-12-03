import type { ComponentProps } from 'react'
import { TONE_CLASS, TONE_DOT, type Tone } from '@/lib/status'
import { cn } from '@/lib/utils'

interface BadgeProps extends ComponentProps<'span'> {
  tone?: Tone
  /** Show a small coloured dot before the label. */
  dot?: boolean
  /** Kept for callers that pass it. Dots are static now: nothing on the desk blinks. */
  pulse?: boolean
  /** A dashed border marks something that is not the real thing (demo mode), as EXAMPLE does on the landing page. */
  dashed?: boolean
}

/** A tag: mono capitals at 11px in a 2px-radius box with 2px by 6px padding (20px high), the same box as the
    landing page's Tag. A solid border is a real state. */
export function Badge({ tone = 'neutral', dot, pulse: _pulse, dashed, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn('mono-caps inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border px-1.5 py-0.5 leading-[14px]', dashed && 'border-dashed', TONE_CLASS[tone], className)}
      {...props}
    >
      {dot && <span className={cn('size-1.5 rounded-full', TONE_DOT[tone])} aria-hidden />}
      {children}
    </span>
  )
}
