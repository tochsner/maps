import { Fragment, useEffect, useState, type CSSProperties } from 'react'
import { t } from '../i18n'
import { getTune } from '../sound/tunes'
import { getPersonTint } from '../tints'
import { describeBackground, describeTraits, getGoalLabel } from './describePerson'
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
  const { name, age } = walker.character
  const [meters, setMeters] = useState(() => getRemainingMeters(walker, Date.now()))

  useEffect(() => {
    const timer = setInterval(() => setMeters(getRemainingMeters(walker, Date.now())), REFRESH_MS)
    return () => clearInterval(timer)
  }, [walker])

  const hasArrived = meters <= 0
  const { event, detail } = destination ?? {}
  const tune = getTune(walker.taste)
  return (
    <section className="journey-card person" style={{ '--tint': getPersonTint(name) } as CSSProperties}>
      <button type="button" aria-label={t('Stop following', 'Nicht mehr folgen')} onClick={onClose}>
        ×
      </button>
      <h3>
        {name} <small>{age}</small>
      </h3>
      <p>{describeBackground(walker)}</p>
      <dl>
        <dt>{hasArrived ? t('Arrived', 'Angekommen') : getGoalLabel()}</dt>
        <dd>
          {destination ? (
            <button type="button" className="journey-link" title={t('Show on the map', 'Auf der Karte zeigen')} onClick={() => onShow(destination.position)}>
              {t(...destination.name)}
            </button>
          ) : (
            t('Home', 'Nach Hause')
          )}
          {!hasArrived && <small>{t(`${roundUp(meters)} m to go`, `Noch ${roundUp(meters)} m`)}</small>}
          {event && (
            <small>
              {event.title}, {event.time}
            </small>
          )}
          {hasArrived && detail && <small>{t(...detail)}</small>}
        </dd>
        {describeTraits(walker).map(({ label, value, detail }) => (
          <Fragment key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              {detail && <small>{detail}</small>}
            </dd>
          </Fragment>
        ))}
      </dl>
      {tune && (
        <footer>
          <a href={tune.url} target="_blank" rel="noreferrer">
            {t('Hear all of it on Apple Music', 'Ganz hören auf Apple Music')}
          </a>
        </footer>
      )}
    </section>
  )
}

function roundUp(meters: number) {
  return Math.ceil(meters / 10) * 10
}
