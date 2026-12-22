import { IconLayer } from '@deck.gl/layers'
import { AnimatedLayer } from '../city/AnimatedLayer'
import type { Story } from './stories'

type Props = {
  stories: Story[]
  size: number
  getIcon: (story: Story) => { id: string; url: string; width: number; height: number }
}

// like the icons of the venues
const PULSE_MS = 2400
const PULSE_GROWTH = 0.1

/** Icons of stories, which pulsate gently. */
export class StoryIconLayer extends AnimatedLayer<Props> {
  static layerName = 'StoryIconLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

  renderLayers() {
    const { stories, size, getIcon } = this.props
    const swelling = this.isStill ? 0 : (1 - Math.cos((this.state.now / PULSE_MS) * 2 * Math.PI)) / 2
    return new IconLayer<Story>(this.getSubLayerProps({ id: 'icons' }), {
      data: stories,
      getPosition: ({ position }) => position,
      getIcon,
      getSize: size,
      sizeScale: 1 + PULSE_GROWTH * swelling,
      sizeUnits: 'pixels',
      updateTriggers: { getSize: size },
    })
  }
}
