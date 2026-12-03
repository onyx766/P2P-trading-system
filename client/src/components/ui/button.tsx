import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// Flat buttons with a 4px radius. No glow, no sweep: the only change on hover is the fill.
// "default" is the ledger-green primary and means "your move"; use it once per panel.
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        // Disabled, the primary goes flat grey rather than a faded green: green always means it can be pressed.
        default: 'bg-ledger text-ledger-ink hover:bg-ledger-hover disabled:bg-surface-3 disabled:text-ink-3 disabled:opacity-100 aria-disabled:bg-surface-3 aria-disabled:text-ink-3 aria-disabled:opacity-100',
        outline: 'border border-rule-strong text-ink hover:bg-surface-2 active:bg-surface-3',
        secondary: 'bg-surface-2 text-ink hover:bg-surface-3',
        ghost: 'text-ink-2 hover:bg-surface-2 hover:text-ink active:bg-surface-3',
        // Disabled, it goes flat grey like the primary: a faded red reads as a muddy maroon.
        destructive: 'bg-negative text-background hover:bg-negative/90 focus-visible:outline-negative disabled:bg-surface-3 disabled:text-ink-3 disabled:opacity-100 aria-disabled:bg-surface-3 aria-disabled:text-ink-3 aria-disabled:opacity-100',
        danger: 'border border-negative/60 text-negative hover:border-negative hover:bg-surface-2 focus-visible:outline-negative',
        link: 'h-auto rounded-sm px-0 font-normal text-ink underline decoration-rule-strong underline-offset-4 hover:text-ledger hover:decoration-ledger',
      },
      // The small sizes are drawn under 44px; an invisible ::after grows what can be touched to 44px.
      size: {
        // 32px: for a button inside a table row (the bid ladder's Accept).
        xs: 'relative h-8 px-3 after:absolute after:inset-x-0 after:-inset-y-1.5',
        sm: 'relative h-9 px-3.5 after:absolute after:inset-x-0 after:-inset-y-1',
        md: 'h-11 px-4.5',
        lg: 'h-12 px-6 text-[15px]',
        xl: 'h-14 px-7 text-base [&_svg:not([class*="size-"])]:size-5',
        icon: 'relative size-9 after:absolute after:-inset-1',
        'icon-sm': 'relative size-8 after:absolute after:-inset-1.5',
      },
    },
    compoundVariants: [{ variant: 'link', class: 'h-auto px-0' }],
    defaultVariants: { variant: 'default', size: 'md' },
  },
)

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  /** Render the child element (for example a router Link) with button styling. */
  asChild?: boolean
  /** Show a spinner and block clicks while work is in progress. */
  loading?: boolean
}

export function Button({ className, variant, size, asChild, loading, disabled, children, type, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className)
  if (asChild) return <Slot.Root className={classes} {...props}>{children}</Slot.Root>
  return (
    <button type={type ?? 'button'} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}
