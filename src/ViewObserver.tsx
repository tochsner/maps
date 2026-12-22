import { useEffect } from 'react'
import type { Viewport } from '@deck.gl/core'

const SETTLE_MS = 250

type Props = { viewport: Viewport; onSettle: (viewport: Viewport) => void }

/** Reports the view once it stands still, so that nothing is loaded for places on the way. */
export function ViewObserver({ viewport, onSettle }: Props) {
  useEffect(() => {
    const timer = setTimeout(() => onSettle(viewport), SETTLE_MS)
    return () => clearTimeout(timer)
  }, [viewport, onSettle])
  return null
}
