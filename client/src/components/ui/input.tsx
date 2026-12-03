import type { ComponentProps, ReactNode } from 'react'
import { useId } from 'react'
import { cn } from '@/lib/utils'

export const inputClass =
  'h-11 w-full min-w-0 rounded-lg border border-input bg-background/40 px-3.5 text-[15px] text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground/65 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/25'

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} className={cn(inputClass, className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(inputClass, 'h-auto min-h-24 resize-y py-2.5 leading-relaxed', className)} {...props} />
}

/** An input with a unit or icon pinned inside its right edge, e.g. an amount followed by "USDT". */
export function InputWithSuffix({ suffix, className, ...props }: ComponentProps<'input'> & { suffix: ReactNode }) {
  return (
    <div className="relative">
      <Input className={cn('pr-16', className)} {...props} />
      <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm font-medium text-muted-foreground">{suffix}</span>
    </div>
  )
}

export function Label({ className, ...props }: ComponentProps<'label'>) {
  return <label className={cn('text-sm font-medium text-foreground/90', className)} {...props} />
}

interface FieldProps {
  label: ReactNode
  /** Help text under the control. */
  hint?: ReactNode
  /** Validation message; replaces the hint and marks the control invalid. */
  error?: string
  /** Extra content on the right of the label row (a link, a counter). */
  aside?: ReactNode
  className?: string
  /** Render the control; spread the given props onto it so the label and messages are announced with it. */
  children: (control: { id: string; 'aria-describedby': string | undefined; 'aria-invalid': true | undefined }) => ReactNode
}

/** Label + control + hint/error, wired together for screen readers. */
export function Field({ label, hint, error, aside, className, children }: FieldProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
      </div>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {error
        ? <p id={`${id}-error`} role="alert" className="text-[13px] text-rose-300">{error}</p>
        : hint && <p id={`${id}-hint`} className="text-[13px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  )
}
