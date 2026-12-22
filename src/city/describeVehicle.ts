import { shortenStopName } from '../cities'
import { t } from '../i18n'
import { formatTime } from './format'
import { getCurrentLeg, type Vehicle } from './vehicles'

/** Describes a trip in the same words wherever it shows up. */
export function describeTrip(vehicle: Vehicle, now: number) {
  const { line, destination, delay } = vehicle.trip
  const leg = getCurrentLeg(vehicle, now)
  return {
    title: `${line} → ${destination}`,
    next: leg && `${t('Next:', 'Nächster Halt:')} ${shortenStopName(leg.nextStop.name)}, ${formatTime(leg.arrival)}`,
    punctuality: delay > 0 ? t(`${delay} min late`, `${delay} Min. Verspätung`) : t('On time', 'Pünktlich'),
  }
}
