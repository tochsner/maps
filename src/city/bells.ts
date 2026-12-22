import type { Position } from './geometry'

/** A church whose bell strikes the time. */
export type Bell = {
  position: Position
  /** In hertz. */
  pitch: number
  /** No two church clocks agree completely. */
  lateMs: number
}

export const BELLS: Bell[] = [
  { position: [8.5408, 47.3711], pitch: 220, lateMs: 0 },
  { position: [8.5439, 47.3701], pitch: 196, lateMs: 3100 },
  { position: [8.5412, 47.3697], pitch: 262, lateMs: 5300 },
  { position: [7.5922, 47.5564], pitch: 208, lateMs: 0 },
  { position: [7.4516, 46.9472], pitch: 165, lateMs: 2400 },
  { position: [7.4478, 46.9479], pitch: 247, lateMs: 0 },
]

const QUARTER_MS = 15 * 60_000
const STROKE_MS = 2400

export type Stroke = { startsAt: number; pitch: number }

/** Returns the strokes of a bell between two moments: one to three for the quarters, and the number of the hour. */
export function findStrokes({ pitch, lateMs }: Bell, from: number, until: number): Stroke[] {
  // all time zones around here differ by full hours
  const quarterStart = Math.floor((from - lateMs) / QUARTER_MS) * QUARTER_MS
  return [quarterStart, quarterStart + QUARTER_MS].flatMap((start) => {
    const quarter = (start / QUARTER_MS) % 4
    const count = quarter === 0 ? getHour(start) % 12 || 12 : quarter
    return Array.from({ length: count }, (_, i) => ({
      startsAt: start + lateMs + i * STROKE_MS,
      // the smaller bell strikes the quarters
      pitch: quarter === 0 ? pitch : pitch * 1.5,
    })).filter(({ startsAt }) => startsAt >= from && startsAt < until)
  })
}

const HOUR_FORMAT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' })

/** Returns the hour of the day in Switzerland, with its fraction. */
export function getHour(timestamp: number) {
  const [hours, minutes] = HOUR_FORMAT.format(timestamp).split(':').map(Number)
  return hours + minutes / 60
}
