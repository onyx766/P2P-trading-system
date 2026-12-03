import { Eye, EyeOff, Lock, type LucideIcon } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface IconInputProps extends ComponentProps<'input'> {
  icon: LucideIcon
  /** Read by screen readers; the placeholder is the visible prompt. */
  label: string
  error?: string
  /** Help text under the field, shown while there is no error. */
  hint?: string
  /** A control inside the right edge (the show/hide password button). */
  trailing?: ReactNode
}

/** The large input used on the sign-in and sign-up cards: icon on the left, message underneath. */
export function IconInput({ icon: Icon, label, error, hint, trailing, className, ...props }: IconInputProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div>
      <div className="relative">
        <label htmlFor={id} className="sr-only">{label}</label>
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-foreground/80"><Icon className="size-5" aria-hidden /></span>
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-14 w-full rounded-xl border border-input bg-background/40 pl-13 pr-4 text-base outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/30',
            trailing && 'pr-14',
            className,
          )}
          {...props}
        />
        {trailing}
      </div>
      {error
        ? <p id={`${id}-error`} role="alert" className="mt-1.5 pl-1 text-[13px] text-rose-300">{error}</p>
        : hint && <p id={`${id}-hint`} className="mt-1.5 pl-1 text-[13px] text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** Password input with a show/hide button. */
export function PasswordInput({ label = 'Password', ...props }: Omit<IconInputProps, 'icon' | 'trailing' | 'type' | 'label'> & { label?: string }) {
  const [shown, setShown] = useState(false)
  return (
    <IconInput
      icon={Lock}
      label={label}
      type={shown ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          className="absolute inset-y-0 right-2 my-auto grid size-10 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {shown ? <Eye className="size-5" /> : <EyeOff className="size-5" />}
        </button>
      }
      {...props}
    />
  )
}
