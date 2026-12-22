import type { Position } from './city/geometry.ts'

export type CityId = 'zurich' | 'basel' | 'bern'

export type City = {
  id: CityId
  name: string
  /** The area in which vehicles follow streets and tracks, and in which walks are possible. */
  area: { west: number; south: number; east: number; north: number }
  mainStation: Position
}

export const CITIES: City[] = [
  {
    id: 'zurich',
    name: 'Zurich',
    area: { west: 8.45, south: 47.33, east: 8.61, north: 47.43 },
    mainStation: [8.5403, 47.3772],
  },
  {
    id: 'basel',
    name: 'Basel',
    area: { west: 7.53, south: 47.52, east: 7.66, north: 47.6 },
    mainStation: [7.5896, 47.5484],
  },
  {
    id: 'bern',
    name: 'Bern',
    area: { west: 7.37, south: 46.91, east: 7.51, north: 46.99 },
    mainStation: [7.4405, 46.9482],
  },
]

export function isInCity({ area }: City, [longitude, latitude]: Position) {
  return longitude > area.west && longitude < area.east && latitude > area.south && latitude < area.north
}

export function findCity(position: Position) {
  return CITIES.find((city) => isInCity(city, position))
}

/** Leaves out the city from the name of a stop. */
export function shortenStopName(name: string) {
  return name.replace(/^(Zürich|Basel|Bern), /, '')
}
