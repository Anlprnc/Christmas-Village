import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // three.js lives in the lazily-loaded village chunk; the title screen doesn't wait for it
    chunkSizeWarningLimit: 1400,
  },
})
