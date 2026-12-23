import { useSyncExternalStore } from 'react'

// phones, upright or on their side
const SMALL_SCREEN = matchMedia('(max-width: 760px), (max-height: 480px)')

function subscribe(listener: () => void) {
  SMALL_SCREEN.addEventListener('change', listener)
  return () => SMALL_SCREEN.removeEventListener('change', listener)
}

/** Returns whether there is only space for the map and the most important controls. */
export function useIsSmall() {
  return useSyncExternalStore(subscribe, () => SMALL_SCREEN.matches)
}
