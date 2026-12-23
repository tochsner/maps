import { LineLayer, PathLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import { ZOOMS } from '../zooms'
import { AnimatedLayer } from './AnimatedLayer'
import type { Position } from './geometry'
import { getLuck } from './luck'
import { placeVehicle, type PlacedVehicle, type Vehicle } from './vehicles'

const MIN_BODY_ZOOM = 13.5
const MIN_BODY_PIXELS = 10

type Props = { vehicles: Vehicle[] }

/** Trams, buses, trains and boats, as dots from afar and in their real size from nearby. */
export class VehicleLayer extends AnimatedLayer<Props> {
  static layerName = 'VehicleLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

  renderLayers() {
    const { zoom, metersPerPixel } = this.context.viewport
    const { now } = this.state
    const vehicles = this.props.vehicles
      .map((vehicle) => placeVehicle(vehicle, now, MIN_BODY_PIXELS * metersPerPixel))
      .filter((vehicle) => vehicle !== null)

    if (zoom < MIN_BODY_ZOOM) {
      return new ScatterplotLayer<PlacedVehicle>(this.getSubLayerProps({ id: 'dots' }), {
        data: vehicles,
        getPosition: ({ center }) => center,
        getFillColor: ({ vehicle }) => vehicle.color,
        getLineColor: [255, 255, 255],
        getRadius: 2.6,
        radiusUnits: 'pixels',
        stroked: true,
        lineWidthUnits: 'pixels',
        getLineWidth: 1,
      })
    }

    const body = {
      data: vehicles,
      getPath: ({ body }: PlacedVehicle) => body,
      widthUnits: 'meters' as const,
      capRounded: true,
      jointRounded: true,
    }
    return [
      new PathLayer<PlacedVehicle>(this.getSubLayerProps({ id: 'glows' }), {
        ...body,
        getColor: ({ vehicle }) => [...lighten(vehicle.color), 60],
        getWidth: 15,
        widthMinPixels: 11,
      }),
      new PathLayer<PlacedVehicle>(this.getSubLayerProps({ id: 'outlines' }), {
        ...body,
        getColor: [255, 250, 240, 235],
        getWidth: 5.6,
        widthMinPixels: 5.4,
      }),
      new PathLayer<PlacedVehicle>(this.getSubLayerProps({ id: 'bodies' }), {
        ...body,
        getColor: ({ vehicle }) => vehicle.color,
        getWidth: 4.5,
        widthMinPixels: 3.6,
      }),
      new ScatterplotLayer<PlacedVehicle>(this.getSubLayerProps({ id: 'headlights' }), {
        data: vehicles,
        getPosition: ({ body }) => body[body.length - 1],
        getFillColor: [255, 244, 200],
        getRadius: 1.3,
        radiusMinPixels: 1.4,
      }),
      ...(zoom >= ZOOMS.people ? this.renderEyes(vehicles, now) : []),
      zoom >= ZOOMS.icons &&
        new TextLayer<PlacedVehicle>(this.getSubLayerProps({ id: 'lines' }), {
          data: vehicles,
          getPosition: ({ center }) => center,
          getText: ({ vehicle }) => vehicle.trip.line,
          getColor: ({ vehicle }) => vehicle.textColor,
          getBackgroundColor: ({ vehicle }) => vehicle.color,
          getBorderColor: [255, 255, 255],
          getBorderWidth: 1.5,
          background: true,
          backgroundPadding: [5, 2],
          backgroundBorderRadius: 8,
          getSize: 13,
          fontFamily: 'Inter',
          fontWeight: 500,
          characterSet: 'auto',
        }),
    ]
  }

  /** Gives some of the trams and buses a pair of eyes that look ahead and wink from time to time. */
  private renderEyes(vehicles: PlacedVehicle[], now: number) {
    const eyes = vehicles.flatMap(({ vehicle, body }) => {
      const luck = getEyeLuck(vehicle)
      if (luck >= SHARE_WITH_EYES) return []
      const [left, right] = getEyes(body)
      return left ? [{ ...left, isClosed: !this.isStill && isWinking(luck, now) }, right] : []
    })
    const shared = { data: eyes.filter(({ isClosed }) => !isClosed), radiusUnits: 'meters' as const, pickable: false }
    const lids = {
      data: eyes.filter(({ isClosed }) => isClosed),
      getSourcePosition: ({ lid }: Eye) => lid[0],
      getTargetPosition: ({ lid }: Eye) => lid[1],
      pickable: false,
    }
    return [
      new ScatterplotLayer<Eye>(this.getSubLayerProps({ id: 'eyes' }), {
        ...shared,
        getPosition: ({ position }) => position,
        getFillColor: [255, 255, 255],
        getLineColor: [61, 49, 64],
        stroked: true,
        lineWidthUnits: 'pixels',
        getLineWidth: 1.2,
        getRadius: 1.7,
        radiusMinPixels: 3,
      }),
      new ScatterplotLayer<Eye>(this.getSubLayerProps({ id: 'pupils' }), {
        ...shared,
        getPosition: ({ pupil }) => pupil,
        getFillColor: [40, 32, 48],
        getRadius: 0.8,
        radiusMinPixels: 1.4,
      }),
      new LineLayer<Eye>(this.getSubLayerProps({ id: 'lid-rims' }), { ...lids, getColor: [61, 49, 64], getWidth: 5 }),
      new LineLayer<Eye>(this.getSubLayerProps({ id: 'lids' }), { ...lids, getColor: [255, 255, 255], getWidth: 2 }),
    ]
  }
}

const SHARE_WITH_EYES = 0.3

/** Returns a number from 0 to 1 that stays the same for a trip, so that eyes do not come and go. Only trams and buses can be lucky. */
function getEyeLuck({ trip }: Vehicle) {
  if (trip.type !== 'tram' && trip.type !== 'bus') return 1
  const seed = [...String(trip.id)].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 100_003, 7)
  return getLuck(seed)
}

const WINK_MS = 350
const WINK_EVERY_MS = 9000

/** Spreads the winks of different vehicles over time. */
function isWinking(luck: number, now: number) {
  return (now + (luck / SHARE_WITH_EYES) * WINK_EVERY_MS) % WINK_EVERY_MS < WINK_MS
}

type Eye = {
  position: Position
  pupil: Position
  /** The line that a closed eye leaves. */
  lid: [Position, Position]
  isClosed: boolean
}

const DEGREES_PER_METER = 1 / 111_320
const EYE_DISTANCE = 1.7
const EYE_SETBACK = 2.5
const GAZE = 0.6
const LID_WIDTH = 2.6

function getEyes(body: Position[]): Eye[] {
  const front = body[body.length - 1]
  const behind = body[body.length - 2]
  const stretch = Math.cos((front[1] * Math.PI) / 180)
  const [x, y] = [(front[0] - behind[0]) * stretch, front[1] - behind[1]]
  const length = Math.hypot(x, y)
  if (length === 0) return []

  const place = (ahead: number, aside: number): Position => [
    front[0] + (((x * ahead - y * aside) / length) * DEGREES_PER_METER) / stretch,
    front[1] + ((y * ahead + x * aside) / length) * DEGREES_PER_METER,
  ]
  return [-EYE_DISTANCE, EYE_DISTANCE].map((aside) => ({
    position: place(-EYE_SETBACK, aside),
    pupil: place(-EYE_SETBACK + GAZE, aside),
    lid: [place(-EYE_SETBACK, aside - LID_WIDTH / 2), place(-EYE_SETBACK, aside + LID_WIDTH / 2)],
    isClosed: false,
  }))
}

/** Black and dark blue lines would not glow at all. */
function lighten(color: [number, number, number]) {
  return color.map((channel) => 110 + channel * 0.57) as [number, number, number]
}
