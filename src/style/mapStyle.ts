import latinFontUrl from '@fontsource/fredoka/files/fredoka-latin-500-normal.woff2?url'
import latinExtendedFontUrl from '@fontsource/fredoka/files/fredoka-latin-ext-500-normal.woff2?url'
import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl'
import positron from './positron.json'
import { IS_WALKABLE } from './walkableRoads'

const FONT = 'Fredoka'
const WATER_COLOR = 'rgb(154, 194, 222)'
const WOOD_COLOR = 'rgb(186, 216, 172)'
const GRASS_COLOR = 'rgb(212, 232, 194)'
const PARK_COLOR = 'rgb(222, 235, 211)'

const GRASS_LAYER: LayerSpecification = {
  id: 'landcover_grass',
  type: 'fill',
  source: 'openmaptiles',
  'source-layer': 'landcover',
  filter: ['==', ['get', 'class'], 'grass'],
  paint: { 'fill-color': GRASS_COLOR },
}

const ROAD_SOURCE_LAYERS = ['transportation', 'transportation_name']

/** OpenFreeMap's Positron style, with a playful font, green nature, blue water and only the roads that are walkable. */
export const MAP_STYLE = createMapStyle()

function createMapStyle(): StyleSpecification {
  const style = structuredClone(positron) as unknown as StyleSpecification

  // without a glyph server, characters that the font lacks are drawn with a system font
  delete style.glyphs
  style['font-faces'] = {
    [FONT]: [
      { url: new URL(latinFontUrl, location.href).href, 'unicode-range': ['U+0-FF', 'U+2000-206F'] },
      { url: new URL(latinExtendedFontUrl, location.href).href, 'unicode-range': ['U+100-2BA', 'U+1E00-1EFF'] },
    ],
  }

  const woodIndex = style.layers.findIndex(({ id }) => id === 'landcover_wood')
  style.layers.splice(woodIndex, 0, GRASS_LAYER)

  for (const layer of style.layers) {
    if (layer.id === 'water' && layer.type === 'fill') layer.paint = { 'fill-color': WATER_COLOR }
    if (layer.id === 'waterway' && layer.type === 'line') layer.paint = { 'line-color': WATER_COLOR }
    if (layer.id === 'park' && layer.type === 'fill') layer.paint = { 'fill-color': PARK_COLOR }
    if (layer.id === 'landcover_wood' && layer.type === 'fill') {
      layer.paint = { 'fill-color': WOOD_COLOR }
      delete layer.minzoom
    }
    if (layer.type === 'symbol' && layer.layout?.['text-field']) layer.layout['text-font'] = [FONT]
    if ('source-layer' in layer && ROAD_SOURCE_LAYERS.includes(layer['source-layer']!)) {
      layer.filter = (layer.filter ? ['all', layer.filter, IS_WALKABLE] : IS_WALKABLE) as ExpressionSpecification
    }
  }
  return style
}
