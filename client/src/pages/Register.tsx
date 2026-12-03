import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'
import { AuthField, PasswordInput } from '@/components/auth-fields'
import { Notice } from '@/components/feedback'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { errorMessage } from '@/lib/query'
import { cn } from '@/lib/utils'
import type { LoginHandoff } from './Login'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(80, 'That name is too long.'),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
  role: z.enum(['user', 'trader']),
})
type Values = z.infer<typeof schema>

const ROLES: { value: Values['role']; title: string; text: string }[] = [
  { value: 'user', title: 'Swap my USDT', text: 'post orders and pick the best bid' },
  { value: 'trader', title: 'Fill orders', text: 'bid on orders and earn the spread' },
]

/** The sign-up page. `?role=trader` (the landing page's trader buttons) preselects the trader row. */
export default function Register() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const signUp = useMutation({ mutationFn: api.register, meta: { auth: true } })
  const { register, handleSubmit, control, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', role: params.get('role') === 'trader' ? 'trader' : 'user' },
  })
  const role = useWatch({ control, name: 'role' })

  const onSubmit = handleSubmit((values) => signUp.mutate(values, {
    onSuccess: (result) => navigate('/login', { state: { notice: result.message, email: result.pending ? undefined : values.email } satisfies LoginHandoff }),
  }))

  return (
    <AuthLayout title="Create account" switchTo={{ prompt: 'Already registered?', label: 'Sign in', to: '/login' }}>
      {signUp.isError && <Notice tone="danger" role="alert" className="mb-6"><span className="text-negative">{errorMessage(signUp.error)}</span></Notice>}

      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <fieldset>
          <legend className="mb-2 text-[13px] font-medium leading-[1.3] text-ink">I want to</legend>
          {/* Two ruled radio rows. The chosen one carries the 2px ledger rule on its left edge (your move). */}
          <div className="border-y border-rule">
            {ROLES.map(({ value, title, text }) => {
              const selected = role === value
              return (
                <label
                  key={value}
                  className={cn(
                    'flex min-h-14 cursor-pointer items-center gap-3 border-l-2 py-3 pl-3.5 pr-3 transition-colors duration-[120ms] not-first:border-t not-first:border-t-rule',
                    selected ? 'border-l-ledger bg-surface-1' : 'border-l-transparent hover:bg-surface-1',
                  )}
                >
                  <input
                    type="radio"
                    value={value}
                    className="size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-rule-strong bg-background transition-[border-color,box-shadow] duration-[120ms] checked:border-ink checked:bg-ink checked:shadow-[inset_0_0_0_3px_var(--surface-1)]"
                    {...register('role')}
                  />
                  <span className="text-pretty text-sm leading-[1.45] text-ink-2">
                    <span className="font-medium text-ink">{title}</span>: {text}
                  </span>
                </label>
              )
            })}
          </div>
          {role === 'trader' && (
            <p className="mt-2.5 text-[13px] leading-[1.45] text-caution">Trader accounts are reviewed by an admin before the first sign-in.</p>
          )}
        </fieldset>

        <AuthField label="Name" autoComplete="name" autoFocus error={errors.name?.message} {...register('name')} />
        <AuthField label="Email address" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <PasswordInput autoComplete="new-password" hint="At least 8 characters." error={errors.password?.message} {...register('password')} />

        <Button type="submit" size="md" className="mt-1 w-full" loading={signUp.isPending}>Create account</Button>
      </form>
    </AuthLayout>
  )
}
