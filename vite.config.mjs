import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { cpSync } from 'node:fs'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/pdfjs-dist/build/pdf.mjs')) return 'pdf-runtime'
        },
      },
    },
  },
  plugins: [
    react(),
    tailwind(),
    {
      name: 'pdf-runtime-assets',
      // PDF.js resolves these directories by filename at runtime.
      closeBundle() {
        for (const directory of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
          cpSync('node_modules/pdfjs-dist/' + directory, 'dist/pdfjs/' + directory, { recursive: true })
        }
      },
    },
  ],
})
