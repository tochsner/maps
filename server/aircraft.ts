import type { City, CityId } from '../src/cities.ts'
import type { Aircraft } from '../src/city/aircraft.ts'
import { loadJson } from './web.ts'

const API_URL = 'https://api.adsb.lol/v2/point'

// in nautical miles, far enough to include the approaches to the airport
const RADIUS = 12
const CACHE_MS = 14_000
const MAX_AGE_SECONDS = 30

const METERS_PER_FOOT = 0.3048
const KNOT = 0.5144

type Report = {
  hex: string
  flight?: string
  t?: string
  lat?: number
  lon?: number
  seen_pos?: number
  gs?: number
  track?: number
  alt_baro?: number | 'ground'
  baro_rate?: number
}

const cache = new Map<CityId, { expires: number; result: Promise<Aircraft[]> }>()

/** Returns the aircraft that are in the air around a city, from the signals they send. */
export function getAircraft(city: City) {
  let cached = cache.get(city.id)
  if (!cached || cached.expires < Date.now()) {
    cached = { expires: Date.now() + CACHE_MS, result: loadAircraft(city) }
    cache.set(city.id, cached)
    cached.result.catch(() => cache.delete(city.id))
  }
  return cached.result
}

async function loadAircraft({ mainStation: [longitude, latitude] }: City): Promise<Aircraft[]> {
  const { ac } = await loadJson<{ ac: Report[] | null }>(`${API_URL}/${latitude}/${longitude}/${RADIUS}`)
  const now = Date.now()
  return (ac ?? []).flatMap((report) => {
    const { hex, flight = '', t: model = '', lat, lon, seen_pos: age = 0, gs, track, alt_baro, baro_rate = 0 } = report
    if (lat === undefined || lon === undefined || gs === undefined || track === undefined) return []
    if (typeof alt_baro !== 'number' || age > MAX_AGE_SECONDS) return []
    return [
      {
        id: hex,
        // missing flight numbers are sent as @ signs
        flight: flight.replaceAll('@', '').trim(),
        model,
        longitude: lon,
        latitude: lat,
        time: now - age * 1000,
        speed: gs * KNOT,
        track,
        altitudeMeters: Math.round(alt_baro * METERS_PER_FOOT),
        climbRate: (baro_rate * METERS_PER_FOOT) / 60,
      },
    ]
  })
}
