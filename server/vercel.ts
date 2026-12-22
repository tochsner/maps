import { createHandler } from './api.ts'

/** The function that serves the API on Vercel. */
export default createHandler({ youtubeApiKey: process.env.YOUTUBE_API_KEY })
