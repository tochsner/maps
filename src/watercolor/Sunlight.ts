import type { LightSpecification, Map as MapLibreMap } from 'maplibre-gl'
import { getShadows } from '../style/buildings'
import { getSunAzimuth, getSunAltitude } from './sun'

/** Soft light from the southwest, so that the shaded walls do not look like holes at night. */
export const NIGHT_LIGHT: LightSpecification = { anchor: 'map', color: '#ffffff', intensity: 0.22, position: [1.5, 210, 40] }
const DAY_INTENSITY = 0.3

// in degrees from straight above, so that neither the roofs nor the walls get too dark
const HIGHEST_SUN = 20
const LOWEST_SUN = 38

// how far the sun moves until the houses are lit anew, in degrees
const STEP = 2

/** Lets the sun shine on the houses from where it really is. */
export class Sunlight {
  readonly map: MapLibreMap
  private shown = ''

  constructor(map: MapLibreMap) {
    this.map = map
  }

  update(position: [number, number], sun: [number, number, number]) {
    const altitude = Math.max(Math.round(getSunAltitude(position, sun) / STEP) * STEP, 0)
    const azimuth = altitude > 0 ? Math.round(getSunAzimuth(position, sun) / STEP) * STEP : 0
    const key = `${altitude}/${azimuth}`
    if (key === this.shown) return
    this.shown = key

    this.map.setLight(altitude > 0 ? getDaylight(altitude, azimuth) : NIGHT_LIGHT)
    for (const { id, translate, opacity } of getShadows(altitude, azimuth)) {
      this.map.setPaintProperty(id, 'fill-translate', translate)
      this.map.setPaintProperty(id, 'fill-opacity', opacity)
    }
  }
}

function getDaylight(altitude: number, azimuth: number): LightSpecification {
  const polar = Math.min(Math.max(90 - altitude, HIGHEST_SUN), LOWEST_SUN)
  return { anchor: 'map', color: '#ffffff', intensity: DAY_INTENSITY, position: [1.5, (azimuth + 360) % 360, polar] }
}
