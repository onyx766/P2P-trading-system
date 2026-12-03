import { Menu, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Dialog } from 'radix-ui'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { LogoMark } from '@/components/brand/Logo'
import { Container, Tag } from '@/components/desk'
import { Button } from '@/components/ui/button'
import { useDemoMode, useSite } from '@/hooks/use-session'
import { cn } from '@/lib/utils'

// The desk bar: the page's toolbar. A skip link, the demo-mode strip (only on demo deployments), then a sticky
// 56px bar (52px under 1024px) with the mark in the margin rail, the section links with one shared underline that
// follows the section in view, and the two account actions. Under 1024px the links move into a sheet that drops
// from the top.

/** A section link: the anchor it points to, its § number (for the phone sheet) and the sections that light it. */
interface NavLink {
  label: string
  href: string
  n: number
  /** Section ids whose presence in view underlines this link. */
  lights: string[]
}

const LINKS: NavLink[] = [
  { label: 'How it works', href: '#price', n: 1, lights: ['price', 'settlement', 'clocks'] },
  { label: 'Escrow', href: '#escrow', n: 5, lights: ['escrow'] },
  { label: 'Fees', href: '#fees', n: 4, lights: ['fees'] },
  { label: 'For traders', href: '#sides', n: 6, lights: ['sides'] },
  { label: 'FAQ', href: '#faq', n: 9, lights: ['faq'] },
]

/** In the sheet each row carries its § number, so the rows read in page order. */
const SHEET_LINKS = [...LINKS].sort((a, b) => a.n - b.n)

/** Every anchor of the page, in page order. Only some of them light a link; the rest switch the underline off. */
const SECTION_IDS = ['top', 'price', 'settlement', 'clocks', 'fees', 'escrow', 'sides', 'record', 'scope', 'faq', 'open']

const EASE = 'cubic-bezier(0.2, 0, 0, 1)'

/**
 * Which section is under the reading line (a thin band 35% down the window), from an IntersectionObserver.
 * Sections arrive late (they are loaded lazily), so a MutationObserver picks up ids as they appear.
 * Returns null when the line is over anything that is not one of the page's sections (the footer, for example).
 */
function useSectionInView(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const crossing = new Map<string, boolean>()
    const observed = new Map<string, Element>()
    const pick = () => {
      // Sections touch, so normally exactly one crosses the line; on a tie the later one has just arrived.
      let found: string | null = null
      for (const id of ids) if (crossing.get(id)) found = id
      setActive(found)
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) crossing.set(entry.target.id, entry.isIntersecting)
        pick()
      },
      { rootMargin: '-35% 0px -64% 0px' },
    )
    const sync = () => {
      for (const id of ids) {
        const el = document.getElementById(id)
        const prev = observed.get(id)
        if (el === prev) continue
        if (prev) io.unobserve(prev)
        crossing.delete(id)
        if (el) {
          io.observe(el)
          observed.set(id, el)
        } else observed.delete(id)
      }
    }
    sync()
    let frame = 0
    const mo = new MutationObserver(() => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        sync()
      })
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      cancelAnimationFrame(frame)
      mo.disconnect()
      io.disconnect()
    }
  }, [ids])
  return active
}

/** True once the page has scrolled past `offset` pixels. */
function useScrolledPast(offset: number): boolean {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > offset)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [offset])
  return past
}

/** The mark and the wordmark, pointing at the top of the page. The wordmark is screen-reader-only under 380px. */
function BarLogo({ className }: { className?: string }) {
  return (
    <a href="#top" className={cn('flex items-center gap-2 whitespace-nowrap rounded-sm text-base font-semibold tracking-[-0.01em] text-ink', className)}>
      <LogoMark className="size-[22px]" />
      <span className="max-[379px]:sr-only">P2P Swap</span>
    </a>
  )
}

/** The thin caution strip above the bar on demo deployments (amendment 3). */
function DemoStrip() {
  return (
    <div className="border-b border-rule bg-background">
      <Container className="flex min-h-8 items-center gap-3 py-1.5">
        <Tag variant="caution" className="border-dashed">Demo</Tag>
        <p className="text-[13px] leading-[1.4] text-caution">This deployment runs in demo mode: transfers are not checked on-chain.</p>
      </Container>
    </div>
  )
}

/** The phone and tablet menu: a sheet that drops from the top, with ruled section rows and the account actions. */
function MenuSheet({ contact }: { contact?: string }) {
  const [open, setOpen] = useState(false)
  // The section a row asked for; we go there after the sheet has closed and the page can scroll again.
  const pending = useRef<string | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const closer = useRef<HTMLButtonElement>(null)

  const go = (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    event.preventDefault()
    pending.current = href
    setOpen(false)
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          ref={opener}
          type="button"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="relative -mr-2 grid size-10 shrink-0 cursor-pointer place-items-center rounded-md text-ink-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-ink"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/65 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 duration-200" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Focus the close button ourselves, without letting the browser scroll the page behind the sheet.
            event.preventDefault()
            closer.current?.focus({ preventScroll: true })
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const href = pending.current
            pending.current = null
            if (!href) {
              // Escape, the close button or a tap outside: focus goes back to the menu button. Without
              // preventScroll the browser may scroll to "reveal" the button, which lives in a sticky bar.
              opener.current?.focus({ preventScroll: true })
              return
            }
            // Wait one frame so the scroll lock is gone before the page moves.
            requestAnimationFrame(() => {
              document.getElementById(href.slice(1))?.scrollIntoView({ block: 'start' })
              history.replaceState(null, '', href)
            })
          }}
          className={cn(
            'fixed inset-x-0 top-0 z-50 max-h-dvh overflow-y-auto border-b border-rule bg-surface-1 shadow-overlay outline-none',
            'duration-200 ease-[cubic-bezier(0.2,0,0,1)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
            'motion-safe:data-[state=closed]:slide-out-to-top-2 motion-safe:data-[state=open]:slide-in-from-top-2 motion-reduce:duration-[120ms]',
          )}
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          {/* The sheet's own top row repeats the bar, so the close button sits exactly where the menu button was. */}
          <Container className="flex h-[52px] items-center justify-between border-b border-rule">
            <BarLogo />
            <Dialog.Close
              ref={closer}
              aria-label="Close menu"
              className="relative -mr-2 grid size-10 cursor-pointer place-items-center rounded-md text-ink-2 transition-colors duration-[120ms] hover:bg-surface-2 hover:text-ink"
            >
              <X className="size-5" aria-hidden />
            </Dialog.Close>
          </Container>
          <Container className="pb-6">
            <nav aria-label="Sections">
              <ul>
                {SHEET_LINKS.map((link) => (
                  <li key={link.href} className="border-b border-rule">
                    <a
                      href={link.href}
                      onClick={(event) => go(event, link.href)}
                      className="flex h-[52px] items-baseline gap-4 pt-[15px] text-base leading-[22px] font-medium text-ink transition-colors duration-[120ms] hover:text-ledger"
                    >
                      <span className="w-9 shrink-0 font-mono text-[13px] font-medium text-ink-3">§ {link.n}</span>
                      {link.label}
                    </a>
                  </li>
                ))}
                {contact && (
                  <li className="border-b border-rule">
                    <a
                      href={`mailto:${contact}`}
                      className="flex h-[52px] items-baseline gap-4 pt-[15px] text-base leading-[22px] font-medium text-ink transition-colors duration-[120ms] hover:text-ledger"
                    >
                      <span className="w-9 shrink-0" aria-hidden />
                      Contact
                    </a>
                  </li>
                )}
              </ul>
            </nav>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Button asChild variant="outline" size="md" className="w-full">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild size="md" className="w-full">
                <Link to="/register">Create account</Link>
              </Button>
            </div>
          </Container>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** The desk bar, with the skip link and (on demo deployments) the demo strip above it. */
export default function DeskBar() {
  const demo = useDemoMode()
  const contact = useSite()?.contactEmail?.trim() || undefined
  const inView = useSectionInView(SECTION_IDS)
  const ruled = useScrolledPast(24)
  const reduced = useReducedMotion()
  const current = inView ? LINKS.find((link) => link.lights.includes(inView)) : undefined

  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-md border border-rule bg-surface-2 text-sm font-medium text-ink shadow-overlay focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-[60] focus:px-4 focus:py-2.5"
      >
        Skip to content
      </a>
      {demo && <DemoStrip />}
      <header className="sticky top-0 z-40 h-[52px] bg-background/94 lg:h-14">
        <Container className="flex h-full items-center">
          <div className="flex shrink-0 items-center lg:mr-10 xl:mr-0 xl:w-[148px]">
            <BarLogo />
          </div>

          <nav aria-label="Sections" className="hidden h-full lg:block">
            <ul className="flex h-full gap-7">
              {LINKS.map((link) => {
                const active = link === current
                return (
                  <li key={link.href} className="relative flex h-full items-center">
                    <a
                      href={link.href}
                      aria-current={active ? 'location' : undefined}
                      className={cn(
                        'rounded-sm text-sm font-medium transition-colors duration-[120ms] hover:text-ink',
                        active ? 'text-ink' : 'text-ink-2',
                      )}
                      style={{ transitionTimingFunction: EASE }}
                    >
                      {link.label}
                    </a>
                    {active && (
                      <motion.span
                        layoutId="desk-bar-underline"
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 z-10 h-0.5 bg-ledger"
                        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40 }}
                      />
                    )}
                  </li>
                )
              })}
              {contact && (
                <li className="flex h-full items-center">
                  <a href={`mailto:${contact}`} className="rounded-sm text-sm font-medium text-ink-2 transition-colors duration-[120ms] hover:text-ink">
                    Contact
                  </a>
                </li>
              )}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-3 lg:gap-4">
            <Link
              to="/login"
              className="relative rounded-sm text-sm font-medium whitespace-nowrap text-ink-2 transition-colors duration-[120ms] after:absolute after:-inset-x-2 after:-inset-y-3 hover:text-ink"
            >
              Sign in
            </Link>
            <Button asChild size="sm" className="h-[34px] px-3 lg:h-9 lg:px-3.5">
              <Link to="/register">Create account</Link>
            </Button>
            <div className="lg:hidden">
              <MenuSheet contact={contact} />
            </div>
          </div>
        </Container>
        {/* The bottom hairline appears once the page has moved, so the bar sits flush on the hero at rest. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-rule"
          style={{ opacity: ruled ? 1 : 0, transition: `opacity 160ms ${EASE}` }}
        />
      </header>
    </>
  )
}
