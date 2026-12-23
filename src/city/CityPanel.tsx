import type { ReactNode } from 'react'
import { CITIES, type City } from '../cities'
import { getCityName, setLanguage, t, useLanguage, type Language } from '../i18n'
import type { Idea } from '../storybook/useIdeas'
import { HELLOS } from './conversations'
import { formatTime } from './format'
import type { CurrentWeather } from './useCurrentWeather'
import { getCurrentLeg, type Vehicle } from './vehicles'

const LANGUAGES: Record<Language, string> = { en: 'English', de: 'Deutsch' }

type Props = {
  city: City
  /** Leaves out everything but the city, the time and the language. */
  isSmall: boolean
  weather: CurrentWeather | null
  now: number
  vehicles: Vehicle[]
  walkerCount: number
  openPlaceCount: number
  aircraftCount: number
  onVisit: (city: City) => void
  idea: Idea | null
  isPainting: boolean
  onSendPostcard: () => void
  children: ReactNode
}

/** Sums up the city at this moment. The settings go below as children. */
export function CityPanel({ city, isSmall, weather, now, vehicles, walkerCount, openPlaceCount, aircraftCount, idea, ...props }: Props) {
  const movingCount = vehicles.filter((vehicle) => getCurrentLeg(vehicle, now)).length

  const header = (
    <>
      <nav>
        {CITIES.map((other) => (
          <button key={other.id} type="button" aria-pressed={other.id === city.id} onClick={() => props.onVisit(other)}>
            {getCityName(other)}
          </button>
        ))}
      </nav>
      <h1>
        {getCityName(city)} <time>{formatTime(now)}</time>
      </h1>
    </>
  )
  if (isSmall) {
    return (
      <section className="city-panel">
        {header}
        <div className="small-footer">
          <div>
            <small>{t('Best on a tablet or computer', 'Am besten auf Tablet oder Computer')}</small>
            <small>{t('Turn up the volume to hear the city', 'Mach lauter, um die Stadt zu hören')}</small>
          </div>
          <Languages />
        </div>
      </section>
    )
  }
  return (
    <section className="city-panel">
      {header}
      <p className="greeting">{getGreeting(city, now)}</p>
      {weather && (
        <div className="weather">
          <strong>{Math.round(weather.temperature)}°</strong>
          <p>
            {weather.isRaining ? t('Raining', 'Regen') : t('Dry', 'Trocken')}
            <small>
              {t('Feels like', 'Gefühlt')} {Math.round(weather.feelsLike)}°
              {weather.lakeTemperature !== undefined && ` · ${t('lake', 'See')} ${Math.round(weather.lakeTemperature)}°`}
            </small>
          </p>
        </div>
      )}
      <h2>{t('Right now', 'Gerade jetzt')}</h2>
      <dl>
        <Count value={movingCount} label={t('trams, buses and trains', 'Trams, Busse und Züge')} />
        <Count value={roundEstimate(walkerCount)} label={t('people on foot in view', 'Menschen zu Fuss im Bild')} isEstimate />
        <Count value={openPlaceCount} label={t('open places to eat and drink', 'offene Lokale')} />
        <Count value={aircraftCount} label={t('aircraft overhead', 'Flugzeuge am Himmel')} />
      </dl>
      {idea && (
        <p className={`idea ${idea.isDone ? 'idea-done' : ''}`}>
          <strong>{idea.isDone ? t('✓ Done!', '✓ Geschafft!') : t('Try this', 'Probier mal')}</strong>
          {t(...idea.text)}
        </p>
      )}
      <button type="button" className="postcard-button" disabled={props.isPainting} onClick={props.onSendPostcard}>
        {props.isPainting ? t('Painting…', 'Wird gemalt…') : t('Paint a postcard', 'Postkarte malen')}
      </button>
      <details>
        <summary>{t('Settings', 'Einstellungen')}</summary>
        <div className="controls">{props.children}</div>
      </details>
      <Languages />
    </section>
  )
}

function Languages() {
  const language = useLanguage()
  return (
    <div className="languages">
      {(Object.keys(LANGUAGES) as Language[]).map((other) => (
        <button key={other} type="button" lang={other} aria-pressed={other === language} onClick={() => setLanguage(other)}>
          {LANGUAGES[other]}
        </button>
      ))}
    </div>
  )
}

function getGreeting({ id }: City, now: number) {
  const hour = Number(formatTime(now).slice(0, 2))
  const mood =
    hour < 5
      ? t('the city is asleep. Almost.', 'die Stadt schläft. Fast.')
      : hour < 10
        ? t('the coffee is ready!', 'der Kaffee ist fertig!')
        : hour < 14
          ? t('is it lunch time yet?', 'ist schon Mittag?')
          : hour < 18
            ? t('time for a stroll!', 'Zeit für einen Spaziergang!')
            : hour < 22
              ? t('what are we doing tonight?', 'was machen wir heute Abend?')
              : t('one last drink?', 'noch ein letztes Glas?')
  return `${HELLOS[id]}, ${mood}`
}

/** Keeps two digits, because estimates are not more exact than that. */
function roundEstimate(value: number) {
  return Number(value.toPrecision(2))
}

function Count({ value, label, isEstimate = false }: { value: number; label: string; isEstimate?: boolean }) {
  if (value === 0) return null
  return (
    <>
      <dt title={isEstimate
            ? t(
                'Estimated from earlier counts, and from the stops nearby where nobody counts',
                'Geschätzt aus früheren Zählungen, und aus den Haltestellen in der Nähe, wo niemand zählt',
              )
            : undefined}>
        {isEstimate && '≈ '}
        {value}
      </dt>
      <dd>{label}</dd>
    </>
  )
}
