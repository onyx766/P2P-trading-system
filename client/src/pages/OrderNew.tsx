import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { ArrowDownUp, Clock, Info, Send, ShieldCheck } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { ChainIcon } from '@/components/brand/tokens'
import { LoadError, Notice } from '@/components/feedback'
import { PageHeader, Title } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, Input, InputWithSuffix } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useNow } from '@/hooks/use-now'
import { useUser } from '@/hooks/use-session'
import { api } from '@/lib/api'
import { CHAINS, otherChain } from '@/lib/chains'
import { DECIMAL, decimalField, toDecimalString } from '@/lib/decimal'
import { fmt, fmtPercent, formatMinutes, formatTime } from '@/lib/format'
import { errorMessage, keys, refreshOrders } from '@/lib/query'
import type { Chain, OrderConfig, User } from '@/lib/types'
import { cn } from '@/lib/utils'
import { WalletAddressButton } from '@/wallet/WalletAddressButton'

const SPREADS = [0.5, 1, 2]
const EXPIRIES = [15, 30, 60, 240, 1440]

const makeSchema = (cfg: OrderConfig) => z.object({
  fromChain: z.enum(['ethereum', 'solana']),
  amount: z.string().regex(DECIMAL, 'Enter an amount, with up to 6 decimals.')
    .refine((v) => Number(v) >= cfg.min && Number(v) <= cfg.max, `Amount must be between ${fmt(cfg.min)} and ${fmt(cfg.max)} USDT.`),
  minReceive: z.string().regex(DECIMAL, 'Enter an amount, with up to 6 decimals.'),
  destAddress: z.string().trim().min(1, 'Enter the address that should receive the USDT.'),
  expiry: z.string().regex(/^\d+$/, 'Enter whole minutes.').refine((v) => Number(v) >= 5 && Number(v) <= 1440, 'Choose between 5 minutes and 24 hours.'),
}).superRefine((v, ctx) => {
  if (!(Number(v.minReceive) > 0 && Number(v.minReceive) <= Number(v.amount))) {
    ctx.addIssue({ code: 'custom', path: ['minReceive'], message: 'Must be more than 0 and at most the amount you send.' })
  }
  const to = otherChain(v.fromChain)
  if (!CHAINS[to].valid(v.destAddress.trim())) {
    ctx.addIssue({ code: 'custom', path: ['destAddress'], message: `That is not a valid ${CHAINS[to].label} address.` })
  }
})
type Values = z.infer<ReturnType<typeof makeSchema>>

const savedAddress = (user: User, chain: Chain) => (chain === 'ethereum' ? user.ethAddress : user.solAddress)

export default function OrderNew() {
  const config = useQuery({ queryKey: keys.orderConfig, queryFn: api.orderConfig, staleTime: 60_000 })
  return (
    <div>
      <Title>New order</Title>
      <PageHeader
        back={{ to: '/dashboard', label: 'My orders' }}
        title="New swap order"
        description="Say what you are sending and the least you will accept. Traders compete to give you more."
      />
      {config.error ? <LoadError error={config.error} onRetry={() => config.refetch()} />
        : config.data ? <OrderForm cfg={config.data} />
        : <div className="grid gap-6 lg:grid-cols-[1fr_22rem]"><Skeleton className="h-[34rem] rounded-lg" /><Skeleton className="h-80 rounded-lg" /></div>}
    </div>
  )
}

function OrderForm({ cfg }: { cfg: OrderConfig }) {
  const user = useUser()
  const navigate = useNavigate()
  const schema = useMemo(() => makeSchema(cfg), [cfg])
  const startAmount = Math.min(Math.max(1000, cfg.min), cfg.max)
  const { register, handleSubmit, control, setValue, getValues, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fromChain: 'ethereum',
      amount: toDecimalString(startAmount),
      minReceive: toDecimalString(startAmount * 0.99),
      destAddress: savedAddress(user, 'solana'),
      expiry: String(Math.min(Math.max(Math.round(cfg.expiry), 5), 1440)),
    },
  })
  // Which "accept up to x% less" chip is active; null once the minimum has been typed by hand.
  const [spread, setSpread] = useState<number | null>(1)
  const create = useMutation({
    mutationFn: api.createOrder,
    onSuccess: (result) => {
      toast.success(result.message)
      refreshOrders()
      navigate(`/orders/${result.id}`)
    },
  })

  const [fromChain, amount, minReceive, expiry] = useWatch({ control, name: ['fromChain', 'amount', 'minReceive', 'expiry'] })
  const toChain = otherChain(fromChain)
  const sending = Number(amount) || 0, receiving = Number(minReceive) || 0
  const cost = sending - receiving
  const costPercent = sending > 0 ? (cost / sending) * 100 : 0

  const applySpread = (percent: number, base = getValues('amount')) => {
    setSpread(percent)
    if (Number(base) > 0) setValue('minReceive', toDecimalString(Number(base) * (1 - percent / 100)), { shouldValidate: !!errors.minReceive })
  }
  const amountField = decimalField(register('amount'))
  const minField = decimalField(register('minReceive'))

  const flip = () => {
    const from = getValues('fromChain'), dest = getValues('destAddress').trim()
    setValue('fromChain', otherChain(from))
    // The destination belongs to the other chain now. Swap in the saved address unless the visitor typed their own.
    if (!dest || dest === savedAddress(user, otherChain(from))) setValue('destAddress', savedAddress(user, from), { shouldValidate: !!errors.destAddress })
  }

  const onSubmit = handleSubmit((v) => create.mutate({
    fromChain: v.fromChain, toChain: otherChain(v.fromChain), amount: Number(v.amount), minReceive: Number(v.minReceive),
    destAddress: v.destAddress.trim(), expiry: Number(v.expiry),
  }))

  return (
    <form onSubmit={onSubmit} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <Card>
        <CardContent className="grid gap-6">
          {create.isError && <Notice tone="danger" role="alert">{errorMessage(create.error)}</Notice>}

          {/* Route: two chains, so choosing one side decides the other */}
          <div>
            <p className="text-[13px] font-medium text-ink">Route</p>
            <div className="relative mt-1.5 grid gap-2 sm:grid-cols-2 sm:gap-3">
              <ChainSide caption="You send from" chain={fromChain} className="sm:pr-8" />
              <ChainSide caption="You receive on" chain={toChain} className="sm:pl-8" />
              <button
                type="button"
                onClick={flip}
                aria-label={`Swap direction. Currently ${CHAINS[fromChain].label} to ${CHAINS[toChain].label}.`}
                className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-md border border-rule-strong bg-surface-2 text-ink transition-colors duration-[120ms] hover:bg-surface-3 sm:left-1/2 sm:right-auto sm:size-10 sm:-translate-x-1/2 sm:[&_svg]:rotate-90"
              >
                <ArrowDownUp className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="You send" error={errors.amount?.message} hint={`Between ${fmt(cfg.min)} and ${fmt(cfg.max)} USDT.`}>
              {(a11y) => (
                <InputWithSuffix
                  suffix="USDT" placeholder="0" className="num text-[17px] font-medium" {...a11y} {...amountField}
                  onChange={(e) => { void amountField.onChange(e); if (spread !== null) applySpread(spread, e.target.value) }}
                />
              )}
            </Field>
            <Field
              label="Least you will accept"
              error={errors.minReceive?.message}
              hint={sending > 0 && receiving > 0 && cost >= 0 ? `Worst case this swap costs you ${fmt(Number(cost.toFixed(6)))} USDT (${fmtPercent(costPercent)}%).` : 'Bids below this are not allowed.'}
            >
              {(a11y) => (
                <InputWithSuffix
                  suffix="USDT" placeholder="0" className="num text-[17px] font-medium" {...a11y} {...minField}
                  onChange={(e) => { setSpread(null); void minField.onChange(e) }}
                />
              )}
            </Field>
          </div>

          <ChipRow label="Accept up to" className="-mt-2">
            {SPREADS.map((p) => <Chip key={p} active={spread === p} onClick={() => applySpread(p)}>{p}% less</Chip>)}
            <Chip active={spread === null} onClick={() => setSpread(null)}>Custom</Chip>
          </ChipRow>

          <Field
            label={`Destination address on ${CHAINS[toChain].label}`}
            error={errors.destAddress?.message}
            hint="Where the trader sends your USDT. Double-check it: a transfer to a wrong address cannot be undone."
          >
            {(a11y) => (
              <div className="flex gap-2 max-sm:flex-col">
                <Input placeholder={CHAINS[toChain].placeholder} className="font-mono text-sm" spellCheck={false} autoComplete="off" autoCapitalize="off" {...a11y} {...register('destAddress')} />
                <WalletAddressButton chain={toChain} className="h-11 shrink-0" onAddress={(a) => setValue('destAddress', a, { shouldValidate: true, shouldDirty: true })} />
              </div>
            )}
          </Field>

          <div>
            <Field label="Keep the order open for" error={errors.expiry?.message}>
              {(a11y) => (
                <div className="flex flex-wrap items-center gap-2">
                  {EXPIRIES.map((m) => <Chip key={m} active={Number(expiry) === m} onClick={() => setValue('expiry', String(m), { shouldValidate: true })}>{formatMinutes(m)}</Chip>)}
                  <div className="relative w-36">
                    <Input inputMode="numeric" className="num h-9 pr-[4.5rem] text-sm" {...a11y} {...register('expiry')} aria-label="Minutes the order stays open" />
                    <span className="mono-caps pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-3">minutes</span>
                  </div>
                </div>
              )}
            </Field>
          </div>
        </CardContent>
      </Card>

      <Summary cfg={cfg} fromChain={fromChain} sending={sending} receiving={receiving} minutes={Number(expiry) || 0} loading={create.isPending} />
    </form>
  )
}

function ChainSide({ caption, chain, className }: { caption: string; chain: Chain; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-md border border-rule bg-background px-3.5 py-3', className)}>
      <ChainIcon chain={chain} className="size-6" />
      <div className="min-w-0">
        <p className="mono-caps text-ink-3">{caption}</p>
        <p className="mt-0.5 font-medium text-ink">{CHAINS[chain].label} <span className="mono-caps ml-1 text-ink-3">USDT · {CHAINS[chain].standard}</span></p>
      </div>
    </div>
  )
}

function ChipRow({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <span className="text-[13px] text-ink-2">{label}</span>
      {children}
    </div>
  )
}

/** A preset. The chosen one is filled and ruled in ink; ledger green is kept for the publish button. */
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        // Drawn 36px high; the invisible ::after makes it 44px to the touch.
        'relative h-9 rounded-md border px-3 text-[13px] font-medium transition-colors duration-[120ms] after:absolute after:inset-x-0 after:-inset-y-1',
        active ? 'border-ink bg-surface-3 text-ink' : 'border-rule-strong text-ink-2 hover:bg-surface-2 hover:text-ink',
      )}
    >
      {children}
    </button>
  )
}

function Summary({ cfg, fromChain, sending, receiving, minutes, loading }: {
  cfg: OrderConfig; fromChain: Chain; sending: number; receiving: number; minutes: number; loading: boolean
}) {
  const now = useNow()
  const toChain = otherChain(fromChain)
  const validWindow = minutes >= 5 && minutes <= 1440
  return (
    <Card className="lg:sticky lg:top-[5.5rem]">
      <CardHeader><CardTitle>Summary</CardTitle></CardHeader>
      <dl>
        <Line term="You send"><ChainIcon chain={fromChain} /> {fmt(sending)} USDT</Line>
        <Line term="You receive at least"><ChainIcon chain={toChain} /> {fmt(receiving)} USDT</Line>
        <Line term="Open for bids until">
          {validWindow ? formatTime(new Date(now + minutes * 60_000).toISOString()) : '–'}
        </Line>
      </dl>
      <CardContent className="grid gap-5 border-t border-rule">
        <ul className="grid gap-2.5 text-[13px] leading-snug text-ink-2">
          <li className="flex gap-2.5"><ShieldCheck className="mt-px size-4 shrink-0 text-ink-3" aria-hidden /> Nothing is locked until you accept a bid.</li>
          <li className="flex gap-2.5"><Clock className="mt-px size-4 shrink-0 text-ink-3" aria-hidden /> After accepting you have {formatMinutes(cfg.lockMinutes)} to lock funds; the trader then has {formatMinutes(cfg.deliveryMinutes)} to deliver.</li>
          <li className="flex gap-2.5"><Info className="mt-px size-4 shrink-0 text-ink-3" aria-hidden /> The {fmtPercent(cfg.feePercent)}% platform fee comes out of the trader's payout. You receive exactly the bid you accept.</li>
        </ul>
        <Button type="submit" size="lg" className="w-full" loading={loading}>{!loading && <Send />} Publish order</Button>
      </CardContent>
    </Card>
  )
}

/** A ruled row of the summary: mono label on the left, mono figure on the right. */
function Line({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-3 last:border-b-0">
      <dt className="mono-caps text-ink-3">{term}</dt>
      <dd className="num flex items-center gap-2 text-sm font-medium text-ink">{children}</dd>
    </div>
  )
}
