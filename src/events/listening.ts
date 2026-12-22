import type { Viewport } from '@deck.gl/core'
import { getDistance, type Position } from '../city/geometry'
import type { Listing } from './useListings'

// how high someone is above the map, for each meter that a pixel covers
const HEIGHT_PER_PIXEL = 1000

const HEARING_METERS = 1000
const LOUDEST_METERS = 150

export const QUIETEST_VOLUME = 2
const LOUDEST_VOLUME = 28

/** Returns the closest concert that can be heard from here and how loud it is, from 0 to 100. */
export function findAudibleConcert(listings: Listing[], viewport: Viewport) {
  let closest: { id: string; meters: number } | null = null
  for (const { venue, entries } of listings) {
    if (venue.kind !== 'concert' || entries.length === 0) continue

    const position: Position = [venue.longitude, venue.latitude]
    const [x, y] = viewport.project(position)
    if (x < 0 || y < 0 || x > viewport.width || y > viewport.height) continue

    // zooming in means to come down to the concert
    const center = viewport.unproject([viewport.width / 2, viewport.height / 2]) as Position
    const meters = Math.hypot(getDistance(center, position), viewport.metersPerPixel * HEIGHT_PER_PIXEL)
    if (meters < HEARING_METERS && (!closest || meters < closest.meters)) closest = { id: venue.id, meters }
  }
  return closest && { id: closest.id, volume: getVolume(closest.meters) }
}

function getVolume(meters: number) {
  const closeness = Math.log(HEARING_METERS / meters) / Math.log(HEARING_METERS / LOUDEST_METERS)
  return QUIETEST_VOLUME + (LOUDEST_VOLUME - QUIETEST_VOLUME) * Math.min(closeness, 1) ** 2
}
