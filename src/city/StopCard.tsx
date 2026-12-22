import type { CSSProperties } from 'react'
import type { Viewport } from '@deck.gl/core'
import { t } from '../i18n'
import { TINTS } from '../tints'
import { usePolled } from '../usePolled'
import { Departures } from './Departures'
import type { Departure, Stop } from './transit'

const REFRESH_MS = 90_000
const DEPARTURE_COUNT = 6

type Props = { stop: Stop; viewport: Viewport; now: number }

export function StopCard({ stop, viewport, now }: Props) {
  const departures = usePolled<Departure[]>(`/api/departures?stop=${stop.id}`, REFRESH_MS)
  const [x, y] = viewport.project([stop.longitude, stop.latitude])
  const upcoming = departures?.filter(({ time }) => time > now - 30_000).slice(0, DEPARTURE_COUNT)

  return (
    <div className={`stop-card ${x > viewport.width / 2 ? 'stop-card-left' : ''}`} style={{ left: x, top: y, '--tint': TINTS.stop } as CSSProperties}>
      <strong>{stop.name}</strong>
      {upcoming ? <Departures departures={upcoming} now={now} /> : <p>{t('Loading…', 'Lädt…')}</p>}
      {upcoming?.length === 0 && <p>{t('No departures soon', 'Demnächst keine Abfahrten')}</p>}
    </div>
  )
}
