import { getMinutes, type Venue } from '../src/events/program.ts'
import { memoizeShared } from './sharedCache.ts'
import { findText, loadJson, loadPage } from './web.ts'

const ORIGIN = 'https://kulturzueri.ch'
const CATEGORIES = { concert: 178755, stage: 178754 }
const GEOCODER_URL = 'https://api3.geo.admin.ch/rest/services/api/SearchServer'
const EVENING_START = '17:00'
const LOCATION_LIFETIME_MS = 30 * 24 * 60 * 60_000

type Event = { venue: string; title: string; url: string; time: string; detail: string }

/** Returns the concerts or stage plays in and around Zurich on the evening of a date, by venue. */
export async function loadEvening(kind: keyof typeof CATEGORIES, date: string): Promise<Venue[]> {
  const page = await loadPage(`${ORIGIN}/veranstaltungen/?when=${date}&what=${CATEGORIES[kind]}`, {
    // other requests only get a placeholder
    method: 'POST',
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
  })
  const teasers = page.split('class="cp-teaser-box-item-kz"').slice(1)
  if (teasers.length === 0) throw new Error('No events found, the page layout may have changed.')

  const venues = new Map<string, Venue>()
  for (const event of parseEvents(teasers, date)) {
    const { venue: name, title, url, time, detail } = event
    const location = await getLocation(url).catch((error) => console.warn('Could not locate an event:', error))
    if (!location) continue

    const id = `${kind}/${name}/${location.address}`
    const { longitude, latitude } = location
    const venue: Venue = venues.get(id) ?? { id, kind, name, longitude, latitude, entries: [] }
    venue.entries.push({ title, url, showings: [{ time, detail }] })
    venues.set(id, venue)
  }
  return [...venues.values()]
}

function parseEvents(teasers: string[], date: string): Event[] {
  const swissDate = date.split('-').reverse().join('.')
  return teasers
    .filter((teaser) => findText(teaser, /class="date">(.*?)<\/p>/s) === swissDate)
    .map((teaser) => ({
      venue: findText(teaser, /class="organiser">(.*?)<\/p>/s),
      title: findText(teaser, /<h3>(.*?)<\/h3>/s),
      url: new URL(findText(teaser, /<a href="([^"]+)" class="link-box/), ORIGIN).href,
      time: findText(teaser, /class="time">.*?(\d{1,2}:\d{2})/s),
      detail: findText(teaser, /class="teaser-text-container">\s*<p>(.*?)<\/p>/s),
    }))
    .filter(({ time }) => time && getMinutes(time) >= getMinutes(EVENING_START))
    .sort((a, b) => getMinutes(a.time) - getMinutes(b.time))
}

const getLocation = memoizeShared('event-locations', LOCATION_LIFETIME_MS, async (eventUrl: string) => {
  const address = findText(await loadPage(eventUrl), /maps\/place\/([^"]+)"/)
  return address ? getCoordinates(address) : null
})

const getCoordinates = memoizeShared('addresses', LOCATION_LIFETIME_MS, async (address: string) => {
  const query = new URLSearchParams({ type: 'locations', origins: 'address', limit: '1', searchText: address })
  const { results } = await loadJson<{ results: { attrs: { lon: number; lat: number } }[] }>(`${GEOCODER_URL}?${query}`)
  return results.length > 0 ? { address, longitude: results[0].attrs.lon, latitude: results[0].attrs.lat } : null
})
