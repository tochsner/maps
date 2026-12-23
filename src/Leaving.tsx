import { useEffect, useState, type ReactNode } from 'react'

// as long as the animation in the styles
const LEAVE_MS = 160

type Props<T> = { value: T | null; children: (value: T) => ReactNode }

/** Shows a popup for a value, and lets it fade away quickly once there is none. */
export function Leaving<T>({ value, children }: Props<T>) {
  const [shown, setShown] = useState(value)
  if (value !== null && value !== shown) setShown(value)

  const isLeaving = value === null && shown !== null
  useEffect(() => {
    if (!isLeaving) return
    const timer = setTimeout(() => setShown(null), LEAVE_MS)
    return () => clearTimeout(timer)
  }, [isLeaving])

  const current = value ?? shown
  return current !== null && <div className={isLeaving ? 'leaving' : 'staying'}>{children(current)}</div>
}
