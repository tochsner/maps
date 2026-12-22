export type Aircraft = {
  id: string
  flight: string
  /** ICAO code of the aircraft type, such as A320. */
  model: string
  longitude: number
  latitude: number
  /** When it was at this position. */
  time: number
  /** Meters per second. */
  speed: number
  /** Degrees clockwise from north. */
  track: number
  altitudeMeters: number
  /** Meters per second, negative while descending. */
  climbRate: number
}
