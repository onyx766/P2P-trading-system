import { Tabs as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Tabs = Primitive.Root

export function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      className={cn('inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border bg-background/40 p-1 [scrollbar-width:none]', className)}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        'inline-flex h-8 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=active]:bg-accent data-[state=active]:text-foreground data-[state=active]:shadow-[inset_0_1px_0_0_oklch(1_0_0/0.06)]',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content className={cn('outline-none', className)} {...props} />
}

/** A small count shown inside a tab. */
export function TabCount({ children, attention }: { children: number; attention?: boolean }) {
  return (
    <span className={cn('rounded-full px-1.5 text-[11px] font-semibold tabular-nums leading-[18px]', attention ? 'bg-primary/20 text-primary' : 'bg-foreground/10 text-foreground/75')}>
      {children}
    </span>
  )
}
