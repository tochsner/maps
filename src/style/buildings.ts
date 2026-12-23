import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'

const BUILDINGS = { source: 'openmaptiles', 'source-layer': 'building' } as const
const IS_SHOWN: ExpressionSpecification = ['!=', ['get', 'hide_3d'], true]
const SHADE_COLOR = '#363c58'

// the houses rise out of the ground between these zoom levels
const FLAT_ZOOM = 14
const FULL_ZOOM = 15.2

// a shadow can only be moved for a whole layer, so buildings of a similar height share one, in meters
const SHADOWS = [
  { id: 'building_shadow_low', from: 0, to: 9, height: 7 },
  { id: 'building_shadow_medium', from: 9, to: 16, height: 12.5 },
  { id: 'building_shadow_high', from: 16, to: 28, height: 20 },
  { id: 'building_shadow_tower', from: 28, to: 1000, height: 40 },
]

const HEIGHT: ExpressionSpecification = ['coalesce', ['get', 'render_height'], 5]

// neighbors differ a bit, as if each house had its own plaster
const PLASTER: ExpressionSpecification = ['%', ['to-number', ['id'], 0], 3]

/** Houses with soft shadows on the ground, in the order in which they are drawn. */
export const BUILDING_LAYERS: LayerSpecification[] = [
  ...SHADOWS.map(({ id, from, to }): LayerSpecification => ({
    id,
    type: 'fill',
    ...BUILDINGS,
    minzoom: FLAT_ZOOM,
    filter: ['all', IS_SHOWN, ['>=', HEIGHT, from], ['<', HEIGHT, to]],
    paint: { 'fill-color': SHADE_COLOR, 'fill-opacity': 0, 'fill-translate-anchor': 'map' },
  })),
  {
    // less light reaches the ground next to a wall
    id: 'building_contact',
    type: 'line',
    ...BUILDINGS,
    minzoom: FLAT_ZOOM,
    filter: IS_SHOWN,
    paint: {
      'line-color': SHADE_COLOR,
      'line-width': ['interpolate', ['exponential', 1.7], ['zoom'], 15, 3, 20, 34],
      'line-blur': ['interpolate', ['exponential', 1.7], ['zoom'], 15, 2.5, 20, 30],
      'line-opacity': ['interpolate', ['linear'], ['zoom'], FLAT_ZOOM, 0, FULL_ZOOM, 0.2],
    },
  },
  {
    id: 'buildings_3d',
    type: 'fill-extrusion',
    ...BUILDINGS,
    minzoom: FLAT_ZOOM,
    filter: IS_SHOWN,
    paint: {
      'fill-extrusion-color': [
        'interpolate', ['linear'], HEIGHT,
        0, ['match', PLASTER, 0, '#fefefd', 1, '#fbfbfa', '#f8f8f8'],
        25, ['match', PLASTER, 0, '#fcfcfb', 1, '#f8f8f8', '#f4f4f5'],
        80, '#eeeff1',
      ],
      'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], FLAT_ZOOM, 0, FULL_ZOOM, ['get', 'render_height']],
      'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], FLAT_ZOOM, 0, FULL_ZOOM, ['get', 'render_min_height']],
      'fill-extrusion-opacity': 0.96,
      'fill-extrusion-vertical-gradient': true,
    },
  },
]

// in real life, shadows before sunset cover the whole city
const LONGEST_SHADOW = 1.5
const SHADOW_OPACITY = 0.17

// meters that a pixel covers at zoom 0 in Switzerland, with tiles of 512 pixels
const METERS_PER_PIXEL = 78_271.5 * Math.cos((47.2 * Math.PI) / 180)

/** Returns the paint of each shadow for a sun at an altitude and azimuth in degrees. */
export function getShadows(altitude: number, azimuth: number) {
  const stretch = altitude > 0 ? Math.min(1 / Math.tan((altitude * Math.PI) / 180), LONGEST_SHADOW) : 0
  const angle = (azimuth * Math.PI) / 180
  // soft while the sun is low, and gone at night
  const strength = SHADOW_OPACITY * Math.min(Math.max(altitude / 8, 0), 1)

  return SHADOWS.map(({ id, height }) => {
    const getOffset = (zoom: number): [number, number] => {
      const pixels = (height * stretch * 2 ** zoom) / METERS_PER_PIXEL
      return [-Math.sin(angle) * pixels, Math.cos(angle) * pixels]
    }
    const translate: ExpressionSpecification = [
      'interpolate', ['exponential', 2], ['zoom'],
      FLAT_ZOOM, ['literal', getOffset(FLAT_ZOOM)],
      22, ['literal', getOffset(22)],
    ]
    const opacity: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], FLAT_ZOOM, 0, FULL_ZOOM, strength]
    return { id, translate, opacity }
  })
}
