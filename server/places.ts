import OpeningHours from 'opening_hours'
import { CITIES, isInCity, type City, type CityId } from '../src/cities.ts'
import type { Dish, Place } from '../src/city/places.ts'
import { cacheForToday, memoize } from './caches.ts'
import storedMenus from './menus.json' with { type: 'json' }
import storedPlaces from './places.json' with { type: 'json' }
import { loadSights } from './sights.ts'

const CACHE_MS = 60_000
const ZURICH = CITIES.find(({ id }) => id === 'zurich')!

// decide which public holidays apply
const STATES: Record<CityId, string> = { zurich: 'Zürich', basel: 'Basel-Stadt', bern: 'Bern' }

export type StoredPlace = Omit<Place, 'isOpen' | 'changesAt'> & { hours: string }

type ScheduledPlace = Omit<StoredPlace, 'hours'> & { schedule: OpeningHours }

const cache = new Map<CityId, { expires: number; places: Place[] }>()

/** Returns places to eat and drink, markets, ice rinks and museums, and whether they are open right now. */
export async function getPlaces(city: City): Promise<Place[]> {
  const cached = cache.get(city.id)
  if (cached && cached.expires >= Date.now()) return cached.places

  const now = new Date()

  // opening hours are evaluated in the time zone of the server
  const swissNow = new Date(now.toLocaleString('sv-SE', { timeZone: 'Europe/Zurich' }).replace(' ', 'T'))
  const shift = now.getTime() - swissNow.getTime()

  const sights = city.id === 'zurich' ? parseHours(ZURICH, (await getZurichSights()) ?? []) : []
  const places = [...(await loadFood(city.id)), ...sights].map(({ schedule, ...place }) => {
    const change = schedule.getNextChange(swissNow)
    return { ...place, isOpen: schedule.getState(swissNow), changesAt: change ? change.getTime() + shift : null }
  })
  cache.set(city.id, { expires: Date.now() + CACHE_MS, places })
  return places
}

/**
 * The places are a snapshot of OpenStreetMap, whose query servers are too slow for live requests.
 * Their dishes are a snapshot of what their websites offer.
 */
const loadedFood = new Map<string, Promise<ScheduledPlace[]>>()

const loadFood = memoize(async (cityId) => {
  const menus = storedMenus as unknown as Record<string, Dish[]>
  const stored = (storedPlaces as unknown as StoredPlace[]).map((place) => ({ ...place, dishes: menus[place.id] }))
  const city = CITIES.find(({ id }) => id === cityId)!
  return parseHours(city, stored.filter(({ longitude, latitude }) => isInCity(city, [longitude, latitude])))
}, loadedFood)

/** Frees the memory of all places, whose opening hours take up a lot of it. */
export function releasePlaces() {
  loadedFood.clear()
  cache.clear()
}

const getZurichSights = cacheForToday('sights', () => loadSights(ZURICH))

function parseHours({ id, mainStation: [longitude, latitude] }: City, stored: StoredPlace[]): ScheduledPlace[] {
  const location = { lat: `${latitude}`, lon: `${longitude}`, address: { country_code: 'ch', state: STATES[id] } }
  return stored.flatMap(({ hours, ...place }) => {
    try {
      return [{ ...place, schedule: new OpeningHours(hours, location) }]
    } catch {
      // some opening hours are written in a way that cannot be interpreted
      return []
    }
  })
}
