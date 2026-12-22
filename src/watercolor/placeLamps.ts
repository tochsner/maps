import type { Map as MapLibreMap } from 'maplibre-gl'
import { IS_WALKABLE } from '../style/walkableRoads'
import type { MercatorBounds } from './RasterField'

const EARTH_CIRCUMFERENCE = 40_075_017
const MIN_LAMP_DISTANCE = 18
const MAX_LAMPS = 25_000

// distances in meters, following common street lighting layouts
type LampStyle = { spacing: number; roadside: number; radius: number; brightness: number; whiteness: number }
const LAMP_STYLES: Record<string, LampStyle> = {
  trunk: { spacing: 45, roadside: 10, radius: 60, brightness: 0.95, whiteness: 0.8 },
  primary: { spacing: 40, roadside: 9, radius: 56, brightness: 0.9, whiteness: 0.6 },
  secondary: { spacing: 38, roadside: 8, radius: 52, brightness: 0.85, whiteness: 0.5 },
  tertiary: { spacing: 36, roadside: 7, radius: 48, brightness: 0.8, whiteness: 0.3 },
  minor: { spacing: 36, roadside: 5, radius: 44, brightness: 0.7, whiteness: 0 },
}

export const FLOATS_PER_LAMP = 5

export type Lamps = {
  /** East and south offset from `origin` in meters, radius in meters, brightness and whiteness of each lamp. */
  data: Float32Array
  count: number
  /** The mercator position that offsets are relative to. */
  origin: [number, number]
  /** The size of one meter in mercator units. */
  meter: number
}

/** Places street lamps along the roads within the given bounds, alternating between both sides. */
export function placeLamps(map: MapLibreMap, bounds: MercatorBounds): Lamps {
  const origin: [number, number] = [bounds.west, bounds.north]
  const latitude = Math.atan(Math.sinh(Math.PI * (1 - bounds.north - bounds.south)))
  const meter = 1 / (EARTH_CIRCUMFERENCE * Math.cos(latitude))
  const width = (bounds.east - bounds.west) / meter
  const height = (bounds.south - bounds.north) / meter
  const world = Math.floor((bounds.west + bounds.east) / 2)

  const toMeters = ([longitude, latitude]: number[]): [number, number] => [
    (longitude / 360 + 0.5 + world - origin[0]) / meter,
    (0.5 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / (2 * Math.PI) - origin[1]) / meter,
  ]

  // roads repeat where tiles overlap and meet at junctions, so keep lamps apart
  const occupied = new Map<string, [number, number]>()
  const claim = (x: number, y: number): boolean => {
    const column = Math.floor(x / MIN_LAMP_DISTANCE)
    const row = Math.floor(y / MIN_LAMP_DISTANCE)
    for (let i = column - 1; i <= column + 1; i++) {
      for (let j = row - 1; j <= row + 1; j++) {
        const other = occupied.get(`${i},${j}`)
        if (other && Math.hypot(other[0] - x, other[1] - y) < MIN_LAMP_DISTANCE) return false
      }
    }
    occupied.set(`${column},${row}`, [x, y])
    return true
  }

  const lamps: number[] = []
  const addLampsAlong = (line: number[][], style: LampStyle) => {
    let untilNext = style.spacing / 2
    let side = 1
    for (let i = 1; i < line.length; i++) {
      const [startX, startY] = toMeters(line[i - 1])
      const [endX, endY] = toMeters(line[i])
      const length = Math.hypot(endX - startX, endY - startY)
      if (length === 0) continue

      const directionX = (endX - startX) / length
      const directionY = (endY - startY) / length
      let position = untilNext
      for (; position <= length; position += style.spacing) {
        const x = startX + directionX * position - directionY * style.roadside * side
        const y = startY + directionY * position + directionX * style.roadside * side
        side = -side
        const isVisible = x > -style.radius && y > -style.radius && x < width + style.radius && y < height + style.radius
        if (isVisible && claim(x, y)) lamps.push(x, y, style.radius, style.brightness, style.whiteness)
      }
      untilNext = position - length
    }
  }

  const roads = map.querySourceFeatures('openmaptiles', {
    sourceLayer: 'transportation',
    filter: ['all',
      IS_WALKABLE,
      ['in', ['get', 'class'], ['literal', Object.keys(LAMP_STYLES)]],
      ['!=', ['coalesce', ['get', 'brunnel'], ''], 'tunnel'],
    ],
  })
  for (const { geometry, properties } of roads) {
    if (lamps.length >= MAX_LAMPS * FLOATS_PER_LAMP) break
    const style = LAMP_STYLES[properties.class]
    if (geometry.type === 'LineString') addLampsAlong(geometry.coordinates, style)
    if (geometry.type === 'MultiLineString') geometry.coordinates.forEach((line) => addLampsAlong(line, style))
  }

  return { data: Float32Array.from(lamps), count: lamps.length / FLOATS_PER_LAMP, origin, meter }
}
