import { t } from '../i18n'

export function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString('de-CH', {
    timeZone: 'Europe/Zurich',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Returns the minutes until a departure, like the displays at the stops. */
export function formatCountdown(timestamp: number, now: number) {
  const minutes = Math.floor((timestamp - now) / 60_000)
  return minutes <= 0 ? t('now', 'jetzt') : `${minutes}′`
}
