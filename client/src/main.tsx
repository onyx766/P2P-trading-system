import '@fontsource-variable/ibm-plex-sans/wdth.css' // weight 100-700 and width 75-100%
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './index.css'

import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { SvgDefs } from './components/brand/SvgDefs'
import { TooltipProvider } from './components/ui/tooltip'
import { queryClient } from './lib/query'
import { router } from './router'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={250}>
        <SvgDefs />
        <RouterProvider router={router} />
        <Toaster
          theme="dark"
          position="top-right"
          closeButton
          // Toasts are overlays: the opaque popover surface, a hairline, and the one permitted shadow.
          toastOptions={{ duration: 5000, style: { boxShadow: '0 16px 40px -12px rgb(0 0 0 / 0.6)' } }}
          // Sit just below the page header instead of covering its buttons.
          offset={{ top: 76, right: 20 }}
          mobileOffset={{ top: 72, left: 12, right: 12 }}
          style={{
            '--normal-bg': 'var(--popover)',
            '--normal-text': 'var(--popover-foreground)',
            '--normal-border': 'var(--rule)',
            '--border-radius': '6px',
            fontFamily: 'inherit',
          } as CSSProperties}
        />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
)
