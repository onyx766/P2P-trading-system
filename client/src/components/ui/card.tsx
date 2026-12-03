import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** A ticket: the container for anything that is a product screen. Opaque surface, hairline, 6px radius, no shadow. */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('rounded-lg border border-rule bg-surface-1 text-card-foreground', className)} {...props} />
}

/** The ticket's header strip: title on the left, a tag or note on the right, ruled off from the body. */
export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-rule px-5 py-2.5', className)} {...props} />
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>) {
  return <h2 className={cn('text-base font-semibold', className)} {...props} />
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5', className)} {...props} />
}
