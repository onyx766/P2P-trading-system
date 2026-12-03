// Renders the posters of the landing page's 3D stages: each shot of the registry in client/src/three/Posters.tsx,
// photographed in headless Chrome on a transparent background and saved as WebP with alpha at 1x and 2x into
// client/src/assets/posters/ (<name>.webp and <name>@2x.webp). The stages pick the files up by name.
//
// Re-run it whenever a coin, the studio light, a camera or a time-zero pose changes: a poster that no longer matches
// its scene makes the hand-over to the live canvas visible.
//
// Usage (the app must be running in development mode, which serves the dev-only poster page):
//   node scripts/render-posters.mjs [baseUrl] [--only=hero,closing-wide] [--out=dir] [--quality=90]
// baseUrl defaults to http://localhost:3105. Chrome is /usr/bin/google-chrome unless CHROME_PATH says otherwise.
// WebGL runs in software here (SwiftShader), so a large shot can take a while; colours and geometry are the same.

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import puppeteer from 'puppeteer-core'

const args = process.argv.slice(2)
const flags = Object.fromEntries(args.filter((a) => a.startsWith('--')).map((a) => {
  const [key, ...value] = a.slice(2).split('=')
  return [key, value.length ? value.join('=') : true]
}))
const base = (args.find((a) => !a.startsWith('--')) ?? 'http://localhost:3105').replace(/\/+$/, '')
const chrome = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = flags.out ? path.resolve(String(flags.out)) : path.join(root, 'client/src/assets/posters')
const quality = Number(flags.quality ?? 90)
const only = typeof flags.only === 'string' ? new Set(flags.only.split(',')) : null
const TIMEOUT = 240_000

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--hide-scrollbars', '--force-color-profile=srgb', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

/** Opens a page and waits for `ready` (a function run in the page). Retries once: the dev server may reload a page. */
async function open(url, viewport, ready) {
  for (let attempt = 1; ; attempt++) {
    const page = await browser.newPage()
    page.setDefaultTimeout(TIMEOUT)
    const problems = []
    page.on('pageerror', (error) => problems.push(`[pageerror] ${error.message}`))
    page.on('console', (message) => { if (message.type() === 'error') problems.push(`[console] ${message.text()}`) })
    try {
      await page.setViewport(viewport)
      await page.goto(url, { waitUntil: 'load', timeout: TIMEOUT })
      const value = await page.waitForFunction(ready, { timeout: TIMEOUT, polling: 200 }).then((handle) => handle.jsonValue())
      return { page, value, problems }
    } catch (error) {
      await page.close()
      if (attempt >= 2) throw new Error(`${url}: ${error.message}\n${problems.join('\n')}`)
    }
  }
}

let failed = false
try {
  await mkdir(outDir, { recursive: true })

  // The list of shots comes from the page itself, so a new registry entry needs no change here.
  const listing = await open(`${base}/__preview?c=three/Posters`, { width: 800, height: 600 }, () => window.__posterShots)
  const shots = listing.value.filter((shot) => !only || only.has(shot.name))
  await listing.page.close()
  if (only) for (const name of only) if (!shots.some((shot) => shot.name === name)) throw new Error(`no shot named "${name}"`)

  for (const shot of shots) {
    for (const scale of [1, 2]) {
      const started = Date.now()
      const url = `${base}/__preview?c=three/Posters&shot=${encodeURIComponent(shot.name)}&w=${shot.w}&h=${shot.h}`
      const { page, problems } = await open(url, { width: shot.w, height: shot.h, deviceScaleFactor: scale }, () => document.documentElement.dataset.posterReady === '1')
      const image = await page.screenshot({ type: 'webp', quality, omitBackground: true, clip: { x: 0, y: 0, width: shot.w, height: shot.h } })
      await page.close()
      const file = path.join(outDir, `${shot.name}${scale === 2 ? '@2x' : ''}.webp`)
      await writeFile(file, image)
      const seconds = ((Date.now() - started) / 1000).toFixed(1)
      console.log(`${path.relative(root, file)}  ${shot.w * scale} x ${shot.h * scale}  ${(image.length / 1024).toFixed(0)} KB  ${seconds} s`)
      if (problems.length) { failed = true; console.error(problems.join('\n')) }
    }
  }
} catch (error) {
  failed = true
  console.error(error.message)
} finally {
  await browser.close()
}
process.exit(failed ? 1 : 0)
