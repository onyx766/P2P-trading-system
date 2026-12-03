import { useMutation } from '@tanstack/react-query'
import {
  Ban, BadgeCheck, CircleCheck, CircleSlash, Clock, Flag, Gavel, HandCoins, Hourglass, LockKeyhole, PackageCheck,
  Scale, Send, ShieldCheck, TimerOff, Trophy, Undo2, type LucideIcon,
} from 'lucide-react'
import { lazy, Suspense, useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { AddressBox, CopyValue } from '@/components/CopyValue'
import { Countdown, useRemaining } from '@/components/Countdown'
import { Notice } from '@/components/feedback'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { Field, Input, InputWithSuffix, Textarea } from '@/components/ui/input'
import { useLast } from '@/hooks/use-last'
import { useUser } from '@/hooks/use-session'
import { api, ApiError } from '@/lib/api'
import { CHAINS, txUrl } from '@/lib/chains'
import { cleanDecimal, DECIMAL } from '@/lib/decimal'
import { fmt, fmtPercent, formatMinutes } from '@/lib/format'
import { errorMessage, refreshOrders } from '@/lib/query'
import type { Message, OrderDetail } from '@/lib/types'
import { cn } from '@/lib/utils'

const PayWithWallet = lazy(() => import('@/wallet/PayWithWallet'))

/** Runs one order action: toast the server's message, then refetch so every view shows the new state. */
function useOrderAction<V = void>(id: number, mutationFn: (vars: V) => Promise<Message>, opts: { inlineError?: boolean } = {}) {
  return useMutation({
    mutationFn,
    onSuccess: (result) => { toast.success(result.message); refreshOrders(id) },
    onError: (error) => {
      if (!opts.inlineError) toast.error(errorMessage(error))
      // 409 = the order moved on while this page was open; show what it looks like now.
      if (error instanceof ApiError && error.status === 409) refreshOrders(id)
    },
  })
}

// ── Layout ──

// The panel is a ticket. Its tone is a 2px rule on the left edge: ledger green when the next move is the
// viewer's, negative while the order is in dispute, none otherwise. No glow, no icon tile.
type Tone = 'action' | 'waiting' | 'done' | 'warning' | 'closed'
const TONE: Record<Tone, { card: string; label: string }> = {
  action: { card: 'border-l-2 border-l-ledger', label: 'text-ledger' },
  waiting: { card: '', label: 'text-ink-3' },
  done: { card: '', label: 'text-ink-3' },
  warning: { card: 'border-l-2 border-l-negative', label: 'text-ink-3' },
  closed: { card: '', label: 'text-ink-3' },
}

/** Amounts and durations inside a sentence: mono figures in ink. */
const amt = 'num font-medium text-ink'
/** A link inside a sentence. */
const inlineLink = 'text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-[120ms] hover:text-ledger hover:decoration-ledger'

function Panel({ tone, icon: Icon, title, children }: { tone: Tone; icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <Card className={TONE[tone].card} aria-labelledby="next-title">
      <div className="flex h-10 items-center gap-2 border-b border-rule px-5">
        <Icon className="size-4 shrink-0 text-ink-3" aria-hidden />
        <p className={cn('mono-caps', TONE[tone].label)}>{tone === 'action' ? 'Your move' : 'What happens next'}</p>
      </div>
      <div className="p-5 sm:px-6 sm:pb-6">
        <h2 id="next-title" className="text-xl font-semibold tracking-[-0.01em] text-ink">{title}</h2>
        <div className="mt-3 grid gap-4 text-sm leading-relaxed text-ink-2">{children}</div>
      </div>
    </Card>
  )
}

/** Secondary actions at the foot of a panel are ruled off from what is above them, unless the block above
    already ends in a rule (a deadline row). */
const foot = 'border-t border-rule pt-4 [[data-ruled]+&]:border-t-0 [[data-ruled]+&]:pt-0'

/** A ruled row: what the clock is for on the left, the clock on the right. */
function Deadline({ to, children }: { to: string; children: ReactNode }) {
  return (
    <p data-ruled className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-y border-rule py-2.5 text-[13px] text-ink-2">
      <span className="inline-flex items-center gap-2"><Clock className="size-4 shrink-0 text-ink-3" aria-hidden />{children}</span>
      <Countdown to={to} tip className="text-[15px] font-medium text-ink" />
    </p>
  )
}

function StepTitle({ n, children }: { n: number; children: ReactNode }) {
  return (
    <p className="mb-2 flex gap-3 font-medium text-ink">
      <span className="num shrink-0 text-ink-3">{n}</span>
      <span>{children}</span>
    </p>
  )
}

/** One-field form for a transaction hash. */
function TxForm({ label, cta, value, onChange, onSubmit, pending, error, optional }: {
  label: string; cta: string; value: string; onChange: (v: string) => void; onSubmit: () => void; pending: boolean; error?: unknown; optional?: boolean
}) {
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit() }
  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field label={label} error={error ? errorMessage(error) : undefined}>
        {(a11y) => (
          <Input
            {...a11y} value={value} onChange={(e) => onChange(e.target.value)} required={!optional}
            placeholder="Paste the transaction hash" className="font-mono text-sm" spellCheck={false} autoComplete="off" autoCapitalize="off"
          />
        )}
      </Field>
      <Button type="submit" loading={pending} disabled={!optional && !value.trim()} className="justify-self-start">{cta}</Button>
    </form>
  )
}

// ── Shared actions ──

function CancelOrder({ id }: { id: number }) {
  const [open, setOpen] = useState(false)
  const cancel = useOrderAction(id, () => api.cancel(id))
  return (
    <div className={foot}>
      <Button variant="danger" size="sm" onClick={() => setOpen(true)}><Ban /> Cancel order</Button>
      <ConfirmDialog
        open={open} onOpenChange={setOpen} title="Cancel this order?"
        description="All bids are rejected and the order is closed. This cannot be undone, but you can post a new order at any time."
        confirmLabel="Cancel order" cancelLabel="Keep it" variant="destructive"
        loading={cancel.isPending} onConfirm={() => cancel.mutate(undefined, { onSettled: () => setOpen(false) })}
      />
    </div>
  )
}

function DisputeBox({ id }: { id: number }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const dispute = useOrderAction(id, () => api.dispute(id, reason.trim()), { inlineError: true })
  const panel = useId()
  return (
    <div className={foot}>
      {!open ? (
        <button
          type="button" onClick={() => setOpen(true)} aria-expanded={false} aria-controls={panel}
          className="inline-flex min-h-6 items-center gap-2 rounded-sm text-[13px] text-ink-3 transition-colors duration-[120ms] hover:text-negative"
        >
          <Flag className="size-3.5" aria-hidden /> Something wrong? Open a dispute
        </button>
      ) : (
        <form id={panel} className="grid gap-3" onSubmit={(e) => { e.preventDefault(); dispute.mutate() }}>
          <Field
            label="What happened?"
            hint="An admin reviews the order and either releases the escrow to the trader or refunds the user."
            error={dispute.isError ? errorMessage(dispute.error) : undefined}
            aside={`${reason.length}/300`}
          >
            {(a11y) => <Textarea {...a11y} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} required autoFocus placeholder="Describe the problem in a sentence or two." />}
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="destructive" size="sm" loading={dispute.isPending} disabled={!reason.trim()}><Flag /> Open dispute</Button>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)} disabled={dispute.isPending}>Never mind</Button>
          </div>
        </form>
      )}
    </div>
  )
}

// ── The order's owner ──

function OwnerPanel({ data }: { data: OrderDetail }) {
  const { order: o, win, bids } = data
  const to = CHAINS[o.toChain].label
  switch (o.status) {
    case 'OPEN':
      return (
        <Panel tone={bids.length ? 'action' : 'waiting'} icon={bids.length ? Gavel : Hourglass} title={bids.length ? 'Choose a bid' : 'Waiting for bids'}>
          <p>{bids.length
            ? 'Accept a bid below when you are happy with it. Nothing is locked until you accept.'
            : 'Traders have been notified. Bids appear below as they come in; this page updates by itself.'}</p>
          <Deadline to={o.expiresAt}>Open for bids for another</Deadline>
          <CancelOrder id={o.id} />
        </Panel>
      )
    case 'ACCEPTED':
      return <LockFunds data={data} />
    case 'LOCKED':
      return (
        <Panel tone="waiting" icon={Hourglass} title="The trader is delivering">
          <p>Your funds are locked in escrow. {win?.traderName ?? 'The trader'} is sending <b className={amt}>{fmt(win?.receiveAmount)} USDT</b> to your {to} address.</p>
          <Deadline to={o.expiresAt}>If nothing arrives, the order goes to an admin automatically in</Deadline>
          <DisputeBox id={o.id} />
        </Panel>
      )
    case 'DELIVERED':
      return <ConfirmReceipt data={data} />
    case 'COMPLETED':
      return (
        <Panel tone="done" icon={CircleCheck} title="Trade completed">
          <p>You received <b className={amt}>{fmt(win?.receiveAmount)} USDT</b> on {to}. Thanks for trading.</p>
          <div><Button asChild variant="outline" size="sm"><Link to="/orders/new">Post another order</Link></Button></div>
        </Panel>
      )
    case 'DISPUTED':
      return (
        <Panel tone="warning" icon={Scale} title="An admin is reviewing this order">
          <p>The dispute is open. The admin will either release the escrow to the trader or refund your locked funds. You will get an email when it is decided.</p>
        </Panel>
      )
    case 'REFUNDED':
      return (
        <Panel tone="closed" icon={Undo2} title="Refunded">
          <p>An admin refunded your locked funds.</p>
          <div><Button asChild variant="outline" size="sm"><Link to="/orders/new">Post a new order</Link></Button></div>
        </Panel>
      )
    case 'CANCELLED':
    case 'EXPIRED':
      return (
        <Panel tone="closed" icon={o.status === 'EXPIRED' ? TimerOff : Ban} title={o.status === 'EXPIRED' ? 'This order expired' : 'This order was cancelled'}>
          <p>{o.status === 'EXPIRED' ? 'No bid was accepted before the deadline.' : 'It closed before any funds were locked.'} Nothing was taken from you.</p>
          <div><Button asChild size="sm"><Link to="/orders/new">Post a new order</Link></Button></div>
        </Panel>
      )
  }
}

function LockFunds({ data }: { data: OrderDetail }) {
  const { order: o, escrow, walletPay, demo } = data
  const [tx, setTx] = useState('')
  const lock = useOrderAction(o.id, () => api.lock(o.id, tx.trim()), { inlineError: true })
  const from = CHAINS[o.fromChain]
  const escrowOk = !!escrow && from.valid(escrow)
  return (
    <Panel tone="action" icon={LockKeyhole} title="Lock your funds in escrow">
      <Deadline to={o.expiresAt}>Lock within</Deadline>
      <div>
        <StepTitle n={1}>Send exactly <b className={amt}>{fmt(o.amount)} USDT</b> ({from.standard}) on <b>{from.label}</b> to the escrow address</StepTitle>
        {escrowOk
          ? <AddressBox value={escrow} what="escrow address" />
          : demo
            ? <Notice tone="warning">No escrow wallet is set up in demo mode, so do not send anything. Type any 8 or more letters and digits as the hash below to continue.</Notice>
            : <Notice tone="danger" role="alert">The escrow address is not set up correctly. Do not send funds; contact support.</Notice>}
        {walletPay && (
          <Suspense fallback={null}>
            <PayWithWallet pay={walletPay} amount={o.amount} onHash={setTx} />
          </Suspense>
        )}
      </div>
      <div>
        <StepTitle n={2}>Paste the transaction hash so it can be verified</StepTitle>
        <TxForm label="Transaction hash" cta="Verify and lock funds" value={tx} onChange={setTx} onSubmit={() => lock.mutate()} pending={lock.isPending} error={lock.error} />
      </div>
      <CancelOrder id={o.id} />
    </Panel>
  )
}

function ConfirmReceipt({ data }: { data: OrderDetail }) {
  const { order: o, win, network } = data
  const [open, setOpen] = useState(false)
  const confirm = useOrderAction(o.id, () => api.confirm(o.id))
  return (
    <Panel tone="action" icon={PackageCheck} title="Confirm you received the funds">
      <p>{win?.traderName ?? 'The trader'} reports sending <b className={amt}>{fmt(win?.receiveAmount)} USDT</b> to your {CHAINS[o.toChain].label} address. Check your wallet, then confirm.</p>
      {o.deliverTx && (
        <p className="flex flex-wrap items-center justify-between gap-x-4 border-y border-rule py-1.5 text-[13px] text-ink-2">Delivery transaction <CopyValue value={o.deliverTx} what="transaction hash" short href={txUrl(o.toChain, o.deliverTx, network)} className="text-ink" /></p>
      )}
      <div><Button onClick={() => setOpen(true)}><CircleCheck /> I received the funds</Button></div>
      <ConfirmDialog
        open={open} onOpenChange={setOpen} title="Confirm receipt?"
        description={<>This completes the trade and releases your escrowed <b className={amt}>{fmt(o.amount)} USDT</b> to the trader. It cannot be undone, so make sure the {fmt(win?.receiveAmount)} USDT is in your wallet first.</>}
        confirmLabel="Yes, I received it" cancelLabel="Not yet"
        loading={confirm.isPending} onConfirm={() => confirm.mutate(undefined, { onSettled: () => setOpen(false) })}
      />
      <DisputeBox id={o.id} />
    </Panel>
  )
}

// ── Traders ──

function TraderPanel({ data }: { data: OrderDetail }) {
  const user = useUser()
  const { order: o, isWinner, myBid, win, payout } = data
  if (o.status === 'OPEN') return <BidForm data={data} />
  if (!isWinner) {
    const stopped = o.status === 'CANCELLED' || o.status === 'EXPIRED'
    return (
      <Panel tone="closed" icon={CircleSlash} title={stopped ? 'This order is closed' : myBid ? 'Another bid was accepted' : 'No longer open for bids'}>
        <p>{stopped ? 'It ended before a trade was agreed.' : myBid ? 'The user chose a different trader for this order.' : 'The user has already accepted a bid.'} There is nothing for you to do here.</p>
        <div><Button asChild variant="outline" size="sm"><Link to="/dashboard">Back to open orders</Link></Button></div>
      </Panel>
    )
  }
  const payoutChain = CHAINS[o.fromChain].label
  const payoutAddress = o.fromChain === 'ethereum' ? user.ethAddress : user.solAddress
  switch (o.status) {
    case 'ACCEPTED':
      return (
        <Panel tone="waiting" icon={Trophy} title="You won this order">
          <p>The user accepted your bid of <b className={amt}>{fmt(win?.receiveAmount)} USDT</b>. Wait for the funds-locked email before sending anything.</p>
          <Deadline to={o.expiresAt}>The user has this long left to lock funds</Deadline>
        </Panel>
      )
    case 'LOCKED':
      return <Deliver data={data} />
    case 'DELIVERED':
      return (
        <Panel tone="waiting" icon={Hourglass} title="Waiting for the user to confirm">
          <p>Your delivery is recorded. Once the user confirms, your payout of <b className={amt}>{fmt(payout)} USDT</b> is released from escrow. If they do not respond, open a dispute.</p>
          <DisputeBox id={o.id} />
        </Panel>
      )
    case 'COMPLETED':
      return (
        <Panel tone="done" icon={o.payoutTx ? CircleCheck : HandCoins} title={o.payoutTx ? 'Completed and paid' : 'Completed: payout on its way'}>
          <p>Your payout of <b className={amt}>{fmt(payout)} USDT</b> {o.payoutTx ? 'was sent.' : `is pending from the admin, on ${payoutChain}.`}</p>
          {!o.payoutTx && !payoutAddress && (
            <Notice tone="warning">You have no {payoutChain} address saved, so the admin does not know where to pay. <Link to="/profile" className={inlineLink}>Add it to your profile</Link>.</Notice>
          )}
        </Panel>
      )
    case 'DISPUTED':
      return (
        <Panel tone="warning" icon={Scale} title="An admin is reviewing this order">
          <p>The dispute is open. The admin will either release the escrow to you or refund the user. You will get an email when it is decided.</p>
        </Panel>
      )
    case 'REFUNDED':
      return <Panel tone="closed" icon={Undo2} title="Refunded to the user"><p>An admin resolved the dispute by returning the locked funds to the user.</p></Panel>
    default:
      return <Panel tone="closed" icon={CircleSlash} title="This order is closed"><p>It was cancelled before funds were locked. Do not send anything.</p></Panel>
  }
}

function BidForm({ data }: { data: OrderDetail }) {
  const { order: o, myBid, best, feePercent } = data
  const [amount, setAmount] = useState(myBid ? String(myBid.receiveAmount) : '')
  const [note, setNote] = useState(myBid?.note ?? '')
  const [touched, setTouched] = useState(false)
  const closed = useRemaining(o.expiresAt) === 0
  const bid = useOrderAction(o.id, () => api.bid(o.id, { receiveAmount: Number(amount), note: note.trim() }), { inlineError: true })

  const value = Number(amount)
  const inRange = DECIMAL.test(amount) && value >= o.minReceive && value <= o.amount
  const rangeError = touched && !inRange ? `Your bid must be between ${fmt(o.minReceive)} and ${fmt(o.amount)} USDT.` : undefined
  const escrowPayout = o.amount * (1 - feePercent / 100)
  const margin = Number((escrowPayout - value).toFixed(6))
  const leading = !!myBid && best !== null && myBid.receiveAmount >= best

  return (
    <Panel tone={closed ? 'closed' : 'action'} icon={Gavel} title={closed ? 'Bidding has closed' : myBid ? 'Improve your bid' : 'Place your bid'}>
      <p>
        Offer how much USDT you will deliver on {CHAINS[o.toChain].label}. A higher number is a better deal for the user.{' '}
        {best === null ? 'There are no bids yet.' : <>The best bid so far is <b className={amt}>{fmt(best)} USDT</b>{leading && <span className="text-ledger"> (yours)</span>}.</>}
      </p>
      {closed ? <p className="text-ink-3">The deadline has passed. This page will update in a moment.</p> : (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setTouched(true); if (inRange) bid.mutate() }} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="You will deliver" error={rangeError ?? (bid.isError ? errorMessage(bid.error) : undefined)} hint={`From ${fmt(o.minReceive)} to ${fmt(o.amount)} USDT.`}>
              {(a11y) => (
                <InputWithSuffix
                  {...a11y} suffix="USDT" inputMode="decimal" autoComplete="off" placeholder={String(o.minReceive)}
                  value={amount} onChange={(e) => setAmount(cleanDecimal(e.target.value))} onBlur={() => setTouched(true)}
                  className="num text-[17px] font-medium"
                />
              )}
            </Field>
            <Field label="Note for the user" aside="optional">
              {(a11y) => <Input {...a11y} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. delivery within 5 minutes" />}
            </Field>
          </div>
          {inRange && (
            <dl className="grid border-t border-rule text-[13px]">
              <div className="flex items-baseline justify-between gap-4 border-b border-rule py-2"><dt className="text-ink-2">You receive from escrow (after the {fmtPercent(feePercent)}% fee)</dt><dd className="num whitespace-nowrap text-ink">{fmt(Number(escrowPayout.toFixed(6)))} USDT</dd></div>
              <div className="flex items-baseline justify-between gap-4 py-2"><dt className="text-ink-2">You deliver</dt><dd className="num whitespace-nowrap text-ink">{fmt(value)} USDT</dd></div>
              {/* The total sits under the accounting double rule: two hairlines 3px apart. */}
              <div className="flex items-baseline justify-between gap-4 border-t-[5px] border-double border-rule-strong pt-2">
                <dt className="font-medium text-ink">Your estimated margin</dt>
                <dd className={cn('num whitespace-nowrap font-medium', margin < 0 ? 'text-negative' : 'text-ink')}>{margin > 0 ? '+' : ''}{fmt(margin)} USDT</dd>
              </div>
            </dl>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" loading={bid.isPending}><Send /> {myBid ? 'Update bid' : 'Place bid'}</Button>
            <span className="text-[13px] text-ink-3">You can change your bid until the user accepts one.</span>
          </div>
          <Deadline to={o.expiresAt}>Bidding closes in</Deadline>
        </form>
      )}
    </Panel>
  )
}

function Deliver({ data }: { data: OrderDetail }) {
  const { order: o, win, deliveryMinutes } = data
  const [tx, setTx] = useState('')
  const deliver = useOrderAction(o.id, () => api.deliver(o.id, tx.trim()), { inlineError: true })
  const to = CHAINS[o.toChain]
  return (
    <Panel tone="action" icon={Send} title="Deliver now">
      <Deadline to={o.expiresAt}>Deliver within</Deadline>
      <div>
        <StepTitle n={1}>The user's funds are locked. Send <b className={amt}>{fmt(win?.receiveAmount)} USDT</b> ({to.standard}) on <b>{to.label}</b> to</StepTitle>
        <AddressBox value={o.destAddress} what="destination address" />
      </div>
      <div>
        <StepTitle n={2}>Paste the transaction hash so it can be verified</StepTitle>
        <TxForm label="Transaction hash" cta="Submit delivery" value={tx} onChange={setTx} onSubmit={() => deliver.mutate()} pending={deliver.isPending} error={deliver.error} />
      </div>
      <p className="text-[13px] text-ink-3">The delivery window is {formatMinutes(deliveryMinutes)} from the moment the funds were locked. Missing it sends the order to an admin.</p>
      <DisputeBox id={o.id} />
    </Panel>
  )
}

// ── Admins ──

function AdminPanel({ data }: { data: OrderDetail }) {
  const { order: o, win, payout, adminInfo } = data
  const [tx, setTx] = useState('')
  const [confirming, setConfirming] = useState<'complete' | 'refund' | null>(null)
  const decision = useLast(confirming)
  const resolve = useOrderAction(o.id, (decision: 'complete' | 'refund' | 'payout') => api.adminResolve(o.id, { decision, tx: tx.trim() }), { inlineError: true })
  const chain = CHAINS[o.fromChain].label
  const trader = win?.traderName ?? 'the trader'

  if (o.status === 'DISPUTED') {
    return (
      <Panel tone="action" icon={Gavel} title="Resolve this dispute">
        {o.disputeReason && <Notice tone="warning" title="Reason given">{o.disputeReason}</Notice>}
        <p>Decide who gets the <b className={amt}>{fmt(o.amount)} USDT</b> held in escrow on {chain}. Paying the trader marks the order completed (you then record the payout); refunding closes it.</p>
        <SettleAddress label={`${o.userName ?? 'User'}'s refund address`} value={adminInfo?.refundAddress} email={adminInfo?.userEmail} chain={chain} />
        <Field label="Refund transaction hash" aside="only for a refund, optional" error={resolve.isError ? errorMessage(resolve.error) : undefined}>
          {(a11y) => <Input {...a11y} value={tx} onChange={(e) => setTx(e.target.value)} placeholder="Paste the refund transaction hash" className="font-mono text-sm" spellCheck={false} autoComplete="off" />}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setConfirming('complete')}><BadgeCheck /> Pay trader</Button>
          <Button variant="outline" onClick={() => setConfirming('refund')}><Undo2 /> Refund user</Button>
        </div>
        <ConfirmDialog
          open={confirming !== null} onOpenChange={(open) => { if (!open) setConfirming(null) }}
          title={decision === 'refund' ? 'Refund the user?' : 'Rule for the trader?'}
          description={decision === 'refund'
            ? <>The order is closed as refunded and the user is emailed. {tx.trim() ? 'The refund transaction you entered is recorded.' : 'No refund transaction is recorded; you can still send it afterwards.'}</>
            : <>The order is marked completed and {trader} is emailed that the payout of {fmt(payout)} USDT is coming. You record the payout transaction next.</>}
          confirmLabel={decision === 'refund' ? 'Refund user' : 'Pay trader'}
          loading={resolve.isPending}
          onConfirm={() => { if (confirming) resolve.mutate(confirming, { onSettled: () => setConfirming(null) }) }}
        />
      </Panel>
    )
  }
  if (o.status === 'COMPLETED' && !o.payoutTx) {
    return (
      <Panel tone="action" icon={HandCoins} title="Payout due">
        <p>Send <b className={amt}>{fmt(payout)} USDT</b> to {trader} from the {chain} escrow, then record the transaction. The {fmt(o.fee)} USDT platform fee stays in escrow.</p>
        <SettleAddress label={`${trader}'s payout address`} value={adminInfo?.payoutAddress} email={adminInfo?.traderEmail} chain={chain} />
        <TxForm label="Payout transaction hash" cta="Record payout" value={tx} onChange={setTx} onSubmit={() => resolve.mutate('payout')} pending={resolve.isPending} error={resolve.error} />
      </Panel>
    )
  }
  return (
    <Panel tone={o.status === 'COMPLETED' ? 'done' : 'waiting'} icon={ShieldCheck} title="No admin action needed">
      <p>{o.status === 'COMPLETED' ? 'This trade is complete and the payout is recorded.' : 'You only need to step in if this order is disputed or a payout becomes due. It will then appear on the overview.'}</p>
    </Panel>
  )
}

/** Where an admin should send money for this order: the party's saved address on the escrow chain. */
function SettleAddress({ label, value, email, chain }: { label: string; value: string | null | undefined; email: string | null | undefined; chain: string }) {
  return (
    <div className="grid gap-1.5">
      <p className="text-[13px] font-medium text-ink">{label} <span className="font-normal text-ink-3">({chain})</span></p>
      {value
        ? <AddressBox value={value} />
        : <Notice tone="warning">No {chain} address is saved on their profile.{email && <> Ask them at <a href={`mailto:${email}`} className={inlineLink}>{email}</a>.</>}</Notice>}
    </div>
  )
}

/** The "what happens next" card: the one thing this viewer can or must do with the order right now. */
export function ActionPanel({ data }: { data: OrderDetail }) {
  const user = useUser()
  if (user.role === 'admin') return <AdminPanel data={data} />
  if (data.isOwner) return <OwnerPanel data={data} />
  return <TraderPanel data={data} />
}
