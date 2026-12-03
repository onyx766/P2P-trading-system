import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Save } from 'lucide-react'
import type { ReactNode } from 'react'
import { useForm, type UseFormRegister } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { LoadError, Notice } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, InputWithSuffix } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { decimalField } from '@/lib/decimal'
import { errorMessage, keys, queryClient } from '@/lib/query'
import type { PlatformSettings } from '@/lib/types'

const number = (min: number, message: string) =>
  z.string().regex(/^\d+(\.\d+)?$/, 'Enter a number.').refine((v) => Number(v) >= min, message)
const schema = z.object({
  fee_percent: number(0, 'Enter a number.').refine((v) => Number(v) <= 100, 'The fee cannot be more than 100%.'),
  min_order: number(0, 'Enter a number.'),
  max_order: number(0, 'Enter a number.'),
  order_expiry_minutes: number(1, 'At least 1 minute.'),
  lock_minutes: number(1, 'At least 1 minute.'),
  delivery_minutes: number(1, 'At least 1 minute.'),
}).refine((v) => Number(v.min_order) <= Number(v.max_order), { path: ['max_order'], message: 'Must be at least the minimum order.' })
type Values = z.infer<typeof schema>
type Key = keyof Values

const toForm = (v: PlatformSettings): Values => ({
  fee_percent: String(v.fee_percent), min_order: String(v.min_order), max_order: String(v.max_order),
  order_expiry_minutes: String(v.order_expiry_minutes), lock_minutes: String(v.lock_minutes), delivery_minutes: String(v.delivery_minutes),
})

export default function Settings() {
  const { data, error, refetch } = useQuery({ queryKey: keys.adminSettings, queryFn: api.adminSettings })
  return (
    <div className="animate-page-in mx-auto max-w-2xl">
      <Title>Settings</Title>
      <PageHeader title="Platform settings" description="Fees, order limits and the time windows of every trade. Changes apply to new orders and new steps, not to deadlines already running." />
      {error ? <LoadError error={error} onRetry={() => refetch()} /> : data ? <SettingsForm values={data.values} /> : <Skeleton className="h-[30rem] rounded-xl" />}
    </div>
  )
}

function SettingsForm({ values }: { values: PlatformSettings }) {
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toForm(values) })
  const save = useMutation({
    mutationFn: api.saveAdminSettings,
    onSuccess: (result) => {
      queryClient.setQueryData(keys.adminSettings, { values: result.values })
      // The landing page and the order form show these numbers too.
      void queryClient.invalidateQueries({ queryKey: keys.session })
      void queryClient.invalidateQueries({ queryKey: keys.orderConfig })
      reset(toForm(result.values))
      toast.success(result.message)
    },
  })
  const onSubmit = handleSubmit((v) => save.mutate({
    fee_percent: Number(v.fee_percent), min_order: Number(v.min_order), max_order: Number(v.max_order),
    order_expiry_minutes: Number(v.order_expiry_minutes), lock_minutes: Number(v.lock_minutes), delivery_minutes: Number(v.delivery_minutes),
  }))
  const field = (name: Key, label: string, suffix: string, hint: string) => (
    <NumberField key={name} name={name} label={label} suffix={suffix} hint={hint} error={errors[name]?.message} register={register} />
  )

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardContent className="grid gap-8">
          {save.isError && <Notice tone="danger" role="alert">{errorMessage(save.error)}</Notice>}
          <Group title="Fee and limits">
            {field('fee_percent', 'Platform fee', '%', 'Share of the order amount kept from the escrow before the trader is paid.')}
            <div className="grid gap-5 sm:grid-cols-2">
              {field('min_order', 'Minimum order', 'USDT', 'Smallest order a user can post.')}
              {field('max_order', 'Maximum order', 'USDT', 'Largest order a user can post.')}
            </div>
          </Group>
          <Group title="Time windows">
            {field('order_expiry_minutes', 'Default order lifetime', 'min', 'How long a new order stays open for bids unless the user picks otherwise.')}
            <div className="grid gap-5 sm:grid-cols-2">
              {field('lock_minutes', 'Time to lock funds', 'min', 'For the user, after accepting a bid. Missing it cancels the order.')}
              {field('delivery_minutes', 'Time to deliver', 'min', 'For the trader, after the lock. Missing it opens a dispute.')}
            </div>
          </Group>
          <div className="flex flex-wrap items-center gap-3 border-t pt-6">
            <Button type="submit" loading={save.isPending} disabled={!isDirty}>{!save.isPending && <Save />} Save settings</Button>
            {isDirty && <Button variant="ghost" onClick={() => reset()} disabled={save.isPending}>Discard</Button>}
          </div>
        </CardContent>
      </Card>
    </form>
  )
}

function NumberField({ name, label, suffix, hint, error, register }: {
  name: Key; label: string; suffix: string; hint: string; error?: string; register: UseFormRegister<Values>
}) {
  return (
    <Field label={label} hint={hint} error={error}>
      {(a11y) => <InputWithSuffix suffix={suffix} className="tabular-nums" {...a11y} {...decimalField(register(name))} />}
    </Field>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  )
}
