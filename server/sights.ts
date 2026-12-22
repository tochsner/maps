import { isInCity, type City } from '../src/cities.ts'
import type { PlaceKind } from '../src/city/places.ts'
import { getSwissDate } from '../src/events/program.ts'
import type { Position } from './network.ts'
import type { StoredPlace } from './places.ts'
import { loadJson } from './web.ts'

const API_URL = 'https://www.zuerich.com/en/api/v2/data'
const CATEGORIES: [PlaceKind, id: number][] = [
  ['market', 418],
  ['rink', 156],
  ['museum', 136],
]

// other entries may only be used to promote tourism
const OPEN_LICENSE = 'CC BY-SA'

// roughly 60 meters
const SAME_SPOT_DEGREES = 0.0006

type Sight = {
  identifier: string
  license: string
  dateModified: string
  name: { en?: string; de?: string }
  geoCoordinates?: { latitude: number; longitude: number }
  openingHours?: string[]
  openingHoursSpecification?: { validFrom: string; validThrough: string; opens: string; closes: string }[]
}

/** Returns the Christmas markets, ice rinks and museums with known opening hours. */
export async function loadSights(city: City): Promise<StoredPlace[]> {
  const sights = await Promise.all(
    CATEGORIES.filter(([kind]) => kind !== 'market' || isAdvent()).map(async ([kind, id]) => {
      const all = (await loadJson<Sight[]>(`${API_URL}?id=${id}`)).filter((sight) => isInCity(city, getPosition(sight)))
      return all
        .filter((sight) => sight.license.startsWith(OPEN_LICENSE) && sight.openingHours?.length)
        // markets that got a new name are still listed under the old one
        .filter((sight) => kind !== 'market' || !all.some((other) => isReplacedBy(sight, other)))
        .map((sight) => toPlace(kind, sight))
    }),
  )
  return sights.flat()
}

/** The entries do not tell when the markets start and end. */
function isAdvent() {
  const day = getSwissDate(new Date()).slice(5)
  return day >= '11-20' && day <= '12-31'
}

function getPosition({ geoCoordinates }: Sight): Position {
  return [geoCoordinates?.longitude ?? 0, geoCoordinates?.latitude ?? 0]
}

function isReplacedBy(sight: Sight, other: Sight) {
  const [a, b] = [getPosition(sight), getPosition(other)]
  const isNearby = Math.hypot(a[0] - b[0], a[1] - b[1]) < SAME_SPOT_DEGREES
  return isNearby && other.dateModified.slice(0, 10) > sight.dateModified.slice(0, 10)
}

function toPlace(kind: PlaceKind, sight: Sight): StoredPlace {
  const { identifier, name, openingHours = [], openingHoursSpecification } = sight
  const [longitude, latitude] = getPosition(sight)

  // written in the format of OpenStreetMap, where a comma adds hours and a semicolon replaces them
  const usual = openingHours.map((hours) => hours.replace(/(\d\d:\d\d):\d\d/g, '$1').replace(/-00:00$/, '-24:00'))
  const exceptions = (openingHoursSpecification ?? []).map(({ validFrom, validThrough, opens, closes }) => {
    const days = `${formatDay(validFrom)}-${formatDay(validThrough)}`
    const isClosed = opens === closes
    return `${days} ${isClosed ? 'off' : `${opens.slice(0, 5)}-${closes.slice(0, 5).replace('00:00', '24:00')}`}`
  })
  return {
    id: Number(identifier),
    kind,
    name: name.en ?? name.de ?? '',
    germanName: name.de,
    cuisine: '',
    longitude,
    latitude,
    hours: [usual.join(', '), ...exceptions].join('; '),
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatDay(date: string) {
  const [year, month, day] = date.split('-')
  return `${year} ${MONTHS[Number(month) - 1]} ${day}`
}
