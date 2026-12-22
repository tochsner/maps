import { useEffect, useState, type CSSProperties } from 'react'
import { t } from '../i18n'
import { getPersonTint } from '../tints'
import { describeOrigin } from './countries'
import type { Position } from './geometry'
import { getRemainingMeters } from './walkers'
import type { Journey } from './useJourney'

const REFRESH_MS = 500

type Props = {
  journey: Journey
  onClose: () => void
  onShow: (position: Position) => void
}

/** Tells who is followed, where they are going and what they find there. */
export function JourneyCard({ journey, onClose, onShow }: Props) {
  const { walker, destination } = journey
  const { name, age, country, funFact } = walker.character
  const profession = t(...walker.character.profession)
  const [meters, setMeters] = useState(() => getRemainingMeters(walker, Date.now()))

  useEffect(() => {
    const timer = setInterval(() => setMeters(getRemainingMeters(walker, Date.now())), REFRESH_MS)
    return () => clearInterval(timer)
  }, [walker])

  const hasArrived = meters <= 0
  const goal = destination && (
    <button type="button" className="journey-link" title={t('Show on the map', 'Auf der Karte zeigen')} onClick={() => onShow(destination.position)}>
      {t(...destination.name)}
    </button>
  )
  return (
    <section className="journey-card" style={{ '--tint': getPersonTint(name) } as CSSProperties}>
      <button type="button" aria-label={t('Stop following', 'Nicht mehr folgen')} onClick={onClose}>
        ×
      </button>
      <h3>
        {name}, {age}
      </h3>
      <p>
        {describeOrigin(country)}
        {walker.isTourist && t(', on vacation', ', in den Ferien')}
        <br />
        {profession[0].toUpperCase()}
        {profession.slice(1)}
      </p>
      {hasArrived ? (
        <p className="journey-goal">{goal ? <>{t('Arrived:', 'Angekommen:')} {goal}</> : t('Home at last. Good night!', 'Endlich zu Hause. Gute Nacht!')}</p>
      ) : (
        <p className="journey-goal">
          {Math.ceil(meters / 10) * 10} m {goal ? <>{t('to', 'bis')} {goal}</> : t('to home', 'bis nach Hause')}
        </p>
      )}
      {destination?.event && (
        <p>
          {destination.event.title}, {destination.event.time}
        </p>
      )}
      {hasArrived && destination?.detail && <p>{t(...destination.detail)}</p>}
      <p>★ {t(...funFact)}</p>
    </section>
  )
}
