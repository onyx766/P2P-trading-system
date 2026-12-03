import { Countdown } from '@/components/Countdown'
import { hasDeadline } from '@/lib/status'
import type { OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

const STEPS = ['Posted', 'Bid accepted', 'Funds locked', 'Delivered', 'Completed']
const REACHED = { OPEN: 0, ACCEPTED: 1, LOCKED: 2, DELIVERED: 3, COMPLETED: 4 } as const

/** Where the order is on its way from "posted" to "completed": a ruled rail of five numbered steps. Steps that have
    happened are ruled in ink, the one being waited for is in ledger green with its clock beside it, the rest are
    hairlines. Orders that stopped early (expired, cancelled, disputed, refunded) show how far they got.
    `deadlineLabel` says what the running clock is for ("Bidding closes in"). From 1024px the label and clock sit in
    the current step's column; below that the columns are too narrow, so they get one line of their own under the rail. */
export function ProgressSteps({ data, deadlineLabel }: { data: OrderDetail; deadlineLabel?: string }) {
  const { order: o, win } = data
  const onTrack = o.status in REACHED
  // Index of the last step that has actually happened.
  const reached = onTrack ? REACHED[o.status as keyof typeof REACHED] : o.deliverTx ? 3 : o.lockTx ? 2 : win ? 1 : 0
  const done = o.status === 'COMPLETED'
  const label = done ? 'Completed' : onTrack ? `Step ${reached + 2} of 5: waiting for "${STEPS[reached + 1]}"` : `Stopped after "${STEPS[reached]}"`
  const running = onTrack && !done && hasDeadline(o.status)
  const clock = (
    <>
      {deadlineLabel && <span className="mono-caps text-ink-3">{deadlineLabel}</span>}
      <Countdown to={o.expiresAt} tip className="text-[15px] font-medium text-ink" />
    </>
  )

  return (
    <div>
      <ol className="grid grid-cols-5" aria-label={`Order progress. ${label}`}>
        {STEPS.map((name, i) => {
          const complete = i <= reached
          const current = onTrack && !done && i === reached + 1
          return (
            <li
              key={name}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'min-w-0 border-t-2 pr-2 pt-2.5 transition-colors duration-200 sm:pr-4 sm:pt-3',
                current ? 'border-ledger' : complete ? 'border-ink-2' : 'border-rule',
              )}
            >
              <span className={cn('num block text-xs font-medium', current ? 'text-ledger' : complete ? 'text-ink-2' : 'text-ink-3')}>{String(i + 1).padStart(2, '0')}</span>
              <span className={cn('mt-1 block text-xs font-medium leading-tight sm:text-sm', complete || current ? 'text-ink' : 'text-ink-3')}>{name}</span>
              {current && running && <span className="mt-2 hidden flex-wrap items-baseline gap-x-2.5 gap-y-0.5 lg:flex">{clock}</span>}
            </li>
          )
        })}
      </ol>
      {running && <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 lg:hidden">{clock}</p>}
    </div>
  )
}
