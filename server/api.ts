import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { cityRoutes } from './city.ts'
import { createEventRoutes } from './events.ts'
import { releaseDiskCaches } from './diskCache.ts'
import { admit } from './limits.ts'
import { releaseStreets } from './network.ts'
import { releasePlaces } from './places.ts'
import { releaseTransit } from './transit.ts'
import { sendJson } from './web.ts'

export type Route = {
  /** Browsers and the CDN reuse an answer for this long. */
  maxAgeSeconds: number
  /** Returns what to answer, or null if the query is invalid. */
  handle: (query: URLSearchParams) => unknown
}

type Options = { youtubeApiKey?: string }

/** Creates the function that answers all requests to /api, in development as well as on Vercel. */
export function createHandler({ youtubeApiKey }: Options) {
  const routes = new Map(Object.entries({ ...cityRoutes, ...createEventRoutes(youtubeApiKey) }))

  return async (request: IncomingMessage, response: ServerResponse) => {
    const { pathname, searchParams } = new URL(request.url ?? '', 'http://localhost')

    // Vercel passes on the name of the route in the query
    const name = searchParams.get('route') ?? pathname.replace(/^\/(api\/)?/, '')
    const route = routes.get(name)
    if (!route) return sendJson(response, 404, { error: 'There is nothing here.' })
    if (!admit(request)) {
      response.setHeader('Retry-After', '10')
      return sendJson(response, 429, { error: 'Too many requests.' })
    }

    try {
      const result = await route.handle(searchParams)
      if (result === null) await sendJson(response, 400, { error: 'This query is invalid or outside of the cities.' })
      else await sendJson(response, 200, result, route.maxAgeSeconds)
    } catch (error) {
      console.warn(`Could not answer ${name}:`, error)
      if (!response.headersSent) await sendJson(response, 502, { error: 'This is unavailable right now.' })
    }
  }
}

const LAST_REQUESTS_MS = 30_000

function release() {
  releaseStreets()
  releaseTransit()
  releasePlaces()
  releaseDiskCaches()
}

/** Serves the API in development. */
export function api(options: Options): Plugin {
  const addHandler = ({ middlewares }: { middlewares: Connect.Server }) => {
    middlewares.use('/api', createHandler(options))
  }
  return {
    name: 'api',
    configureServer: addHandler,
    configurePreviewServer: addHandler,
    // each restart loads the server once more, next to the previous one
    closeBundle: () => {
      release()
      // requests that were still running have loaded some of it again
      setTimeout(release, LAST_REQUESTS_MS).unref()
    },
  }
}
