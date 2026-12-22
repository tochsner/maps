import { useEffect, useState } from 'react'

const RADAR_INDEX_URL = 'https://api.rainviewer.com/public/weather-maps.json'
const REFRESH_INTERVAL_MS = 5 * 60 * 1000

type RadarIndex = {
  host: string
  radar: { past: { time: number; path: string }[] }
}

/**
 * Returns the base URL of the latest RainViewer radar frame, or null until it is known.
 * Tiles live beneath it at `/{size}/{z}/{x}/{y}/{color}/{smooth}_{snow}.png`.
 * RainViewer publishes a new frame every 10 minutes.
 */
export function useRadarFrame(): string | null {
  const [frameUrl, setFrameUrl] = useState<string | null>(null)

  useEffect(() => {
    const abortController = new AbortController()

    async function refresh() {
      try {
        const response = await fetch(RADAR_INDEX_URL, { signal: abortController.signal })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)

        const index: RadarIndex = await response.json()
        const latestFrame = index.radar.past.at(-1)
        if (latestFrame) setFrameUrl(`${index.host}${latestFrame.path}`)
      } catch (error) {
        // the previous frame stays visible until the next refresh succeeds
        if (!abortController.signal.aborted) console.error('Failed to load radar frames', error)
      }
    }

    refresh()
    const interval = setInterval(refresh, REFRESH_INTERVAL_MS)

    return () => {
      clearInterval(interval)
      abortController.abort()
    }
  }, [])

  return frameUrl
}
