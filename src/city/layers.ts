import { getLanguage, t } from '../i18n'
import { IconLayer, PathLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import { ZOOMS } from '../zooms'
import type { Position } from './geometry'
import { getPlaceIcon } from './placeIcons'
import { isSight, type Place } from './places'
import { toMinutes } from './reach'
import type { ReachedStreet, Stop } from './transit'

const MAX_WALK_MINUTES = 12.5

/** Streets within walking distance, which glow less the longer it takes to get there. */
export function createReachLayer(reach: ReachedStreet[], zoom: number) {
  return new PathLayer<ReachedStreet>({
    id: 'reach',
    data: reach,
    // streets are wide enough to see from nearby, where the glow would cover them
    opacity: Math.min(Math.max(1 - (zoom - 14) * 0.35, 0.2), 1),
    getPath: ({ path }) => path,
    getColor: ({ meters }) => {
      const closeness = Math.max(0, 1 - toMinutes(meters[0]) / MAX_WALK_MINUTES)
      return [255, 228, 178, 20 + 120 * closeness]
    },
    getWidth: 3,
    widthMinPixels: 1.5,
    widthMaxPixels: 5,
  })
}

export function createHereLayer(here: Position) {
  return new ScatterplotLayer<Position>({
    id: 'here',
    data: [here],
    getPosition: (position) => position,
    getFillColor: [255, 122, 40],
    getLineColor: [255, 255, 255],
    getRadius: 8,
    radiusUnits: 'pixels',
    stroked: true,
    lineWidthUnits: 'pixels',
    getLineWidth: 3,
  })
}

export function createStopLayer(stops: Stop[], isVisible: boolean) {
  return new ScatterplotLayer<Stop>({
    id: 'stops',
    data: stops,
    visible: isVisible,
    pickable: true,
    getPosition: ({ longitude, latitude }) => [longitude, latitude],
    getFillColor: [255, 255, 255],
    getLineColor: [40, 48, 78],
    getRadius: 5.5,
    radiusUnits: 'pixels',
    stroked: true,
    lineWidthUnits: 'pixels',
    getLineWidth: 2.5,
  })
}

export function createPlaceLayers(places: Place[], zoom: number) {
  const getPosition = ({ longitude, latitude }: Place): Position => [longitude, latitude]
  return [
    new IconLayer<Place>({
      id: 'places',
      data: places,
      visible: zoom >= ZOOMS.places,
      pickable: true,
      getPosition,
      getIcon: ({ kind, isOpen }) => getPlaceIcon(kind, isOpen),
      getColor: ({ isOpen }) => [0, 0, 0, isOpen ? 255 : 130],
      getSize: (place) => (place.isOpen ? 11 : 7) * (isSight(place) ? 1.5 : 1),
      sizeUnits: 'meters',
      sizeMinPixels: 9,
      sizeMaxPixels: 30,
    }),
    new TextLayer<Place>({
      id: 'place-names',
      data: places,
      visible: zoom >= ZOOMS.placeNames,
      getPosition,
      // closed places stay in the background
      getText: ({ name, germanName = name, isOpen }) => (isOpen ? t(name, germanName) : ''),
      updateTriggers: { getText: getLanguage() },
      getColor: [255, 255, 255],
      getSize: 13,
      getPixelOffset: [0, 20],
      fontFamily: 'Inter',
      fontWeight: 500,
      characterSet: 'auto',
      fontSettings: { sdf: true, fontSize: 64, buffer: 10, radius: 16 },
      outlineWidth: 5,
      outlineColor: [35, 40, 65, 255],
    }),
  ]
}
