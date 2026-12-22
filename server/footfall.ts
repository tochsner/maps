import { findCity, type City, type CityId } from '../src/cities.ts'
import type { FootfallStreet } from '../src/city/footfall.ts'
import { getCrowds } from './crowds.ts'
import storedModel from './footfall.json' with { type: 'json' }
import { getStreets, type Position, type Street } from './network.ts'
import { getTransit } from './transit.ts'

export const FOOTFALL_ZOOM = 15
const CACHE_MS = 5 * 60_000
const MAX_TILES = 500

// the distance over which a stop attracts fewer people
const REACH_METERS = 150
const METERS_PER_DEGREE = 111_320

// the counters stand along popular ways, side streets are assumed to be quieter
const SHARES: Record<string, number> = { path: 0.7, pier: 0.5, minor: 0.4, tertiary: 0.8, service: 0.12, track: 0.1 }
const MIN_PER_HOUR = 4

type DayType = 'weekday' | 'saturday' | 'sunday'

/**
 * Coefficients [a, b] of ln(1 + people per hour) = a + b * ln(1 + departures nearby) for each hour of the day.
 * They were fitted to 29 places in Zurich where the city counted pedestrians.
 * For places that were left out of the fit, predictions are typically off by a factor of 2.
 */
type Model = { referenceDepartures: Record<CityId, number>; coefficients: Record<DayType, [number, number][]> }

const model = storedModel as unknown as Model
const tiles = new Map<string, { expires: number; result: Promise<FootfallStreet[]> }>()

/** Predicts how many people walk along the streets of a map tile, or returns null outside of the cities. */
export function getFootfall(x: number, y: number) {
  const city = findCity(getTileCenter(x, y))
  if (!city) return null

  const key = `${x}/${y}`
  let cached = tiles.get(key)
  if (!cached || cached.expires < Date.now()) {
    cached = { expires: Date.now() + CACHE_MS, result: predict(city, x, y) }
    tiles.delete(key)
    tiles.set(key, cached)
    cached.result.catch(() => tiles.delete(key))
    if (tiles.size > MAX_TILES) tiles.delete(tiles.keys().next().value!)
  }
  return cached.result
}

function getTileCenter(x: number, y: number): Position {
  const size = 2 ** FOOTFALL_ZOOM
  return [((x + 0.5) / size) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / size))) * 180) / Math.PI]
}

async function predict(city: City, x: number, y: number): Promise<FootfallStreet[]> {
  const [streets, stops] = await Promise.all([getStreets(city.id), getBusyStops(city)])
  const [a, b] = getCoefficients(new Date())
  // these streets have real counts
  const counted = city.id === 'zurich' ? (await getCrowds().catch(() => [])).map(({ outline }) => outline) : []

  return (streets.get(`${x}/${y}`) ?? []).flatMap(({ path, classification }: Street) => {
    const middle = path[Math.floor(path.length / 2)]
    if (counted.some((outline) => isInside(middle, outline))) return []
    const departures = stops.reduce((sum, stop) => sum + stop.departures * Math.exp(-getMeters(middle, stop.position) / REACH_METERS), 0)
    const perHour = Math.round((Math.exp(a + b * Math.log(1 + departures)) - 1) * (SHARES[classification] ?? 1))
    return perHour >= MIN_PER_HOUR ? [{ path, perHour }] : []
  })
}

/** Returns how many vehicles stop where, as if it was the busy time of the day that the model was fitted to. */
async function getBusyStops(city: City) {
  const { trips, stops } = await getTransit(city.id)
  const departures = new Map<number, number>()
  let total = 0
  for (const { type, legs } of trips) {
    if (type === 'train') continue
    for (const { stop } of legs) {
      departures.set(stop, (departures.get(stop) ?? 0) + 1)
      total++
    }
  }
  const scale = model.referenceDepartures[city.id] / Math.max(total, 1)
  return [...departures].map(([stop, count]) => ({
    position: [stops[stop].longitude, stops[stop].latitude] as Position,
    departures: count * scale,
  }))
}

/** Returns the coefficients for a time, between those of the two closest hours. */
function getCoefficients(date: Date): [number, number] {
  const { coefficients } = model
  const swiss = new Date(`${date.toLocaleString('sv-SE', { timeZone: 'Europe/Zurich' }).replace(' ', 'T')}Z`)
  const day = swiss.getUTCDay()
  const hours = coefficients[day === 0 ? 'sunday' : day === 6 ? 'saturday' : 'weekday']

  // the counts stand for the middle of their hour
  const position = (swiss.getUTCHours() + swiss.getUTCMinutes() / 60 + 23.5) % 24
  const [current, next] = [hours[Math.floor(position)], hours[(Math.floor(position) + 1) % 24]]
  const t = position % 1
  return [current[0] + (next[0] - current[0]) * t, current[1] + (next[1] - current[1]) * t]
}

function getMeters(a: Position, b: Position) {
  return Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) * METERS_PER_DEGREE
}

function isInside([x, y]: Position, outline: Position[]) {
  let inside = false
  for (let i = 1; i < outline.length; i++) {
    const [[x0, y0], [x1, y1]] = [outline[i - 1], outline[i]]
    if (y0 > y !== y1 > y && x < x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)) inside = !inside
  }
  return inside
}
