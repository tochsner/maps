import type { Listing } from '../events/useListings'
import type { Text } from '../i18n'
import type { Position } from './geometry'
import { getLuck } from './luck'
import type { Place, PlaceKind } from './places'
import { ARRIVAL_METERS, getCast, move, walk, WALK_MS, type Scene } from './scenes'

// how often someone goes in or comes out
const EVENT_VISIT_MS = 7_900
const PLACE_VISIT_MS = 24_750

const VISITED_KINDS: PlaceKind[] = ['restaurant', 'cafe', 'bar', 'takeaway', 'icecream', 'market', 'rink', 'museum']

// after this many visits, the same people come back
const REGULAR_COUNT = 16

/** People who go in and out of all places that are open, and of venues with events that are still to come. */
export function createVisitScenes(places: Place[], listings: Listing[]): Scene[] {
  return [
    ...places
      .filter(({ isOpen, kind }) => isOpen && VISITED_KINDS.includes(kind))
      .map((place) => createVisitScene(`${place.id}`, place.name, [place.longitude, place.latitude], PLACE_VISIT_MS)),
    ...listings
      .filter(({ entries }) => entries.length > 0)
      .map(({ venue }) => createVisitScene(venue.id, venue.name, [venue.longitude, venue.latitude], EVENT_VISIT_MS)),
  ]
}

function createVisitScene(id: string, name: string, door: Position, everyMs: number): Scene {
  const entering: Text = [`Going into ${name}`, `Geht hinein: ${name}`]
  const leaving: Text = [`Coming out of ${name}`, `Kommt heraus: ${name}`]
  const place = (now: number) => {
    const people = getCast(`visits/${id}`, REGULAR_COUNT, door, true)
    // not every door opens at the same moment
    const time = now + people[0].seed * everyMs
    const last = Math.floor(time / everyMs)
    const underway = Math.ceil(WALK_MS / everyMs)
    return Array.from({ length: underway + 1 }, (_, i) => last - i).flatMap((visit) => {
      const person = people[visit % REGULAR_COUNT]
      const start = now - (time - visit * everyMs)
      const outside = move(door, getLuck(person.seed + visit) * 2 * Math.PI, ARRIVAL_METERS)
      const isEntering = getLuck(person.seed + visit + 0.5) < 0.6
      return isEntering
        ? walk(person, now, start, start + WALK_MS, outside, door, entering)
        : walk(person, now, start, start + WALK_MS, door, outside, leaving)
    })
  }
  return { position: door, from: 0, until: Infinity, place }
}
