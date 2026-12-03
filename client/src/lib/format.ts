const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const percent = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

/** 1234.5 -> "1,234.5" (up to 6 decimals, the precision of USDT). */
export const fmt = (n: number | null | undefined) => number.format(Number(n || 0))
/** 1234567 -> "1.2M", for headline figures. Small numbers stay exact. */
export const fmtCompact = (n: number) => (Math.abs(n) >= 100_000 ? compact.format(n) : fmt(n))
/** 0.5 -> "0.5". */
export const fmtPercent = (n: number) => percent.format(n)

/** "0x1234abcd...ef12" style shortening for addresses and transaction hashes. */
export function shorten(value: string, head = 8, tail = 6) {
  return value.length > head + tail + 1 ? `${value.slice(0, head)}…${value.slice(-tail)}` : value
}

const dayTime = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
const dayOnly = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const timeOnly = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' })
const full = new Intl.DateTimeFormat(undefined, { dateStyle: 'full', timeStyle: 'long' })

/** "Dec 2, 14:32" in the reader's own time zone. */
export const formatDateTime = (iso: string) => dayTime.format(new Date(iso))
export const formatDate = (iso: string) => dayOnly.format(new Date(iso))
export const formatTime = (iso: string) => timeOnly.format(new Date(iso))
/** Long form with the time zone, for tooltips. */
export const formatFull = (iso: string) => full.format(new Date(iso))

/** "just now", "5 min ago", "3 h ago", then a date. */
export function timeAgo(iso: string, now: number) {
  const seconds = Math.round((now - new Date(iso).getTime()) / 1000)
  if (seconds < 45) return 'just now'
  if (seconds < 3600) return `${Math.max(1, Math.round(seconds / 60))} min ago`
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h ago`
  if (seconds < 7 * 86400) return `${Math.round(seconds / 86400)} d ago`
  return formatDate(iso)
}

/** Time left as a clock: "14:32" under an hour, "2h 05m" under a day, "3d 4h" beyond. */
export function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const d = Math.floor(total / 86400), h = Math.floor((total % 86400) / 3600), m = Math.floor((total % 3600) / 60), s = total % 60
  const two = (n: number) => String(n).padStart(2, '0')
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${two(m)}m`
  return `${two(m)}:${two(s)}`
}

/** 90 -> "1 h 30 min", 45 -> "45 min", 1440 -> "24 h". */
export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60), m = minutes % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

/** "Ada Lovelace" -> "AL". */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}
