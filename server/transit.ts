import type { Departure, Leg, Stop, Transit, Trip, VehicleType } from '../src/city/transit.ts'
import { CITIES, isInCity, shortenStopName, type City, type CityId } from '../src/cities.ts'
import { waitUntil } from '@vercel/functions'
import { DailyBudget } from './budget.ts'
import { HUBS } from './hubs.ts'
import { getNetwork, type Position } from './network.ts'
import { memoizeShared } from './sharedCache.ts'
import { loadJson } from './web.ts'

const API_URL = 'https://search.ch/fahrplan/api/stationboard.json'

const MINUTE = 60_000

// the service allows 10,080 timetables per day, which hubs and single stops share
const hubBudget = new DailyBudget('timetables of hubs', 7500)
const stopBudget = new DailyBudget('timetables of stops', 2300)

// the more hubs are watched, the less often each of them is refreshed
const REFRESH_MS_PER_HUB = 12_000
const MIN_REFRESH_MS = 5 * MINUTE
// a bit shorter than the time between two refreshes, for instances of the server that just started
const BOARD_LIFETIME_MS = MIN_REFRESH_MS - 20_000
const WATCHED_MS = 10 * MINUTE

const RESULT_CACHE_MS = 15_000
const PARALLEL_LOADS = 5
const LOOK_BACK_MS = 30 * MINUTE
const BOARD_SIZE = 200

// how much of each trip is sent, clients ask again before this runs out
const PAST_MS = 2 * MINUTE
const FUTURE_MS = 8 * MINUTE

const DEPARTURES_CACHE_MS = 85_000
const MAX_CACHED_STOPS = 1000
const DEPARTURE_COUNT = 20
const MIN_HUB_DEPARTURES = 4

type ApiCall = {
  id: string
  name: string
  lon: number
  lat: number
  arr?: string | null
  dep?: string | null
  arr_delay?: string
  dep_delay?: string
}
type ApiConnection = {
  time: string
  type: string
  line: string
  color: string
  '*Z': string
  terminal: { id: string; name: string }
  dep_delay?: string
  subsequent_stops?: ApiCall[]
}
type ApiBoard = { stop: ApiCall; connections?: ApiConnection[] }

type Call = { stop: Stop; arrival: number; departure: number }
type FullTrip = Omit<Trip, 'legs'> & { calls: Call[] }

/** Keeps track of the vehicles in a city, as long as someone asks for them. */
class TransitMonitor {
  private readonly city: City
  private readonly boards = new Map<string, FullTrip[]>()
  private nextRefresh = 0
  private refreshing: Promise<unknown> | undefined
  private isComplete = false
  private lastRequest = 0
  private latest: { expires: number; result: Promise<Transit> } | undefined

  constructor(city: City) {
    this.city = city
  }

  get isWatched() {
    return Date.now() - this.lastRequest < WATCHED_MS
  }

  get hubCount() {
    return HUBS[this.city.id].length
  }

  /** Everyone who asks within some seconds gets the same answer. */
  getTransit(): Promise<Transit> {
    this.lastRequest = Date.now()
    if (!this.latest || this.latest.expires < Date.now()) {
      const result = this.computeTransit()
      this.latest = { expires: Date.now() + RESULT_CACHE_MS, result }
      result.catch(() => (this.latest = undefined))
    }
    return this.latest.result
  }

  /** Returns the next departures at a stop from the timetables of the hubs, which miss some lines elsewhere. */
  findDepartures(stopId: string) {
    const trips = mergeTrips(this.boards.values())
    return {
      isHub: [...this.boards.values()].some((board) => board.some(({ calls }) => calls[0].stop.id === stopId)),
      departures: trips
        .flatMap(({ calls, ...trip }): Departure[] => {
          const call = calls.slice(0, -1).find(({ stop }) => stop.id === stopId)
          if (!call || call.departure < Date.now()) return []
          const { line, color, textColor, destination, delay, type } = trip
          return [{ type, line, color, textColor, destination, delay, time: call.departure }]
        })
        .sort((a, b) => a.time - b.time)
        .slice(0, DEPARTURE_COUNT),
    }
  }

  private async computeTransit(): Promise<Transit> {
    if (Date.now() >= this.nextRefresh) {
      this.refreshing ??= this.refreshBoards().finally(() => (this.refreshing = undefined))
      // Vercel would otherwise pause this once the request is answered
      waitUntil(this.refreshing)
    }

    // outdated boards are still good enough while new ones load
    if (!this.isComplete) await this.refreshing
    if (this.boards.size === 0) throw new Error('No timetables available.')
    return selectCurrentLegs(this.city, mergeTrips(this.boards.values()), Date.now())
  }

  private async refreshBoards() {
    const hubCount = [...monitors.values()].reduce((sum, city) => sum + (city.isWatched ? city.hubCount : 0), 0)
    this.nextRefresh = Date.now() + Math.max(MIN_REFRESH_MS, hubCount * REFRESH_MS_PER_HUB)
    const hubs = [...HUBS[this.city.id]]
    const work = async () => {
      for (let hub = hubs.shift(); hub; hub = hubs.shift()) {
        try {
          this.boards.set(hub, await loadBoard(hub))
        } catch (error) {
          console.warn(`Could not load the departures of ${hub}:`, error)
        }
      }
    }
    await Promise.all(Array.from({ length: PARALLEL_LOADS }, work))
    this.isComplete = this.boards.size > 0
  }
}

const monitors = new Map(CITIES.map((city) => [city.id, new TransitMonitor(city)]))

/** Returns the vehicles that are on their way in a city, and where they go in the next minutes. */
export function getTransit(cityId: CityId) {
  return monitors.get(cityId)!.getTransit()
}

const loadBoard = memoizeShared('boards', BOARD_LIFETIME_MS, async (hub): Promise<FullTrip[]> => {
  await hubBudget.spend()
  const [date, time] = formatSwissTime(Date.now() - LOOK_BACK_MS)
  const board = await loadConnections({ stop: hub, date, time, limit: `${BOARD_SIZE}`, show_subsequent_stops: '1' })
  return (board.connections ?? []).flatMap((connection) => {
    if (isCancelled(connection.dep_delay)) return []

    const first = { ...board.stop, dep: connection.time, dep_delay: connection.dep_delay }
    const calls = [first, ...(connection.subsequent_stops ?? [])].filter(({ lon, arr, dep }) => lon && (arr || dep)).map(parseCall)
    if (calls.length < 2) return []
    return [{ ...parseLine(connection), id: `${connection['*Z']}/${connection.line}/${connection.terminal.id}`, calls }]
  })
})

function loadConnections(query: Record<string, string>) {
  return loadJson<ApiBoard>(`${API_URL}?${new URLSearchParams({ ...query, show_delays: '1' })}`)
}

function parseCall(call: ApiCall): Call {
  const arrival = call.arr ? parseSwissTime(call.arr) + parseDelay(call.arr_delay) * MINUTE : undefined
  const departure = call.dep ? parseSwissTime(call.dep) + parseDelay(call.dep_delay) * MINUTE : undefined
  return {
    stop: { id: call.id, name: call.name, longitude: call.lon, latitude: call.lat },
    arrival: arrival ?? departure ?? 0,
    departure: Math.max(departure ?? 0, arrival ?? 0),
  }
}

function parseLine({ type, line, color, terminal, dep_delay }: ApiConnection) {
  const [background, foreground] = color.split('~')
  return {
    type: parseType(type),
    line,
    color: parseColor(background, '#555555'),
    textColor: parseColor(foreground, '#ffffff'),
    destination: shortenStopName(terminal.name),
    delay: parseDelay(dep_delay),
  }
}

function parseType(type: string): VehicleType {
  if (type.includes('train')) return 'train'
  if (type === 'tram' || type === 'ship') return type
  return /cable|funicular|gondola/.test(type) ? 'cableway' : 'bus'
}

function parseColor(hex: string | undefined, fallback: string) {
  if (!hex) return fallback
  return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex}`
}

function isCancelled(delay: string | undefined) {
  return delay === 'X'
}

function parseDelay(delay: string | undefined) {
  return Number.parseInt(delay ?? '', 10) || 0
}

/** Joins the boards. A trip shows up at several hubs, the earliest one knows most of its stops. */
function mergeTrips(boards: Iterable<FullTrip[]>) {
  const trips = new Map<string, FullTrip>()
  for (const board of boards) {
    for (const trip of board) {
      const known = trips.get(trip.id)
      if (!known || trip.calls.length > known.calls.length) trips.set(trip.id, trip)
    }
  }
  return [...trips.values()]
}

async function selectCurrentLegs(city: City, fullTrips: FullTrip[], now: number): Promise<Transit> {
  const stops = new Map<string, { index: number; stop: Stop }>()
  const paths = new Map<string, { index: number; path: Position[] }>()
  const trips: Trip[] = []

  const addStop = (stop: Stop) => {
    const known = stops.get(stop.id) ?? { index: stops.size, stop }
    stops.set(stop.id, known)
    return known.index
  }

  for (const { calls, ...trip } of fullTrips) {
    calls.forEach(({ stop }) => isInCity(city, getPosition(stop)) && addStop(stop))

    const legs: Leg[] = []
    for (let i = 1; i < calls.length; i++) {
      const from = calls[i - 1]
      const to = calls[i]
      if (to.departure < now - PAST_MS || from.departure > now + FUTURE_MS) continue
      if (!isInCity(city, getPosition(from.stop)) && !isInCity(city, getPosition(to.stop))) continue

      const key = `${trip.type}/${from.stop.id}/${to.stop.id}`
      const known = paths.get(key) ?? { index: paths.size, path: await getPath(city, trip.type, from.stop, to.stop) }
      paths.set(key, known)
      legs.push({
        departure: from.departure,
        arrival: Math.max(to.arrival, from.departure + 20_000),
        stop: addStop(to.stop),
        path: known.index,
      })
    }
    if (legs.length > 0) trips.push({ ...trip, legs })
  }
  return {
    trips,
    stops: [...stops.values()].map(({ stop }) => stop),
    paths: [...paths.values()].map(({ path }) => path),
  }
}

function getPosition({ longitude, latitude }: Stop): Position {
  return [longitude, latitude]
}

// platforms of trains are long, so their stations lie further away from the tracks
const SNAP_METERS: Record<VehicleType, number> = { tram: 45, bus: 45, train: 130, ship: 150, cableway: 80 }

const pathCache = new Map<string, Position[]>()
let lastPause = 0

async function getPath(city: City, type: VehicleType, from: Stop, to: Stop) {
  const key = `${city.id}/${type}/${from.id}/${to.id}`
  let path = pathCache.get(key)
  if (!path) {
    // lets other requests through while many paths are searched
    if (Date.now() - lastPause > 30) {
      await new Promise((resolve) => setImmediate(resolve))
      lastPause = Date.now()
    }
    const ends: [Position, Position] = [getPosition(from), getPosition(to)]
    path = (await getNetwork(city, type)).findPath(...ends, SNAP_METERS[type]) ?? ends
    if (path.length < 2) path = ends
    pathCache.set(key, path)
  }
  return path
}

/** Frees the memory of all timetables, when nobody asks for them anymore. */
export function releaseTransit() {
  monitors.clear()
  pathCache.clear()
}

const departures = new Map<string, { expires: number; result: Promise<Departure[]> }>()

/** Returns the next departures at a stop, which cost no request if it is a hub. */
export function getDepartures(stopId: string) {
  let cached = departures.get(stopId)
  if (!cached || cached.expires < Date.now()) {
    const known = [...monitors.values()].map((monitor) => monitor.findDepartures(stopId))
    const hub = known.find(({ isHub, departures }) => isHub && departures.length >= MIN_HUB_DEPARTURES)
    if (hub) return Promise.resolve(hub.departures)

    const result = loadDepartures(stopId).catch((error) => {
      // some lines are better than none
      const partial = known.find(({ departures }) => departures.length > 0)
      if (!partial) throw error
      return partial.departures
    })
    cached = { expires: Date.now() + DEPARTURES_CACHE_MS, result }
    departures.delete(stopId)
    departures.set(stopId, cached)
    if (departures.size > MAX_CACHED_STOPS) departures.delete(departures.keys().next().value!)
    cached.result.catch(() => departures.delete(stopId))
  }
  return cached.result
}

async function loadDepartures(stopId: string): Promise<Departure[]> {
  await stopBudget.spend()
  const { connections = [] } = await loadConnections({ stop: stopId, limit: `${DEPARTURE_COUNT}` })
  return connections
    .filter(({ dep_delay }) => !isCancelled(dep_delay))
    .map((connection) => {
      const line = parseLine(connection)
      return { ...line, time: parseSwissTime(connection.time) + line.delay * MINUTE }
    })
    .sort((a, b) => a.time - b.time)
}

/** Splits a timestamp into its Swiss date and time, as YYYY-MM-DD and HH:MM. */
function formatSwissTime(timestamp: number) {
  return new Date(timestamp).toLocaleString('sv-SE', { timeZone: 'Europe/Zurich' }).slice(0, 16).split(' ')
}

/** Returns the timestamp of a Swiss date and time, given as YYYY-MM-DD HH:MM:SS. */
function parseSwissTime(text: string) {
  return Date.parse(`${text.replace(' ', 'T')}Z`) - getOffset(text.slice(0, 13))
}

const offsets = new Map<string, number>()

function getOffset(hour: string) {
  let offset = offsets.get(hour)
  if (offset === undefined) {
    const utc = Date.parse(`${hour.replace(' ', 'T')}:00:00Z`)
    offset = Date.parse(`${formatSwissTime(utc).join('T')}:00Z`) - utc
    offsets.set(hour, offset)
  }
  return offset
}
