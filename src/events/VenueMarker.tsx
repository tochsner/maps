import type { CSSProperties, ReactNode } from 'react'
import type { Viewport } from '@deck.gl/core'
import { t } from '../i18n'
import { TINTS } from '../tints'
import { ICON_SIZE, placeVideoCard, type Box } from './placeCards'
import { MasksIcon } from './MasksIcon'
import { NoteIcon } from './NoteIcon'
import { PopcornIcon } from './PopcornIcon'
import type { VenueKind } from './program'
import type { Listing } from './useListings'
import { useVideo } from './useVideo'
import { VideoPlayer } from './VideoPlayer'

const ICONS: Record<VenueKind, () => ReactNode> = { cinema: PopcornIcon, concert: NoteIcon, stage: MasksIcon }

type Props = {
  listing: Listing
  icon: { x: number; y: number }
  card: Box
  viewport: Viewport
  isClose: boolean
  isOpen: boolean
  isActive: boolean
  isSelected: boolean
  /** From 0 to 100, or null while its video does not play. */
  volume: number | null
  onEnter: () => void
  onLeave: () => void
  onClick: () => void
  onSelect: () => void
}

export function VenueMarker({ listing, icon, card, viewport, ...props }: Props) {
  const { venue, entries } = listing
  const Icon = ICONS[venue.kind]
  const { isClose, isOpen, isActive, isSelected, volume } = props
  const video = useVideo(volume !== null && entries.length > 0 ? entries[0].url : null)

  const box = video ? placeVideoCard(icon, card, viewport) : card
  // relative to the icon, so that only changes of the layout are animated, not the panning
  const left = box.left - icon.x
  const top = box.top - icon.y

  return (
    <div
      className={['venue', `venue-${venue.kind}`, isClose && 'venue-close', isOpen && 'venue-open', video && 'venue-playing', isActive && 'venue-active', isSelected && 'venue-selected']
        .filter(Boolean)
        .join(' ')}
      style={{ left: icon.x, top: icon.y, '--tint': TINTS[venue.kind] } as CSSProperties}
      onPointerEnter={props.onEnter}
      onPointerLeave={props.onLeave}
    >
      <button
        type="button"
        className="venue-icon"
        style={{ width: ICON_SIZE, height: ICON_SIZE }}
        title={isOpen ? undefined : venue.name}
        aria-label={venue.name}
        aria-expanded={isOpen}
        onClick={props.onClick}
      >
        <Icon />
      </button>
      <div
        className="venue-card"
        onClick={props.onSelect}
        // grows out of the icon
        style={{ left, top, width: box.width, height: box.height, transformOrigin: `${-left}px ${-top}px` }}
      >
        <strong>{venue.name}</strong>
        {entries.length === 0 && <span className="venue-empty">{t('No more movies today', 'Heute keine Filme mehr')}</span>}
        {entries.map(({ title, url, time, detail }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" title={detail ? `${title} (${detail})` : title}>
            <time>{time}</time>
            <span>{title}</span>
          </a>
        ))}
        {video && (
          <VideoPlayer
            youtubeId={video.youtubeId}
            startSeconds={video.startSeconds}
            title={entries[0].title}
            volume={volume ?? 0}
          />
        )}
      </div>
    </div>
  )
}
