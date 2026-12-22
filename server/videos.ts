import { memoize } from './caches.ts'
import { findText, load, loadJson } from './web.ts'

const TRAILER_API_URL = 'https://api.kinocheck.com/movies'
const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3/search'
const MUSIC_CATEGORY = '10'

// most people here speak German, English covers the movies without a German trailer
const LANGUAGES = ['de', 'en']

/** Returns the YouTube ID of a movie's trailer, or null if there is none. */
export const getTrailerId = memoize(async (movieUrl: string) => {
  const moviePage = await load(movieUrl)
  const imdbId = findText((await moviePage?.text()) ?? '', /imdb\.com\/title\/(tt\d+)/)
  if (!imdbId) return null

  for (const language of LANGUAGES) {
    const response = await load(`${TRAILER_API_URL}?imdb_id=${imdbId}&language=${language}`)
    if (!response) continue

    const { trailer } = (await response.json()) as { trailer?: { youtube_video_id?: string } | null }
    if (trailer?.youtube_video_id) return trailer.youtube_video_id
  }
  return null
})

/** Creates a search for the YouTube ID of a concert's best matching music video. */
export function createMusicVideoSearch(apiKey: string) {
  return memoize(async (concertTitle: string) => {
    const query = new URLSearchParams({
      part: 'snippet',
      q: concertTitle,
      type: 'video',
      videoCategoryId: MUSIC_CATEGORY,
      videoEmbeddable: 'true',
      maxResults: '1',
    })
    const { items } = await loadJson<{ items: { id: { videoId: string } }[] }>(`${YOUTUBE_API_URL}?${query}`, {
      headers: { 'X-Goog-Api-Key': apiKey },
    })
    return items.length > 0 ? items[0].id.videoId : null
  })
}
