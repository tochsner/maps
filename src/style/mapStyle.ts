import latinFontUrl from '@fontsource/fredoka/files/fredoka-latin-500-normal.woff2?url'
import latinExtendedFontUrl from '@fontsource/fredoka/files/fredoka-latin-ext-500-normal.woff2?url'
import type { ExpressionSpecification, LayerSpecification, Map as MapLibreMap, StyleSpecification } from 'maplibre-gl'
import { getLanguage, type Language } from '../i18n'
import { NIGHT_LIGHT } from '../watercolor/Sunlight'
import { BUILDING_LAYERS } from './buildings'
import positron from './positron.json'
import { IS_WALKABLE } from './walkableRoads'

const FONT = 'Inter'
const WATER_COLOR = 'rgb(134, 196, 222)'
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

// barely visible, just enough to feel where the hills are
const HILLS_LAYER: LayerSpecification = {
  id: 'hills',
  type: 'hillshade',
  source: 'elevation',
  paint: {
    'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 10, 0.22, 14, 0.3, 17, 0.2],
    'hillshade-shadow-color': '#4d5a78',
    'hillshade-highlight-color': '#ffffff',
    'hillshade-accent-color': '#6b7a80',
    'hillshade-illumination-anchor': 'map',
  },
}

// the ground and the streets get darker up close, where white houses stand on them
const GROUND_COLOR: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 13, 'rgb(240, 240, 238)', 15, 'rgb(221, 222, 222)']
const STREET_COLOR: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 13, '#ffffff', 15, 'rgb(208, 209, 211)']

const PATH_COLOR = 'rgb(255, 240, 208)'
const TRAM_TRACK_COLOR = 'rgb(190, 176, 200)'

const ROAD_SOURCE_LAYERS = ['transportation', 'transportation_name']

/**
 * OpenFreeMap's Positron style, with a playful font, green nature, blue water, and made for walking: paths and tram tracks stand out,
 * roads that are closed to pedestrians are left out.
 */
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

  // on top of forests and meadows, but beneath rivers and streets
  style.sources.elevation = {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    // hills are large, and finer details would need many more tiles
    maxzoom: 12,
    attribution: '<a href="https://mapterhorn.com/attribution">© Mapterhorn</a>',
  }
  style.layers.splice(style.layers.findIndex(({ id }) => id === 'waterway'), 0, HILLS_LAYER)

  style.light = NIGHT_LIGHT

  // on top of the streets, but beneath all labels
  const labelIndex = style.layers.findIndex(({ type }) => type === 'symbol')
  style.layers.splice(labelIndex, 0, ...BUILDING_LAYERS)

  // names of fountains would be as large as those of lakes
  for (const layer of style.layers) {
    if (layer.id === 'water_name_point_label' && layer.type === 'symbol') {
      layer.filter = ['!', ['in', 'brunnen', ['downcase', ['coalesce', ['get', 'name'], '']]]]
    }
  }

  // road numbers only help drivers
  style.layers = style.layers.filter(({ id }) => !id.includes('shield'))

  for (const layer of style.layers) {
    if (layer.id === 'background' && layer.type === 'background') layer.paint = { 'background-color': GROUND_COLOR }
    if (layer.id === 'landuse_residential' && layer.type === 'fill') layer.paint = { ...layer.paint, 'fill-color': GROUND_COLOR }
    if (layer.id === 'water' && layer.type === 'fill') layer.paint = { 'fill-color': WATER_COLOR }
    if (layer.id === 'waterway' && layer.type === 'line') layer.paint = { 'line-color': WATER_COLOR }
    if (layer.id === 'park' && layer.type === 'fill') layer.paint = { 'fill-color': PARK_COLOR }
    if (layer.id === 'landcover_wood' && layer.type === 'fill') {
      layer.paint = { 'fill-color': WOOD_COLOR }
      delete layer.minzoom
    }
    if (layer.id === 'highway_path' && layer.type === 'line') {
      const width: ExpressionSpecification = ['interpolate', ['exponential', 1.3], ['zoom'], 13, 1, 16, 3.5, 20, 12]
      layer.paint = { 'line-color': PATH_COLOR, 'line-width': width }
    }
    // cars are not the main thing here, so main roads look like any other street
    if (layer.id.startsWith('highway_major') && layer.type === 'line') {
      const extra = layer.id.endsWith('casing') ? 1.5 : 0
      const width: ExpressionSpecification = ['interpolate', ['exponential', 1.5], ['zoom'], 10, 1 + extra, 13, 2 + extra, 20, 20 + extra]
      layer.paint = { ...layer.paint, 'line-width': width, ...(layer.id.endsWith('inner') && { 'line-color': STREET_COLOR }) }
    }
    if (layer.id === 'railway_transit' && layer.type === 'line') {
      layer.minzoom = 13
      const width: ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 13, 0.8, 17, 3]
      layer.paint = { 'line-color': TRAM_TRACK_COLOR, 'line-width': width }
    }
    if (layer.type === 'symbol' && layer.layout?.['text-field']) {
      layer.layout['text-font'] = [FONT]
      layer.layout['text-field'] = translateLabel(layer.layout['text-field'], getLanguage())
    }
    if ('source-layer' in layer && ROAD_SOURCE_LAYERS.includes(layer['source-layer']!)) {
      layer.filter = (layer.filter ? ['all', layer.filter, IS_WALKABLE] : IS_WALKABLE) as ExpressionSpecification
    }
  }
  return style
}

/** Labels are English in the original style. */
function translateLabel<T>(label: T, language: Language): T {
  return language === 'en' ? label : JSON.parse(JSON.stringify(label).replaceAll('["get","name_en"]', '["get","name:de"]'))
}

/** Changes the language of all names on the map. */
export function setLabelLanguage(map: MapLibreMap, language: Language) {
  for (const { id, type, layout } of (positron as unknown as StyleSpecification).layers) {
    if (type !== 'symbol' || !layout || !('text-field' in layout) || !map.getLayer(id)) continue
    map.setLayoutProperty(id, 'text-field', translateLabel(layout['text-field'], language))
  }
}
