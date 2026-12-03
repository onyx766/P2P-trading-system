import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** A grey placeholder block shown while content loads. */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div aria-hidden className={cn('skeleton h-4', className)} {...props} />
}
