export type VehicleType = 'tram' | 'train' | 'bus' | 'ship' | 'cableway'

export type Stop = { id: string; name: string; longitude: number; latitude: number }

export type Leg = {
  /** Timestamps in milliseconds, including delays. */
  departure: number
  arrival: number
  /** Index of the stop that the leg leads to. */
  stop: number
  /** Index of the path from the previous stop. */
  path: number
}

export type Trip = {
  id: string
  type: VehicleType
  line: string
  /** Official colors of the line, as #rrggbb. */
  color: string
  textColor: string
  destination: string
  /** In minutes. */
  delay: number
  legs: Leg[]
}

export type Transit = {
  trips: Trip[]
  stops: Stop[]
  /** Paths between stops, as longitudes and latitudes. */
  paths: [number, number][][]
}

export type Departure = Pick<Trip, 'type' | 'line' | 'color' | 'textColor' | 'destination' | 'delay'> & {
  /** Timestamp in milliseconds, including the delay. */
  time: number
}

/** A piece of street within walking distance. */
export type ReachedStreet = {
  path: [[number, number], [number, number]]
  /** Meters to walk to both of its ends. */
  meters: [number, number]
}
