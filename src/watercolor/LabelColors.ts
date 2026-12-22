import type { Map as MapLibreMap } from 'maplibre-gl'

const NIGHT_COLORS = {
  'text-color': '#e6eaf6',
  'text-halo-color': 'rgba(10, 14, 32, 0.85)',
  'text-halo-width': 1.2,
} as const
type Property = keyof typeof NIGHT_COLORS
const PROPERTIES = Object.keys(NIGHT_COLORS) as Property[]

/** Switches the map labels between their original colors and light text for the night. */
export class LabelColors {
  readonly map: MapLibreMap
  private isNight = false
  private restoreDayColors: (() => void)[] = []

  constructor(map: MapLibreMap) {
    this.map = map
  }

  setNight(isNight: boolean) {
    if (isNight === this.isNight) return
    this.isNight = isNight

    if (!isNight) {
      this.restoreDayColors.forEach((restore) => restore())
      this.restoreDayColors = []
      return
    }

    for (const { id, type } of this.map.getStyle().layers) {
      // shields print their text on a light icon
      if (type !== 'symbol' || id.includes('shield')) continue

      for (const property of PROPERTIES) {
        const dayColor = this.map.getPaintProperty(id, property)
        this.restoreDayColors.push(() => this.map.setPaintProperty(id, property, dayColor))
        this.map.setPaintProperty(id, property, NIGHT_COLORS[property])
      }
    }
  }
}
