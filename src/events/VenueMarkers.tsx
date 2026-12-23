import { memo, useEffect, useRef, useState } from 'react'
import type { Viewport } from '@deck.gl/core'
import { findAudibleConcert, QUIETEST_VOLUME } from './listening'
import { VenueMarker } from './VenueMarker'
import { getSpots, placeCards } from './placeCards'
import type { VenueKind } from './program'
import type { Listing } from './useListings'
import { ZOOMS } from '../zooms'
import './venues.css'

const HEADER_HEIGHT = 38
const ROW_HEIGHT = 20

// lets the cursor cross the gap between an icon and its card
const LEAVE_DELAY_MS = 200

const MAX_CLICK_PIXELS = 5

type Props = { listings: Listing[]; viewport: Viewport; isHushed: boolean; onPlay: (isPlaying: boolean) => void; onActivate: (kind: VenueKind | null) => void }

/**
 * Marks each venue with an icon, which opens a list of what is on next when zoomed in.
 * A click anywhere else closes the lists.
 * The closest concert plays by itself, louder and louder as the map gets closer to it, unless something else is playing.
 */
export const VenueMarkers = memo(function VenueMarkers({ listings, viewport, isHushed, onPlay, onActivate }: Props) {
  const [hovered, setHovered] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)
  const [isDismissed, setIsDismissed] = useState(false)
  const leaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    let start = { x: 0, y: 0 }
    const press = ({ clientX, clientY }: PointerEvent) => {
      start = { x: clientX, y: clientY }
    }
    const release = ({ target, clientX, clientY }: PointerEvent) => {
      // moving the map keeps everything open
      if (Math.hypot(clientX - start.x, clientY - start.y) > MAX_CLICK_PIXELS) return
      if (target instanceof Element && target.closest('.venue')) return
      setPinned(null)
      setHovered(null)
      setIsDismissed(true)
    }

    // the map may stop these events from getting further
    window.addEventListener('pointerdown', press, true)
    window.addEventListener('pointerup', release, true)
    return () => {
      window.removeEventListener('pointerdown', press, true)
      window.removeEventListener('pointerup', release, true)
    }
  }, [])

  // the cards come back the next time someone zooms in
  if (isDismissed && viewport.zoom < ZOOMS.cards) setIsDismissed(false)

  const enter = (id: string) => {
    clearTimeout(leaveTimer.current)
    setHovered(id)
  }
  const leave = () => {
    clearTimeout(leaveTimer.current)
    leaveTimer.current = setTimeout(() => setHovered(null), LEAVE_DELAY_MS)
  }

  const active = hovered ?? pinned

  const audible = viewport.zoom >= ZOOMS.videos && !isHushed ? findAudibleConcert(listings, viewport) : null
  const activeKind = listings.find(({ venue }) => venue.id === active)?.venue.kind
  const visibleKind = viewport.zoom >= ZOOMS.cards ? (activeKind ?? null) : null
  useEffect(() => onActivate(visibleKind), [onActivate, visibleKind])

  // only one video plays at a time, and theaters have none
  const playing = activeKind && activeKind !== 'stage' ? active : audible?.id
  const isPlaying = Boolean(playing) && viewport.zoom >= ZOOMS.videos
  useEffect(() => onPlay(isPlaying), [onPlay, isPlaying])

  // from afar, the city itself is what there is to see
  if (viewport.zoom < ZOOMS.icons) return null

  const icons = listings.map(({ venue }) => {
    const [x, y] = viewport.project([venue.longitude, venue.latitude])
    return { x, y }
  })
  const heights = listings.map(({ entries }) => HEADER_HEIGHT + ROW_HEIGHT * Math.max(entries.length, 1))
  const cards = placeCards(icons, heights)
  const isClose = viewport.zoom >= ZOOMS.cards

  const getVolume = (id: string) => {
    if (id !== playing || viewport.zoom < ZOOMS.videos) return null
    if (activeKind === 'cinema' || id === pinned) return 100
    return id === audible?.id ? audible.volume : QUIETEST_VOLUME
  }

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
        // a concert that is only overheard stays an icon
        isOpen={isClose && (isActive || (cards[i] !== null && !isDismissed && id !== playing))}
        isActive={isActive}
        isSelected={id === pinned}
        volume={getVolume(id)}
        onEnter={() => enter(id)}
        onLeave={leave}
        onClick={() => setPinned(pinned === id ? null : id)}
        onSelect={() => setPinned(id)}
      />
    )
  })
})
