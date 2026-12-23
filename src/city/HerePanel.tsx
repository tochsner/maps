import { useMemo } from 'react'
import type { Listing } from '../events/useListings'
import { getMinutes, getSwissTime } from '../events/program'
import { shortenStopName } from '../cities'
import { t } from '../i18n'
import { usePolled } from '../usePolled'
import { Departures } from './Departures'
import { formatTime } from './format'
import type { Position } from './geometry'
import { isSight, type Place } from './places'
import { getWalkMinutes } from './reach'
import type { Departure, ReachedStreet, Stop } from './transit'

const REFRESH_MS = 90_000
const STOP_COUNT = 3
const DEPARTURE_COUNT = 2
const EVENT_COUNT = 3
const SIGHT_COUNT = 3
const MINUTE = 60_000

type Props = {
  reach: ReachedStreet[]
  stops: Stop[]
  places: Place[]
  listings: Listing[]
  now: number
  onLocate: (position: Position) => void
}

/** Shows what someone can still catch on foot from where they stand. */
export function HerePanel({ reach, stops, places, listings, now, onLocate }: Props) {
  const nearestStops = useMemo(() => {
    const reached = stops
      .flatMap((stop) => {
        const walk = getWalkMinutes(reach, [stop.longitude, stop.latitude])
        return walk === null ? [] : [{ stop, walk }]
      })
      .sort((a, b) => a.walk - b.walk)
    return reached.slice(0, STOP_COUNT)
  }, [reach, stops])

  const openPlaces = useMemo(
    () =>
      places
        .filter(({ isOpen }) => isOpen)
        .flatMap((place) => {
          const walk = getWalkMinutes(reach, [place.longitude, place.latitude])
          return walk === null ? [] : [{ place, walk }]
        })
        .sort((a, b) => a.walk - b.walk),
    [reach, places],
  )
  const openSights = openPlaces.filter(({ place }) => isSight(place))
  const openFoodCount = openPlaces.length - openSights.length

  const venues = useMemo(
    () =>
      listings.flatMap(({ venue, entries }) => {
        const walk = getWalkMinutes(reach, [venue.longitude, venue.latitude])
        return walk === null ? [] : entries.map((entry) => ({ venue, entry, walk }))
      }),
    [reach, listings],
  )
  const minutesNow = getMinutes(getSwissTime(new Date(now)))
  const events = venues
    .map((event) => ({ ...event, wait: getMinutes(event.entry.time) - minutesNow - event.walk }))
    .filter(({ wait }) => wait >= 0)
    .sort((a, b) => a.wait - b.wait)
    .slice(0, EVENT_COUNT)

  const locate = () =>
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => onLocate([coords.longitude, coords.latitude]),
      (error) => console.warn('Could not find your location:', error.message),
    )

  return (
    <section className="here-panel">
      <header>
        <h2>{t('From here on foot', 'Von hier zu Fuss')}</h2>
        <button type="button" onClick={locate}>
          {t('Use my location', 'Mein Standort')}
        </button>
      </header>
      {reach.length === 0 && <p>{t('No streets around here. Click on the map to stand somewhere else.', 'Hier gibt es keine Strassen. Klick auf die Karte, um woanders zu stehen.')}</p>}
      {nearestStops.length > 0 && <h3>{t('Next departures', 'Nächste Abfahrten')}</h3>}
      {nearestStops.map(({ stop, walk }) => (
        <CatchableDepartures key={stop.id} stop={stop} walk={walk} now={now} />
      ))}
      {events.length > 0 && <h3>{t('Starting soon', 'Beginnt bald')}</h3>}
      <ul className="events">
        {events.map(({ venue, entry, walk }) => (
          <li key={`${venue.id}/${entry.url}`}>
            <time>{entry.time}</time>
            <a href={entry.url} target="_blank" rel="noreferrer">
              {entry.title}
            </a>
            <small>
              {venue.name}, {formatWalk(walk)}
            </small>
          </li>
        ))}
      </ul>
      {openSights.length > 0 && <h3>{t('Open now', 'Jetzt geöffnet')}</h3>}
      <ul className="events">
        {openSights.slice(0, SIGHT_COUNT).map(({ place, walk }) => (
          <li key={place.id}>
            <time>{walk}′</time>
            <span>{t(place.name, place.germanName ?? place.name)}</span>
            {place.changesAt && <small>
                {t('until', 'bis')} {formatTime(place.changesAt)}
              </small>}
          </li>
        ))}
      </ul>
      {openFoodCount > 0 && (
        <p className="summary">
          {t(
            `${openFoodCount} places to eat and drink are open within 12 minutes.`,
            `${openFoodCount} Lokale in 12 Minuten Umkreis haben offen.`,
          )}
        </p>
      )}
    </section>
  )
}

function formatWalk(minutes: number) {
  return t(`${minutes} min walk`, `${minutes} Min. zu Fuss`)
}

function CatchableDepartures({ stop, walk, now }: { stop: Stop; walk: number; now: number }) {
  const departures = usePolled<Departure[]>(`/api/departures?stop=${stop.id}`, REFRESH_MS)
  const catchable = departures?.filter(({ time }) => time >= now + walk * MINUTE).slice(0, DEPARTURE_COUNT)
  return (
    <>
      <h4>
        {shortenStopName(stop.name)} <small>{formatWalk(walk)}</small>
      </h4>
      {catchable && <Departures departures={catchable} now={now} />}
    </>
  )
}
