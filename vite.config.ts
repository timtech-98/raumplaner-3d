import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // relative Pfade, damit die App auch in einem Unterordner läuft (GitHub Pages)
  plugins: [react()],
  server: { port: 5173 },
})
