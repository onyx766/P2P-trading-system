import { MonoLabel, Reveal, Rule, Section, SectionHeader, plain, typo, useEnter, useTerms } from '@/components/desk'
import { cn } from '@/lib/utils'

// § 5 Escrow, stated plainly: who holds the money, who checks it and who releases it, in a purely typographic
// section. The larger statement headline, a seven-row ruled definition table that rules itself at reading pace,
// and one closing sentence on a caution rule.

/** One row of the definition table. Its rule draws when the row is 60% in view, then the words fade in. */
function Row({ label, children }: { label: string; children: string }) {
  const { ref, entered } = useEnter<HTMLDivElement>({ amount: 0.6 })
  return (
    <div ref={ref} className="relative py-7 md:grid md:grid-cols-11 md:items-baseline md:gap-x-6">
      <dt className="md:col-span-3">
        <Rule draw play={entered} duration={600} className="absolute inset-x-0 top-0" />
        <Reveal play={entered} from="none" duration={240} delay={360}>
          <MonoLabel className="md:text-[11.5px]">{label}</MonoLabel>
        </Reveal>
      </dt>
      <dd className="mt-2 md:col-span-8 md:mt-0">
        <Reveal play={entered} from="none" duration={240} delay={360}>
          <p className="text-[17px] leading-[1.5] text-ink md:text-[19px]">{children}</p>
        </Reveal>
      </dd>
    </div>
  )
}

/** § 5: the section. */
export default function Escrow() {
  const fee = plain(useTerms().feePercent)
  const rows: [string, string][] = [
    ['Held in', 'A platform wallet on the chain you send from: one address on Ethereum, one on Solana.'],
    ['Goes in', 'Only after you accept a bid, and only when you send it yourself. Posting, bidding and accepting move nothing.'],
    ['Checked', 'On-chain, by the platform. A transaction hash is accepted only if that transaction succeeded and moved at least the expected amount of USDT to the expected address. Each hash is accepted for one order only.'],
    ['Released', `After you confirm receipt, an admin pays the trader from escrow: the order amount less the ${fee}% fee.`],
    ['Refunded', 'When an admin decides a dispute in the user’s favour. A missed delivery deadline opens that review automatically.'],
    ['Disputes', 'While funds are locked, either side can open one with a written reason. An admin reviews the order and either pays the trader or refunds the user.'],
    ['Traders', 'Every trader account is approved by an admin before its first sign-in.'],
  ]
  return (
    <Section id="escrow" n={5} label="Escrow">
      <div className="grid grid-cols-12 gap-x-6">
        <SectionHeader
          size="statement"
          className="col-span-12 lg:col-span-10"
          title="Escrow here means a wallet the platform holds."
          lead="Not a smart contract, and not a wallet you control. When you lock funds you send them to an address P2P Swap operates, and an admin releases them. Better to know that before your first trade than after it."
        />
        <div className="col-span-12 mt-12 md:mt-16 lg:col-span-11">
          <dl>
            {rows.map(([label, statement]) => (
              <Row key={label} label={label}>{statement}</Row>
            ))}
          </dl>
          <Rule draw duration={600} />
          <p className={cn(typo.body, 'mt-7 border-l-2 border-caution pl-4 text-[17px] leading-[1.55] text-ink')}>
            While your funds are locked, the platform is holding them. Size your orders with that in mind.
          </p>
        </div>
      </div>
    </Section>
  )
}
