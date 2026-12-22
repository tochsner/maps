import { IconLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import { ICON_SIZE } from '../events/placeCards'
import { getLanguage, t } from '../i18n'
import { TINTS } from '../tints'
import { ZOOMS } from '../zooms'
import { LANDMARKS, type Landmark } from './landmarks'
import { Pen } from './Pen'
import { StoryIconLayer } from './StoryIconLayer'
import { STORIES, type Story } from './stories'

const DRAWING_SIZE = 400

// where the ground is in the drawings
const GROUND = 372

// the drawings make room for what is happening in the streets
const FADE_ZOOMS = 0.8

// those in the south stand in front of those in the north
const SORTED_LANDMARKS = LANDMARKS.toSorted((a, b) => b.position[1] - a.position[1])

const urls = new Map<string, string>()

function getDrawing({ id, draw }: Landmark, isNight: boolean) {
  const key = `${id}-${isNight ? 'night' : 'day'}`
  const url = urls.get(key) ?? draw(new Pen(isNight)).toUrl()
  urls.set(key, url)
  return { id: key, url, width: DRAWING_SIZE, height: DRAWING_SIZE, anchorY: GROUND }
}

/** Landmarks as in the maps of children's books. */
export function createLandmarkLayer(zoom: number, isNight: boolean) {
  const opacity = Math.min(Math.max((ZOOMS.streets - zoom) / FADE_ZOOMS, 0), 1)
  return new IconLayer<Landmark>({
    id: 'landmarks',
    data: SORTED_LANDMARKS,
    visible: zoom >= ZOOMS.landmarks && opacity > 0,
    opacity,
    pickable: true,
    getPosition: ({ position }) => position,
    getIcon: (landmark) => getDrawing(landmark, isNight),
    getSize: ({ meters }) => meters,
    sizeUnits: 'meters',
    sizeMinPixels: 38,
    sizeMaxPixels: 190,
    updateTriggers: { getIcon: isNight },
  })
}

const COLORS: Record<Story['kind'], string> = { legend: '#7d5bbe', history: TINTS.history }
const SYMBOLS: Record<Story['kind'], string> = {
  // open book with a star
  legend: '<path d="M32 24q-9-7-19-5v26q10-2 19 5 9-7 19-5V19q-10-2-19 5z"/><path d="M32 25v23" stroke="#7d5bbe" stroke-width="3"/><path d="M42 8l2 5 5 .5-4 3.500 1.500 5-4.500-3-4.500 3 1.500-5-4-3.500 5-.5z"/>',
  // hourglass
  history: '<path d="M18 13h28v5h-3q0 9-8 14 8 5 8 14h3v5H18v-5h3q0-9 8-14-8-5-8-14h-3z"/>',
}

// legends stand out with a golden ring
const RINGS: Record<Story['kind'], string> = { legend: '#ffd166', history: '#fff8ea' }

// the same as those of the venues
const ICON_SCALE = 0.8

const LEGENDS = STORIES.filter(({ kind }) => kind === 'legend')

function getStoryIcon({ kind }: Story) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29.500" fill="${COLORS[kind]}" stroke="${RINGS[kind]}" stroke-width="5"/><g fill="#fff8ea">${SYMBOLS[kind]}</g></svg>`
  return { id: `story-${kind}`, url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, width: 128, height: 128 }
}

/** Marks where stories took place. Legends show up first, together with their titles. */
export function createStoryLayers(zoom: number) {
  const getPosition = ({ position }: Story) => position
  return [
    new ScatterplotLayer<Story>({
      id: 'legend-glow',
      data: LEGENDS,
      visible: zoom >= ZOOMS.legends,
      getPosition,
      getFillColor: [255, 209, 102, 70],
      getRadius: 25,
      radiusUnits: 'pixels',
    }),
    new StoryIconLayer({
      id: 'stories',
      stories: zoom >= ZOOMS.icons ? STORIES : LEGENDS,
      visible: zoom >= ZOOMS.legends,
      pickable: true,
      size: zoom >= ZOOMS.cards ? ICON_SIZE : ICON_SIZE * ICON_SCALE,
      getIcon: getStoryIcon,
    }),
    new TextLayer<Story>({
      id: 'legend-titles',
      data: LEGENDS,
      visible: zoom >= ZOOMS.icons,
      getPosition,
      getText: ({ title }) => t(...title),
      updateTriggers: { getText: getLanguage() },
      getColor: [255, 232, 176],
      getSize: 14,
      getPixelOffset: [0, 28],
      maxWidth: 10,
      wordBreak: 'break-word',
      getAlignmentBaseline: 'top',
      fontFamily: 'Inter',
      fontWeight: 500,
      characterSet: 'auto',
      fontSettings: { sdf: true, fontSize: 64, buffer: 10, radius: 16 },
      outlineWidth: 5,
      outlineColor: [66, 42, 110, 255],
    }),
  ]
}
