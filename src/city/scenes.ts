import type { Listing } from '../events/useListings'
import { getMinutes, getSwissTime, type VenueKind } from '../events/program'
import { shortenStopName } from '../cities'
import type { Text } from '../i18n'
import type { Position } from './geometry'
import { getLuck } from './luck'
import { placeVehicle, type Vehicle } from './vehicles'
import { chooseTaste, createPerson, METERS_PER_DEGREE, LONGITUDE_SCALE, type Figure, type Person } from './walkers'
import type { VehicleType } from './transit'

const SECOND = 1000
const MINUTE = 60 * SECOND

// how far away people come into sight
export const ARRIVAL_METERS = 32
export const WALK_MS = 22 * SECOND
const FADE_MS = SECOND

type Bounds = [west: number, south: number, east: number, north: number]

/** Something that people gather for, which looks the same each time it is drawn for the same moment. */
export type Scene = {
  position: Position
  from: number
  until: number
  place: (now: number) => Figure[]
}

/** Returns the scenes that take place in an area around now. */
export function findScenes(scenes: Scene[], now: number, [west, south, east, north]: Bounds) {
  const margin = ARRIVAL_METERS / METERS_PER_DEGREE
  return scenes.filter(({ position: [longitude, latitude], from, until }) => {
    return (
      now >= from &&
      now <= until &&
      longitude > west - margin &&
      longitude < east + margin &&
      latitude > south - margin &&
      latitude < north + margin
    )
  })
}

// how many people get on or off at a stop
const PASSENGERS: Record<VehicleType, number> = { tram: 2, bus: 1, train: 5, ship: 4, cableway: 1 }
const LONGEST_WAIT_MS = 150 * SECOND
const BOARDING_MS = 4 * SECOND

/** People who get on and off at every stop, when the timetable says so. */
export function createStopScenes(vehicles: Vehicle[]): Scene[] {
  return vehicles.flatMap((vehicle) => {
    const { trip, legs } = vehicle
    const [name, germanName] = getVehicleName(trip.type, trip.line)
    const waitingText: Text = [`Waiting for ${name} to ${trip.destination}`, `Wartet auf ${germanName} nach ${trip.destination}`]
    const start = createStopScene(vehicle, `${trip.id}/start`, legs[0].departure, null, waitingText)
    const others = legs.map(({ arrival, nextStop }, i) => {
      const isLast = i === legs.length - 1
      const waiting = isLast ? null : waitingText
      const stop = shortenStopName(nextStop.name)
      const leaving: Text = [`Just got off ${name} at ${stop}`, `Gerade ausgestiegen: ${germanName}, ${stop}`]
      return createStopScene(vehicle, `${trip.id}/${nextStop.id}`, arrival, leaving, waiting)
    })
    return [start, ...others]
  })
}

const GERMAN_VEHICLES: Record<VehicleType, string> = { tram: 'Tram', bus: 'Bus', train: '', ship: 'Schiff', cableway: 'Seilbahn' }

function getVehicleName(type: VehicleType, line: string): Text {
  // the lines of trains, such as S12, need no explanation
  return [`${type === 'train' ? '' : type} ${line}`.trim(), `${GERMAN_VEHICLES[type]} ${line}`.trim()]
}

function createStopScene(vehicle: Vehicle, id: string, time: number, leaving: Text | null, waiting: Text | null): Scene {
  const count = PASSENGERS[vehicle.trip.type]
  let body: Position[] | undefined
  const place = (now: number) => {
    body ??= placeVehicle(vehicle, time, 0)?.body
    if (!body) return []

    const doors = body
    const people = getCast(id, count * 2, body[0])
    return people.flatMap((person, i): Figure[] => {
      const luck = (salt: number) => getLuck(person.seed + salt)
      const door = interpolateBody(doors, luck(1))
      const angle = luck(2) * 2 * Math.PI
      if (i < count) {
        if (!waiting) return []
        const spot = move(door, angle, 6 + 5 * luck(3))
        const arrival = time - LONGEST_WAIT_MS * (0.3 + 0.7 * luck(4)) + WALK_MS
        return comeAndGo(person, { now, from: move(spot, angle, ARRIVAL_METERS), spot, door, arrival, entry: time, doing: waiting })
      }
      if (!leaving) return []
      const start = time + luck(4) * BOARDING_MS
      return walk(person, now, start, start + WALK_MS, door, move(door, angle, ARRIVAL_METERS), leaving)
    })
  }

  // its first position is good enough to know whether it is in view
  const position = vehicle.route.getPosition(getDistanceAt(vehicle, id, time))
  return { position, from: time - LONGEST_WAIT_MS, until: time + WALK_MS + BOARDING_MS, place }
}

function getDistanceAt({ legs, route }: Vehicle, id: string, time: number) {
  if (id.endsWith('/start')) return 0
  const leg = legs.find(({ arrival }) => arrival === time)
  return ((leg?.to ?? 0) * route.length) / (legs[legs.length - 1].to || 1)
}

function interpolateBody(body: Position[], t: number): Position {
  const [a, b] = [body[0], body[body.length - 1]]
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

const QUEUE_MS = 25 * MINUTE
const ENTRY_MS = 90 * SECOND
const EXIT_MS = 4 * MINUTE
const EXIT_COUNT = 18

// people are drawn larger than they are, so they need more room as well
const QUEUE_GAP_METERS = 3
const DOOR_METERS = 9

// programs only tell when something starts
const DURATION_MS: Record<VenueKind, number> = { cinema: 130 * MINUTE, concert: 120 * MINUTE, stage: 120 * MINUTE }

/**
 * People who gather at a venue before something starts, and who leave together after its likely end.
 * The current time has to be a full minute.
 */
export function createVenueScenes(listings: Listing[], minute: number): Scene[] {
  const today = getMinutes(getSwissTime(new Date(minute)))
  return listings.flatMap(({ venue }) => {
    const titles = new Map<string, string[]>()
    for (const { title, showings } of venue.entries) {
      for (const { time } of showings) titles.set(time, [...(titles.get(time) ?? []), title])
    }
    const position: Position = [venue.longitude, venue.latitude]
    return [...titles].flatMap(([time, names]) => {
      const id = `${venue.id}/${time}`
      const startsAt = minute + (getMinutes(time) - today) * MINUTE
      const endsAt = startsAt + DURATION_MS[venue.kind]
      const entering: Scene = {
        position,
        from: startsAt - QUEUE_MS,
        until: startsAt + ENTRY_MS + WALK_MS,
        place: (at) => placeQueue(id, venue.kind, position, startsAt, names, time, at),
      }
      const leaving: Scene = {
        position,
        from: endsAt,
        until: endsAt + EXIT_MS,
        place: (at) => placeExit(id, position, endsAt, names, venue.name, at),
      }
      return [entering, leaving]
    })
  })
}

function placeQueue(id: string, kind: VenueKind, door: Position, startsAt: number, titles: string[], time: string, now: number) {
  const count = kind === 'concert' ? 14 : Math.min(5 + 2 * titles.length, 11)
  const people = getCast(`${id}/in`, count, door)
  const direction = getLuck(people[0].seed) * 2 * Math.PI
  return people.flatMap((person, i) => {
    // concerts have a crowd in front of the door, everyone else stands in line
    const angle = kind === 'concert' ? getLuck(person.seed + 1) * 2 * Math.PI : direction
    const meters = kind === 'concert' ? DOOR_METERS + 14 * getLuck(person.seed + 2) : DOOR_METERS + i * QUEUE_GAP_METERS
    const spot = move(door, angle, meters)
    const arrival = startsAt - (QUEUE_MS - WALK_MS) * (1 - i / count)
    const entry = startsAt + (ENTRY_MS * i) / count
    const title = titles[i % titles.length]
    const doing: Text =
      kind === 'concert'
        ? [`Waiting for the doors to open: ${title}, ${time}`, `Wartet auf die Türöffnung: ${title}, ${time}`]
        : [`In line for ${title}, ${time}`, `Steht an für ${title}, ${time}`]
    return comeAndGo(person, { now, from: move(spot, angle, ARRIVAL_METERS), spot, door, arrival, entry, doing })
  })
}

function placeExit(id: string, door: Position, endsAt: number, titles: string[], venue: string, now: number) {
  return getCast(`${id}/out`, EXIT_COUNT, door, true).flatMap((person, i) => {
    const start = endsAt + ((EXIT_MS - WALK_MS) * i) / EXIT_COUNT
    const target = move(door, getLuck(person.seed + 1) * 2 * Math.PI, ARRIVAL_METERS)
    const title = titles[i % titles.length]
    const doing: Text = [`Just saw ${title} at ${venue}`, `Kommt gerade aus ${title}, ${venue}`]
    return walk(person, now, start, start + WALK_MS, door, target, doing)
  })
}

type Visit = { now: number; from: Position; spot: Position; door: Position; arrival: number; entry: number; doing: Text }

/** Someone who arrives, waits at a spot and goes in. */
function comeAndGo(person: SceneryPerson, { now, from, spot, door, arrival, entry, doing }: Visit): Figure[] {
  if (now < arrival) return walk(person, now, arrival - WALK_MS, arrival, from, spot, doing)
  if (now < entry) return [{ person, position: spot, isLeft: door[0] < spot[0], isStanding: true, scale: 1, doing }]
  return walk(person, now, entry, entry + BOARDING_MS, spot, door, doing)
}

export function walk(person: SceneryPerson, now: number, start: number, end: number, from: Position, to: Position, doing: Text): Figure[] {
  if (now < start || now > end) return []
  const t = (now - start) / (end - start)
  return [
    {
      person,
      position: [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t],
      isLeft: to[0] < from[0],
      isStanding: false,
      // nobody appears or disappears all of a sudden
      scale: Math.min((now - start) / FADE_MS, (end - now) / FADE_MS, 1),
      doing,
    },
  ]
}

export function move([longitude, latitude]: Position, angle: number, meters: number): Position {
  return [
    longitude + (Math.cos(angle) * meters) / METERS_PER_DEGREE / LONGITUDE_SCALE,
    latitude + (Math.sin(angle) * meters) / METERS_PER_DEGREE,
  ]
}

type SceneryPerson = Person & { seed: number }

const MAX_CASTS = 5000
const casts = new Map<string, SceneryPerson[]>()

/** Returns the people of a scene, who stay the same while the data around them is refreshed. Some who walk have headphones on. */
export function getCast(id: string, count: number, position: Position, areWalking = false) {
  let cast = casts.get(id)
  if (!cast) {
    cast = Array.from({ length: count }, () => ({
      ...createPerson(position),
      taste: areWalking ? chooseTaste() : undefined,
      gait: 'walk' as const,
      seed: Math.random() * 1000,
    }))
    casts.set(id, cast)
    if (casts.size > MAX_CASTS) casts.delete(casts.keys().next().value!)
  }
  return cast
}
