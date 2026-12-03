import { Plus } from 'lucide-react'
import { Accordion as Primitive } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export const Accordion = Primitive.Root

/** One question: a ruled row. */
export function AccordionItem({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item className={cn('border-b border-rule last:border-b-0', className)} {...props} />
}

export function AccordionTrigger({ className, children, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Header className="flex">
      <Primitive.Trigger
        className={cn(
          'group flex min-h-11 flex-1 cursor-pointer items-center justify-between gap-4 rounded-sm py-3.5 text-left font-medium text-ink',
          className,
        )}
        {...props}
      >
        {children}
        <Plus className="size-4 shrink-0 text-ink-3 transition-[rotate,color] duration-200 group-hover:text-ink ease-[cubic-bezier(0.2,0,0,1)] group-data-[state=open]:rotate-45" aria-hidden />
      </Primitive.Trigger>
    </Primitive.Header>
  )
}

export function AccordionContent({ className, children, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Content className="overflow-hidden text-sm data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" {...props}>
      <div className={cn('pb-4 leading-relaxed text-ink-2', className)}>{children}</div>
    </Primitive.Content>
  )
}
