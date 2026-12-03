import { Switch as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** An on/off toggle, squared like everything else on the desk: a ruled track and a block that slides.
    On is ink, not ledger green: green is kept for "your move". */
export function Switch({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      className={cn(
        'peer group inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-sm border border-rule-strong bg-surface-3 transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[state=checked]:border-ink data-[state=checked]:bg-ink disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <Primitive.Thumb className="pointer-events-none block size-4 translate-x-[3px] rounded-[1px] bg-ink-2 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[state=checked]:translate-x-[23px] data-[state=checked]:bg-background" />
    </Primitive.Root>
  )
}
