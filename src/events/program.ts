export type VenueKind = 'cinema' | 'concert' | 'stage'

export type Showing = {
  /** Local start time, as HH:MM. */
  time: string
  /** Such as the languages of a movie or the description of a concert. */
  detail: string
}

export type Entry = {
  title: string
  url: string
  /** Today's showings, sorted by time. */
  showings: Showing[]
}

export type Venue = {
  id: string
  kind: VenueKind
  name: string
  longitude: number
  latitude: number
  /** Movies, concerts or plays, the most relevant first. */
  entries: Entry[]
}

export type Program = {
  /** Local date, as YYYY-MM-DD. */
  date: string
  venues: Venue[]
}

const NIGHT_END_HOUR = 5

/** Returns the minutes since the start of the day, which lasts beyond midnight. */
export function getMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return (hours < NIGHT_END_HOUR ? hours + 24 : hours) * 60 + minutes
}

export function getSwissDate(now: Date) {
  // the Swedish locale formats dates as YYYY-MM-DD
  return now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' })
}

export function getSwissTime(now: Date) {
  return now.toLocaleTimeString('sv-SE', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' })
}
