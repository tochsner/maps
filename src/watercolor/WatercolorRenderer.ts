import type { CustomLayerInterface, CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl'
import { CITY_LIGHTS_MAX_ZOOM, CITY_LIGHTS_URL, decodeCityLights } from './cityLights'
import { createProgram, createTexture, resetPixelStorage } from './gl'
import { LabelColors } from './LabelColors'
import { LampLight, MIN_LAMP_ZOOM } from './LampLight'
import { invert, multiply, project, translateAndScale, type Mat3 } from './mat3'
import { decodeRain, RADAR_MAX_ZOOM } from './radarColors'
import { RasterField, type MercatorBounds, type RasterGrid } from './RasterField'
import { getSunAltitude, getSunDirection } from './sun'
import { Sunlight } from './Sunlight'
import { createUniformWeatherGrid, WeatherField, type Weather, type WeatherGrid } from './WeatherField'
import { FRAGMENT_SHADER, MAX_NOISE_FEATURE, NOISE_SIZE, VERTEX_SHADER } from './shaders'

const MAP_TILE_SIZE = 512
const GUST_CYCLE_MS = 9000
const ANIMATION_INTERVAL_MS = 1000 / 30
const DAYLIGHT_INTERVAL_MS = 60 * 1000

// the height of the sun in degrees below which lights and light labels appear
const LIGHTS_ALTITUDE = -1
const NIGHT_LABELS_ALTITUDE = -4

const WORLD: MercatorBounds = { west: 0, north: 0, east: 1, south: 1 }
const EMPTY_RASTER: RasterGrid = { data: new Uint8Array(1), width: 1, height: 1, bounds: WORLD }
const NO_WEATHER: WeatherGrid = { data: new Uint8Array(4), width: 1, height: 1, bounds: WORLD }

type Resources = {
  program: WebGLProgram
  vertexArray: WebGLVertexArrayObject
  scene: WebGLTexture
  rain: WebGLTexture
  noise: WebGLTexture
  weather: WebGLTexture
  cityLights: WebGLTexture
}

/**
 * Draws the map in its own weather: rain turns it into a watercolor, temperature tints it and wind sways it.
 * After sunset it goes dark, except for city lights and street lamps.
 * Only affects map layers beneath `layer`; anything above it stays crisp.
 */
export class WatercolorRenderer {
  readonly layer: CustomLayerInterface = {
    id: 'watercolor',
    type: 'custom',
    onAdd: (map, gl) => this.initialize(map, gl as WebGL2RenderingContext),
    prerender: (gl, input) => this.renderLamps(gl as WebGL2RenderingContext, input),
    render: (gl, input) => this.render(gl as WebGL2RenderingContext, input),
    onRemove: (_map, gl) => this.dispose(gl as WebGL2RenderingContext),
  }

  private map: MapLibreMap | null = null
  private resources: Resources | null = null
  private lampLight: LampLight | null = null
  private labelColors: LabelColors | null = null
  private sunlight: Sunlight | null = null
  private readonly uploadedRasters = new Map<WebGLTexture, RasterGrid>()
  private uploadedWeather: WeatherGrid | null = null
  private simulatedWeather: WeatherGrid | null = null
  private animationTimer: ReturnType<typeof setTimeout> | undefined
  private simulatedRain = 0
  private timeOffset = 0
  private readonly rainField = new RasterField(RADAR_MAX_ZOOM, decodeRain, () => this.map?.triggerRepaint())
  private readonly cityLightsField = new RasterField(
    CITY_LIGHTS_MAX_ZOOM, decodeCityLights, () => this.map?.triggerRepaint(),
  )
  private readonly weatherField = new WeatherField(() => this.map?.triggerRepaint())
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    this.cityLightsField.setTileUrl(CITY_LIGHTS_URL)
  }

  /** Sets the base URL of the radar frame that drives the effect. */
  setRadarFrame(frameUrl: string | null) {
    this.rainField.setTileUrl(frameUrl && `${frameUrl}/256/{z}/{x}/{y}/2/0_0.png`)
    this.map?.triggerRepaint()
  }

  /** Adds made-up rain, from 0 (none) to 1 (everywhere). */
  setSimulatedRain(amount: number) {
    this.simulatedRain = amount
    this.map?.triggerRepaint()
  }

  /** Replaces the live temperature and wind everywhere, or goes back to them when null. */
  setSimulatedWeather(weather: Weather | null) {
    this.simulatedWeather = weather && createUniformWeatherGrid(weather)
    this.map?.triggerRepaint()
  }

  /** Shifts the time of day that is shown, in hours from now. */
  setTimeOffset(hours: number) {
    this.timeOffset = hours
    this.map?.triggerRepaint()
  }

  private initialize(map: MapLibreMap, gl: WebGL2RenderingContext) {
    this.map = map
    this.uploadedRasters.clear()
    this.lampLight = new LampLight(map, gl)
    if (this.labelColors?.map !== map) this.labelColors = new LabelColors(map)
    if (this.sunlight?.map !== map) this.sunlight = new Sunlight(map)
    this.uploadedWeather = null
    this.resources = {
      program: createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER),
      vertexArray: gl.createVertexArray()!,
      scene: createTexture(gl, gl.CLAMP_TO_EDGE),
      rain: createTexture(gl, gl.CLAMP_TO_EDGE),
      noise: createTexture(gl, gl.REPEAT),
      weather: createTexture(gl, gl.CLAMP_TO_EDGE),
      cityLights: createTexture(gl, gl.CLAMP_TO_EDGE),
    }

    resetPixelStorage(gl)
    const noise = Uint8Array.from({ length: NOISE_SIZE * NOISE_SIZE * 4 }, () => Math.random() * 256)
    gl.bindTexture(gl.TEXTURE_2D, this.resources.noise)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise)
  }

  private renderLamps(gl: WebGL2RenderingContext, input: CustomRenderMethodInput) {
    if (!this.map || this.map.getZoom() < MIN_LAMP_ZOOM) return

    const mercatorToNdc = getMercatorToNdc(input.defaultProjectionData.mainMatrix as ArrayLike<number>)
    const viewport = getViewportBounds(invert(mercatorToNdc))
    const sun = getSunDirection(this.getShownTime())
    if (getLowestSunAltitude(viewport, sun) < LIGHTS_ALTITUDE) this.lampLight?.render(gl, viewport, mercatorToNdc)
  }

  private getShownTime(): number {
    return Date.now() + this.timeOffset * 3_600_000
  }

  private render(gl: WebGL2RenderingContext, input: CustomRenderMethodInput) {
    if (!this.map || !this.resources || !this.lampLight) return

    const { program, vertexArray, scene, rain, noise, weather, cityLights } = this.resources
    const zoom = this.map.getZoom()
    const ndcToMercator = invert(getMercatorToNdc(input.defaultProjectionData.mainMatrix as ArrayLike<number>))
    const viewport = getViewportBounds(ndcToMercator)
    this.rainField.request(viewport, zoom)
    if (!this.simulatedWeather) this.weatherField.request(viewport, zoom)

    const sun = getSunDirection(this.getShownTime())
    // load the city lights ahead of the night, because they can take a while
    this.cityLightsField.request(viewport, zoom)
    this.updateStyle(viewport, sun)

    const rainGrid = this.rainField.grid ?? EMPTY_RASTER
    gl.activeTexture(gl.TEXTURE1)
    this.bindRaster(gl, rain, rainGrid)

    const cityLightsGrid = this.cityLightsField.grid ?? EMPTY_RASTER
    gl.activeTexture(gl.TEXTURE4)
    this.bindRaster(gl, cityLights, cityLightsGrid)

    gl.activeTexture(gl.TEXTURE5)
    gl.bindTexture(gl.TEXTURE_2D, this.lampLight.texture)

    const weatherGrid = this.simulatedWeather ?? this.weatherField.grid ?? NO_WEATHER
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, weather)
    if (weatherGrid !== this.uploadedWeather) {
      const { width, height, data } = weatherGrid
      resetPixelStorage(gl)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
      this.uploadedWeather = weatherGrid
    }

    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, noise)

    // capture the map as drawn so far
    const width = gl.drawingBufferWidth
    const height = gl.drawingBufferHeight
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, scene)
    gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, width, height, 0)

    const ndcToPaper = multiply(getMercatorToPaper(viewport, zoom), ndcToMercator)
    gl.useProgram(program)
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    gl.uniform1i(uniform('uScene'), 0)
    gl.uniform1i(uniform('uRain'), 1)
    gl.uniform1i(uniform('uNoise'), 2)
    gl.uniform1i(uniform('uWeather'), 3)
    gl.uniform1i(uniform('uCityLights'), 4)
    gl.uniform1i(uniform('uLampLight'), 5)
    gl.uniformMatrix3fv(uniform('uNdcToRain'), false, multiply(getMercatorToGrid(rainGrid), ndcToMercator))
    gl.uniformMatrix3fv(uniform('uNdcToWeather'), false, multiply(getMercatorToGrid(weatherGrid), ndcToMercator))
    gl.uniformMatrix3fv(
      uniform('uNdcToCityLights'), false, multiply(getMercatorToGrid(cityLightsGrid), ndcToMercator),
    )
    gl.uniformMatrix3fv(uniform('uNdcToMercator'), false, ndcToMercator)
    gl.uniformMatrix3fv(uniform('uNdcToPaper'), false, ndcToPaper)
    gl.uniformMatrix3fv(uniform('uPaperToNdc'), false, invert(ndcToPaper))
    gl.uniform2f(uniform('uResolution'), width, height)
    gl.uniform1f(uniform('uPixelRatio'), width / this.map.getCanvas().clientWidth)
    gl.uniform1f(uniform('uZoom'), zoom)
    gl.uniform1f(uniform('uZoomFraction'), zoom - Math.floor(zoom))
    gl.uniform3fv(uniform('uSunDirection'), sun)
    gl.uniform1f(uniform('uLampWeight'), Math.min(Math.max(2 * (zoom - MIN_LAMP_ZOOM), 0), 1))
    gl.uniform1i(uniform('uHasCityLights'), this.cityLightsField.grid ? 1 : 0)
    gl.uniform1f(uniform('uSimulatedRain'), this.simulatedRain)
    gl.uniform1f(uniform('uGustPhase'), this.reducedMotion.matches ? 0 : (performance.now() / GUST_CYCLE_MS) % 1)

    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.STENCIL_TEST)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(vertexArray)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindVertexArray(null)

    // keep the gusts and the sun moving
    const isWindy = weatherGrid !== NO_WEATHER && !this.reducedMotion.matches
    clearTimeout(this.animationTimer)
    this.animationTimer = setTimeout(
      () => this.map?.triggerRepaint(),
      isWindy ? ANIMATION_INTERVAL_MS : DAYLIGHT_INTERVAL_MS,
    )
  }

  private updateStyle({ west, north, east, south }: MercatorBounds, sun: [number, number, number]) {
    const center: [number, number] = [(west + east) / 2, (north + south) / 2]
    const isNight = getSunAltitude(center, sun) < NIGHT_LABELS_ALTITUDE

    // the style must not change while the map is rendering
    const { labelColors, sunlight } = this
    queueMicrotask(() => {
      if (this.map && this.map === labelColors?.map) labelColors.setNight(isNight)
      if (this.map && this.map === sunlight?.map) sunlight.update(center, sun)
    })
  }

  private bindRaster(gl: WebGL2RenderingContext, texture: WebGLTexture, grid: RasterGrid) {
    gl.bindTexture(gl.TEXTURE_2D, texture)
    if (this.uploadedRasters.get(texture) === grid) return

    resetPixelStorage(gl)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, grid.width, grid.height, 0, gl.RED, gl.UNSIGNED_BYTE, grid.data)
    this.uploadedRasters.set(texture, grid)
  }

  private dispose(gl: WebGL2RenderingContext) {
    this.rainField.cancel()
    this.weatherField.cancel()
    this.cityLightsField.cancel()
    this.lampLight?.dispose(gl)
    this.lampLight = null
    clearTimeout(this.animationTimer)
    this.map = null
    if (!this.resources) return

    gl.deleteProgram(this.resources.program)
    gl.deleteVertexArray(this.resources.vertexArray)
    gl.deleteTexture(this.resources.scene)
    gl.deleteTexture(this.resources.rain)
    gl.deleteTexture(this.resources.noise)
    gl.deleteTexture(this.resources.weather)
    gl.deleteTexture(this.resources.cityLights)
    this.resources = null
  }
}

/** Maps mercator positions on the ground to normalized device coordinates. */
function getMercatorToNdc(m: ArrayLike<number>): Mat3 {
  // the ground has z = 0, so the third row and column of the projection drop out
  return [m[0], m[1], m[3], m[4], m[5], m[7], m[12], m[13], m[15]]
}

function getViewportBounds(ndcToMercator: Mat3): MercatorBounds {
  const corners = ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][])
    .map((corner) => project(ndcToMercator, corner))
  const xs = corners.map(([x]) => x)
  const ys = corners.map(([, y]) => y)
  return { west: Math.min(...xs), north: Math.min(...ys), east: Math.max(...xs), south: Math.max(...ys) }
}

function getLowestSunAltitude({ west, north, east, south }: MercatorBounds, sun: [number, number, number]): number {
  const xs = [west, (west + east) / 2, east]
  const ys = [north, (north + south) / 2, south]
  return Math.min(...xs.flatMap((x) => ys.map((y) => getSunAltitude([x, y], sun))))
}

function getMercatorToGrid({ bounds }: { bounds: MercatorBounds }): Mat3 {
  return translateAndScale(
    [bounds.west, bounds.north],
    [1 / (bounds.east - bounds.west), 1 / (bounds.south - bounds.north)],
  )
}

/** Maps mercator coordinates to pixels at the current integer zoom level, which the noise is laid out in. */
function getMercatorToPaper({ west, north }: MercatorBounds, zoom: number): Mat3 {
  const worldSize = MAP_TILE_SIZE * 2 ** Math.floor(zoom)

  // stay close to the origin for precision, moving it by whole noise periods to keep the pattern in place
  const period = (NOISE_SIZE * MAX_NOISE_FEATURE) / worldSize
  const origin: [number, number] = [Math.floor(west / period) * period, Math.floor(north / period) * period]
  return translateAndScale(origin, [worldSize, worldSize])
}
