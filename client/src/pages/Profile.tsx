import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import type { ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { ChainIcon } from '@/components/brand/tokens'
import { Notice } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { AccountStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useUser } from '@/hooks/use-session'
import { api } from '@/lib/api'
import { CHAINS } from '@/lib/chains'
import { initials } from '@/lib/format'
import { errorMessage, keys, queryClient } from '@/lib/query'
import type { Chain, Role, Session } from '@/lib/types'
import { WalletAddressButton } from '@/wallet/WalletAddressButton'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(80, 'That name is too long.'),
  ethAddress: z.string().trim().refine((v) => !v || CHAINS.ethereum.valid(v), 'That is not a valid Ethereum address.'),
  solAddress: z.string().trim().refine((v) => !v || CHAINS.solana.valid(v), 'That is not a valid Solana address.'),
  notify: z.boolean(),
  password: z.string().refine((v) => !v || v.length >= 8, 'Use at least 8 characters.'),
})
type Values = z.infer<typeof schema>

const ROLE: Record<Role, string> = { user: 'User', trader: 'Trader', admin: 'Admin' }
const ADDRESS_HELP: Record<Role, string> = {
  user: 'Saved addresses pre-fill the destination when you post an order, and tell the admin where to send a refund.',
  trader: 'Payouts from escrow are sent to your address on the chain the user paid from, so keep both up to date.',
  admin: 'Optional for admin accounts.',
}

export default function Profile() {
  const user = useUser()
  const { register, handleSubmit, control, setValue, reset, formState: { errors, isDirty } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: user.name, ethAddress: user.ethAddress, solAddress: user.solAddress, notify: user.notify, password: '' },
  })
  const save = useMutation({
    mutationFn: api.saveProfile,
    onSuccess: (result) => {
      queryClient.setQueryData<Session>(keys.session, (s) => (s ? { ...s, user: result.user } : s))
      const u = result.user
      reset({ name: u.name, ethAddress: u.ethAddress, solAddress: u.solAddress, notify: u.notify, password: '' })
      toast.success(result.message)
    },
  })
  const onSubmit = handleSubmit((v) => save.mutate({ ...v, password: v.password || undefined }))

  const address = (chain: Chain, name: 'ethAddress' | 'solAddress') => (
    <Field
      label={<span className="inline-flex items-center gap-2"><ChainIcon chain={chain} className="size-5" /> {CHAINS[chain].label} address</span>}
      error={errors[name]?.message}
    >
      {(a11y) => (
        <div className="flex gap-2 max-sm:flex-col">
          <Input placeholder={CHAINS[chain].placeholder} className="font-mono text-sm" spellCheck={false} autoComplete="off" autoCapitalize="off" {...a11y} {...register(name)} />
          <WalletAddressButton chain={chain} className="h-11 shrink-0" onAddress={(a) => setValue(name, a, { shouldDirty: true, shouldValidate: true })} />
        </div>
      )}
    </Field>
  )

  return (
    <div className="animate-page-in mx-auto max-w-2xl">
      <Title>Profile</Title>
      <PageHeader title="Profile" description="Your account, wallet addresses and notifications." />

      <Card className="mb-6">
        <CardContent className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-linear-to-br from-primary/90 to-cyan-600 text-lg font-bold text-primary-foreground">{initials(user.name)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <span className="inline-flex h-6 items-center rounded-full bg-primary/15 px-2.5 text-xs font-semibold uppercase tracking-wide text-primary">{ROLE[user.role]}</span>
            <AccountStatusBadge status={user.status} />
          </div>
        </CardContent>
      </Card>

      <form onSubmit={onSubmit} noValidate>
        <Card>
          <CardContent className="grid gap-8">
            {save.isError && <Notice tone="danger" role="alert">{errorMessage(save.error)}</Notice>}

            <Section title="Account">
              <Field label="Name" error={errors.name?.message}>{(a11y) => <Input autoComplete="name" {...a11y} {...register('name')} />}</Field>
              <Field label="Email" hint="Your email is your sign-in and cannot be changed here.">{(a11y) => <Input {...a11y} value={user.email} disabled readOnly />}</Field>
            </Section>

            <Section title="Wallet addresses" description={ADDRESS_HELP[user.role]}>
              {address('ethereum', 'ethAddress')}
              {address('solana', 'solAddress')}
            </Section>

            <Section title="Notifications">
              <Controller
                control={control} name="notify"
                render={({ field }) => (
                  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border bg-background/40 p-4">
                    <span>
                      <span className="block text-sm font-medium">Email me about orders and bids</span>
                      <span className="mt-0.5 block text-[13px] text-muted-foreground">
                        {user.role === 'trader' ? 'New orders to bid on, wins, and when to deliver.' : user.role === 'admin' ? 'Server start-up alerts.' : 'New bids, deliveries and anything that needs you.'}
                      </span>
                    </span>
                    <Switch checked={field.value} onCheckedChange={field.onChange} onBlur={field.onBlur} ref={field.ref} />
                  </label>
                )}
              />
            </Section>

            <Section title="Password">
              <Field label="New password" hint="Leave blank to keep your current password." error={errors.password?.message}>
                {(a11y) => <Input type="password" autoComplete="new-password" placeholder="At least 8 characters" {...a11y} {...register('password')} />}
              </Field>
            </Section>

            <div className="flex flex-wrap items-center gap-3 border-t pt-6">
              <Button type="submit" loading={save.isPending} disabled={!isDirty}>{!save.isPending && <Save />} Save changes</Button>
              {isDirty && <Button variant="ghost" onClick={() => reset()} disabled={save.isPending}>Discard</Button>}
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  )
}
