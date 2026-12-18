import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Vite 7 + rollup WASM build (package.json "overrides"): Smart App Control on the dev
// machine blocks the unsigned native rolldown/rollup binaries, the WASM build is not blocked.
const groups: Record<string, RegExp> = {
  'vendor-recharts': /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor|es-toolkit|immer|reselect|@reduxjs|redux|react-redux|decimal\.js-light|internmap|eventemitter3|tiny-invariant)[\\/]/,
  'vendor-base-ui': /node_modules[\\/](@base-ui|@floating-ui)[\\/]/,
  'vendor-state': /node_modules[\\/](@tanstack|zustand)[\\/]/,
  'vendor-react': /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          for (const [name, re] of Object.entries(groups)) if (re.test(id)) return name
        },
      },
    },
  },
})
