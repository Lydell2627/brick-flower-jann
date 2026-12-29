import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths, so the build can be hosted from any folder.
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1300,
  },
})
