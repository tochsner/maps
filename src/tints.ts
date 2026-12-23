import type { VenueKind } from './events/program'
import type { Story } from './storybook/stories'

/** Each kind of popup has its own color, of which the panels only show a hint. */
export const TINTS: Record<VenueKind | Story['kind'] | 'stop' | 'aircraft', string> = {
  cinema: '#dc2f2f',
  concert: '#7b3fe4',
  stage: '#12877f',
  legend: '#7d5bbe',
  history: '#5c8f4a',
  stop: '#2f7bd6',
  aircraft: '#58a9cf',
}

/** Returns the color of a person, which always stays the same. */
export function getPersonTint(name: string) {
  let hash = 0
  for (const letter of name) hash = (hash * 31 + letter.charCodeAt(0)) % 360_000
  return `hsl(${hash % 360} 60% 50%)`
}

/** Returns the background of a popup or panel with a hint of a color, in the dark as well as in the light mode. */
export function getTintedPanel(tint: string) {
  return `color-mix(in srgb, var(--panel), ${tint} 24%)`
}
