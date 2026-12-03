import type { ChangeEvent } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'

/** A positive amount with at most 6 decimals (USDT's precision), as typed text. */
export const DECIMAL = /^\d+(\.\d{1,6})?$/

/** Strips everything that cannot be part of an amount: "1,0a00.1234567" -> "1000.123456". */
export function cleanDecimal(raw: string) {
  const [whole, ...rest] = raw.replace(/,/g, '').replace(/[^\d.]/g, '').split('.')
  return rest.length ? `${whole}.${rest.join('').slice(0, 6)}` : whole
}

/** Wraps a react-hook-form field so only amount characters can be typed into it. */
export function decimalField(field: UseFormRegisterReturn) {
  return {
    ...field,
    inputMode: 'decimal' as const,
    autoComplete: 'off',
    onChange: (e: ChangeEvent<HTMLInputElement>) => {
      e.target.value = cleanDecimal(e.target.value)
      return field.onChange(e)
    },
  }
}

/** Trims float noise: 989.9999999 -> "990", 12.5 -> "12.5". */
export const toDecimalString = (n: number) => String(Number(n.toFixed(6)))
