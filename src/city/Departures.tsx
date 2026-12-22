import { t } from '../i18n'
import { formatCountdown } from './format'
import type { Departure } from './transit'

type Props = { departures: Departure[]; now: number }

/** A list of departures like on the displays at the stops. */
export function Departures({ departures, now }: Props) {
  return (
    <ul className="departures">
      {departures.map(({ line, color, textColor, destination, delay, time }) => (
        <li key={`${line}/${destination}/${time}`}>
          <b style={{ background: color, color: textColor }}>{line}</b>
          <span>{destination}</span>
          {delay > 0 && <em title={t(`${delay} min late`, `${delay} Min. Verspätung`)}>+{delay}</em>}
          <time>{formatCountdown(time, now)}</time>
        </li>
      ))}
    </ul>
  )
}
