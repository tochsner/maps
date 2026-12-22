import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { gunzip } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { PbfReader } from 'pbf'
import { CITIES, isInCity, type City, type CityId } from '../src/cities.ts'
import { memoize } from './caches.ts'
import { DiskCache } from './diskCache.ts'
import { load } from './web.ts'

export type Mode = 'tram' | 'train' | 'bus' | 'ship' | 'cableway' | 'walk'
export type Position = [longitude: number, latitude: number]

const TILES_URL = 'https://tiles.openfreemap.org/planet'
const ZOOM = 14
const EXTENT = 4096
const WORLD_SIZE = 2 ** ZOOM * EXTENT

// size of a tile unit in the north of Switzerland
const METERS_PER_UNIT = (40_075_017 * Math.cos((47.38 * Math.PI) / 180)) / WORLD_SIZE

const STREETS = ['trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track']
const CLASSES: Record<Mode, string[]> = {
  tram: ['transit'],
  train: ['rail'],
  bus: ['motorway', 'busway', 'bus_guideway', ...STREETS],
  ship: ['ferry'],
  cableway: ['rail', 'aerialway'],
  walk: ['path', 'pier', ...STREETS],
}

const MAX_SEGMENT = 25 / METERS_PER_UNIT
const JOIN_DISTANCE = 2 / METERS_PER_UNIT

// parallel tracks and carriageways are linked, but changing over is a last resort,
// above all for trains, which would otherwise cross a whole station sideways
const CHANGE_DISTANCE = 9 / METERS_PER_UNIT
const CHANGE_COST = 40 / METERS_PER_UNIT
const TRAIN_CHANGE_COST = 200 / METERS_PER_UNIT

// vehicles on rails cannot turn around on the way
const MAX_TURN_COSINE = Math.cos((50 * Math.PI) / 180)
const TURN_COST = 600 / METERS_PER_UNIT

// how long it takes to change over to a parallel track
const CHANGE_LENGTH = 35 / METERS_PER_UNIT

const CELL_SIZE = CHANGE_DISTANCE

type Line = { classification: string; foot?: string; points: [number, number][] }

/** Streets, paths or tracks as a graph, in units of the map tiles. */
export class Network {
  readonly xs: number[] = []
  readonly ys: number[] = []
  private readonly edges: { to: number; cost: number; isStreet: boolean }[][] = []
  private readonly cells = new Map<string, number[]>()
  private readonly ids = new Map<string, number>()
  private outerNodes: number[] | undefined

  private readonly city: City
  private readonly changeCost: number
  private readonly isRail: boolean

  constructor(city: City, lines: Line[], mode: Mode) {
    this.city = city
    this.changeCost = mode === 'train' ? TRAIN_CHANGE_COST : CHANGE_COST
    this.isRail = mode === 'train' || mode === 'tram'
    for (const { points } of lines) {
      for (let i = 1; i < points.length; i++) this.addSegment(points[i - 1], points[i])
    }
    this.linkNeighbors()

    // only needed to find the ends of segments, and large
    this.ids.clear()
  }

  private addSegment([x0, y0]: [number, number], [x1, y1]: [number, number]) {
    const pieces = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / MAX_SEGMENT))
    let previous = this.addNode(x0, y0)
    for (let i = 1; i <= pieces; i++) {
      const next = this.addNode(x0 + ((x1 - x0) * i) / pieces, y0 + ((y1 - y0) * i) / pieces)
      if (next !== previous) this.connect(previous, next, 0, true)
      previous = next
    }
  }

  private addNode(x: number, y: number) {
    const key = `${Math.round(x)},${Math.round(y)}`
    let id = this.ids.get(key)
    if (id === undefined) {
      id = this.xs.push(x) - 1
      this.ys.push(y)
      this.edges.push([])
      this.ids.set(key, id)
      const cell = `${Math.floor(x / CELL_SIZE)},${Math.floor(y / CELL_SIZE)}`
      const nodes = this.cells.get(cell)
      if (nodes) nodes.push(id)
      else this.cells.set(cell, [id])
    }
    return id
  }

  private connect(a: number, b: number, extraCost: number, isStreet: boolean) {
    const cost = Math.hypot(this.xs[a] - this.xs[b], this.ys[a] - this.ys[b]) + extraCost
    this.edges[a].push({ to: b, cost, isStreet })
    this.edges[b].push({ to: a, cost, isStreet })
  }

  private linkNeighbors() {
    for (let id = 0; id < this.xs.length; id++) {
      for (const { id: other, distance } of this.findNodes(this.xs[id], this.ys[id], CHANGE_DISTANCE)) {
        if (other > id) this.connect(id, other, distance <= JOIN_DISTANCE ? 0 : this.changeCost, false)
      }
    }
  }

  private findNodes(x: number, y: number, radius: number) {
    const found: { id: number; distance: number }[] = []
    const reach = Math.ceil(radius / CELL_SIZE)
    const column = Math.floor(x / CELL_SIZE)
    const row = Math.floor(y / CELL_SIZE)
    for (let i = column - reach; i <= column + reach; i++) {
      for (let j = row - reach; j <= row + reach; j++) {
        for (const id of this.cells.get(`${i},${j}`) ?? []) {
          const distance = Math.hypot(this.xs[id] - x, this.ys[id] - y)
          if (distance <= radius) found.push({ id, distance })
        }
      }
    }
    return found
  }

  /**
   * Returns the shortest way between two positions, or null if there is no reasonable one.
   * One of them may be outside of the city, the way is a straight line from there to the border.
   */
  findPath(from: Position, to: Position, snapMeters: number): Position[] | null {
    if (!isInCity(this.city, from)) return isInCity(this.city, to) ? (this.findPath(to, from, snapMeters)?.reverse() ?? null) : null

    const isLeaving = !isInCity(this.city, to)
    const [fromX, fromY] = project(from)
    const [toX, toY] = project(to)
    const direct = Math.hypot(toX - fromX, toY - fromY)
    const snap = snapMeters / METERS_PER_UNIT
    const ends = isLeaving
      ? new Map(this.getOuterNodes().map((id) => [id, Math.hypot(this.xs[id] - toX, this.ys[id] - toY)]))
      : new Map(this.findNodes(toX, toY, snap).map(({ id, distance }) => [id, distance * 2]))
    if (ends.size === 0) return null

    const { previous, end } = this.search({
      starts: this.findNodes(fromX, fromY, snap).map(({ id, distance }) => ({ id, cost: distance * 2 })),
      ends,
      estimate: (id) => Math.max(0, Math.hypot(this.xs[id] - toX, this.ys[id] - toY) - snap),
      maxCost: direct * 2 + 500 / METERS_PER_UNIT,
    })
    if (end === undefined) return null

    const ids: number[] = []
    for (let id: number | undefined = end; id !== undefined; id = previous.get(id)) ids.push(id)
    const way = simplify(this.smoothChanges(ids.reverse())).map(unproject)
    return isLeaving ? [...way, to] : way
  }

  /** Turns sideways steps to parallel tracks into diagonals. */
  private smoothChanges(ids: number[]): [number, number][] {
    const points = ids.map((id): [number, number] => [this.xs[id], this.ys[id]])
    if (!this.isRail) return points

    const isChange = (i: number) => !this.edges[ids[i - 1]].some(({ to, isStreet }) => isStreet && to === ids[i])
    const changes = points.slice(1).flatMap((point, i) => {
      const previous = points[i]
      const isLong = Math.hypot(point[0] - previous[0], point[1] - previous[1]) > JOIN_DISTANCE
      return isLong && isChange(i + 1) ? [[(point[0] + previous[0]) / 2, (point[1] + previous[1]) / 2]] : []
    })
    return points.filter(
      ([x, y], i) =>
        i === 0 ||
        i === points.length - 1 ||
        changes.every(([changeX, changeY]) => Math.hypot(x - changeX, y - changeY) > CHANGE_LENGTH / 2),
    )
  }

  private getOuterNodes() {
    this.outerNodes ??= this.xs.flatMap((x, id) => (isInCity(this.city, unproject([x, this.ys[id]])) ? [] : [id]))
    return this.outerNodes
  }

  /** Returns all streets within a walking distance, with the meters to walk to both ends of each piece. */
  findReach(from: Position, maxMeters: number) {
    const [x, y] = project(from)
    const starts = this.findNodes(x, y, 120 / METERS_PER_UNIT).map(({ id, distance }) => ({ id, cost: distance }))
    const { costs } = this.search({ starts, maxCost: maxMeters / METERS_PER_UNIT })

    const reach: { path: [Position, Position]; meters: [number, number] }[] = []
    for (const [id, cost] of costs) {
      for (const { to, isStreet } of this.edges[id]) {
        const otherCost = costs.get(to)
        if (!isStreet || otherCost === undefined || to < id) continue
        reach.push({
          path: [unproject([this.xs[id], this.ys[id]]), unproject([this.xs[to], this.ys[to]])],
          meters: [Math.round(cost * METERS_PER_UNIT), Math.round(otherCost * METERS_PER_UNIT)],
        })
      }
    }
    return reach
  }

  /** Finds the cheapest ways from the starts, until an end or the maximum cost is reached. */
  private search(options: {
    starts: { id: number; cost: number }[]
    ends?: Map<number, number>
    estimate?: (id: number) => number
    maxCost: number
  }) {
    const { starts, ends, estimate = () => 0, maxCost } = options
    const costs = new Map<number, number>()
    const previous = new Map<number, number>()
    // the direction of the last piece of track on the way to each node
    const headings = new Map<number, [number, number]>()
    const queue = new Queue()
    let end: number | undefined
    let endCost = Infinity

    for (const { id, cost } of starts) {
      costs.set(id, cost)
      queue.push(id, cost + estimate(id))
    }
    while (queue.size > 0) {
      const { id, priority } = queue.pop()
      if (priority >= endCost || priority > maxCost) break

      const cost = costs.get(id)!
      if (priority > cost + estimate(id) + 1e-6) continue

      const extraCost = ends?.get(id)
      if (extraCost !== undefined && cost + extraCost < endCost) {
        end = id
        endCost = cost + extraCost
      }
      for (const edge of this.edges[id]) {
        const heading = headings.get(id)
        const [dx, dy] = [this.xs[edge.to] - this.xs[id], this.ys[edge.to] - this.ys[id]]
        const length = Math.hypot(dx, dy) || 1
        const nextHeading: [number, number] | undefined = edge.isStreet ? [dx / length, dy / length] : heading
        const isSharp =
          this.isRail &&
          edge.isStreet &&
          heading !== undefined &&
          heading[0] * (dx / length) + heading[1] * (dy / length) < MAX_TURN_COSINE

        const nextCost = cost + edge.cost + (isSharp ? TURN_COST : 0)
        if (nextCost > maxCost || nextCost >= (costs.get(edge.to) ?? Infinity)) continue
        costs.set(edge.to, nextCost)
        previous.set(edge.to, id)
        if (nextHeading) headings.set(edge.to, nextHeading)
        else headings.delete(edge.to)
        queue.push(edge.to, nextCost + estimate(edge.to))
      }
    }
    return { costs, previous, end }
  }
}

/** A binary heap that returns the item with the lowest priority first. */
class Queue {
  private readonly items: { id: number; priority: number }[] = []

  get size() {
    return this.items.length
  }

  push(id: number, priority: number) {
    const { items } = this
    let i = items.push({ id, priority }) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (items[parent].priority <= priority) break
      ;[items[i], items[parent]] = [items[parent], items[i]]
      i = parent
    }
  }

  pop() {
    const { items } = this
    const first = items[0]
    const last = items.pop()!
    if (items.length === 0) return first

    items[0] = last
    let i = 0
    for (;;) {
      let child = 2 * i + 1
      if (child >= items.length) break
      if (child + 1 < items.length && items[child + 1].priority < items[child].priority) child++
      if (items[child].priority >= last.priority) break
      ;[items[i], items[child]] = [items[child], items[i]]
      i = child
    }
    return first
  }
}

/** Removes points that hardly change the shape of a path. */
function simplify(path: [number, number][]): [number, number][] {
  if (path.length <= 2) return path

  const [x0, y0] = path[0]
  const [x1, y1] = path[path.length - 1]
  const length = Math.hypot(x1 - x0, y1 - y0) || 1
  let farthest = 0
  let maxDistance = 0
  for (let i = 1; i < path.length - 1; i++) {
    const distance = Math.abs((x1 - x0) * (path[i][1] - y0) - (y1 - y0) * (path[i][0] - x0)) / length
    if (distance > maxDistance) [farthest, maxDistance] = [i, distance]
  }
  if (maxDistance * METERS_PER_UNIT < 0.7) return [path[0], path[path.length - 1]]
  return [...simplify(path.slice(0, farthest + 1)).slice(0, -1), ...simplify(path.slice(farthest))]
}

function project([longitude, latitude]: Position): [number, number] {
  const sine = Math.sin((latitude * Math.PI) / 180)
  return [
    ((longitude + 180) / 360) * WORLD_SIZE,
    (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * WORLD_SIZE,
  ]
}

function unproject([x, y]: [number, number]): Position {
  const latitude = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / WORLD_SIZE))) * 180) / Math.PI
  return [round((x / WORLD_SIZE) * 360 - 180), round(latitude)]
}

function round(degrees: number) {
  return Math.round(degrees * 1e6) / 1e6
}

const networks = new Map<string, Promise<Network>>()

/** Returns the network of a means of transport in a city. */
export function getNetwork(city: City, mode: Mode) {
  const key = `${city.id}/${mode}`
  let network = networks.get(key)
  if (!network) {
    network = createNetwork(city, mode)
    networks.set(key, network)
    network.catch(() => networks.delete(key))
  }
  return network
}

async function createNetwork(city: City, mode: Mode) {
  const lines = (await getLines(city.id)).filter(({ classification, foot }) => {
    return CLASSES[mode].includes(classification) && !(mode === 'walk' && foot === 'no')
  })
  return new Network(city, lines, mode)
}

const LINES_LIFETIME_MS = 7 * 24 * 60 * 60_000

const decompress = promisify(gunzip)
const savedLines = new DiskCache<Line[]>('streets')

const loadedLines = new Map<string, Promise<Line[]>>()

const getLines = memoize(async (cityId) => {
  // the build for Vercel puts the streets next to the server
  const snapshot = await readFile(new URL(`./streets/${cityId}.json.gz`, import.meta.url)).catch(() => null)
  if (snapshot) return JSON.parse((await decompress(snapshot)).toString()) as Line[]

  const saved = await savedLines.get(cityId)
  if (saved) {
    // the lines are remembered without the cache
    savedLines.release()
    return saved.value
  }
  const lines = await loadStreetLines(cityId as CityId)
  await savedLines.set(cityId, lines, LINES_LIFETIME_MS)
  return lines
}, loadedLines)

/** Reads all streets, paths and tracks of a city from the map tiles. */
export async function loadStreetLines(cityId: CityId) {
  const { area } = CITIES.find(({ id }) => id === cityId)!
  const { tiles } = (await (await loadPatiently(TILES_URL))!.json()) as { tiles: string[] }
  const [west, north] = project([area.west, area.north]).map((value) => Math.floor(value / EXTENT))
  const [east, south] = project([area.east, area.south]).map((value) => Math.floor(value / EXTENT))

  const lines: Line[] = []
  for (let column = west; column <= east; column++) {
    const rows = Array.from({ length: south - north + 1 }, (_, i) => north + i)
    const parts = await Promise.all(rows.map((row) => loadLines(tiles[0], column, row)))
    lines.push(...parts.flat())
  }
  return lines
}

async function loadLines(template: string, column: number, row: number): Promise<Line[]> {
  const url = template.replace('{z}', `${ZOOM}`).replace('{x}', `${column}`).replace('{y}', `${row}`)
  const response = await loadPatiently(url)
  if (!response) return []

  const layer = new VectorTile(new PbfReader(await response.arrayBuffer())).layers.transportation
  const lines: Line[] = []
  for (let i = 0; i < (layer?.length ?? 0); i++) {
    const feature = layer.feature(i)
    if (feature.type !== 2) continue

    const { class: classification, foot } = feature.properties as { class: string; foot?: string }
    for (const line of feature.loadGeometry()) {
      for (let j = 1; j < line.length; j++) {
        const segment = clip(line[j - 1], line[j])
        if (!segment) continue
        const points = segment.map(([x, y]) => [column * EXTENT + x, row * EXTENT + y] as [number, number])
        lines.push({ classification, foot, points })
      }
    }
  }
  return lines
}

const ATTEMPTS = 5
const RETRY_MS = 2000

/** Tries again after a while, because a city has hundreds of tiles, of which some fail at first. */
async function loadPatiently(url: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await load(url)
    } catch (error) {
      if (attempt === ATTEMPTS) throw error
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS * attempt))
    }
  }
}

/** Cuts a segment at the border of its tile, where the segment of the next tile continues. */
function clip(a: { x: number; y: number }, b: { x: number; y: number }): [number, number][] | null {
  let start = 0
  let end = 1
  const dx = b.x - a.x
  const dy = b.y - a.y
  for (const [delta, distance] of [
    [-dx, a.x],
    [dx, EXTENT - a.x],
    [-dy, a.y],
    [dy, EXTENT - a.y],
  ]) {
    if (delta === 0 && distance < 0) return null
    if (delta < 0) start = Math.max(start, distance / delta)
    if (delta > 0) end = Math.min(end, distance / delta)
  }
  if (start >= end) return null
  return [start, end].map((t) => [a.x + t * dx, a.y + t * dy])
}

export type Street = { path: Position[]; classification: string }

const streets = new Map<CityId, Promise<Map<string, Street[]>>>()

/** Returns the walkable streets of a city, by the map tile at zoom 15 that they are in. */
export function getStreets(cityId: CityId) {
  let result = streets.get(cityId)
  if (!result) {
    result = createStreets(cityId)
    streets.set(cityId, result)
    result.catch(() => streets.delete(cityId))
  }
  return result
}

/** Frees the memory of all streets, which are loaded again when they are needed. */
export function releaseStreets() {
  networks.clear()
  streets.clear()
  loadedLines.clear()
}

async function createStreets(cityId: CityId) {
  const chains: { classification: string; points: [number, number][] }[] = []
  for (const { classification, foot, points } of await getLines(cityId)) {
    if (!CLASSES.walk.includes(classification) || foot === 'no') continue

    // the pieces of a street follow each other
    const last = chains[chains.length - 1]
    const end = last?.points[last.points.length - 1]
    if (end && last.classification === classification && end[0] === points[0][0] && end[1] === points[0][1]) {
      last.points.push(...points.slice(1))
    } else {
      chains.push({ classification, points: [...points] })
    }
  }

  const tiles = new Map<string, Street[]>()
  for (const { classification, points } of chains) {
    const [x, y] = points[Math.floor(points.length / 2)]
    const key = `${Math.floor((x / EXTENT) * 2)}/${Math.floor((y / EXTENT) * 2)}`
    const street = { classification, path: points.map(unproject) }
    const tile = tiles.get(key)
    if (tile) tile.push(street)
    else tiles.set(key, [street])
  }
  return tiles
}
