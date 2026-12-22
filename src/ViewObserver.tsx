import { useEffect, useRef } from 'react'
import type { Viewport } from '@deck.gl/core'

const SETTLE_MS = 250
const RIDE_MS = 1000

type Props = { viewport: Viewport; isRiding: boolean; onSettle: (viewport: Viewport) => void }

/**
 * Reports the view once it stands still, so that nothing is loaded for places on the way.
 * A ride never stands still for long, so its view is reported regularly.
 */
export function ViewObserver({ viewport, isRiding, onSettle }: Props) {
  const lastReport = useRef(0)
  useEffect(() => {
    const report = () => {
      lastReport.current = Date.now()
      onSettle(viewport)
    }
    if (isRiding && Date.now() - lastReport.current > RIDE_MS) report()
    const timer = setTimeout(report, SETTLE_MS)
    return () => clearTimeout(timer)
  }, [viewport, isRiding, onSettle])
  return null
}
