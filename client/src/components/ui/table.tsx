import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** A ruled table. It scrolls sideways inside its ticket on narrow screens instead of breaking the page.
    The wrapper is positioned so that screen-reader-only text in the cells (which is position: absolute) scrolls
    with the table instead of escaping it and widening the page. */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <div className="relative w-full overflow-x-auto">
      <table className={cn('w-full caption-bottom border-collapse text-sm leading-[1.45]', className)} {...props} />
    </div>
  )
}

export function THead({ className, ...props }: ComponentProps<'thead'>) {
  // Column heads sit one surface step above the rows.
  return <thead className={cn('bg-surface-2 [&_tr]:border-rule', className)} {...props} />
}

export function TBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

export function Tr({ className, ...props }: ComponentProps<'tr'>) {
  return <tr className={cn('border-b border-rule transition-colors duration-[120ms]', className)} {...props} />
}

/** Column head: mono capitals at 11px. */
export function Th({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      className={cn('mono-caps h-10 whitespace-nowrap px-3 text-left text-ink-3 first:pl-5 last:pr-5', className)}
      {...props}
    />
  )
}

/** Body cell: rows are 44px high unless their content needs more. */
export function Td({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('h-11 px-3 py-1.5 align-middle first:pl-5 last:pr-5', className)} {...props} />
}

/** For the link in a row's first cell (the order id): mono, and its invisible ::after covers the row, so the whole
    row is the link. The row needs `relative`. */
export const rowLinkClass =
  'num font-medium text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ledger'
/** For cells that hold an amount or a count: mono figures at 13.5px, right-aligned. */
export const figureClass = 'num whitespace-nowrap text-right text-[13.5px]'
