import type { Position } from './geometry'
import { getLuck } from './luck'
import { LONGITUDE_SCALE, METERS_PER_DEGREE } from './walkers'

type Flock = { center: Position; count: number; meters: number }

export type Bird = { position: Position; phase: number; isGliding: boolean }

export const FLOCKS: Flock[] = [
  { center: [8.5425, 47.3655], count: 6, meters: 170 },
  { center: [8.5427, 47.3728], count: 4, meters: 110 },
  { center: [7.5905, 47.5605], count: 5, meters: 150 },
  { center: [7.4505, 46.9453], count: 4, meters: 90 },
]

const ROUND_MS = 75_000
const GLIDE_MS = 6000

/** Each bird has its own loop, so that the flock spreads out and comes together again. */
export function placeBirds({ center: [longitude, latitude], count, meters }: Flock, now: number): Bird[] {
  return Array.from({ length: count }, (_, i) => {
    const luck = (salt: number) => getLuck(longitude + i * 7 + salt)
    const angle = (now / (ROUND_MS * (0.8 + 0.4 * luck(1))) + 0.15 * i) * 2 * Math.PI
    const [x, y] = [Math.sin(angle) * meters * (0.7 + 0.5 * luck(2)), Math.sin(angle * 2 + luck(3)) * meters * 0.4]
    return {
      position: [longitude + x / METERS_PER_DEGREE / LONGITUDE_SCALE, latitude + y / METERS_PER_DEGREE],
      phase: luck(4) * 4,
      isGliding: getLuck(Math.floor(now / GLIDE_MS + luck(5)) + i * 13) < 0.65,
    }
  })
}
