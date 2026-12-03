// The type scale of "The Desk" (02-tokens-and-type.md) as ready-made class strings, so every section sets
// the same sizes. Phone first; `md` is tablet (768px), `lg` is desktop without the rail (1024px), `xl` is the
// full desktop scale (1280px). Merge with cn(), for example cn(typo.h3, 'mt-4').

/** Shared by every display headline: Plex Sans 500 at 94% width, in ink, never two-tone. */
const display = 'font-sans font-medium [font-stretch:94%] text-ink text-balance'

export const typo = {
  /** Hero H1: 40px on phones, 56px tablet, 64px at 1024px, then fluid up to 80px so short laptops get about 68px. */
  h1: `${display} text-[40px] leading-[1.02] tracking-[-0.03em] max-[379px]:text-[38px] md:text-[56px] md:leading-none lg:text-[64px] xl:text-[clamp(2.375rem,min(5.6vw,9.2svh),5rem)] xl:leading-[0.98] xl:tracking-[-0.035em]`,
  /** Statement H2 (escrow, closing band): 34 / 44 / 50 / 56px. */
  statement: `${display} text-[34px] leading-[1.08] tracking-[-0.025em] md:text-[44px] md:leading-[1.06] lg:text-[50px] xl:text-[56px] xl:leading-[1.04] xl:tracking-[-0.03em]`,
  /** Section H2: 30 / 36 / 40 / 44px. */
  h2: `${display} text-[30px] leading-[1.12] tracking-[-0.02em] md:text-[36px] md:leading-[1.1] lg:text-[40px] xl:text-[44px] xl:leading-[1.08] xl:tracking-[-0.025em]`,
  /** H3: 19px on phones, 22px from tablet. Add `xl:text-[28px]` on the two facing pages. */
  h3: 'font-sans text-[19px] font-medium leading-[1.3] tracking-[-0.01em] text-ink md:text-[22px] md:leading-[1.25]',
  /** Lead paragraph under a heading: 17px on phones, 19px from tablet. */
  lead: 'font-sans text-[17px] leading-[1.55] text-ink-2 md:text-[19px]',
  /** Body copy: 16px/1.6. */
  body: 'font-sans text-base leading-[1.6] text-ink-2',
  /** Small text: 14px/1.5. */
  small: 'font-sans text-sm leading-[1.5] text-ink-2',
  /** Captions under panels and figures: 13px/1.45. */
  caption: 'font-sans text-[13px] leading-[1.45] text-ink-3',
  /** Mono caps label: 11px on phones (never smaller), 11.5px from tablet, +0.07em. Word spaces are tightened as in
      the app's labels: a mono space is a whole cell, which reads as a double space between words. */
  label: 'font-mono text-[11px] font-medium uppercase leading-[1.3] tracking-[0.07em] text-ink-3 [word-spacing:-0.2em] md:text-[11.5px]',
  /** Mono data in tables and ladders: 15px/1.4. */
  data: 'font-mono text-[15px] leading-[1.4] tabular-nums text-ink',
  /** Mono value on a ticket row: 16px on phones, 17px from tablet, weight 500. */
  value: 'font-mono text-base font-medium leading-[1.4] tabular-nums text-ink md:text-[17px]',
} as const
