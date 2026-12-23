import { CITIES, findCity, type City } from '../src/cities.ts'
import { getDistance } from '../src/city/geometry.ts'
import type { Route } from './api.ts'
import { getAircraft } from './aircraft.ts'
import { getCrowds } from './crowds.ts'
import { getFootfall } from './footfall.ts'
import { getNetwork, type Position } from './network.ts'
import { getPlaces } from './places.ts'
import { getDepartures, getTransit } from './transit.ts'
import { getTunes } from './tunes.ts'

const MAX_WALK_METERS = 1000
const MAX_CACHED_WALKS = 300

// in seconds
const HOUR = 3600

/** What a pedestrian finds in the city right now. */
export const cityRoutes: Record<string, Route> = {
  transit: { maxAgeSeconds: 10, handle: forCity(({ id }) => getTransit(id)) },
  places: { maxAgeSeconds: 60, handle: forCity(getPlaces) },
  aircraft: { maxAgeSeconds: 5, handle: forCity(getAircraft) },

  // only in Zurich
  crowds: { maxAgeSeconds: 120, handle: getCrowds },

  tunes: { maxAgeSeconds: 6 * HOUR, handle: getTunes },

  departures: {
    maxAgeSeconds: 30,
    handle: (query) => {
      const stopId = query.get('stop') ?? ''
      return /^\d{5,9}$/.test(stopId) ? getDepartures(stopId) : null
    },
  },
  footfall: { maxAgeSeconds: 120, handle: (query) => getFootfall(Number(query.get('x')), Number(query.get('y'))) },
  reach: {
    maxAgeSeconds: HOUR,
    handle: (query) => getReach([Number(query.get('longitude')), Number(query.get('latitude'))]),
  },
  walk: { maxAgeSeconds: HOUR, handle: (query) => getWalk(parsePosition(query.get('from')), parsePosition(query.get('to'))) },
}

/** Passes on the city of a query, which is invalid without one. */
function forCity(handle: (city: City) => unknown) {
  return (query: URLSearchParams) => {
    const requested = CITIES.find(({ id }) => id === query.get('city'))
    return requested ? handle(requested) : null
  }
}

const walks = new Map<string, Promise<unknown>>()

/** Returns the streets within walking distance, or null outside of the cities. */
function getReach([longitude, latitude]: Position) {
  // people who stand within a few meters of each other share a result
  const position: Position = [Number(longitude.toFixed(4)), Number(latitude.toFixed(4))]
  const area = findCity(position)
  if (!area) return null

  const key = position.join()
  let walk = walks.get(key)
  if (!walk) {
    walk = getNetwork(area, 'walk').then((network) => network.findReach(position, MAX_WALK_METERS))
    walks.set(key, walk)
    walk.catch(() => walks.delete(key))
    if (walks.size > MAX_CACHED_WALKS) walks.delete(walks.keys().next().value!)
  }
  return walk
}

const LONGEST_WALK_METERS = 3000
const SNAP_METERS = 120

/** Returns the way on foot between two positions, or null if they are not close to each other in a city. */
async function getWalk(from: Position, to: Position) {
  const area = findCity(from)
  if (!area || findCity(to) !== area || getDistance(from, to) > LONGEST_WALK_METERS) return null
  const network = await getNetwork(area, 'walk')
  return { path: network.findPath(from, to, SNAP_METERS) ?? [from, to] }
}

/** Reads a position such as 8.54,47.37. */
function parsePosition(text: string | null): Position {
  const [longitude, latitude] = (text ?? '').split(',').map(Number)
  return [longitude, latitude]
}
