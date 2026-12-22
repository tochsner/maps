import { useEffect, useState, type CSSProperties } from 'react'
import { shortenStopName } from '../cities'
import { t } from '../i18n'
import { describeTrip } from './describeVehicle'
import { describeSide, findSight, type Sight } from './rideSights'
import type { Ride } from './useRide'
import { getCurrentLeg, placeVehicle } from './vehicles'

const REFRESH_MS = 500
const LATER_STOP_COUNT = 3

// long enough to read a story
const STORY_MS = 20_000
const NAME_MS = 9_000

type Props = { ride: Ride; onLookBack: () => void; onClose: () => void }

/** Announces the next stops, and tells what there is to see on the way. */
export function RideCard({ ride, onLookBack, onClose }: Props) {
  const { vehicle, neighbor, isWatching } = ride
  const [now, setNow] = useState(() => Date.now())
  const [told] = useState(() => new Set<string>())
  const [announced, setAnnounced] = useState<{ sight: Sight; until: number } | null>(null)

  useEffect(() => {
    const timer = setInterval(() => {
      const time = Date.now()
      setNow(time)
      const center = placeVehicle(vehicle, time, 0)?.center
      setAnnounced((current) => {
        if (current && time < current.until) return current
        const sight = center ? findSight(center, told) : null
        return sight && { sight, until: time + (sight.text ? STORY_MS : NAME_MS) }
      })
    }, REFRESH_MS)
    return () => clearInterval(timer)
  }, [vehicle, told])
  useEffect(() => {
    if (announced) told.add(announced.sight.id)
  }, [announced, told])

  const { title, next, punctuality } = describeTrip(vehicle, now)
  const leg = getCurrentLeg(vehicle, now)
  const body = placeVehicle(vehicle, now, 0)?.body
  const later = leg ? vehicle.legs.slice(vehicle.legs.indexOf(leg) + 1).slice(0, LATER_STOP_COUNT) : []
  const lastStop = vehicle.legs[vehicle.legs.length - 1].nextStop

  return (
    <section className="journey-card" style={{ '--tint': vehicle.trip.color } as CSSProperties}>
      <button type="button" aria-label={t('Get off', 'Aussteigen')} title={t('Get off', 'Aussteigen')} onClick={onClose}>
        ×
      </button>
      <h3>{title}</h3>
      <p className="journey-goal">
        {next ?? `${t('Arrived:', 'Angekommen:')} ${shortenStopName(lastStop.name)}`}
      </p>
      {later.length > 0 && <p>{later.map(({ nextStop }) => shortenStopName(nextStop.name)).join(' · ')}</p>}
      {leg && <p>{punctuality}</p>}
      {announced && body && (
        <p>
          ★ {describeSide(body, announced.sight.position)}: {t(...announced.sight.name)}
          {announced.sight.text && <small className="ride-story">{t(...announced.sight.text)}</small>}
        </p>
      )}
      <p>
        {t('Next to you:', 'Neben dir:')} {neighbor.name}, {t(...neighbor.profession)}
      </p>
      {leg && !isWatching && (
        <button type="button" className="journey-link" onClick={onLookBack}>
          {t('Back to the tram', 'Zurück zum Tram')}
        </button>
      )}
    </section>
  )
}
