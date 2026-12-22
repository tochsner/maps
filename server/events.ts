import type { ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { getSwissDate, type Venue } from '../src/events/program.ts'
import { cacheForToday } from './caches.ts'
import { CINEMAS } from './cinemaLocations.ts'
import { loadCinemas } from './cinemas.ts'
import { loadConcerts } from './concerts.ts'
import { createMusicVideoSearch, getTrailerId } from './videos.ts'

type Options = { youtubeApiKey?: string }

/**
 * Serves what is on today at /api/cinemas and /api/concerts, and the matching videos at /api/videos.
 * Without a key for the YouTube API, concerts have no videos.
 */
export function events({ youtubeApiKey }: Options): Plugin {
  const cities = Object.keys(CINEMAS).map((city) => cacheForToday(() => loadCinemas(city)))
  const getConcerts = cacheForToday(loadConcerts)
  const getMusicVideoId = youtubeApiKey ? createMusicVideoSearch(youtubeApiKey) : async () => null

  const getCinemas = async () => {
    const venues = (await Promise.all(cities.map((getCity) => getCity()))).filter((city) => city !== undefined)
    return venues.length > 0 ? venues.flat() : undefined
  }

  const addRoutes = ({ middlewares }: { middlewares: Connect.Server }) => {
    middlewares.use('/api/cinemas', async (_request, response) => sendProgram(response, await getCinemas()))
    middlewares.use('/api/concerts', async (_request, response) => sendProgram(response, await getConcerts()))
    middlewares.use('/api/videos', async (request, response) => {
      const url = new URL(request.url ?? '', 'http://localhost').searchParams.get('of')
      const venues = [...((await getCinemas()) ?? []), ...((await getConcerts()) ?? [])]
      const venue = venues.find(({ entries }) => entries.some((entry) => entry.url === url))
      const entry = venue?.entries.find((candidate) => candidate.url === url)
      if (!venue || !entry) return sendJson(response, 404, { error: 'This is not in the program.' })
      try {
        const youtubeId = await (venue.kind === 'cinema' ? getTrailerId(entry.url) : getMusicVideoId(entry.title))
        sendJson(response, 200, { youtubeId })
      } catch (error) {
        console.warn('Could not find a video:', error)
        sendJson(response, 502, { error: 'The video is unavailable.' })
      }
    })
  }

  return { name: 'events', configureServer: addRoutes, configurePreviewServer: addRoutes }
}

function sendProgram(response: ServerResponse, venues: Venue[] | undefined) {
  if (venues) sendJson(response, 200, { date: getSwissDate(new Date()), venues })
  else sendJson(response, 502, { error: 'The program is unavailable.' })
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json')
  response.end(JSON.stringify(body))
}
