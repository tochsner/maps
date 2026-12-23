import type { Position } from './geometry'

export type Bubble = { position: Position; text: string; scale: number }

const POP_MS = 250

/** How everything looks that people and animals say or think. */
export const BUBBLE_STYLE = {
  pickable: false,
  getPosition: ({ position }: Bubble) => position,
  getText: ({ text }: Bubble) => text,
  getSize: ({ scale }: Bubble) => 13 * Math.max(scale, 0.01),
  getColor: [61, 49, 64] as [number, number, number],
  background: true,
  getBackgroundColor: [255, 253, 246, 245] as [number, number, number, number],
  getBorderColor: [61, 49, 64] as [number, number, number],
  getBorderWidth: 1.5,
  backgroundPadding: [8, 5] as [number, number],
  backgroundBorderRadius: [10, 10, 10, 1] as [number, number, number, number],
  fontFamily: 'Fredoka',
  fontWeight: 500,
  characterSet: 'auto' as const,
}

/** Returns the size of a bubble that pops up and disappears again. */
export function getPop(age: number, lifetime: number) {
  return Math.min(age / POP_MS, (lifetime - age) / POP_MS, 1)
}
