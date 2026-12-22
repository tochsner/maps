import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { api } from './server/api.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { YOUTUBE_API_KEY } = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), api({ youtubeApiKey: YOUTUBE_API_KEY })],
    // builds for Vercel must not reload the page
    server: { watch: { ignored: ['**/.vercel/**'] } },
  }
})
