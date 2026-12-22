import type { Position } from './geometry.ts'

/** A street with the predicted number of people who walk along it. */
export type FootfallStreet = { path: Position[]; perHour: number }
