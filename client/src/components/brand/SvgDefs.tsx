/** Shared SVG artwork (the mark and the flat token marks). Mounted once; used anywhere with <use href="#eth" />. */
export function SvgDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        {/* Solana's own gradient: the only gradient in the system, and only inside the Solana mark. */}
        <linearGradient id="g-sol" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#9945FF" /><stop offset="1" stopColor="#14F195" /></linearGradient>

        {/* The mark: the P, flat. Its counter is a true circle (a coin-sized hole) and the foot of the stem is
            torn off by a 1.25-unit gap, like a ticket stub. It takes the text colour of whatever uses it:
            ledger green on graphite (the default in <LogoMark>), paper ink on paper. */}
        <symbol id="logo" viewBox="0 0 24 24">
          <path fill="currentColor" fillRule="evenodd" d="M4 2h9.5a7 7 0 0 1 0 14H4zm9.25 4.25a2.75 2.75 0 1 0 0 5.5 2.75 2.75 0 0 0 0-5.5z" />
          <path fill="currentColor" d="M4 17.25h6V22H4z" />
        </symbol>

        {/* Ethereum, flat: one colour, the facets told apart by two strengths of it. */}
        <symbol id="eth" viewBox="0 0 256 417">
          <g style={{ fill: 'var(--coin-eth)' }}>
            <path opacity=".62" d="M127.96 0 0 212.32l127.96 75.64V0z" />
            <path d="m127.96 0 127.96 212.32-127.96 75.64V0z" />
            <path opacity=".62" d="M127.96 416.9V312.19L0 236.59z" />
            <path d="M127.96 312.19V416.9L256 236.59z" />
          </g>
        </symbol>

        <symbol id="sol" viewBox="0 0 398 312">
          <path fill="url(#g-sol)" d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z" />
          <path fill="url(#g-sol)" d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z" />
          <path fill="url(#g-sol)" d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z" />
        </symbol>

        {/* Tether, flat: the anodised green disc and the T. */}
        <symbol id="usdt" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="48" style={{ fill: 'var(--coin-usdt)' }} />
          <path fill="#F4FBF8" d="M24 24h52v12H56v8.3c11 .9 19 3.6 19 6.7s-8 5.8-19 6.7V78H44V57.7c-11-.9-19-3.6-19-6.7s8-5.8 19-6.7V36H24zm20 23.4c-7.5.6-12.6 2-12.6 3.6 0 2.1 8.3 3.8 18.6 3.8S68.6 53.1 68.6 51c0-1.6-5.1-3-12.6-3.6V53c-1.9.1-3.9.2-6 .2s-4.1-.1-6-.2z" />
        </symbol>
      </defs>
    </svg>
  )
}
