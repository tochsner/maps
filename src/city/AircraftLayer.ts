import { IconLayer } from '@deck.gl/layers'
import type { Aircraft } from './aircraft'
import { AnimatedLayer } from './AnimatedLayer'
import type { Position } from './geometry'

const METERS_PER_DEGREE = 111_320

// without news, a plane does not fly on forever
const MAX_AHEAD_SECONDS = 40

const PLANE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24"><path fill="#fff" stroke="#28304e" stroke-width="1" stroke-linejoin="round" d="M12 1.500c.9 0 1.500 1.200 1.500 2.800v4.500l8 5v2l-8-2.500v5l2.500 2v1.500l-4-1.200-4 1.200v-1.500l2.500-2v-5l-8 2.500v-2l8-5V4.300c0-1.600.6-2.800 1.500-2.800z"/></svg>'
const PLANE_ICON = {
  url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PLANE_SVG)}`,
  width: 96,
  height: 96,
}

type Props = { aircraft: Aircraft[] }

/** Planes and helicopters, which fly on between their signals. */
export class AircraftLayer extends AnimatedLayer<Props> {
  static layerName = 'AircraftLayer'

  renderLayers() {
    const { now } = this.state
    return new IconLayer<Aircraft>(this.getSubLayerProps({ id: 'planes' }), {
      data: this.props.aircraft,
      getIcon: () => PLANE_ICON,
      getPosition: (aircraft) => placeAircraft(aircraft, now),
      updateTriggers: { getPosition: now },
      getAngle: ({ track }) => -track,
      // lies flat, so that it keeps its direction when the map is turned
      billboard: false,
      sizeUnits: 'pixels',
      getSize: 34,
    })
  }
}

function placeAircraft({ longitude, latitude, time, speed, track }: Aircraft, now: number): Position {
  const meters = speed * Math.min((now - time) / 1000, MAX_AHEAD_SECONDS)
  const angle = (track * Math.PI) / 180
  return [
    longitude + (Math.sin(angle) * meters) / (METERS_PER_DEGREE * Math.cos((latitude * Math.PI) / 180)),
    latitude + (Math.cos(angle) * meters) / METERS_PER_DEGREE,
  ]
}
