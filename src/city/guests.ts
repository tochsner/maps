import type { Text } from '../i18n'
import { getLuck } from './luck'
import type { Place } from './places'
import { getCast, move, type Scene } from './scenes'
import { CHAT_MS, type Figure } from './walkers'

// how many groups of two are around
const FEWEST_PAIRS = 1
const MOST_PAIRS = 2

// around the icon of the place
const NEAREST_METERS = 5.5
const FARTHEST_METERS = 8
const PAIR_GAP_METERS = 3.6

// pairs talk, and then enjoy the silence
const ROUND_MS = 3 * CHAT_MS

const DOINGS: Record<'cafe' | 'bar' | 'restaurant', ((place: string) => Text)[]> = {
  cafe: [
    (place) => [`Having a cappuccino at ${place}`, `Trinkt einen Cappuccino, ${place}`],
    (place) => [`On the third espresso at ${place}`, `Beim dritten Espresso, ${place}`],
    (place) => [`Sharing a piece of cake at ${place}`, `Teilt ein Stück Kuchen, ${place}`],
    (place) => [`Pretending to work at ${place}`, `Tut so, als würde gearbeitet, ${place}`],
  ],
  bar: [
    (place) => [`Having a beer at ${place}`, `Trinkt ein Bier, ${place}`],
    (place) => [`Telling a long story at ${place}`, `Erzählt eine lange Geschichte, ${place}`],
    (place) => [`Just one more drink at ${place}`, `Nur noch ein Glas, ${place}`],
    (place) => [`Waiting for friends at ${place}`, `Wartet auf Freunde, ${place}`],
  ],
  restaurant: [
    (place) => [`Waiting for a table at ${place}`, `Wartet auf einen Tisch, ${place}`],
    (place) => [`Studying the menu at ${place}`, `Studiert die Karte, ${place}`],
    (place) => [`Ordering dessert first at ${place}`, `Bestellt zuerst das Dessert, ${place}`],
    (place) => [`Celebrating a birthday at ${place}`, `Feiert Geburtstag, ${place}`],
  ],
}

/** Guests who stand around each open café, bar and restaurant, and talk to each other. */
export function createGuestScenes(places: Place[]): Scene[] {
  return places.flatMap((place) => {
    const { id, kind, name, isOpen, longitude, latitude } = place
    if (!isOpen || (kind !== 'cafe' && kind !== 'bar' && kind !== 'restaurant')) return []

    const pairs = FEWEST_PAIRS + Math.floor(getLuck(id % 100_003) * (MOST_PAIRS - FEWEST_PAIRS + 1))
    let guests: Figure[] | undefined
    return [
      {
        position: [longitude, latitude],
        from: 0,
        until: Infinity,
        place: (now) => {
          guests ??= seatGuests(place, pairs, DOINGS[kind].map((describe) => describe(name)))
          return guests.map((guest, i) => (i % 2 === 0 ? { ...guest, chat: findChat(guest, guests![i + 1], now) } : guest))
        },
      },
    ]
  })
}

function seatGuests({ id, kind, longitude, latitude }: Place, pairs: number, doings: Text[]): Figure[] {
  const people = getCast(`guests/${id}`, pairs * 2, [longitude, latitude])
  return people.map((person, i) => {
    const isFirst = i % 2 === 0
    const { seed } = people[i - (i % 2)]
    // pairs are spread around the place
    const angle = ((Math.floor(i / 2) + 0.6 * getLuck(seed)) / pairs) * 2 * Math.PI
    const table = move([longitude, latitude], angle, NEAREST_METERS + (FARTHEST_METERS - NEAREST_METERS) * getLuck(seed + 1))
    return {
      person,
      position: move(table, isFirst ? Math.PI : 0, PAIR_GAP_METERS / 2),
      // they look at each other
      isLeft: !isFirst,
      isStanding: true,
      scale: 1,
      doing: doings[Math.floor(getLuck(person.seed + 2) * doings.length)],
      drink: kind === 'cafe' ? 'coffee' : 'beer',
    }
  })
}

function findChat({ person, position }: Figure, { position: partner }: Figure, now: number): Figure['chat'] {
  // everyone has their own rhythm
  const time = now + getLuck(person.character.age + position[0] * 9973) * ROUND_MS
  const elapsedMs = time % ROUND_MS
  if (elapsedMs >= CHAT_MS) return undefined
  return { elapsedMs, round: Math.floor(time / ROUND_MS), partner, areDogs: false }
}
