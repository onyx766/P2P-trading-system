import { Check } from 'lucide-react'
import { Fragment } from 'react'
import type { OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

const STEPS = ['Posted', 'Bid accepted', 'Funds locked', 'Delivered', 'Completed']
const REACHED = { OPEN: 0, ACCEPTED: 1, LOCKED: 2, DELIVERED: 3, COMPLETED: 4 } as const

/** Where the order is on its way from "posted" to "completed". Orders that stopped early (expired, cancelled,
    disputed, refunded) show how far they got, with the remaining steps greyed out. */
export function ProgressSteps({ data }: { data: OrderDetail }) {
  const { order: o, win } = data
  const onTrack = o.status in REACHED
  // Index of the last step that has actually happened.
  const reached = onTrack ? REACHED[o.status as keyof typeof REACHED] : o.deliverTx ? 3 : o.lockTx ? 2 : win ? 1 : 0
  const done = o.status === 'COMPLETED'
  const label = done ? 'Completed' : onTrack ? `Step ${reached + 2} of 5: waiting for "${STEPS[reached + 1]}"` : `Stopped after "${STEPS[reached]}"`

  return (
    <ol className="flex items-start" aria-label={`Order progress. ${label}`}>
      {STEPS.map((name, i) => {
        const complete = i <= reached
        const current = onTrack && !done && i === reached + 1
        return (
          <Fragment key={name}>
            {i > 0 && (
              <li aria-hidden className="mt-[15px] h-0.5 flex-1 rounded-full bg-border sm:mt-[17px]">
                <div className={cn('h-full rounded-full bg-primary transition-[width] duration-700', complete ? 'w-full' : current ? 'w-1/2 animate-pulse' : 'w-0')} />
              </li>
            )}
            <li className="flex w-14 flex-col items-center gap-2 text-center sm:w-24" aria-current={current ? 'step' : undefined}>
              <span
                className={cn(
                  'relative grid size-8 place-items-center rounded-full border-2 text-xs font-bold transition-colors sm:size-9 sm:text-sm',
                  complete && 'border-primary bg-primary text-primary-foreground shadow-[0_0_16px_-4px_var(--primary)]',
                  current && 'border-primary bg-primary/10 text-primary',
                  !complete && !current && 'border-border bg-background/40 text-muted-foreground',
                )}
              >
                {current && <span className="animate-ring absolute -inset-0.5 rounded-full border border-primary/70" aria-hidden />}
                {complete ? <Check className="size-4" strokeWidth={3} aria-hidden /> : i + 1}
              </span>
              <span className={cn('text-[11px] font-medium leading-tight sm:text-xs', complete || current ? 'text-foreground' : 'text-muted-foreground')}>{name}</span>
            </li>
          </Fragment>
        )
      })}
    </ol>
  )
}
