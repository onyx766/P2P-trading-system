// Development only: counters the probe tool reads, to prove that a stage stops drawing when it should.
// window.__stages[name] = { frames, frameloop, playing, dpr, calls, triangles }. Every caller is behind
// import.meta.env.DEV, so production builds drop this module.

/** The dev-only record of one stage (created on first use). */
export function devRecord(name: string): Record<string, unknown> {
  const w = window as Window & { __stages?: Record<string, Record<string, unknown>> }
  w.__stages ??= {}
  return (w.__stages[name] ??= {})
}
