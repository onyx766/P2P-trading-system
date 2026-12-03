import { useState, type CSSProperties } from 'react'
import { Section, SectionHeader, plain, typo, usdt, useExampleOrder, useTerms } from '@/components/desk'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { useSite } from '@/hooks/use-session'
import { fmt } from '@/lib/format'
import { cn } from '@/lib/utils'

// § 9 Questions: the remaining objections, starting with the hardest one (who holds my money), as a hairline
// accordion beside a sticky heading block. Every number in the answers comes from the live terms or the example order.

/** A whole amount without decimals (992), otherwise with two (994.50). */
const amount = (n: number) => (Number.isInteger(n) ? fmt(n) : usdt(n))

// The height animation comes from the accordion's keyframes; these custom properties set its timing (240ms on the
// interface easing). They are registered as non-inherited, so they go on the content element itself. The global
// reduced-motion rule still shortens the animation to nothing.
const OPEN_TIMING = { '--tw-animation-duration': '240ms', '--tw-ease': 'cubic-bezier(0.2, 0, 0, 1)' } as CSSProperties

/** § 9: the section. */
export default function Faq() {
  const terms = useTerms()
  const order = useExampleOrder()
  const contactEmail = useSite()?.contactEmail?.trim()
  const [open, setOpen] = useState('q1')
  // The answer text fades in during the last 120ms of an opening, but not for the item that is open on load.
  const [touched, setTouched] = useState(false)

  const items: [string, string][] = [
    ['Who holds my USDT during a trade?', 'The platform does. After you accept a bid you send your USDT to an escrow wallet that P2P Swap operates, and an admin releases it: to the trader once you confirm receipt, or back to you if a dispute is decided in your favour. Before you lock, nothing of yours is held.'],
    ['What does a swap cost me?', `The difference between what you send and the bid you accept. On a ${amount(order.amount)} USDT order with an accepted bid of ${amount(order.accepted)}, that is ${amount(order.userCost)} USDT. The platform’s ${plain(terms.feePercent)}% fee comes out of the trader’s payout, not out of what you receive. Your own transfer to escrow also pays its network’s usual transaction fee.`],
    ['What if nobody bids, or the bids are too low?', 'Then you accept nothing. The order expires at the time you set, or you cancel it sooner. Nothing was locked, so nothing was taken.'],
    ['Can I cancel an order?', 'Yes, at any point before you lock funds, including after you have accepted a bid. Once funds are locked, the trade either completes or goes to a dispute.'],
    ['What if the trader does not deliver?', `The trader has ${plain(terms.deliveryMinutes)} minutes from the moment your funds are locked. If they miss it, the order is escalated to an admin automatically; the admin reviews it and refunds you if needed. You can also open a dispute yourself while funds are locked.`],
    ['How does a dispute end?', 'An admin reviews the order and decides one of two ways: the escrowed funds are paid to the trader, or they are refunded to the user.'],
    ['How does the platform know a transfer really happened?', 'You paste the transaction hash and the platform looks it up on-chain. It has to be a successful USDT transfer of at least the expected amount to the expected address, and each hash is accepted for one order only.'],
    ['Do I need a wallet extension?', 'No. You can paste addresses and transaction hashes by hand. If you have a browser wallet it can fill in your address (MetaMask and others on Ethereum, Phantom and others on Solana), and an Ethereum wallet can pay the escrow transfer for you.'],
    ['Which tokens and chains are supported?', 'USDT on Ethereum (ERC-20) and USDT on Solana (SPL), in either direction. Nothing else.'],
    // 5 minutes and 24 hours are the server's fixed bounds on an order's lifetime (src/routes/orders.js).
    ['How large can an order be, and how long can it stay open?', `From ${fmt(terms.minOrder)} to ${fmt(terms.maxOrder)} USDT per order, open for anywhere between 5 minutes and 24 hours.`],
    ['How do I become a trader?', 'Create an account and choose the trader role. An admin reviews every trader account, and you can sign in once yours is approved. After that you are emailed about new orders and can bid on any that are open.'],
  ]

  return (
    <Section id="faq" n={9} label="Questions">
      <div className="grid grid-cols-12 gap-x-6">
        <div className="col-span-12 lg:sticky lg:top-24 lg:col-span-4 lg:self-start">
          <SectionHeader title="Before your first order." />
          <p className={cn(typo.body, 'mt-5 max-w-[34rem] text-pretty md:mt-6')}>Short answers. The long versions are the sections above.</p>
          {contactEmail && (
            <p className={cn(typo.small, 'mt-6 max-w-[34rem]')}>
              Something not covered? Write to{' '}
              <a
                href={`mailto:${contactEmail}`}
                className="break-all rounded-sm text-ink underline decoration-rule-strong underline-offset-4 transition-colors duration-[120ms] hover:text-ledger hover:decoration-ledger"
              >
                {contactEmail}
              </a>
              .
            </p>
          )}
        </div>

        <div className="col-span-12 mt-10 md:mt-12 lg:col-span-8 lg:mt-0">
          <Accordion
            type="single"
            collapsible
            value={open}
            onValueChange={(value) => {
              setTouched(true)
              setOpen(value)
            }}
          >
            {items.map(([question, answer], i) => (
              <AccordionItem key={question} value={`q${i + 1}`} className="border-t border-b-0 last:border-b">
                <AccordionTrigger
                  className={cn(
                    'min-h-14 gap-6 py-4 text-[17px] leading-[1.35] md:min-h-16 md:text-lg',
                    // The icon is ink at rest and turns ledger green on hover: the only hover change.
                    '[&>svg]:text-ink hover:[&>svg]:text-ledger',
                  )}
                >
                  {question}
                </AccordionTrigger>
                <AccordionContent
                  style={OPEN_TIMING}
                  className={cn(
                    'max-w-[44em] pb-6 text-base leading-[1.6] text-ink-2',
                    touched && 'motion-safe:animate-in motion-safe:fade-in motion-safe:animation-duration-[120ms] motion-safe:delay-[120ms] motion-safe:fill-mode-backwards',
                  )}
                >
                  {answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </Section>
  )
}
