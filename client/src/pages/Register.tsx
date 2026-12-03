import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeftRight, ArrowRight, Check, Mail, TrendingUp, UserPlus, UserRound, type LucideIcon } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { IconInput, PasswordInput } from '@/components/auth-fields'
import { Notice } from '@/components/feedback'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Title } from '@/components/PageHeader'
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

const ROLES: { value: Values['role']; icon: LucideIcon; title: string; text: string }[] = [
  { value: 'user', icon: ArrowLeftRight, title: 'Swap my USDT', text: 'Post orders and pick the best bid.' },
  { value: 'trader', icon: TrendingUp, title: 'Fill orders', text: 'Bid on orders and earn the spread.' },
]

export default function Register() {
  const navigate = useNavigate()
  const signUp = useMutation({ mutationFn: api.register, meta: { auth: true } })
  const { register, handleSubmit, control, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', password: '', role: 'user' },
  })
  const role = useWatch({ control, name: 'role' })

  const onSubmit = handleSubmit((values) => signUp.mutate(values, {
    onSuccess: (result) => navigate('/login', { state: { notice: result.message, email: result.pending ? undefined : values.email } satisfies LoginHandoff }),
  }))

  return (
    <AuthLayout switchTo={{ prompt: 'Already registered?', label: 'Sign In', to: '/login' }}>
      <Title>Create account</Title>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Create Account</h1>
      <p className="mt-2 text-lg text-muted-foreground">Start swapping USDT across chains</p>

      {signUp.isError && <Notice tone="danger" role="alert" className="mt-6">{errorMessage(signUp.error)}</Notice>}

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
        <fieldset>
          <legend className="mb-2.5 text-sm font-medium text-foreground/90">I want to</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {ROLES.map(({ value, icon: Icon, title, text }) => {
              const selected = role === value
              return (
                <label
                  key={value}
                  className={cn(
                    'relative flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-[border-color,background-color,box-shadow] has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40',
                    selected ? 'border-primary/70 bg-primary/[0.08] shadow-[0_0_24px_-10px_var(--primary)]' : 'border-input bg-background/40 hover:border-primary/35',
                  )}
                >
                  <input type="radio" value={value} className="sr-only" {...register('role')} />
                  <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', selected ? 'bg-primary text-primary-foreground' : 'bg-accent text-foreground/80')}>
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{text}</span>
                  </span>
                  {selected && <Check className="absolute right-3 top-3 size-4 text-primary" aria-hidden />}
                </label>
              )
            })}
          </div>
          {role === 'trader' && (
            <p className="mt-2.5 text-[13px] leading-snug text-amber-200/90">Trader accounts are reviewed by an admin before the first sign-in.</p>
          )}
        </fieldset>

        <IconInput icon={UserRound} label="Name" autoComplete="name" placeholder="Name" autoFocus error={errors.name?.message} {...register('name')} />
        <IconInput icon={Mail} label="Email address" type="email" autoComplete="email" placeholder="Email address" error={errors.email?.message} {...register('email')} />
        <PasswordInput autoComplete="new-password" placeholder="Password" hint="At least 8 characters." error={errors.password?.message} {...register('password')} />

        <Button type="submit" size="xl" className="w-full" loading={signUp.isPending}>
          {!signUp.isPending && <UserPlus />} Create Account
        </Button>
      </form>

      <p className="mt-8 border-t pt-6 text-center text-sm text-foreground/85">
        Already registered?
        <Link to="/login" className="ml-1 inline-flex items-center gap-1 rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Sign In <ArrowRight className="size-4" aria-hidden />
        </Link>
      </p>
    </AuthLayout>
  )
}
