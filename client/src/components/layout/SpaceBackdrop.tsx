import type { ReactNode } from 'react'
import { Starfield } from '../brand/Starfield'

/** The animated sky behind the landing and sign-in pages: gradient, starfield, and whatever planets are passed in.
    overflow-clip (not overflow-hidden): a hidden box is still a scroll container, so anchor jumps could scroll it
    sideways and shift the whole page; a clipped box cannot scroll. */
export function SpaceBackdrop({ children }: { children?: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-clip" aria-hidden>
      <div className="bg-space absolute inset-0" />
      <Starfield className="fixed inset-0 size-full" />
      {children}
    </div>
  )
}
