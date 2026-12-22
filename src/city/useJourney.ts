import { useCallback, useEffect, useRef, useState } from 'react'
import type { Listing } from '../events/useListings'
import { findNearbyDestination, getDestination, setDestination, type Destination } from './destinations'
import { getDistance, type Position } from './geometry'
import type { Place } from './places'
import { createJourney, observeWalker, placeWalker, type Figure, type Person, type Walker } from './walkers'

export type Journey = {
  original: Person
  walker: Walker
  /** Null means home. */
  destination: Destination | null
}

// how far away people live who go home
const HOME_METERS = 260

/** Lets someone walk to where they are going tonight. */
export function useJourney(places: Place[], listings: Listing[]) {
  const [journey, setJourney] = useState<Journey | null>(null)
  const request = useRef(0)

  const start = useCallback(
    async (object: Walker | Figure) => {
      const id = ++request.current
      const { person, position, isLeft } = 'person' in object ? object : observeWalker(object, Date.now())
      const isWalker = 'street' in person
      const destination = isWalker
        ? getDestination(person as Walker, places, listings)
        : findNearbyDestination(position, places)
      const target = destination?.position ?? findHome(person, position, isLeft)

      const path = await loadPath(position, target)
      // someone else may have been chosen in the meantime
      if (id !== request.current) return
      const walker = createJourney(person, [position, ...path, target], Date.now())
      setDestination(walker, destination)
      setJourney({ original: person, walker, destination })
    },
    [places, listings],
  )
  const stop = useCallback(() => {
    request.current++
    setJourney(null)
  }, [])

  // nobody walks on after the page is gone
  useEffect(() => () => void request.current++, [])
  return { journey, start, stop }
}

/** Returns a place further along the way that someone is on. */
function findHome(person: Person, position: Position, isLeft: boolean): Position {
  const next: Position =
    'street' in person ? placeWalker(person as Walker, Date.now() + 3000) : [position[0] + (isLeft ? -1e-5 : 1e-5), position[1]]
  const scale = HOME_METERS / Math.max(getDistance(position, next), 1)
  return [position[0] + (next[0] - position[0]) * scale, position[1] + (next[1] - position[1]) * scale]
}

async function loadPath(from: Position, to: Position): Promise<Position[]> {
  const format = (position: Position) => position.map((value) => value.toFixed(5)).join(',')
  try {
    const response = await fetch(`/api/walk?from=${format(from)}&to=${format(to)}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const { path }: { path: Position[] } = await response.json()
    return path
  } catch (error) {
    // as the crow flies
    console.warn('Could not load the way:', error)
    return []
  }
}
