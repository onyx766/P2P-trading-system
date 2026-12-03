import '@fontsource-variable/inter'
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
          toastOptions={{ duration: 5000 }}
          // Sit just below the page header instead of covering its buttons.
          offset={{ top: 76, right: 20 }}
          mobileOffset={{ top: 72, left: 12, right: 12 }}
          style={{
            '--normal-bg': 'oklch(0.22 0.04 250)',
            '--normal-text': 'var(--popover-foreground)',
            '--normal-border': 'oklch(0.42 0.05 240 / 0.6)',
            '--border-radius': '0.75rem',
            fontFamily: 'inherit',
          } as CSSProperties}
        />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
)
