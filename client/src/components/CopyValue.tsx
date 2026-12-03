import { Check, Copy, ExternalLink } from 'lucide-react'
import { useCopy } from '@/hooks/use-copy'
import { shorten } from '@/lib/format'
import { cn } from '@/lib/utils'
import { Tooltip } from './ui/tooltip'

const iconButton =
  'grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50'

export function CopyButton({ value, label = 'Copy', className }: { value: string; label?: string; className?: string }) {
  const { copied, copy } = useCopy()
  return (
    <Tooltip label={copied ? 'Copied' : label}>
      <button type="button" onClick={() => copy(value)} className={cn(iconButton, className)} aria-label={copied ? 'Copied' : label}>
        {copied ? <Check className="size-3.5 text-primary" /> : <Copy className="size-3.5" />}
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
    <span className={cn('inline-flex max-w-full items-center gap-1', className)}>
      <span className="min-w-0 break-all font-mono text-[13px] leading-snug" title={short ? value : undefined}>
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

/** A full address in a bordered box with a copy button: for "send funds here" moments. */
export function AddressBox({ value, what = 'address', className }: { value: string; what?: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 rounded-lg border bg-background/50 py-2 pl-3.5 pr-2', className)}>
      <span className="min-w-0 flex-1 break-all font-mono text-[13px] leading-relaxed">{value}</span>
      <CopyButton value={value} label={`Copy ${what}`} className="size-8" />
    </div>
  )
}
