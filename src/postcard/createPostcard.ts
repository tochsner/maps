import type { Deck } from '@deck.gl/core'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { City, CityId } from '../cities'
import { getCityName, t } from '../i18n'
import { LANDMARKS } from '../storybook/landmarks'
import { Pen } from '../storybook/Pen'
import { addPaper, paintPicture } from './paint'

const WIDTH = 1500
const HEIGHT = 1000
const MARGIN = 44
const CAPTION_HEIGHT = 112
const PAPER = '#fffaf0'
const INK = '#4b3a3a'
const FONT = 'Fredoka, system-ui, sans-serif'

const STAMPS: Record<CityId, string> = { zurich: 'grossmuenster', basel: 'basel-muenster', bern: 'bears' }

type View = {
  map: MapLibreMap
  deck: Deck
  city: City
  /** Such as the time and the weather. */
  note: string
  date: string
}

/** Paints what is on the screen as a postcard. */
export async function createPostcard({ map, deck, city, note, date }: View): Promise<Blob> {
  const picture = createCanvas(WIDTH - 2 * MARGIN, HEIGHT - MARGIN - CAPTION_HEIGHT)
  const drawings = createCanvas(picture.canvas.width, picture.canvas.height)
  await drawView(picture, drawings, map, deck)

  // names and drawings stay sharp on top of the paint
  paintPicture(picture)
  addPaper(picture)
  picture.drawImage(drawings.canvas, 0, 0)
  softenEdges(picture)

  const card = createCanvas(WIDTH, HEIGHT)
  card.fillStyle = PAPER
  card.fillRect(0, 0, WIDTH, HEIGHT)
  card.drawImage(picture.canvas, MARGIN, MARGIN)
  await drawStamp(card, city, date)
  drawCaption(card, city, note)
  return new Promise((resolve, reject) => {
    card.canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The postcard is empty.'))), 'image/png')
  })
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', { willReadFrequently: true })!
}

/** Draws the center of the screen, without the panels: the ground, and what is on top of it. */
async function drawView(ground: CanvasRenderingContext2D, drawings: CanvasRenderingContext2D, map: MapLibreMap, deck: Deck) {
  const base = map.getCanvas()
  const { width: screenWidth, height: screenHeight } = base.getBoundingClientRect()
  const { width, height } = ground.canvas
  const scale = Math.max(width / screenWidth, height / screenHeight)
  for (const context of [ground, drawings]) {
    context.setTransform(scale, 0, 0, scale, (width - screenWidth * scale) / 2, (height - screenHeight * scale) / 2)
  }

  // the names of the streets would turn into smudges
  const labels = map.getStyle().layers.filter(({ id, type }) => type === 'symbol' && map.getLayoutProperty(id, 'visibility') !== 'none')
  for (const { id } of labels) map.setLayoutProperty(id, 'visibility', 'none')

  // both canvases only keep their picture until the end of the frame in which it was drawn
  await new Promise<void>((resolve) => {
    map.once('render', () => {
      ground.drawImage(base, 0, 0, screenWidth, screenHeight)
      deck.redraw('postcard')
      drawings.drawImage(deck.getCanvas()!, 0, 0, screenWidth, screenHeight)
      resolve()
    })
    map.triggerRepaint()
  })
  for (const { id } of labels) map.setLayoutProperty(id, 'visibility', 'visible')
  await drawVenues(drawings)
  drawings.resetTransform()
  ground.resetTransform()
}

/** Draws the icons of cinemas, concerts and theaters, which are not part of a canvas. */
async function drawVenues(target: CanvasRenderingContext2D) {
  for (const icon of document.querySelectorAll<HTMLElement>('.venue-icon')) {
    const { left, top, width, height } = icon.getBoundingClientRect()
    const symbol = icon.querySelector('svg')
    if (!symbol || left > innerWidth || top > innerHeight || left + width < 0 || top + height < 0) continue

    target.beginPath()
    target.arc(left + width / 2, top + height / 2, width / 2 - 1, 0, 2 * Math.PI)
    target.fillStyle = getComputedStyle(icon).backgroundColor
    target.fill()
    target.lineWidth = 2.5
    target.strokeStyle = PAPER
    target.stroke()

    const copy = symbol.cloneNode(true) as SVGElement
    copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    copy.setAttribute('color', '#ffffff')
    const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(copy.outerHTML)}`)
    target.drawImage(image, left + width * 0.18, top + height * 0.18, width * 0.64, height * 0.64)
  }
}

/** Lets the paint end unevenly, as if it was brushed onto the paper. */
function softenEdges(picture: CanvasRenderingContext2D) {
  const { width, height } = picture.canvas
  picture.save()
  picture.globalCompositeOperation = 'destination-in'
  picture.filter = 'blur(2px)'
  picture.beginPath()
  const inset = (position: number, seed: number) => {
    return 9 + 4 * Math.sin(position / 37 + seed) + 3 * Math.sin(position / 13 + seed * 2) + 2 * Math.sin(position / 5 + seed * 3)
  }
  for (let x = 12; x < width - 12; x += 4) picture.lineTo(x, inset(x, 1))
  for (let y = 12; y < height - 12; y += 4) picture.lineTo(width - inset(y, 2), y)
  for (let x = width - 12; x > 12; x -= 4) picture.lineTo(x, height - inset(x, 3))
  for (let y = height - 12; y > 12; y -= 4) picture.lineTo(inset(y, 4), y)
  picture.fill()
  picture.restore()
}

const STAMP_WIDTH = 150
const STAMP_HEIGHT = 176
const TOOTH = 12.5

async function drawStamp(card: CanvasRenderingContext2D, { id, ...city }: City, date: string) {
  const landmark = LANDMARKS.find((other) => other.id === STAMPS[id])!
  const drawing = await loadImage(landmark.draw(new Pen(false)).toUrl())

  card.save()
  card.translate(WIDTH - MARGIN - STAMP_WIDTH - 34, MARGIN + 34)
  card.rotate(0.045)

  // the stamp with its perforated edge
  card.shadowColor = 'rgba(40, 30, 50, 0.4)'
  card.shadowBlur = 10
  card.fillStyle = '#fffdf6'
  card.fillRect(0, 0, STAMP_WIDTH, STAMP_HEIGHT)
  for (let x = 0; x <= STAMP_WIDTH; x += TOOTH) [0, STAMP_HEIGHT].forEach((y) => fillCircle(card, x, y, 4))
  for (let y = 0; y <= STAMP_HEIGHT; y += TOOTH) [0, STAMP_WIDTH].forEach((x) => fillCircle(card, x, y, 4))
  card.shadowColor = 'transparent'
  card.fillStyle = '#cfe3ea'
  card.fillRect(12, 12, STAMP_WIDTH - 24, STAMP_HEIGHT - 24)
  card.drawImage(drawing, 12, 16, STAMP_WIDTH - 24, STAMP_WIDTH - 24)
  card.fillStyle = INK
  card.font = `500 17px ${FONT}`
  card.textAlign = 'center'
  card.fillText(getCityName(city).toUpperCase(), STAMP_WIDTH / 2, STAMP_HEIGHT - 19)

  // the postmark
  card.translate(-16, STAMP_HEIGHT - 62)
  card.rotate(-0.28)
  card.fillStyle = 'rgba(255, 253, 246, 0.6)'
  fillCircle(card, 0, 0, 52)
  card.globalAlpha = 0.75
  card.strokeStyle = '#3d3a55'
  card.fillStyle = '#3d3a55'
  card.lineWidth = 3
  for (const radius of [52, 44]) {
    card.beginPath()
    card.arc(0, 0, radius, 0, 2 * Math.PI)
    card.stroke()
  }
  card.font = `500 15px ${FONT}`
  card.fillText(date, 0, 5)
  card.restore()
}

function fillCircle(card: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  card.beginPath()
  card.arc(x, y, radius, 0, 2 * Math.PI)
  card.fill()
}

function drawCaption(card: CanvasRenderingContext2D, city: City, note: string) {
  const baseline = HEIGHT - 50
  card.fillStyle = INK
  card.textAlign = 'left'
  card.font = `500 46px ${FONT}`
  card.fillText(t(`Greetings from ${getCityName(city)}`, `Grüsse aus ${getCityName(city)}`), MARGIN + 8, baseline)
  card.textAlign = 'right'
  card.font = `500 24px ${FONT}`
  card.fillText(note, WIDTH - MARGIN - 8, baseline - 10)

  // the licenses of the map ask for this
  card.globalAlpha = 0.65
  card.font = `500 14px ${FONT}`
  card.fillText('© OpenMapTiles, data © OpenStreetMap contributors', WIDTH - MARGIN - 8, baseline + 18)
  card.globalAlpha = 1
}

async function loadImage(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
