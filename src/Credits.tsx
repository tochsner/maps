import type { ReactNode } from 'react'
import { t } from './i18n'
import { SONGS } from './sound/songs'

/** Names everyone whose data and recordings are used, as their licenses ask for, and links to the code. */
export function Credits() {
  return (
    <div className="credits">
      <details>
        <summary>{t('Data sources', 'Datenquellen')}</summary>
        <ul>
          <Credit label={t('Timetables and cinemas', 'Fahrpläne und Kinos')}>
            <Source url="https://search.ch/">search.ch</Source>
          </Credit>
          <Credit label={t('Weather', 'Wetter')}>
            <Source url="https://www.rainviewer.com/">RainViewer</Source>, <Source url="https://open-meteo.com/">Open-Meteo.com</Source>,{' '}
            <Source url="https://tecdottir.metaodi.ch/">Tecdottir</Source>
          </Credit>
          <Credit label={t('Night lights', 'Nachtlichter')}>
            <Source url="https://earthdata.nasa.gov/gibs">NASA GIBS</Source>
          </Credit>
          <Credit label={t('Pedestrians', 'Fussgänger')}>
            <Source url="https://data.stadt-zuerich.ch/dataset/hystreet_fussgaengerfrequenzen">hystreet / Stadt Zürich</Source>{' '}
            {t(
              '(predicted where nobody counts, usually right within a factor of 2)',
              '(geschätzt, wo niemand zählt, meist auf einen Faktor 2 genau)',
            )}
          </Credit>
          <Credit label={t('Concerts and theater', 'Konzerte und Theater')}>
            <Source url="https://kulturzueri.ch/">kulturzüri</Source>
          </Credit>
          <Credit label={t('Museums and markets', 'Museen und Märkte')}>
            <Source url="https://www.zuerich.com/">{t('Zürich Tourism', 'Zürich Tourismus')}</Source> (CC BY-SA)
          </Credit>
          <Credit label={t('Dishes', 'Gerichte')}>{t('websites of the places, December 2026', 'Websites der Lokale, Dezember 2026')}</Credit>
          <Credit label={t('Aircraft', 'Flugzeuge')}>
            <Source url="https://www.adsb.lol/">adsb.lol</Source> (ODbL)
          </Credit>
          <Credit label={t('Trailers', 'Trailer')}>
            <Source url="https://kinocheck.com/">KinoCheck</Source>
          </Credit>
          <Credit label={t('Music', 'Musik')}>
            {SONGS.map(({ title }) => `“${title}”`).join(', ')} {t('by', 'von')}{' '}
            <Source url="https://incompetech.com/">Kevin MacLeod (incompetech.com)</Source>
            {t(', shortened, licensed under ', ', gekürzt, lizenziert unter ')}
            <Source url="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Source>
          </Credit>
          <Credit label={t('Songs in the headphones', 'Lieder in den Kopfhörern')}>
            {t('previews provided courtesy of', 'Hörproben von')} <Source url="https://music.apple.com/">iTunes</Source>
          </Credit>
          <Credit label={t('Recordings', 'Aufnahmen')}>jackthemurray, earthcalling, <Source url="https://bigsoundbank.com/">BigSoundBank</Source> {t('(public domain)', '(gemeinfrei)')}</Credit>
        </ul>
        {t('The people are made up.', 'Die Menschen sind erfunden.')}
      </details>
      <Source url="https://github.com/tochsner/the-city-right-now">GitHub</Source>
    </div>
  )
}

function Credit({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li>
      {label}: {children}
    </li>
  )
}

function Source({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}
