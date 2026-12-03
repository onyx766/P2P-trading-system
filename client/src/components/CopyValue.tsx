import { Check, Copy, ExternalLink } from 'lucide-react'
import { useCopy } from '@/hooks/use-copy'
import { shorten } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Tooltip } from './ui/tooltip'

// Drawn 28px square; the invisible ::after makes it 44px tall to the touch.
const iconButton =
  'relative grid size-7 shrink-0 place-items-center rounded-sm text-ink-3 transition-colors duration-[120ms] hover:bg-surface-3 hover:text-ink after:absolute after:-inset-x-1 after:-inset-y-2'

export function CopyButton({ value, label = 'Copy', className }: { value: string; label?: string; className?: string }) {
  const { copied, copy } = useCopy()
  return (
    <Tooltip label={copied ? 'Copied' : label}>
      <button type="button" onClick={() => copy(value)} className={cn(iconButton, className)} aria-label={copied ? 'Copied' : label}>
        {copied ? <Check className="size-3.5 text-ink" /> : <Copy className="size-3.5" />}
      </button>
    </Tooltip>
  )
}

interface CopyValueProps {
  value: string
  /** What is being copied, for the button's label: "address", "transaction hash". */
  what?: string
  /** Shorten the middle ("0x1234…abcd"). The full value is still what gets copied. */
  short?: boolean
  /** Block-explorer link, when the network is known. */
  href?: string | null
  className?: string
}

/** An address or transaction hash in monospace with a copy button (and an explorer link when there is one). */
export function CopyValue({ value, what = 'value', short, href, className }: CopyValueProps) {
  return (
    <span className={cn('inline-flex max-w-full items-center gap-2', className)}>
      {/* A full value that has to wrap is split into even lines, never a long line and a 3-letter orphan. */}
      <span className={cn('num min-w-0 break-all text-[13px] leading-snug', !short && 'text-balance')} title={short ? value : undefined}>
        {short ? shorten(value) : value}
      </span>
      <CopyButton value={value} label={`Copy ${what}`} />
      {href && (
        <Tooltip label="View on block explorer">
          <a href={href} target="_blank" rel="noreferrer noopener" className={iconButton} aria-label="View on block explorer">
            <ExternalLink className="size-3.5" />
          </a>
        </Tooltip>
      )}
    </span>
  )
}

/** A full address in a ruled box with a copy button: for "send funds here" moments. */
export function AddressBox({ value, what = 'address', className }: { value: string; what?: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 rounded-md border border-rule-strong bg-background py-1.5 pl-3 pr-1.5', className)}>
      <span className="num min-w-0 flex-1 break-all text-balance text-[13px] leading-relaxed text-ink">{value}</span>
      <CopyButton value={value} label={`Copy ${what}`} className="size-8" />
    </div>
  )
}
