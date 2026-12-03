import { Tabs as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Tabs = Primitive.Root

/** Tabs sit on a hairline; the selected one is underlined in ink. On a narrow phone the row scrolls sideways; the
    end padding lets the last tab scroll fully clear of the edge. */
export function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      className={cn('flex max-w-full items-stretch gap-4 overflow-x-auto pr-5 shadow-[inset_0_-1px_0_0_var(--rule)] [scrollbar-width:none] sm:gap-6 sm:pr-0', className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        'inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 border-transparent text-sm font-medium text-ink-2 transition-colors duration-[120ms] hover:text-ink focus-visible:-outline-offset-2 data-[state=active]:border-ink data-[state=active]:text-ink',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content className={cn('outline-none', className)} {...props} />
}

/** A small count shown inside a tab. `attention` marks a list with something for you to do: the count is printed in
    ink instead of grey, or in caution with `tone="caution"` (accounts waiting for approval). Never in ledger green:
    a count is not a move, a lead or a live signal. */
export function TabCount({ children, attention, tone = 'ink' }: { children: number; attention?: boolean; tone?: 'ink' | 'caution' }) {
  return (
    <span className={cn('num rounded-sm bg-surface-2 px-1.5 text-[11px] font-medium leading-[18px]', !attention ? 'text-ink-3' : tone === 'caution' ? 'text-caution' : 'text-ink')}>
      {children}
    </span>
  )
}
