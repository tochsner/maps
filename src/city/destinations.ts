import type { Listing } from '../events/useListings'
import { LANDMARKS } from '../storybook/landmarks'
import { getDistance, type Position } from './geometry'
import type { Place } from './places'
import { formatTime } from './format'
import { untranslated, type Text } from '../i18n'
import { translateCuisine } from './cuisines'
import { placeWalker, type Person, type Walker } from './walkers'

const NEAREST_METERS = 80
const FARTHEST_METERS = 1200

// how far a destination may lie to the side of the way, as the cosine of the angle
const AHEAD = 0.8

const LOOK_AHEAD_MS = 4000

// there are far more places to eat and drink than events, which would hardly ever be chosen otherwise
const EVENT_SHARE = 0.4

export type Destination = {
  name: Text
  position: Position
  /** What awaits people there, if it is not an event. */
  detail?: Text
  event?: { title: string; time: string }
}

const destinations = new WeakMap<Person, Destination | null>()

/** Returns where someone is going tonight, which is an open place or an event ahead of them. Null means home. */
export function getDestination(walker: Walker, places: Place[], listings: Listing[]) {
  let destination = destinations.get(walker)
  if (destination === undefined) {
    destination = chooseDestination(walker, places, listings)
    // nobody changes their mind
    if (places.length > 0) destinations.set(walker, destination)
  }
  return destination
}

/** Lets someone who is followed keep their destination, so that it is the same everywhere. */
export function setDestination(walker: Walker, destination: Destination | null) {
  destinations.set(walker, destination)
}

function chooseDestination(walker: Walker, places: Place[], listings: Listing[]): Destination | null {
  const now = Date.now()
  const position = placeWalker(walker, now)
  const next = placeWalker(walker, now + LOOK_AHEAD_MS)
  const isAhead = ({ longitude, latitude }: { longitude: number; latitude: number }) => {
    const target: Position = [longitude, latitude]
    const meters = getDistance(position, target)
    return meters > NEAREST_METERS && meters < FARTHEST_METERS && getAlignment(position, next, target) > AHEAD
  }

  if (walker.isTourist) {
    const landmark = pick(LANDMARKS.filter(({ position: [longitude, latitude] }) => isAhead({ longitude, latitude })))
    // the names go on with an explanation
    if (landmark) {
      const name = landmark.name.map((words) => words.split(',')[0]) as Text
      const detail: Text = ['One more photo for the album', 'Noch ein Foto fürs Album']
      return { name, position: landmark.position, detail }
    }
  }

  const events = listings
    .filter(({ venue }) => isAhead(venue))
    .flatMap(({ venue, entries }) => entries.map(({ title, time }) => ({ name: untranslated(venue.name), position: toPosition(venue), event: { title, time } })))
  const openPlaces = places.filter((place) => place.isOpen && isAhead(place)).map(toDestination)
  const prefersEvent = Math.random() < EVENT_SHARE
  return pick(prefersEvent && events.length > 0 ? events : openPlaces) ?? pick(events) ?? null
}

const NEARBY_METERS = 500

/** Returns where someone goes who has no direction yet, such as after a movie. */
export function findNearbyDestination(position: Position, places: Place[]): Destination | null {
  const open = places.filter((place) => place.isOpen && getDistance(position, toPosition(place)) < NEARBY_METERS)
  const place = pick(open)
  return place ? toDestination(place) : null
}

function toDestination(place: Place): Destination {
  const { name, germanName = name, cuisine, changesAt } = place
  const [food, germanFood] = translateCuisine(cuisine)
  const until: Text = changesAt === null ? ['Open now', 'Jetzt geöffnet'] : [`Open until ${formatTime(changesAt)}`, `Offen bis ${formatTime(changesAt)}`]
  return {
    name: [name, germanName],
    position: toPosition(place),
    detail: [[food, until[0]].filter(Boolean).join(' · '), [germanFood, until[1]].filter(Boolean).join(' · ')],
  }
}

function toPosition({ longitude, latitude }: { longitude: number; latitude: number }): Position {
  return [longitude, latitude]
}

/** Returns the cosine of the angle between the way someone walks and the way to a target. */
function getAlignment(from: Position, next: Position, target: Position) {
  const scale = Math.cos((from[1] * Math.PI) / 180)
  const [x0, y0] = [(next[0] - from[0]) * scale, next[1] - from[1]]
  const [x1, y1] = [(target[0] - from[0]) * scale, target[1] - from[1]]
  return (x0 * x1 + y0 * y1) / (Math.hypot(x0, y0) * Math.hypot(x1, y1) || 1)
}

function pick<T>(options: T[]): T | undefined {
  return options[Math.floor(Math.random() * options.length)]
}
