import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Config Vite: pasang 2 plugin (alat tambahan)
// 1. react()      -> biar Vite ngerti kode React (JSX)
// 2. tailwindcss() -> biar class Tailwind kayak "bg-lime" jadi CSS beneran
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
