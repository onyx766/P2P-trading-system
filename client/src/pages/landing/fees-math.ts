// The arithmetic behind the § 4 settlement statement (fees.md), kept apart from the markup so it can be read
// on its own. Everything is worked in whole cents, so the three nets always sum to exactly zero.

/** The statement for one order amount, fee and accepted bid. All amounts in USDT, rounded to cents. */
export interface Statement {
  amount: number
  bid: number
  /** Platform fee: amount × feePercent ÷ 100. */
  fee: number
  /** What escrow pays the trader: amount − fee. Also the trader's break-even bid. */
  traderPaid: number
  /** bid − amount (never positive, because the bid is at most the amount). */
  userNet: number
  /** amount − fee − bid. Negative when the bid is above break-even. */
  traderNet: number
  /** The fee. */
  platformNet: number
  /** The user's cost as a percentage of the amount (0.8 for 8.00 on 1,000.00). */
  userCostPercent: number
}

const toCents = (n: number) => Math.round(n * 100)

/** Works out the statement. The caller passes an amount and bid that are already clamped. */
export function statement(amount: number, bid: number, feePercent: number): Statement {
  const a = toCents(amount)
  const b = toCents(bid)
  const fee = Math.round((a * feePercent) / 100)
  return {
    amount: a / 100,
    bid: b / 100,
    fee: fee / 100,
    traderPaid: (a - fee) / 100,
    userNet: (b - a) / 100,
    traderNet: (a - fee - b) / 100,
    platformNet: fee / 100,
    userCostPercent: a > 0 ? ((a - b) / a) * 100 : 0,
  }
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Rounds to cents, avoiding float noise such as 991.9999999. */
export const cents = (n: number) => Math.round(n * 100) / 100

/**
 * The range of the bid slider: 97% to 100% of the amount (reaching lower only if a large fee puts break-even below
 * 97%), and a step that gives about a hundred stops across it, never finer than a cent.
 */
export function sliderRange(amount: number, breakEven: number): { min: number; max: number; step: number } {
  const low = Math.min(amount * 0.97, breakEven - amount * 0.005)
  const span = Math.max(0.01, amount - low)
  const step = Math.max(0.01, 10 ** Math.floor(Math.log10(span / 100)))
  const min = Math.max(0, cents(Math.floor(low / step) * step))
  return { min, max: amount, step: cents(step) || 0.01 }
}

/** Keeps only what can be part of an amount with at most two decimals: "1,0a00.129" -> "1000.12". */
export function cleanAmount(raw: string): string {
  const [whole, ...rest] = raw.replace(/[^\d.]/g, '').split('.')
  const trimmed = whole.replace(/^0+(?=\d)/, '').slice(0, 9)
  return rest.length ? `${trimmed}.${rest.join('').slice(0, 2)}` : trimmed
}

/** The number in a typed amount, or null when there is none yet. */
export function parseAmount(text: string): number | null {
  const bare = text.replace(/,/g, '')
  if (!/\d/.test(bare)) return null
  const n = Number(bare)
  return Number.isFinite(n) ? n : null
}
