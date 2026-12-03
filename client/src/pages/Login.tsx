import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, LogIn, Mail } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useSearchParams } from 'react-router'
import { z } from 'zod'
import { IconInput, PasswordInput } from '@/components/auth-fields'
import { Notice } from '@/components/feedback'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { safeNext } from '@/components/layout/guards'
import { Title } from '@/components/PageHeader'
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
    <AuthLayout switchTo={{ prompt: "Don't have an account?", label: 'Sign Up', to: '/register' }}>
      <Title>Sign in</Title>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome Back</h1>
      <p className="mt-2 text-lg text-muted-foreground">Sign in to your P2P Swap account</p>

      {login.isError
        ? <Notice tone="danger" role="alert" className="mt-6">{errorMessage(login.error)}</Notice>
        : handoff.notice
          ? <Notice tone="success" role="status" className="mt-6">{handoff.notice}</Notice>
          : cameFrom && <Notice tone="info" role="status" className="mt-6">Please sign in to continue.</Notice>}

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
        <IconInput icon={Mail} label="Email address" type="email" autoComplete="email" placeholder="Email address" autoFocus={!handoff.email} error={errors.email?.message} {...register('email')} />
        <PasswordInput autoComplete="current-password" placeholder="Password" autoFocus={!!handoff.email} error={errors.password?.message} {...register('password')} />

        <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="size-5 cursor-pointer rounded accent-primary" {...register('remember')} />
          Remember me
        </label>

        <Button type="submit" size="xl" className="w-full" loading={login.isPending}>
          {!login.isPending && <LogIn />} Sign In
        </Button>
      </form>

      <p className="mt-8 border-t pt-6 text-center text-sm text-foreground/85">
        Don't have an account?
        <Link to="/register" className="ml-1 inline-flex items-center gap-1 rounded-sm font-semibold text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50">
          Sign Up <ArrowRight className="size-4" aria-hidden />
        </Link>
      </p>
    </AuthLayout>
  )
}
