export type Position = [longitude: number, latitude: number]

const METERS_PER_DEGREE = 111_320
const LONGITUDE_SCALE = Math.cos((47.38 * Math.PI) / 180)

/** Returns the meters between two positions around Zurich. */
export function getDistance(a: Position, b: Position) {
  return Math.hypot((a[0] - b[0]) * LONGITUDE_SCALE, a[1] - b[1]) * METERS_PER_DEGREE
}

export function interpolate(a: Position, b: Position, t: number): Position {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

export function parseColor(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
}

/** A path that can be measured along its way. */
export class Route {
  readonly length: number
  private readonly points: Position[]
  private readonly distances: number[]

  constructor(points: Position[]) {
    let length = 0
    this.points = points
    this.distances = points.map((point, i) => (length += i > 0 ? getDistance(points[i - 1], point) : 0))
    this.length = length
  }

  /** Returns the part between two distances from the start. */
  slice(from: number, to: number): Position[] {
    const inner = this.points.filter((_, i) => this.distances[i] > from && this.distances[i] < to)
    return [this.getPosition(from), ...inner, this.getPosition(to)]
  }

  getPosition(distance: number): Position {
    const { points, distances } = this
    const next = distances.findIndex((value) => value >= distance)
    if (next === 0) return points[0]
    if (next === -1) return points[points.length - 1]
    const t = (distance - distances[next - 1]) / (distances[next] - distances[next - 1] || 1)
    return interpolate(points[next - 1], points[next], t)
  }
}
