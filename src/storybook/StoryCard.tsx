import type { CSSProperties } from 'react'
import type { Viewport } from '@deck.gl/core'
import { t } from '../i18n'
import { TINTS } from '../tints'
import type { Story } from './stories'
import './storybook.css'

const WIDTH = 280
const MARGIN = 12

type Props = { story: Story; viewport: Viewport; onClose: () => void }

/** A page of the storybook, which opens above the place where the story happened. */
export function StoryCard({ story, viewport, onClose }: Props) {
  const { kind, title, text, position, source } = story
  const [x, y] = viewport.project(position)
  const left = Math.min(Math.max(x - WIDTH / 2, MARGIN), viewport.width - WIDTH - MARGIN)
  const isBelow = y < viewport.height / 2
  const vertical = isBelow ? { top: y + 22 } : { bottom: viewport.height - y + 22 }

  const tint = { '--tint': TINTS[kind] } as CSSProperties

  return (
    <article className={`story-card story-card-${kind}`} style={{ left, width: WIDTH, ...vertical, ...tint }}>
      <button type="button" aria-label={t('Close', 'Schliessen')} onClick={onClose}>
        ×
      </button>
      <small>{kind === 'legend' ? t('Legend', 'Sage') : t('History', 'Geschichte')}</small>
      <h3>{t(...title)}</h3>
      <p>{t(...text)}</p>
      <a href={source.url} target="_blank" rel="noreferrer">
        {t(...source.name)}
      </a>
    </article>
  )
}
