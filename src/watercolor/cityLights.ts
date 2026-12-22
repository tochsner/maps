/** NASA's Black Marble, a cloud-free composite of the earth's lights at night. */
export const CITY_LIGHTS_URL =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'
export const CITY_LIGHTS_MAX_ZOOM = 8

const DARK_RED = 30
const BRIGHT_RED = 230

/** Converts RGBA night imagery to light intensities, from 0 (dark) to 255 (city center). */
export function decodeCityLights(rgba: Uint8ClampedArray): Uint8Array {
  const lights = new Uint8Array(rgba.length / 4)
  for (let i = 0; i < lights.length; i++) {
    // moonlit ground is blue, so the red channel isolates the lights
    lights[i] = 255 * Math.min(Math.max((rgba[4 * i] - DARK_RED) / (BRIGHT_RED - DARK_RED), 0), 1)
  }
  return lights
}
