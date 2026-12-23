import type { Text } from '../i18n'
import type { Crowd } from './crowds'
import { pickCharacter, type Character } from './characters'
import type { FootfallStreet } from './footfall'
import { Route, type Position } from './geometry'
import { pickGroup } from './groups'
import { DOG_LOOK, LOOK_COUNT, TOURIST_LOOK } from './people'

export const METERS_PER_DEGREE = 111_320
export const LONGITUDE_SCALE = Math.cos((47.38 * Math.PI) / 180)
const SLICES = 40

/** How many of the people on the streets are drawn, so that the map stays readable. */
export const DRAWN_SHARE = 4 / 9

// people keep to both sides of a street
const STREET_WIDTH = 6
const SLICE_METERS = 8

// meters per second
const MEAN_SPEED = 1.3
const SPEEDS = { stroll: 0.75, walk: 1.3, hurry: 1.95, jog: 3, cycle: 5 }

export type Gait = keyof typeof SPEEDS

// how many people move in which way
const SHARES: [Gait, number][] = [
  ['walk', 0.5],
  ['stroll', 0.24],
  ['hurry', 0.14],
  ['cycle', 0.07],
  ['jog', 0.05],
]

// older people take their time
const CALM_AGE = 68

// how many of those who walk have headphones on
const LISTENER_SHARE = 0.25

const CLOTHES: [number, number, number][] = [
  [244, 211, 158],
  [235, 138, 108],
  [120, 170, 214],
  [246, 240, 228],
  [180, 142, 200],
  [130, 190, 150],
]

export type Person = {
  character: Character
  isTourist: boolean
  gait: Gait
  /** Which drawing shows them. */
  look: number
  color: [number, number, number]
  /** From 0 to 1 for those with headphones on, which decides what they are listening to. */
  taste?: number
}

export type Walker = Person & {
  street: Street
  course: Course
  /** Meters per second, negative to the south. */
  speed: number
  start: number
  /** Position across the street, from 0 to 1. */
  side: number
}

/** How someone moves along their street. */
type Course =
  | { kind: 'loop' }
  // walks up and down, and stops to talk to the other one halfway
  | { kind: 'meeting'; at: number; reach: number; isFirst: boolean }
  // walks once from the start to the end, since a time of the walking clock
  | { kind: 'journey'; startedAt: number }

/** Someone as they are seen at a moment. */
export type Figure = {
  person: Person
  position: Position
  isLeft: boolean
  isStanding: boolean
  /** Below 1 while they appear or disappear. */
  scale: number
  /** What they are up to, if it is not a walk. */
  doing?: Text
  chat?: Chat
  drink?: 'coffee' | 'beer'
}

/** A conversation of two people, of whom only the first one carries it. */
export type Chat = { elapsedMs: number; round: number; partner: Position; areDogs: boolean }

/** The course of a street, as its left and right border in slices from south to north. */
export type Street = { borders: { left: Position; right: Position }[]; length: number }

/** Creates walkers for the drawn share of the people who are on the counted streets at a time. */
export function createWalkers(crowds: Crowd[]): Walker[] {
  return crowds.flatMap(({ outline, northbound, southbound }) => {
    const street = createStreet(outline)
    const center = getCenter(street)
    const seconds = street.length / MEAN_SPEED
    const create = (perHour: number, direction: number) =>
      Array.from({ length: Math.round((perHour / 3600) * seconds * DRAWN_SHARE) }, () => ({
        street,
        ...createLoop(direction, center),
        start: Math.random() * street.length,
        side: 0.12 + 0.76 * Math.random(),
      }))
    return pairUp([...create(northbound, 1), ...create(southbound, -1)])
  })
}

/** Returns the middle of a street, around which its people walk up and down. */
function getCenter({ borders }: Street): Position {
  const { left, right } = borders[Math.floor(borders.length / 2)]
  return [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2]
}

function createLoop(direction: number, position: Position) {
  const person = createPerson(position)
  return {
    ...person,
    taste: chooseTaste(),
    course: { kind: 'loop' } as const,
    speed: direction * SPEEDS[person.gait] * (0.85 + 0.3 * Math.random()),
  }
}

/** Returns the taste in music of someone who walks alone, if they have headphones on. */
export function chooseTaste() {
  return Math.random() < LISTENER_SHARE ? Math.random() : undefined
}

/** Creates someone who fits to where they are. */
export function createPerson(position: Position): Person {
  const group = pickGroup(position)
  const character = pickCharacter(group)
  const isTourist = group === 'tourist'
  return {
    character,
    isTourist,
    gait: character.age >= CALM_AGE || isTourist ? 'stroll' : pickGait(),
    look: isTourist ? TOURIST_LOOK : Math.floor(Math.random() * LOOK_COUNT),
    color: pick(CLOTHES),
  }
}

function pickGait() {
  let rest = Math.random()
  return SHARES.find(([, share]) => (rest -= share) < 0)?.[0] ?? 'walk'
}

function pick<T>(options: T[]) {
  return options[Math.floor(Math.random() * options.length)]
}

const MEETING_SHARE = 0.08
const MIN_REACH = 14
const MAX_REACH = 50
const DOG_SHARE = 0.25

/** Lets some of the people on a street know each other. */
function pairUp(walkers: Walker[]): Walker[] {
  const pairCount = Math.floor((walkers.length * MEETING_SHARE) / 2 + Math.random())
  const pairs = Array.from({ length: Math.min(pairCount, Math.floor(walkers.length / 2)) }, (_, i) => {
    const { street, start, side } = walkers[2 * i]
    const at = street.length * (0.3 + 0.4 * Math.random())
    const reach = Math.min(at, street.length - at, MAX_REACH)
    if (reach < MIN_REACH) return [walkers[2 * i], walkers[2 * i + 1]]

    const haveDogs = Math.random() < DOG_SHARE
    return [true, false].map((isFirst): Walker => {
      const walker = walkers[2 * i + (isFirst ? 0 : 1)]
      return {
        ...walker,
        gait: 'walk',
        taste: undefined,
        look: haveDogs ? DOG_LOOK : walker.look,
        course: { kind: 'meeting', at, reach, isFirst },
        speed: SPEEDS.walk,
        start,
        side,
      }
    })
  }).flat()
  return [...pairs, ...walkers.slice(pairs.length)]
}

/** Creates walkers for the drawn share of the people who are predicted for the streets without a counter. */
export function createPredictedWalkers(streets: FootfallStreet[]): Walker[] {
  return streets.flatMap((street) => {
    const walkers = predictedWalkers.get(street) ?? createWalkersAlong(street)
    predictedWalkers.set(street, walkers)
    return walkers
  })
}

// people stay where they are while more streets are loaded
const predictedWalkers = new WeakMap<FootfallStreet, Walker[]>()

function createWalkersAlong({ path, perHour }: FootfallStreet): Walker[] {
  const route = new Route(path)
  const expected = (perHour / 3600) * (route.length / MEAN_SPEED) * DRAWN_SHARE

  // most streets only have someone from time to time
  const count = Math.floor(expected + Math.random())
  if (count === 0 || route.length === 0) return []
  const street = createStreetAlong(route)
  const walkers = Array.from({ length: count }, () => ({
    street,
    ...createLoop(Math.random() < 0.5 ? -1 : 1, route.getPosition(route.length / 2)),
    start: Math.random() * route.length,
    side: Math.random() < 0.5 ? 0.2 * Math.random() : 1 - 0.2 * Math.random(),
  }))
  return pairUp(walkers)
}

function createStreetAlong(route: Route): Street {
  const { length } = route
  const count = Math.max(2, Math.ceil(length / SLICE_METERS) + 1)
  const borders = Array.from({ length: count }, (_, i) => {
    const along = (length * i) / (count - 1)
    const [longitude, latitude] = route.getPosition(along)
    const [a, b] = [route.getPosition(Math.max(along - 1, 0)), route.getPosition(Math.min(along + 1, length))]
    const [x, y] = [(b[0] - a[0]) * LONGITUDE_SCALE, b[1] - a[1]]
    const scale = STREET_WIDTH / 2 / METERS_PER_DEGREE / (Math.hypot(x, y) || 1)
    const [east, north] = [(y * scale) / LONGITUDE_SCALE, -x * scale]
    return {
      left: [longitude - east, latitude - north] as Position,
      right: [longitude + east, latitude + north] as Position,
    }
  })
  return { borders, length }
}

/** Cuts the outline of a street into slices along its longest direction. */
function createStreet(outline: Position[]): Street {
  const [originLongitude, originLatitude] = outline[0]
  const points = outline.map(([longitude, latitude]) => [
    (longitude - originLongitude) * LONGITUDE_SCALE * METERS_PER_DEGREE,
    (latitude - originLatitude) * METERS_PER_DEGREE,
  ])

  let axis = [0, 1]
  let longest = 0
  for (const a of points) {
    for (const b of points) {
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (length > longest && b[1] >= a[1]) [axis, longest] = [[(b[0] - a[0]) / length, (b[1] - a[1]) / length], length]
    }
  }

  // coordinates along and across the axis
  const turned = points.map(([x, y]) => [x * axis[0] + y * axis[1], y * axis[0] - x * axis[1]])
  const start = Math.min(...turned.map(([along]) => along))
  const length = Math.max(...turned.map(([along]) => along)) - start
  const unproject = (along: number, across: number): Position => [
    originLongitude + (along * axis[0] - across * axis[1]) / (LONGITUDE_SCALE * METERS_PER_DEGREE),
    originLatitude + (along * axis[1] + across * axis[0]) / METERS_PER_DEGREE,
  ]

  const borders = Array.from({ length: SLICES }, (_, i) => {
    const along = start + (length * (i + 0.5)) / SLICES
    const crossings: number[] = []
    for (let j = 1; j < turned.length; j++) {
      const [a, b] = [turned[j - 1], turned[j]]
      if (a[0] > along !== b[0] > along) crossings.push(a[1] + ((b[1] - a[1]) * (along - a[0])) / (b[0] - a[0]))
    }
    return { left: unproject(along, Math.min(...crossings)), right: unproject(along, Math.max(...crossings)) }
  })
  return { borders, length }
}

/** Sends someone on a walk along a path, at their usual speed. */
export function createJourney(person: Person, path: Position[], startedAt: number): Walker {
  const route = new Route(path)
  const speed = 'speed' in person ? Math.abs((person as Walker).speed) : SPEEDS[person.gait]
  const course = { kind: 'journey', startedAt: getWalkingTime(startedAt) } as const
  return { ...person, street: createStreetAlong(route), course, speed, start: 0, side: 0.5 }
}

/** Returns the meters that are left of a journey. */
export function getRemainingMeters(walker: Walker, now: number) {
  return walker.street.length - getMotion(walker, now).along
}

// everyone walks by the same clock, which can run faster without letting anyone jump
let clock = { real: 0, walking: 0, pace: 1 }

/** Lets everybody walk faster or slower from now on. */
export function setPace(pace: number) {
  const now = Date.now()
  clock = { real: now, walking: getWalkingTime(now), pace }
}

function getWalkingTime(now: number) {
  return clock.walking + (now - clock.real) * clock.pace
}

export function placeWalker(walker: Walker, now: number): Position {
  return placeOnStreet(walker, getMotion(walker, now).along)
}

export function observeWalker(walker: Walker, now: number): Figure {
  const { along, direction, isStanding, talk } = getMotion(walker, now)
  const position = placeOnStreet(walker, along)
  const isLeft = placeOnStreet(walker, along + direction)[0] < position[0]
  const chat = talk && {
    ...talk,
    partner: placeOnStreet(walker, along + direction * 2 * CHAT_GAP),
    areDogs: walker.look === DOG_LOOK,
  }
  return { person: walker, position, isLeft, isStanding, scale: 1, chat }
}

type Motion = {
  along: number
  direction: number
  isStanding: boolean
  talk?: { elapsedMs: number; round: number }
}

function getMotion(walker: Walker, now: number): Motion {
  const { course, street, speed, start } = walker
  const time = getWalkingTime(now)
  if (course.kind === 'journey') {
    const along = Math.min(Math.max(((time - course.startedAt) / 1000) * speed, 0), street.length)
    return { along, direction: 1, isStanding: along === street.length }
  }
  if (course.kind === 'meeting') return getMeetingMotion(walker, course, time)

  const isResting = walker.isTourist && (time + start * 1000) % PHOTO_EVERY_MS > PHOTO_EVERY_MS - PHOTO_MS
  const walked = walker.isTourist ? getTimeWithoutPhotos(time + start * 1000) : time
  const along = (((start + (speed * walked) / 1000) % street.length) + street.length) % street.length
  return { along, direction: Math.sign(speed), isStanding: isResting }
}

// tourists stop again and again to take a picture
const PHOTO_EVERY_MS = 40_000
const PHOTO_MS = 7000

function getTimeWithoutPhotos(time: number) {
  const walkMs = PHOTO_EVERY_MS - PHOTO_MS
  return Math.floor(time / PHOTO_EVERY_MS) * walkMs + Math.min(time % PHOTO_EVERY_MS, walkMs)
}

export const CHAT_MS = 16_000

// half of the meters between two people who talk
const CHAT_GAP = 2.2

function getMeetingMotion({ speed, start }: Walker, course: Course & { kind: 'meeting' }, time: number): Motion {
  const { at, reach, isFirst } = course
  const approachMs = ((reach - CHAT_GAP) / speed) * 1000
  const crossingMs = ((2 * reach) / speed) * 1000 + CHAT_MS
  const shifted = time + start * 1000
  const round = Math.floor(shifted / crossingMs)
  const elapsed = shifted - round * crossingMs

  // both cross the meeting point, and turn around when they are far enough
  const direction = (round % 2 === 0 ? 1 : -1) * (isFirst ? 1 : -1)
  const talkMs = Math.min(Math.max(elapsed - approachMs, 0), CHAT_MS)
  const progress = -reach + ((elapsed - talkMs) / 1000) * speed
  const isStanding = talkMs > 0 && talkMs < CHAT_MS
  return {
    along: at + direction * progress,
    direction,
    isStanding,
    talk: isStanding && isFirst ? { elapsedMs: talkMs, round } : undefined,
  }
}

function placeOnStreet({ street: { borders, length }, side }: Walker, along: number): Position {
  const slice = Math.min(Math.max((along / length) * borders.length, 0), borders.length - 1.001)
  const a = borders[Math.floor(slice)]
  const b = borders[Math.floor(slice) + 1]
  const t = slice % 1
  return [0, 1].map((axis) => {
    const left = a.left[axis] + (b.left[axis] - a.left[axis]) * t
    const right = a.right[axis] + (b.right[axis] - a.right[axis]) * t
    return left + (right - left) * side
  }) as Position
}
