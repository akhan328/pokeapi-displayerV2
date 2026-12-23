import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: './', // relative, because GitHub Pages addresses are case-sensitive
  plugins: [react()],
})
