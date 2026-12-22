import { ScatterplotLayer } from '@deck.gl/layers'
import { AnimatedLayer } from './AnimatedLayer'
import { BELLS, findStrokes, type Bell } from './bells'

type Ring = Bell & { age: number }

const RING_MS = 3200
const RING_METERS = 130

/** Rings that spread from the churches while their bells strike. */
export class BellLayer extends AnimatedLayer<object> {
  static layerName = 'BellLayer'

  renderLayers() {
    const { now } = this.state
    const rings = BELLS.flatMap((bell): Ring[] =>
      findStrokes(bell, now - RING_MS, now).map(({ startsAt }) => ({ ...bell, age: (now - startsAt) / RING_MS })),
    )
    return new ScatterplotLayer<Ring>(this.getSubLayerProps({ id: 'rings' }), {
      data: rings,
      getPosition: ({ position }) => position,
      getRadius: ({ age }) => RING_METERS * age,
      filled: false,
      stroked: true,
      getLineColor: ({ age }) => [255, 220, 140, 200 * (1 - age)],
      lineWidthUnits: 'pixels',
      getLineWidth: 2.5,
    })
  }
}
