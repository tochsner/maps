import { ScatterplotLayer } from '@deck.gl/layers'
import { AnimatedLayer } from './AnimatedLayer'
import { PLACE_COLORS } from './placeIcons'
import type { Place } from './places'

type Ring = { age: number }

// the same rhythm as around concerts
const RING_MS = 3200
const RING_COUNT = 2
const SMALLEST_PIXELS = 14
const LARGEST_PIXELS = 52

/** Rings that spread from the place whose music is playing. */
export class MusicLayer extends AnimatedLayer<{ place: Place | null }> {
  static layerName = 'MusicLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

  renderLayers() {
    const { place } = this.props
    if (!place) return null

    const start = this.isStill ? 0.4 * RING_MS : this.state.now
    const rings = Array.from({ length: RING_COUNT }, (_, i): Ring => ({ age: (start / RING_MS + i / RING_COUNT) % 1 }))
    const color = Number.parseInt(PLACE_COLORS[place.kind].slice(1), 16)
    const [red, green, blue] = [color >> 16, (color >> 8) & 255, color & 255]
    return new ScatterplotLayer<Ring>(this.getSubLayerProps({ id: 'rings' }), {
      data: rings,
      pickable: false,
      getPosition: [place.longitude, place.latitude],
      getRadius: ({ age }) => SMALLEST_PIXELS + (LARGEST_PIXELS - SMALLEST_PIXELS) * age,
      radiusUnits: 'pixels',
      stroked: true,
      getFillColor: ({ age }) => [red, green, blue, 70 * (1 - age)],
      getLineColor: ({ age }) => [red, green, blue, 240 * (1 - age)],
      lineWidthUnits: 'pixels',
      getLineWidth: 3,
    })
  }
}
