import { t } from '../i18n'
import './loading.css'

/** Tells newcomers what to do, until they do it. */
export function ExploreHint({ isDone }: { isDone: boolean }) {
  return (
    <p className={`explore-hint ${isDone ? 'explore-hint-done' : ''}`} role="status">
      {t('Move around and zoom in to explore!', 'Beweg dich umher und zoom hinein, um die Stadt zu entdecken!')}
    </p>
  )
}
