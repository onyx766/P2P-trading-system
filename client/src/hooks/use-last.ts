import { useState } from 'react'

/** Remembers the last non-null value. A dialog that is closing can keep showing what it was about while it
    fades out, instead of flashing empty text for a moment. */
export function useLast<T>(value: T | null): T | null {
  const [last, setLast] = useState(value)
  if (value !== null && value !== last) setLast(value)
  return value ?? last
}
