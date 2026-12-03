import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useLocation, useSearchParams } from 'react-router'
import { z } from 'zod'
import { AuthField, PasswordInput } from '@/components/auth-fields'
import { Notice } from '@/components/feedback'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { safeNext } from '@/components/layout/guards'
import { Button } from '@/components/ui/button'
import { useLogin } from '@/hooks/use-session'
import { errorMessage } from '@/lib/query'

const schema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
  remember: z.boolean(),
})
type Values = z.infer<typeof schema>

/** What the sign-up page hands over after creating an account. */
export interface LoginHandoff { notice?: string; email?: string }

/** The sign-in page. */
export default function Login() {
  const login = useLogin()
  const [params] = useSearchParams()
  const handoff = (useLocation().state ?? {}) as LoginHandoff
  const cameFrom = safeNext(params.get('next'))
  const { register, handleSubmit, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: handoff.email ?? '', password: '', remember: true },
  })
  // On success the session cache changes and the route guard takes the visitor to their page, so nothing to do here.
  const onSubmit = handleSubmit((values) => login.mutate(values))

  return (
    <AuthLayout title="Sign in" switchTo={{ prompt: "Don't have an account?", label: 'Create account', to: '/register' }}>
      {login.isError
        ? <Notice tone="danger" role="alert" className="mb-6"><span className="text-negative">{errorMessage(login.error)}</span></Notice>
        : handoff.notice
          ? <Notice tone="success" role="status" className="mb-6">{handoff.notice}</Notice>
          : cameFrom && <Notice tone="info" role="status" className="mb-6">Please sign in to continue.</Notice>}

      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <AuthField label="Email address" type="email" autoComplete="email" autoFocus={!handoff.email} error={errors.email?.message} {...register('email')} />
        <PasswordInput autoComplete="current-password" autoFocus={!!handoff.email} error={errors.password?.message} {...register('password')} />

        <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-ink-2">
          <input type="checkbox" className="size-4 cursor-pointer rounded-[2px] accent-ledger" {...register('remember')} />
          Remember me
        </label>

        <Button type="submit" size="md" className="mt-1 w-full" loading={login.isPending}>Sign in</Button>
      </form>
    </AuthLayout>
  )
}
