import { useEffect, useMemo, useState } from 'react'
import type { Viewport } from '@deck.gl/core'
import type { FootfallStreet } from './footfall'

const TILE_ZOOM = 15
const LIFETIME_MS = 10 * 60_000
const MAX_TILES = 40

type Tile = { expires: number; streets: FootfallStreet[] }

/** Returns the streets in view with the predicted number of pedestrians. */
export function useFootfall(viewport: Viewport | null, isVisible: boolean): FootfallStreet[] {
  const [tiles, setTiles] = useState<ReadonlyMap<string, Tile>>(new Map())
  const wanted = viewport && isVisible ? getTiles(viewport).join(' ') : ''

  useEffect(() => {
    const controller = new AbortController()
    const load = async (key: string) => {
      const [x, y] = key.split('/')
      try {
        const response = await fetch(`/api/footfall?x=${x}&y=${y}`, { signal: controller.signal })

        // there are no predictions outside of the cities
        if (!response.ok && response.status !== 400) throw new Error(`HTTP ${response.status}`)
        const streets: FootfallStreet[] = response.ok ? await response.json() : []
        setTiles((known) => {
          const next = new Map(known)
          next.delete(key)
          next.set(key, { expires: Date.now() + LIFETIME_MS, streets })
          for (const old of [...next.keys()].slice(0, Math.max(0, next.size - MAX_TILES))) next.delete(old)
          return next
        })
      } catch (error) {
        if (!controller.signal.aborted) console.warn('Could not load the predicted pedestrians:', error)
      }
    }
    const missing = wanted.split(' ').filter((key) => key && !((tiles.get(key)?.expires ?? 0) > Date.now()))
    missing.forEach((key) => void load(key))
    return () => controller.abort()
    // a loaded tile must not cancel the requests for the others
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted])

  return useMemo(
    () => wanted.split(' ').flatMap((key) => tiles.get(key)?.streets ?? []),
    [wanted, tiles],
  )
}

function getTiles(viewport: Viewport) {
  const [west, south, east, north] = viewport.getBounds()
  const size = 2 ** TILE_ZOOM
  const getColumn = (longitude: number) => Math.floor(((longitude + 180) / 360) * size)
  const getRow = (latitude: number) => {
    const radians = (latitude * Math.PI) / 180
    return Math.floor(((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * size)
  }
  const keys: string[] = []
  for (let x = getColumn(west); x <= getColumn(east); x++) {
    for (let y = getRow(north); y <= getRow(south); y++) keys.push(`${x}/${y}`)
  }
  return keys.length <= MAX_TILES ? keys : []
}
