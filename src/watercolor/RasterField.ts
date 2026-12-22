const TILE_SIZE = 256
const MAX_TILES = 24
const MAX_CACHED_TILES = 200
const LOAD_DELAY_MS = 150

/** A rectangle in web mercator coordinates, where the world spans 0 to 1 on both axes. */
export type MercatorBounds = { west: number; north: number; east: number; south: number }

/** Values from 0 to 255 on a grid that covers `bounds`, starting in the north-west. */
export type RasterGrid = {
  data: Uint8Array
  width: number
  height: number
  bounds: MercatorBounds
}

type TileRange = { z: number; minX: number; maxX: number; minY: number; maxY: number }

/** Converts the RGBA pixels of a tile to one value per pixel. */
type Decoder = (rgba: Uint8ClampedArray) => Uint8Array

/** Loads the image tiles around the viewport and stitches them into one grid of values. */
export class RasterField {
  grid: RasterGrid | null = null

  private readonly maxZoom: number
  private readonly decode: Decoder
  private readonly onGridChange: () => void
  private tileUrl: string | null = null
  private requestedKey = ''
  private loadTimer: ReturnType<typeof setTimeout> | undefined
  private readonly tiles = new Map<string, Promise<Uint8Array>>()

  constructor(maxZoom: number, decode: Decoder, onGridChange: () => void) {
    this.maxZoom = maxZoom
    this.decode = decode
    this.onGridChange = onGridChange
  }

  /** Sets the URL template of the tiles, with placeholders for {z}, {x} and {y}. */
  setTileUrl(tileUrl: string | null) {
    this.tileUrl = tileUrl
  }

  /** Requests tiles for the given viewport. Cheap to call on every rendered frame. */
  request(viewport: MercatorBounds, zoom: number) {
    if (!this.tileUrl) return

    const range = getTileRange(viewport, Math.min(zoom, this.maxZoom))
    const key = [this.tileUrl, ...Object.values(range)].join('/')
    if (key === this.requestedKey) return

    // wait for the viewport to settle, so that zooming does not load every level on the way
    this.requestedKey = key
    clearTimeout(this.loadTimer)
    this.loadTimer = setTimeout(() => this.load(this.tileUrl!, range, key), LOAD_DELAY_MS)
  }

  private async load(tileUrl: string, range: TileRange, key: string) {
    const { z, minX, maxX, minY, maxY } = range
    const tileCount = 2 ** z
    const width = (maxX - minX + 1) * TILE_SIZE
    const height = (maxY - minY + 1) * TILE_SIZE
    const data = new Uint8Array(width * height)

    const pending: Promise<void>[] = []
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const wrappedX = ((x % tileCount) + tileCount) % tileCount
        const url = tileUrl.replace('{z}', `${z}`).replace('{x}', `${wrappedX}`).replace('{y}', `${y}`)
        const offset = (y - minY) * TILE_SIZE * width + (x - minX) * TILE_SIZE
        pending.push(this.getTile(url).then((tile) => {
          for (let row = 0; row < TILE_SIZE; row++) {
            data.set(tile.subarray(row * TILE_SIZE, (row + 1) * TILE_SIZE), offset + row * width)
          }
        }))
      }
    }

    // tiles that fail to load stay empty
    const results = await Promise.allSettled(pending)
    const failure = results.find((result) => result.status === 'rejected')
    if (failure) console.error('Failed to load tiles', failure.reason)
    if (key !== this.requestedKey) return

    this.grid = {
      data,
      width,
      height,
      bounds: {
        west: minX / tileCount,
        north: minY / tileCount,
        east: (maxX + 1) / tileCount,
        south: (maxY + 1) / tileCount,
      },
    }
    this.onGridChange()
  }

  private getTile(url: string): Promise<Uint8Array> {
    const cached = this.tiles.get(url)
    if (cached) return cached

    const tile = fetchPixels(url).then(this.decode)
    tile.catch(() => this.tiles.delete(url))
    if (this.tiles.size >= MAX_CACHED_TILES) this.tiles.delete(this.tiles.keys().next().value!)
    this.tiles.set(url, tile)
    return tile
  }

  /** Cancels outstanding work. The field can be used again afterwards. */
  cancel() {
    clearTimeout(this.loadTimer)
    this.requestedKey = ''
  }
}

function getTileRange(viewport: MercatorBounds, zoom: number): TileRange {
  for (let z = Math.max(Math.round(zoom), 0); ; z--) {
    const tileCount = 2 ** z
    const clampRow = (y: number) => Math.min(Math.max(Math.floor(y * tileCount), 0), tileCount - 1)
    const range = {
      z,
      minX: Math.floor(viewport.west * tileCount),
      maxX: Math.floor(viewport.east * tileCount),
      minY: clampRow(viewport.north),
      maxY: clampRow(viewport.south),
    }
    const size = (range.maxX - range.minX + 1) * (range.maxY - range.minY + 1)
    if (size <= MAX_TILES || z === 0) return range
  }
}

async function fetchPixels(url: string): Promise<Uint8ClampedArray> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)

  // colors must stay exact, because they encode values
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' })
  const context = new OffscreenCanvas(TILE_SIZE, TILE_SIZE).getContext('2d', { willReadFrequently: true })!
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  return context.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data
}
