/** Shared SVG artwork (token marks, logo, gradients). Mounted once; used anywhere with <use href="#eth" />. */
export function SvgDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
      <defs>
        <linearGradient id="g-eth-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a5b4ff" /><stop offset="1" stopColor="#5b5bf0" /></linearGradient>
        <linearGradient id="g-eth-b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c83ff" /><stop offset="1" stopColor="#3b2fc9" /></linearGradient>
        <linearGradient id="g-sol" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#9945ff" /><stop offset=".55" stopColor="#43b4ca" /><stop offset="1" stopColor="#19fb9b" /></linearGradient>
        <radialGradient id="g-usdt" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#5ff0c5" /><stop offset=".55" stopColor="#1aa682" /><stop offset="1" stopColor="#0b5e4b" /></radialGradient>
        <linearGradient id="g-logo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5ef3e3" /><stop offset="1" stopColor="#14b8a6" /></linearGradient>
        <linearGradient id="g-shield" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#67f5e6" /><stop offset="1" stopColor="#0e7490" /></linearGradient>
        <linearGradient id="g-arc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset=".5" stopColor="#5eead4" /><stop offset="1" stopColor="#22d3ee" stopOpacity=".2" /></linearGradient>
        <filter id="f-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>

        <symbol id="logo" viewBox="0 0 24 24">
          <path fill="url(#g-logo)" fillRule="evenodd" d="M4 2h9.5a7 7 0 0 1 0 14H10v6H4zm6 5v4h3.5a2 2 0 0 0 0-4z" />
          <path fill="#0b1324" opacity=".35" d="M4 16h6v6H4z" />
        </symbol>

        <symbol id="eth" viewBox="0 0 256 417">
          <path fill="url(#g-eth-a)" d="M127.96 0 0 212.32l127.96 75.64V0z" />
          <path fill="url(#g-eth-b)" d="m127.96 0 127.96 212.32-127.96 75.64V0z" />
          <path fill="url(#g-eth-a)" opacity=".8" d="M127.96 416.9V312.19L0 236.59z" />
          <path fill="url(#g-eth-b)" opacity=".8" d="M127.96 312.19V416.9L256 236.59z" />
          <path fill="#fff" opacity=".18" d="m0 212.32 127.96 75.64v-133.8z" />
        </symbol>

        <symbol id="sol" viewBox="0 0 398 312">
          <path fill="url(#g-sol)" d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z" />
          <path fill="url(#g-sol)" d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1z" />
          <path fill="url(#g-sol)" d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1z" />
        </symbol>

        <symbol id="usdt" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="48" fill="url(#g-usdt)" />
          <circle cx="50" cy="50" r="41" fill="none" stroke="#b6fbe6" strokeOpacity=".35" strokeWidth="2" />
          <path fill="#f0fffa" d="M24 24h52v12H56v8.3c11 .9 19 3.6 19 6.7s-8 5.8-19 6.7V78H44V57.7c-11-.9-19-3.6-19-6.7s8-5.8 19-6.7V36H24zm20 23.4c-7.5.6-12.6 2-12.6 3.6 0 2.1 8.3 3.8 18.6 3.8S68.6 53.1 68.6 51c0-1.6-5.1-3-12.6-3.6V53c-1.9.1-3.9.2-6 .2s-4.1-.1-6-.2z" />
        </symbol>
      </defs>
    </svg>
  )
}
