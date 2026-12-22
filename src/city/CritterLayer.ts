import { IconLayer } from '@deck.gl/layers'
import { Pen } from '../storybook/Pen'
import { AnimatedLayer } from './AnimatedLayer'
import { CRITTER_DRAWINGS, CRITTERS, placeCritter, type Critter } from './critters'

type Props = { isNight: boolean; isWarm: boolean }

const COOL_CRITTERS = CRITTERS.filter(({ isSummery }) => !isSummery)

const urls = new Map<string, string>()

function getDrawing(kind: Critter['kind'], isNight: boolean) {
  const id = `${kind}-${isNight}`
  const url = urls.get(id) ?? CRITTER_DRAWINGS[kind](new Pen(isNight)).toUrl()
  urls.set(id, url)
  return { id, url, width: 400, height: 400, anchorY: 372 }
}

/** Animals, boats and other small things to discover, some of which drift around. */
export class CritterLayer extends AnimatedLayer<Props> {
  static layerName = 'CritterLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

  renderLayers() {
    const { isNight, isWarm } = this.props
    const now = this.isStill ? 0 : this.state.now
    return new IconLayer<Critter>(this.getSubLayerProps({ id: 'drawings' }), {
      data: isWarm && !isNight ? CRITTERS : COOL_CRITTERS,
      getPosition: (critter) => placeCritter(critter, now),
      getIcon: ({ kind }) => getDrawing(kind, isNight),
      getSize: ({ meters }) => meters,
      sizeUnits: 'meters',
      sizeMinPixels: 22,
      sizeMaxPixels: 130,
      updateTriggers: { getPosition: now, getIcon: isNight },
    })
  }
}
