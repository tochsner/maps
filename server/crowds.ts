import type { Crowd } from '../src/city/crowds.ts'
import { cacheForToday } from './caches.ts'
import { loadJson } from './web.ts'

const COUNTS_URL = 'https://data.stadt-zuerich.ch/api/3/action/datastore_search'
const COUNTS_ID = 'ec1fc740-8e54-4116-aab7-3394575b4666'
const STREETS_URL =
  'https://data.stadt-zuerich.ch/dataset/hystreet_fussgaengerfrequenzen/download/hystreet_locations.json'

const HOUR = 3_600_000
const DAY = 24 * HOUR

// a week ago was the same day of the week, yesterday tells more about the season and the weather
const WEEK_WEIGHT = 0.7
const YESTERDAY_WEIGHT = 0.3

// a counter that sees nobody in the daytime is broken
const DAYTIME = { start: 7, end: 21 }

const MIN_TREND = 0.5
const MAX_TREND = 2

type Count = {
  timestamp: string
  location_id: string
  ltr_label: string
  ltr_pedestrians_count: string
  rtl_pedestrians_count: string
}
type Street = { id: number; geometry: { coordinates: [number, number][][] }; properties: { name: string } }

/** People per hour by the start of the hour. */
type Series = Map<number, number>

/**
 * Estimates how many people walk along the streets with counters right now.
 * The counts are published hours late, so this combines the same hour a week ago and yesterday,
 * scaled by how today compared to them until the latest count.
 */
export async function getCrowds(): Promise<Crowd[]> {
  const data = await getData()
  if (!data) throw new Error('No pedestrian counts available.')

  return data.streets.map(({ id, geometry, properties }) => {
    const counts = data.counts.filter(({ location_id }) => location_id === `${id}`)
    const isNorthFirst = counts[0]?.ltr_label === 'Hauptbahnhof'
    const [first, second] = (['ltr_pedestrians_count', 'rtl_pedestrians_count'] as const).map((field) =>
      estimate(getSeries(counts, field), Date.now()),
    )
    return {
      name: properties.name,
      outline: geometry.coordinates[0],
      northbound: isNorthFirst ? first : second,
      southbound: isNorthFirst ? second : first,
    }
  })
}

const getData = cacheForToday('pedestrians', async () => {
  const query = new URLSearchParams({ resource_id: COUNTS_ID, sort: 'timestamp desc', limit: '1000' })
  const [counts, streets] = await Promise.all([
    loadJson<{ result: { records: Count[] } }>(`${COUNTS_URL}?${query}`),
    loadJson<{ features: Street[] }>(STREETS_URL),
  ])
  return { counts: counts.result.records, streets: streets.features }
})

function getSeries(counts: Count[], field: 'ltr_pedestrians_count' | 'rtl_pedestrians_count'): Series {
  // the latest hour was still being counted when it was published
  const latest = Math.max(...counts.map(({ timestamp }) => Date.parse(timestamp)))
  return new Map(
    counts
      .map((count) => [Date.parse(count.timestamp), Number(count[field])] as const)
      .filter(([time, people]) => time < latest && (people > 0 || !isDaytime(time))),
  )
}

function isDaytime(time: number) {
  const hour = Number(new Date(time).toLocaleString('sv-SE', { timeZone: 'Europe/Zurich' }).slice(11, 13))
  return hour >= DAYTIME.start && hour < DAYTIME.end
}

function estimate(series: Series, now: number) {
  // counts stand for the middle of their hour
  const position = now - HOUR / 2
  const hour = Math.floor(position / HOUR) * HOUR
  const progress = (position - hour) / HOUR
  const usual = (getUsual(series, hour) ?? 0) * (1 - progress) + (getUsual(series, hour + HOUR) ?? 0) * progress
  return Math.round(usual * getTrend(series, now))
}

/** Returns how many people were there at the same time on the earlier days. */
function getUsual(series: Series, hour: number) {
  const week = series.get(hour - 7 * DAY)
  const yesterday = series.get(hour - DAY)
  if (week === undefined || yesterday === undefined) return week ?? yesterday
  return WEEK_WEIGHT * week + YESTERDAY_WEIGHT * yesterday
}

/** Compares today's counts so far with the usual ones. */
function getTrend(series: Series, now: number) {
  let today = 0
  let usual = 0
  for (const [hour, people] of series) {
    const usualPeople = getUsual(series, hour)
    if (hour < now - DAY / 2 || usualPeople === undefined) continue
    today += people
    usual += usualPeople
  }
  return usual > 0 ? Math.min(Math.max(today / usual, MIN_TREND), MAX_TREND) : 1
}
