import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Hindari build Vercel yang mengarah ke localhost milik pengunjung.
if (process.env.VERCEL === '1') {
  const apiUrl = process.env.VITE_API_URL?.trim()
  if (!URL.canParse(apiUrl) || new URL(apiUrl).protocol !== 'https:') {
    throw new Error('Isi VITE_API_URL di Vercel dengan URL HTTPS backend NestJS.')
  }
}

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['src/**/*.test.js'],
  },
})
