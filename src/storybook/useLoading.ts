import { useEffect, useState } from 'react'

// long enough to see what is going on
const SHORTEST_MS = 1800

// the map is worth a visit even if a service does not answer
const LONGEST_MS = 12_000

const FADE_MS = 1000

/** Returns how much of the city is loaded, from 0 to 1, and whether the loading screen is still visible. */
export function useLoading(steps: boolean[]) {
  const [age, setAge] = useState<'new' | 'seen' | 'overdue'>('new')
  useEffect(() => {
    const timers = [setTimeout(() => setAge('seen'), SHORTEST_MS), setTimeout(() => setAge('overdue'), LONGEST_MS)]
    return () => timers.forEach(clearTimeout)
  }, [])

  // stays open once it was, when data of another city loads
  const [isReady, setIsReady] = useState(false)
  if (!isReady && (age === 'overdue' || (age === 'seen' && steps.every(Boolean)))) setIsReady(true)

  const [isVisible, setIsVisible] = useState(true)
  useEffect(() => {
    if (!isReady) return
    const timer = setTimeout(() => setIsVisible(false), FADE_MS)
    return () => clearTimeout(timer)
  }, [isReady])

  // starts with a bit of progress, so that there is something to see, and ends when the screen opens
  const share = steps.filter(Boolean).length / steps.length
  return { progress: isReady ? 1 : 0.06 + 0.9 * share, isVisible }
}
