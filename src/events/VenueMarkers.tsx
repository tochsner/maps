import { useRef, useState } from 'react'
import type { Viewport } from '@deck.gl/core'
import { VenueMarker } from './VenueMarker'
import { getSpots, placeCards } from './placeCards'
import type { Listing } from './useListings'
import './venues.css'

const MIN_CARD_ZOOM = 14
const MIN_VIDEO_ZOOM = 15

const HEADER_HEIGHT = 38
const ROW_HEIGHT = 20

// lets the cursor cross the gap between an icon and its card
const LEAVE_DELAY_MS = 200

type Props = { listings: Listing[]; viewport: Viewport }

/** Marks each venue with an icon, which opens a list of what is on next when zoomed in. */
export function VenueMarkers({ listings, viewport }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const enter = (id: string) => {
    clearTimeout(leaveTimer.current)
    setHovered(id)
  }
  const leave = () => {
    clearTimeout(leaveTimer.current)
    leaveTimer.current = setTimeout(() => setHovered(null), LEAVE_DELAY_MS)
  }

  const icons = listings.map(({ venue }) => {
    const [x, y] = viewport.project([venue.longitude, venue.latitude])
    return { x, y }
  })
  const heights = listings.map(({ entries }) => HEADER_HEIGHT + ROW_HEIGHT * Math.max(entries.length, 1))
  const cards = placeCards(icons, heights)
  const isClose = viewport.zoom >= MIN_CARD_ZOOM
  const active = hovered ?? pinned

  return listings.map((listing, i) => {
    const { id } = listing.venue
    const isActive = id === active
    return (
      <VenueMarker
        key={id}
        listing={listing}
        icon={icons[i]}
        card={cards[i] ?? getSpots(icons[i], heights[i])[0]}
        viewport={viewport}
        isClose={isClose}
        isOpen={isClose && (cards[i] !== null || isActive)}
        isActive={isActive}
        canPlayVideo={isActive && viewport.zoom >= MIN_VIDEO_ZOOM}
        onEnter={() => enter(id)}
        onLeave={leave}
        onClick={() => setPinned(pinned === id ? null : id)}
      />
    )
  })
}
