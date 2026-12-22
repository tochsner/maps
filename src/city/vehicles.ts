import { parseColor, Route, type Position } from './geometry'
import type { Leg, Stop, Transit, Trip, VehicleType } from './transit'

// vehicles that wait at their first stop appear shortly before they leave
const BOARDING_MS = 60_000

const LENGTHS: Record<VehicleType, number> = { tram: 40, bus: 18, train: 200, ship: 45, cableway: 12 }

/** A trip that is prepared for quick lookups. */
export type Vehicle = {
  trip: Trip
  color: [number, number, number]
  textColor: [number, number, number]
  length: number
  route: Route
  /** Legs with the distances along the route at which they start and end. */
  legs: (Leg & { from: number; to: number; nextStop: Stop })[]
}

export type PlacedVehicle = { vehicle: Vehicle; center: Position; body: Position[] }

export function prepareVehicles({ trips, paths, stops }: Transit): Vehicle[] {
  return trips.map((trip) => {
    let distance = 0
    const legs = trip.legs.map((leg) => {
      const from = distance
      distance += new Route(paths[leg.path]).length
      return { ...leg, from, to: distance, nextStop: stops[leg.stop] }
    })
    return {
      trip,
      color: parseColor(trip.color),
      textColor: parseColor(trip.textColor),
      length: LENGTHS[trip.type],
      route: new Route(trip.legs.flatMap(({ path }) => paths[path])),
      legs,
    }
  })
}

/** Returns the leg that a vehicle is on, or the next one while it waits at a stop. */
export function getCurrentLeg({ legs }: Vehicle, now: number) {
  if (now < legs[0].departure - BOARDING_MS) return undefined
  return legs.find(({ arrival }) => now <= arrival)
}

/** Returns where a vehicle is. Its body is drawn with at least the given length. */
export function placeVehicle(vehicle: Vehicle, now: number, minLength: number): PlacedVehicle | null {
  const leg = getCurrentLeg(vehicle, now)
  if (!leg) return null

  const progress = Math.min(Math.max((now - leg.departure) / (leg.arrival - leg.departure), 0), 1)
  // measured with the joints between the paths, which add a few meters
  const scale = vehicle.route.length / (vehicle.legs[vehicle.legs.length - 1].to || 1)
  const distance = (leg.from + (leg.to - leg.from) * ease(progress)) * scale

  // trains may reverse at a station, so they stay on the tracks of one leg
  const isTrain = vehicle.trip.type === 'train'
  const start = isTrain ? leg.from * scale : 0
  const end = isTrain ? leg.to * scale : vehicle.route.length
  const length = Math.min(Math.max(vehicle.length, minLength), end - start)
  const back = Math.min(Math.max(distance - length / 2, start), end - length)
  return {
    vehicle,
    center: vehicle.route.getPosition(back + length / 2),
    body: vehicle.route.slice(back, back + length),
  }
}

/** Speeds up after a stop and slows down before the next one. */
function ease(t: number) {
  return t * t * (3 - 2 * t)
}
