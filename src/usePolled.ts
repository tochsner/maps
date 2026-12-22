import { useEffect, useState } from 'react'

const RETRY_MS = 10_000
const MAX_RETRY_MS = 5 * 60_000

/** Loads JSON again and again while the page is visible. Returns the latest result, or null until there is one. */
export function usePolled<T>(url: string | null, intervalMs: number): T | null {
  const [result, setResult] = useState<{ url: string; data: T } | null>(null)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    let failures = 0

    const load = async () => {
      let delay = intervalMs
      try {
        if (!document.hidden) {
          const response = await fetch(url, { signal: controller.signal })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          setResult({ url, data: await response.json() })
          failures = 0
        }
      } catch (error) {
        if (controller.signal.aborted) return
        console.warn(`Could not load ${url}:`, error)
        // waits longer and longer while a service has problems
        delay = Math.min(RETRY_MS * 2 ** failures, Math.max(intervalMs, MAX_RETRY_MS))
        failures++
      }
      if (!controller.signal.aborted) timer = setTimeout(load, delay)
    }
    void load()

    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [url, intervalMs])

  return result && result.url === url ? result.data : null
}
