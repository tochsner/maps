import { useEffect, useState } from 'react'

// keeps videos from starting while the cursor only passes by
const HOVER_DELAY_MS = 350

/** Returns the YouTube ID of the video for a movie or concert once it should play. */
export function useVideo(url: string | null) {
  const [video, setVideo] = useState<{ url: string; youtubeId: string | null } | null>(null)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/videos?of=${encodeURIComponent(url)}`, { signal: controller.signal })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const { youtubeId }: { youtubeId: string | null } = await response.json()
        setVideo({ url, youtubeId })
      } catch (error) {
        if (!controller.signal.aborted) console.warn('Could not load the video:', error)
      }
    }, HOVER_DELAY_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
      setVideo(null)
    }
  }, [url])

  return video?.url === url ? (video?.youtubeId ?? null) : null
}
