/** Estimated pedestrians on a street with a counter. */
export type Crowd = {
  name: string
  /** Outline of the counted part of the street. */
  outline: [number, number][]
  /** People per hour in both directions. */
  northbound: number
  southbound: number
}
