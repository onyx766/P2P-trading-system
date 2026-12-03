import { CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { inputClass } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface AuthFieldProps extends ComponentProps<'input'> {
  /** The visible label above the field (also its accessible name). */
  label: string
  error?: string
  /** Help text under the field, shown while there is no error. */
  hint?: string
  /** A control inside the right edge (the show/hide password button). */
  trailing?: ReactNode
}

/** One field of the sign-in and sign-up forms: label above, a 44px input, then the error or hint underneath. */
export function AuthField({ label, error, hint, trailing, className, ...props }: AuthFieldProps) {
  const id = useId()
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="w-fit text-[13px] font-medium leading-[1.3] text-ink">{label}</label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClass, 'max-md:text-base', trailing && 'pr-12', className)}
          {...props}
        />
        {trailing}
      </div>
      {error
        ? (
          <p id={`${id}-error`} role="alert" className="flex gap-1.5 text-[13px] leading-[1.45] text-negative">
            <CircleAlert className="mt-[2px] size-3.5 shrink-0" aria-hidden />{error}
          </p>
        )
        : hint && <p id={`${id}-hint`} className="text-[13px] leading-[1.45] text-ink-3">{hint}</p>}
    </div>
  )
}

/** Password field with a show/hide button: the button is a control, so it stays inside the field. */
export function PasswordInput({ label = 'Password', ...props }: Omit<AuthFieldProps, 'trailing' | 'type' | 'label'> & { label?: string }) {
  const [shown, setShown] = useState(false)
  return (
    <AuthField
      label={label}
      type={shown ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? 'Hide password' : 'Show password'}
          aria-pressed={shown}
          className="absolute inset-y-0 right-1 my-auto grid size-9 cursor-pointer place-items-center rounded-[3px] text-ink-3 transition-colors duration-[120ms] hover:text-ink focus-visible:outline-offset-0"
        >
          {shown ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
        </button>
      }
      {...props}
    />
  )
}
