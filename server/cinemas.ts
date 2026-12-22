import { getMinutes, type Showing, type Venue } from '../src/events/program.ts'
import { CINEMAS } from './cinemaLocations.ts'
import { findText, loadPage } from './web.ts'

const ORIGIN = 'https://search.ch'

type Movie = { title: string; url: string; showings: Map<string, Showing[]> }

/** Returns today's program of the cinemas in and around a city. */
export async function loadCinemas(city: string): Promise<Venue[]> {
  const movies = parseMovies(await loadPage(`${ORIGIN}/kino/${city}`))
  if (movies.length === 0) throw new Error(`No movies found for ${city}, the page layout may have changed.`)

  return CINEMAS[city].map((cinema) => ({
    ...cinema,
    id: `${city}/${cinema.name}`,
    kind: 'cinema',
    entries: movies.flatMap(({ title, url, showings }) => {
      const showingsHere = showings.get(cinema.name)
      return showingsHere ? [{ title, url, showings: showingsHere }] : []
    }),
  }))
}

/** Reads the movies in page order, which is by popularity. */
function parseMovies(page: string): Movie[] {
  return page
    .split('<article class="kino-show">')
    .slice(1)
    .map((article) => ({
      title: findText(article, /class="kino-show-title"><a [^>]*>(.*?)<\/a>/s),
      url: new URL(findText(article, /class="kino-show-title"><a href="([^"]+)"/), ORIGIN).href,
      showings: parseShowings(article),
    }))
    .filter(({ title }) => title)
}

function parseShowings(article: string) {
  const showings: Movie['showings'] = new Map()
  for (const row of article.split('<tr').slice(1)) {
    const cinema = findText(row, /class="kino-screen"><a [^>]*>(.*?)<\/a>/s)
    const hours = findText(row, /class="kino-hours">(.*?)<\/td>/s)
    const detail = findText(row, /class="kino-spoken">(.*?)<\/td>/s)
    const times = hours.match(/\b\d{1,2}:\d{2}\b/g) ?? []
    showings.set(cinema, [...(showings.get(cinema) ?? []), ...times.map((time) => ({ time, detail }))])
  }
  for (const list of showings.values()) list.sort((a, b) => getMinutes(a.time) - getMinutes(b.time))
  return showings
}
