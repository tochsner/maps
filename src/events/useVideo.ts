import { useEffect, useState } from 'react'

// keeps videos from starting while the cursor only passes by
const HOVER_DELAY_MS = 350

export type Video = { youtubeId: string; startSeconds: number }

/** Returns the video for a movie or concert once it should play. */
export function useVideo(url: string | null) {
  const [result, setResult] = useState<{ url: string; video: Video | null } | null>(null)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/videos?of=${encodeURIComponent(url)}`, { signal: controller.signal })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const { video }: { video: Video | null } = await response.json()
        setResult({ url, video })
      } catch (error) {
        if (!controller.signal.aborted) console.warn('Could not load the video:', error)
      }
    }, HOVER_DELAY_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
      setResult(null)
    }
  }, [url])

  return result?.url === url ? (result?.video ?? null) : null
}
