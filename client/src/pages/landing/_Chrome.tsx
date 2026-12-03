import { MotionConfig } from 'motion/react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { MonoLabel, Section } from '@/components/desk'
import { keys, queryClient } from '@/lib/query'
import type { Session } from '@/lib/types'
import DeskBar from './DeskBar'
import Footer from './Footer'
import OpenTicket from './OpenTicket'

// Development only: the page chrome (desk bar, closing band, footer) around tall stand-in sections that carry the
// real anchor ids, so the scroll-spy, the sticky bar and the footer can be checked before the full page exists.
//   /__preview?c=landing/_Chrome            the server's real settings
//   /__preview?c=landing/_Chrome&contact=1  pretend a contact email and all three social links are configured

const STANDINS: { id: string; n?: number; label?: string; height: number }[] = [
  { id: 'top', height: 760 },
  { id: 'price', n: 1, label: 'The price', height: 1100 },
  { id: 'settlement', n: 2, label: 'Settlement', height: 1600 },
  { id: 'clocks', n: 3, label: 'Deadlines', height: 900 },
  { id: 'fees', n: 4, label: 'Fees', height: 1000 },
  { id: 'escrow', n: 5, label: 'Escrow', height: 900 },
  { id: 'sides', n: 6, label: 'Two sides', height: 1000 },
  { id: 'record', n: 7, label: 'The record', height: 1200 },
  { id: 'scope', n: 8, label: 'Scope', height: 900 },
  { id: 'faq', n: 9, label: 'FAQ', height: 900 },
]

/** Puts a contact email and social links into the cached session, once, when asked to by the URL. */
function useFakeContact(on: boolean) {
  useState(() => {
    if (!on) return
    const session = queryClient.getQueryData<Session>(keys.session)
    if (!session) return
    queryClient.setQueryData<Session>(keys.session, {
      ...session,
      site: {
        ...session.site,
        contactEmail: 'desk@p2pswap.example',
        social: { discord: 'https://discord.example/p2pswap', twitter: 'https://twitter.example/p2pswap', github: 'https://github.example/p2pswap' },
      },
    })
  })
}

export default function ChromeSpecimen() {
  const [params] = useSearchParams()
  useFakeContact(params.get('contact') === '1')
  return (
    <MotionConfig reducedMotion="user">
      <DeskBar />
      <main id="main">
        {STANDINS.map((s) => (
          <Section key={s.id} id={s.id} n={s.n} label={s.label} rule={s.id !== 'top'}>
            <div style={{ height: s.height - 216 }} className="border border-dashed border-rule p-6">
              <MonoLabel>Stand-in · #{s.id}</MonoLabel>
            </div>
          </Section>
        ))}
        <OpenTicket />
      </main>
      <Footer />
    </MotionConfig>
  )
}
