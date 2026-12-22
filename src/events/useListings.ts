import { useEffect, useMemo, useState } from 'react'
import { getMinutes, getSwissDate, getSwissTime, type Program, type Venue, type VenueKind } from './program'

const REFRESH_MS = 60_000
const ENTRY_COUNT = 3

// a concert is still worth a visit after it started
const LATE_MINUTES: Record<VenueKind, number> = { cinema: 0, concert: 90, stage: 0 }

export type Listing = {
  venue: Venue
  /** What is still on today, with the next start time. */
  entries: { title: string; url: string; time: string; detail: string }[]
}

/** Returns what each venue still shows today, or null while that is unknown. */
export function useListings(kind: VenueKind): Listing[] | null {
  const [program, setProgram] = useState<Program | null>(null)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    let isActive = true
    const refresh = async () => {
      setNow(new Date())
      try {
        const response = await fetch(`/api/${kind}s`)
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const loaded: Program = await response.json()
        if (isActive) setProgram(loaded)
      } catch (error) {
        console.warn(`Could not refresh the ${kind} program:`, error)
      }
    }
    void refresh()
    const timer = setInterval(refresh, REFRESH_MS)
    return () => {
      isActive = false
      clearInterval(timer)
    }
  }, [kind])

  return useMemo(() => {
    if (program?.date !== getSwissDate(now)) return null
    const earliest = getMinutes(getSwissTime(now)) - LATE_MINUTES[kind]
    return program.venues.map((venue) => ({ venue, entries: getNextEntries(venue, earliest) }))
  }, [program, now, kind])
}

function getNextEntries(venue: Venue, earliest: number) {
  return venue.entries
    .flatMap(({ title, url, showings }) => {
      const next = showings.find(({ time }) => getMinutes(time) >= earliest)
      return next ? [{ title, url, ...next }] : []
    })
    .slice(0, ENTRY_COUNT)
}
