import { getDistance, type Position } from './geometry'
import type { ReachedStreet } from './transit'

const METERS_PER_MINUTE = 80

// how far a door or a platform may be from the street
const MAX_DETOUR = 70

/** Returns the minutes to walk to a position, or null if it is out of reach. */
export function getWalkMinutes(reach: ReachedStreet[], position: Position) {
  let meters = Infinity
  for (const { path, meters: ends } of reach) {
    // most streets are ruled out without computing a distance
    if (ends[0] >= meters || Math.abs(path[0][1] - position[1]) > 0.0007) continue
    const detour = getDistance(path[0], position)
    if (detour < MAX_DETOUR) meters = Math.min(meters, ends[0] + detour)
  }
  return meters === Infinity ? null : Math.max(1, Math.round(meters / METERS_PER_MINUTE))
}

export function toMinutes(meters: number) {
  return meters / METERS_PER_MINUTE
}
