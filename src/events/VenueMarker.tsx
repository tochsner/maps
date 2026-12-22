import type { Viewport } from '@deck.gl/core'
import { ICON_SIZE, placeVideoCard, VIDEO_HEIGHT, VIDEO_WIDTH, type Box } from './placeCards'
import { NoteIcon } from './NoteIcon'
import { PopcornIcon } from './PopcornIcon'
import type { Listing } from './useListings'
import { useVideo } from './useVideo'

type Props = {
  listing: Listing
  icon: { x: number; y: number }
  card: Box
  viewport: Viewport
  isClose: boolean
  isOpen: boolean
  isActive: boolean
  canPlayVideo: boolean
  onEnter: () => void
  onLeave: () => void
  onClick: () => void
}

export function VenueMarker({ listing, icon, card, viewport, ...props }: Props) {
  const { venue, entries } = listing
  const { isClose, isOpen, isActive, canPlayVideo } = props
  const youtubeId = useVideo(canPlayVideo && entries.length > 0 ? entries[0].url : null)

  // browsers refuse to start videos with sound before the first click or key press on the page
  const mute = navigator.userActivation?.hasBeenActive ? 0 : 1

  const box = youtubeId ? placeVideoCard(icon, card, viewport) : card
  // relative to the icon, so that only changes of the layout are animated, not the panning
  const left = box.left - icon.x
  const top = box.top - icon.y

  return (
    <div
      className={['venue', `venue-${venue.kind}`, isClose && 'venue-close', isOpen && 'venue-open', isActive && 'venue-active']
        .filter(Boolean)
        .join(' ')}
      style={{ left: icon.x, top: icon.y }}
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
        {venue.kind === 'cinema' ? <PopcornIcon /> : <NoteIcon />}
      </button>
      <div
        className="venue-card"
        // grows out of the icon
        style={{ left, top, width: box.width, height: box.height, transformOrigin: `${-left}px ${-top}px` }}
      >
        <strong>{venue.name}</strong>
        {entries.length === 0 && <span className="venue-empty">No more movies today</span>}
        {entries.map(({ title, url, time, detail }) => (
          <a key={url} href={url} target="_blank" rel="noreferrer" title={detail ? `${title} (${detail})` : title}>
            <time>{time}</time>
            <span>{title}</span>
          </a>
        ))}
        {youtubeId && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&mute=${mute}&playsinline=1&rel=0`}
            title={`Video of ${entries[0].title}`}
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            allow="autoplay; encrypted-media; fullscreen"
            // YouTube refuses to play without a referrer
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>
    </div>
  )
}
