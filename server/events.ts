import { getSwissDate, type Venue } from '../src/events/program.ts'
import type { Route } from './api.ts'
import { cacheForToday } from './caches.ts'
import { CINEMAS } from './cinemaLocations.ts'
import { loadCinemas } from './cinemas.ts'
import { loadEvening } from './evenings.ts'
import { createMusicVideoSearch, getTrailer } from './videos.ts'

// in seconds
const PROGRAM_MAX_AGE = 5 * 60
const VIDEO_MAX_AGE = 60 * 60

/** What is on today, and the matching videos. Without a key for the YouTube API, concerts have no videos. */
export function createEventRoutes(youtubeApiKey?: string): Record<string, Route> {
  const cities = Object.keys(CINEMAS).map((city) => cacheForToday(`cinemas-${city}`, () => loadCinemas(city)))
  const getConcerts = cacheForToday('concerts', (date) => loadEvening('concert', date))
  const getStages = cacheForToday('stages', (date) => loadEvening('stage', date))
  const getMusicVideo = youtubeApiKey ? createMusicVideoSearch(youtubeApiKey) : async () => null

  const getCinemas = async () => {
    const venues = (await Promise.all(cities.map((getCity) => getCity()))).filter((city) => city !== undefined)
    return venues.length > 0 ? venues.flat() : undefined
  }

  const getVideo = async (query: URLSearchParams) => {
    const url = query.get('of')
    const venues = [...((await getCinemas()) ?? []), ...((await getConcerts()) ?? [])]
    const venue = venues.find(({ entries }) => entries.some((entry) => entry.url === url))
    const entry = venue?.entries.find((candidate) => candidate.url === url)

    // only what is in the program, so that nobody else can use up the limits of the video services
    if (!venue || !entry) return null
    return { video: await (venue.kind === 'cinema' ? getTrailer(entry.url) : getMusicVideo(entry.title)) }
  }

  return {
    cinemas: { maxAgeSeconds: PROGRAM_MAX_AGE, handle: async () => toProgram(await getCinemas()) },
    concerts: { maxAgeSeconds: PROGRAM_MAX_AGE, handle: async () => toProgram(await getConcerts()) },
    stages: { maxAgeSeconds: PROGRAM_MAX_AGE, handle: async () => toProgram(await getStages()) },
    videos: { maxAgeSeconds: VIDEO_MAX_AGE, handle: getVideo },
  }
}

function toProgram(venues: Venue[] | undefined) {
  if (!venues) throw new Error('The program is unavailable.')
  return { date: getSwissDate(new Date()), venues }
}
