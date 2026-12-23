import { IconLayer } from '@deck.gl/layers'
import { AnimatedLayer } from './AnimatedLayer'
import { FLOCKS, placeBirds, type Bird } from './birds'

const WIDTH = 48
const HEIGHT = 32

// wings up, level and down
const WINGS = ['M4 6Q15 6 24 18Q33 6 44 6', 'M3 15Q14 9 24 17Q34 9 45 15', 'M5 25Q14 13 24 16Q34 13 43 25']

const PICTURES = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH * WINGS.length}" height="${HEIGHT}" fill="none" stroke-linecap="round" stroke-linejoin="round">${WINGS.map(
    (wings, i) =>
      `<g transform="translate(${i * WIDTH} 0)"><path d="${wings}" stroke="#6f7488" stroke-width="7"/><path d="${wings}" stroke="#ffffff" stroke-width="4"/><ellipse cx="24" cy="18" rx="3.500" ry="5" fill="#ffffff" stroke="#6f7488"/></g>`,
  ).join('')}</svg>`,
)}`

const PICTURE_MAPPING = Object.fromEntries(WINGS.map((_, i) => [`wings-${i}`, { x: i * WIDTH, y: 0, width: WIDTH, height: HEIGHT }]))

const BEATS = [0, 1, 2, 1]
const BEAT_MS = 130

/** Gulls that circle over the water. */
export class BirdLayer extends AnimatedLayer<object> {
  static layerName = 'BirdLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

  renderLayers() {
    const now = this.isStill ? 0 : this.state.now
    return new IconLayer<Bird>(this.getSubLayerProps({ id: 'gulls' }), {
      data: FLOCKS.flatMap((flock) => placeBirds(flock, now)),
      iconAtlas: PICTURES,
      iconMapping: PICTURE_MAPPING,
      getPosition: ({ position }) => position,
      // they glide most of the time
      getIcon: ({ phase, isGliding }) => `wings-${isGliding ? 1 : BEATS[Math.floor(now / BEAT_MS + phase) % BEATS.length]}`,
      getSize: 9,
      sizeUnits: 'meters',
      sizeMinPixels: 9,
      sizeMaxPixels: 26,
    })
  }
}
