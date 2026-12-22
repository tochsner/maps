import { DailyBudget } from './budget.ts'
import { memoizeShared } from './sharedCache.ts'
import { findText, load, loadJson } from './web.ts'

const TRAILER_API_URL = 'https://api.kinocheck.com/movies'
const YOUTUBE_API_URL = 'https://www.googleapis.com/youtube/v3'
const MUSIC_CATEGORY = '10'

// most people here speak German, English covers the movies without a German trailer
const LANGUAGES = ['de', 'en']

const LIFETIME_MS = 14 * 24 * 60 * 60_000

// the free limits are 1,000 and 100 per day
const trailerBudget = new DailyBudget('trailers', 900)
const musicBudget = new DailyBudget('music videos', 90)

export type Video = { youtubeId: string; startSeconds: number }

/** Returns a movie's trailer, or null if there is none. */
export const getTrailer = memoizeShared('trailers', LIFETIME_MS, async (movieUrl): Promise<Video | null> => {
  const moviePage = await load(movieUrl)
  const imdbId = findText((await moviePage?.text()) ?? '', /imdb\.com\/title\/(tt\d+)/)
  if (!imdbId) return null

  for (const language of LANGUAGES) {
    await trailerBudget.spend()
    const response = await load(`${TRAILER_API_URL}?imdb_id=${imdbId}&language=${language}`)
    if (!response) continue

    const { trailer } = (await response.json()) as { trailer?: { youtube_video_id?: string } | null }
    if (trailer?.youtube_video_id) return { youtubeId: trailer.youtube_video_id, startSeconds: 0 }
  }
  return null
})

/** Creates a search for a concert's best matching music video, which starts in the middle of the song. */
export function createMusicVideoSearch(apiKey: string) {
  const request = <T>(resource: string, query: Record<string, string>) =>
    loadJson<{ items: T[] }>(`${YOUTUBE_API_URL}/${resource}?${new URLSearchParams(query)}`, {
      headers: { 'X-Goog-Api-Key': apiKey },
    })

  return memoizeShared('music-videos', LIFETIME_MS, async (concertTitle): Promise<Video | null> => {
    await musicBudget.spend()
    const found = await request<{ id: { videoId: string } }>('search', {
      part: 'snippet',
      q: concertTitle,
      type: 'video',
      videoCategoryId: MUSIC_CATEGORY,
      videoEmbeddable: 'true',
      maxResults: '1',
    })
    if (found.items.length === 0) return null

    const youtubeId = found.items[0].id.videoId
    const details = await request<{ contentDetails: { duration: string } }>('videos', {
      part: 'contentDetails',
      id: youtubeId,
    })
    return { youtubeId, startSeconds: Math.floor(parseDuration(details.items[0]?.contentDetails.duration ?? '') / 2) }
  })
}

/** Returns the seconds of a duration such as PT1H2M3S. */
function parseDuration(text: string) {
  const [, hours, minutes, seconds] = text.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) ?? []
  return Number(hours ?? 0) * 3600 + Number(minutes ?? 0) * 60 + Number(seconds ?? 0)
}
