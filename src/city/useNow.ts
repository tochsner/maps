import { useEffect, useState } from 'react'

const TICK_MS = 5000

/** Returns the current timestamp, precise enough for clocks and countdowns. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [])
  return now
}
