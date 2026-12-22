import type { MercatorBounds } from './RasterField'

const API_URL = 'https://api.open-meteo.com/v1/forecast'
const REFRESH_INTERVAL_MS = 15 * 60 * 1000
const LOAD_DELAY_MS = 400
const RETRY_DELAY_MS = 60 * 1000

// Open-Meteo counts every location as one call, so the grid has to stay coarse
const MAX_NODES = 48
const MAX_LEVEL = 11

/** The value ranges that the bytes of a weather grid span. */
export const TEMPERATURE_RANGE = [-30, 50] as const
export const WIND_RANGE = [-40, 40] as const

/** Temperature in °C, and the wind velocity in m/s towards the east and the south. */
export type Weather = { temperature: number; windEast: number; windSouth: number }

/** RGBA texels with temperature, eastward wind, southward wind and validity, starting in the north-west. */
export type WeatherGrid = {
  data: Uint8Array
  width: number
  height: number
  bounds: MercatorBounds
}

type NodeRange = { level: number; minX: number; maxX: number; minY: number; maxY: number }

type ApiLocation = {
  current: { temperature_2m: number; wind_speed_10m: number; wind_direction_10m: number }
}

/** Loads current temperature and wind on a coarse grid of locations around the viewport. */
export class WeatherField {
  grid: WeatherGrid | null = null

  private readonly onGridChange: () => void
  private requestedKey = ''
  private loadTimer: ReturnType<typeof setTimeout> | undefined
  private cachePeriod = 0
  private readonly cache = new Map<string, Weather>()

  constructor(onGridChange: () => void) {
    this.onGridChange = onGridChange
  }

  /** Requests weather for the given viewport. Cheap to call on every rendered frame. */
  request(viewport: MercatorBounds, zoom: number) {
    const range = getNodeRange(viewport, zoom)
    const period = Math.floor(Date.now() / REFRESH_INTERVAL_MS)
    const key = [period, ...Object.values(range)].join('/')
    if (key === this.requestedKey) return

    // wait for the viewport to settle, to save calls
    this.requestedKey = key
    clearTimeout(this.loadTimer)
    this.loadTimer = setTimeout(() => this.load(range, period, key), LOAD_DELAY_MS)
  }

  private async load(range: NodeRange, period: number, key: string) {
    if (period !== this.cachePeriod) {
      this.cache.clear()
      this.cachePeriod = period
    }

    const locations = getLocations(range)
    const missing = [...new Set(locations)].filter((location) => !this.cache.has(location))
    try {
      if (missing.length > 0) {
        const weather = await fetchWeather(missing)
        missing.forEach((location, i) => this.cache.set(location, weather[i]))
      }
    } catch (error) {
      // the previous grid stays visible until a retry succeeds
      console.error('Failed to load temperature and wind', error)
      if (key === this.requestedKey) {
        this.loadTimer = setTimeout(() => this.load(range, period, key), RETRY_DELAY_MS)
      }
      return
    }
    if (key !== this.requestedKey) return

    this.grid = createWeatherGrid(locations.map((location) => this.cache.get(location)!), range)
    this.onGridChange()
  }

  /** Cancels outstanding work. The field can be used again afterwards. */
  cancel() {
    clearTimeout(this.loadTimer)
    this.requestedKey = ''
  }
}

/** Creates a grid with the same weather everywhere. */
export function createUniformWeatherGrid(weather: Weather): WeatherGrid {
  return createWeatherGrid([weather], { level: 0, minX: 0, maxX: 0, minY: 0, maxY: 0 })
}

/** Finds the nodes that enclose the viewport. Nodes of one level are also nodes of all finer levels. */
function getNodeRange(viewport: MercatorBounds, zoom: number): NodeRange {
  for (let level = Math.min(Math.max(Math.round(zoom) + 1, 0), MAX_LEVEL); ; level--) {
    const cells = 2 ** level
    const clampRow = (y: number) => Math.min(Math.max(y, 0), cells)
    const range = {
      level,
      minX: Math.floor(viewport.west * cells),
      maxX: Math.ceil(viewport.east * cells),
      minY: clampRow(Math.floor(viewport.north * cells)),
      maxY: clampRow(Math.ceil(viewport.south * cells)),
    }
    const nodes = (range.maxX - range.minX + 1) * (range.maxY - range.minY + 1)
    if (nodes <= MAX_NODES || level === 0) return range
  }
}

/** Lists the "latitude,longitude" of all nodes, row by row. */
function getLocations({ level, minX, maxX, minY, maxY }: NodeRange): string[] {
  const cells = 2 ** level
  const locations: string[] = []
  for (let y = minY; y <= maxY; y++) {
    const latitude = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / cells))) * 180) / Math.PI
    for (let x = minX; x <= maxX; x++) {
      const wrappedX = ((x % cells) + cells) % cells
      locations.push(`${latitude.toFixed(3)},${((wrappedX / cells) * 360 - 180).toFixed(3)}`)
    }
  }
  return locations
}

async function fetchWeather(locations: string[]): Promise<Weather[]> {
  const coordinates = locations.map((location) => location.split(','))
  const query = new URLSearchParams({
    latitude: coordinates.map(([latitude]) => latitude).join(','),
    longitude: coordinates.map(([, longitude]) => longitude).join(','),
    current: 'temperature_2m,wind_speed_10m,wind_direction_10m',
    wind_speed_unit: 'ms',
  })
  const response = await fetch(`${API_URL}?${query}`)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)

  // a single location is not wrapped in an array
  const result: ApiLocation | ApiLocation[] = await response.json()
  return [result].flat().map(({ current }) => {
    // the direction is where the wind comes from, clockwise from north
    const direction = (current.wind_direction_10m * Math.PI) / 180
    return {
      temperature: current.temperature_2m,
      windEast: -Math.sin(direction) * current.wind_speed_10m,
      windSouth: Math.cos(direction) * current.wind_speed_10m,
    }
  })
}

function createWeatherGrid(nodes: Weather[], { level, minX, maxX, minY, maxY }: NodeRange): WeatherGrid {
  const cells = 2 ** level
  return {
    data: Uint8Array.from(nodes.flatMap(({ temperature, windEast, windSouth }) => [
      toByte(temperature, TEMPERATURE_RANGE),
      toByte(windEast, WIND_RANGE),
      toByte(windSouth, WIND_RANGE),
      255,
    ])),
    width: maxX - minX + 1,
    height: maxY - minY + 1,
    // nodes sit at texel centers, half a cell inside the bounds
    bounds: {
      west: (minX - 0.5) / cells,
      north: (minY - 0.5) / cells,
      east: (maxX + 0.5) / cells,
      south: (maxY + 0.5) / cells,
    },
  }
}

function toByte(value: number, [min, max]: readonly [number, number]): number {
  return Math.round(255 * Math.min(Math.max((value - min) / (max - min), 0), 1))
}
