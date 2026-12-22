import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { events } from './server/events.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { YOUTUBE_API_KEY } = loadEnv(mode, process.cwd(), '')
  return { plugins: [react(), events({ youtubeApiKey: YOUTUBE_API_KEY })] }
})
