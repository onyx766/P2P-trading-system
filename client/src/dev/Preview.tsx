import { createElement, lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import { useSearchParams } from 'react-router'

// Development only (this file is never part of a production build): show one component on its own page.
//   /__preview?c=landing/Hero      ->  client/src/pages/landing/Hero.tsx   (default export)
//   /__preview?c=three/Gallery     ->  client/src/three/Gallery.tsx
// Add &pad=1 for page padding, &h=600 to give the component a fixed-height box.
const modules = import.meta.glob<{ default: ComponentType }>(['../pages/landing/*.tsx', '../three/*.tsx'])

// One lazy wrapper per file, made once and kept, so a re-render never creates a new component type.
const lazies = new Map<string, LazyExoticComponent<ComponentType>>()
function componentFor(key: string) {
  if (!lazies.has(key) && modules[key]) lazies.set(key, lazy(modules[key]))
  return lazies.get(key) ?? null
}

export default function Preview() {
  const [params] = useSearchParams()
  const name = params.get('c') ?? ''
  const [dir, file] = name.split('/')
  const key = dir === 'landing' ? `../pages/landing/${file}.tsx` : `../three/${file}.tsx`
  const component = componentFor(key)
  if (!component) {
    return (
      <pre className="p-6 text-sm">
        Unknown component "{name}". Available:{'\n'}
        {Object.keys(modules).map((k) => k.replace('../pages/', '').replace('../', '').replace('.tsx', '')).join('\n')}
      </pre>
    )
  }
  const height = params.get('h')
  return (
    <div className={params.get('pad') ? 'p-8' : undefined} style={height ? { height: `${height}px` } : undefined} data-preview={name}>
      <Suspense fallback={<p className="p-6 text-sm">Loading…</p>}>
        {createElement(component)}
      </Suspense>
    </div>
  )
}
