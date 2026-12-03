import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The React app lives in client/ and builds to dist/, which server.js serves in production.
// In development server.js runs Vite itself (see serveFrontend), so there is no separate dev server or proxy.
export default defineConfig({
  root: 'client',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./client/src', import.meta.url)) } },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    // Keep the framework in its own files. They change far less often than the app, so returning visitors
    // keep them cached across releases. Everything else is split per page automatically.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules\/(react|react-dom|scheduler)\// },
            { name: 'framework', test: /node_modules\/(react-router|@tanstack)\// },
          ],
        },
      },
    },
  },
  // The wallet libraries are only imported when someone opens a wallet dialog. Listing them here makes the dev
  // server prepare them at start-up; otherwise it stops to do so on first use and reloads the page mid-task.
  optimizeDeps: {
    include: [
      'wagmi', 'wagmi/chains', 'viem', '@wallet-standard/app',
      // The 3D scene and the animation library are also loaded on demand.
      'three', '@react-three/fiber', '@react-three/drei', 'motion/react',
      'three/addons/loaders/SVGLoader.js', 'three/addons/utils/BufferGeometryUtils.js',
    ],
  },
})
