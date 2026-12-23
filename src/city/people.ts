import { createPaintFilter, getEdgeColor } from '../storybook/paint'
import type { Gait } from './walkers'

const CELL = 96
const FRAMES = 2
const INK = '#54424e'

type Look = { skin: string; hair: string; coat: string; legs: string; extra?: 'hat' | 'bun' | 'scarf' | 'dog' | 'balloon' | 'bag' | 'beard' | 'camera' }

const LOOKS: Look[] = [
  { skin: '#f2c9a5', hair: '#6b4226', coat: '#c8553d', legs: '#4a5878', extra: 'scarf' },
  { skin: '#8d5a3c', hair: '#2b2024', coat: '#e0a43b', legs: '#4b4458' },
  { skin: '#f6d7b8', hair: '#d9a441', coat: '#5b8fb0', legs: '#5a4636', extra: 'bun' },
  { skin: '#c98f64', hair: '#2f2622', coat: '#6f9b76', legs: '#39405f', extra: 'bag' },
  { skin: '#f4cdb0', hair: '#c8c4c4', coat: '#9a7bb0', legs: '#55505f', extra: 'dog' },
  { skin: '#6f4530', hair: '#231b1f', coat: '#d98a94', legs: '#3b4a6b', extra: 'bun' },
  { skin: '#f0c49b', hair: '#a5502c', coat: '#4f9389', legs: '#6a4a38', extra: 'beard' },
  { skin: '#e3ae85', hair: '#3a2a26', coat: '#d27f45', legs: '#44507a', extra: 'hat' },
  { skin: '#f8dcc4', hair: '#e2dedc', coat: '#5c6fa6', legs: '#4c4652', extra: 'hat' },
  { skin: '#b97c55', hair: '#2a2023', coat: '#c9b458', legs: '#5b3f57', extra: 'balloon' },
  { skin: '#f2c9a5', hair: '#8a5a34', coat: '#e98b6b', legs: '#c9b48a', extra: 'camera' },
]

const POSES = ['walk', 'jog', 'cycle'] as const
type Pose = (typeof POSES)[number]

// things that people carry, drawn over them
const GEAR = {
  'umbrella-0': drawUmbrella('#c8553d'),
  'umbrella-1': drawUmbrella('#5b8fb0'),
  'umbrella-2': drawUmbrella('#e0b04c'),
  'umbrella-3': drawUmbrella('#5a5874'),
  'scarf-0': drawScarf('#d6453d'),
  'scarf-1': drawScarf('#f3c553'),
  santa: '<path d="M37 17Q38 3 52 3q9 1 9 12l-4 1q-2-6-6-5l4 6z" fill="#d6353a"/><path d="M35 15h23v5H35z" fill="#fffdf6"/><circle cx="60" cy="17" r="3.500" fill="#fffdf6"/>',
  breath: '<g fill="#ffffff" fill-opacity="0.450" stroke="none"><circle cx="67" cy="29" r="3"/><circle cx="73" cy="27" r="4"/><circle cx="79" cy="24" r="3"/></g>',
  icecream: '<path d="M58 48l5 16 6-16z" fill="#e0a458"/><circle cx="63.500" cy="43" r="6.500" fill="#f9b8cb"/>',
  camera: '<path d="M58 14h16v13H58z" fill="#4a4a55"/><circle cx="75" cy="20.500" r="4" fill="#bfe3f2"/>',
  coffee: '<path d="M57 50h12v8q0 5-6 5t-6-5z" fill="#fffdf6"/><path d="M69 52q5 0 4 4t-5 3" fill="none" stroke="#fffdf6" stroke-width="2"/><path d="M57 50h12v2.500H57z" fill="#7a4a2c"/>',
  beer: '<path d="M57 46h11v17H57z" fill="#f0b03c"/><path d="M68 50h5v9h-5" fill="none" stroke="#f0b03c" stroke-width="2"/><path d="M56 42h13v6H56z" fill="#fffdf6"/>',
}

export type Gear = keyof typeof GEAR

// umbrellas are held above the head, where the cell of a person ends
const UMBRELLA_LIFT = 26

const COLUMNS = Math.max(LOOKS.length, Object.keys(GEAR).length)
const PERSON_ROWS = POSES.length * FRAMES * 2
const ROWS = PERSON_ROWS + 2

// the last one is for tourists
export const TOURIST_LOOK = LOOKS.length - 1
export const LOOK_COUNT = LOOKS.length - 1
export const DOG_LOOK = LOOKS.findIndex(({ extra }) => extra === 'dog')

/** All people in all poses on a single sheet. */
export const PEOPLE_ATLAS = createAtlas()

export const PEOPLE_MAPPING = Object.fromEntries([
  ...POSES.flatMap((pose, p) =>
    [0, 1].flatMap((frame) =>
      [false, true].flatMap((isLeft) =>
        LOOKS.map((_, look) => [
          getKey(look, pose, frame, isLeft),
          { x: look * CELL, y: getRow(p, frame, isLeft) * CELL, width: CELL, height: CELL, anchorY: 88 },
        ]),
      ),
    ),
  ),
  ...[false, true].flatMap((isLeft) =>
    Object.keys(GEAR).map((name, column) => [
      getGearPicture(name as Gear, isLeft),
      {
        x: column * CELL,
        y: (PERSON_ROWS + (isLeft ? 1 : 0)) * CELL,
        width: CELL,
        height: CELL,
        anchorY: 88 + (name.startsWith('umbrella') ? UMBRELLA_LIFT : 0),
      },
    ]),
  ),
])

export function getGearPicture(gear: Gear, isLeft: boolean) {
  return `${gear}-${isLeft}`
}

/** Returns the name of the picture of someone, who faces right unless told otherwise. */
export function getPicture(look: number, gait: Gait, frame: number, isLeft: boolean) {
  return getKey(look, gait === 'jog' || gait === 'cycle' ? gait : 'walk', frame, isLeft)
}

function getKey(look: number, pose: Pose, frame: number, isLeft: boolean) {
  return `${look}-${pose}-${frame}-${isLeft}`
}

function getRow(pose: number, frame: number, isLeft: boolean) {
  return pose * FRAMES * 2 + frame * 2 + (isLeft ? 1 : 0)
}

function createAtlas() {
  let content = ''
  POSES.forEach((pose, p) => {
    for (const frame of [0, 1]) {
      for (const isLeft of [false, true]) {
        LOOKS.forEach((look, column) => {
          const y = getRow(p, frame, isLeft) * CELL
          const transform = isLeft ? `translate(${(column + 1) * CELL} ${y}) scale(-1 1)` : `translate(${column * CELL} ${y})`
          content += `<g transform="${transform}">${drawPerson(look, pose, frame)}</g>`
        })
      }
    }
  })
  Object.values(GEAR).forEach((drawing, column) => {
    content += `<g transform="translate(${column * CELL} ${PERSON_ROWS * CELL})">${drawing}</g>`
    content += `<g transform="translate(${(column + 1) * CELL} ${(PERSON_ROWS + 1) * CELL}) scale(-1 1)">${drawing}</g>`
  })
  const [width, height] = [COLUMNS * CELL, ROWS * CELL]
  const filter = createPaintFilter('paint', { width, height, wobble: 3.5, margin: 2 })
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${filter}<g filter="url(#paint)" stroke="${INK}" stroke-opacity="0.600" stroke-width="1.200" stroke-linejoin="round" stroke-linecap="round">${content}</g></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function drawPerson(look: Look, pose: Pose, frame: number) {
  if (pose === 'cycle') return drawBicycle() + drawCyclistLegs(look, frame) + `<g transform="translate(-2 -14) rotate(12 48 60)">${drawTop(look, frame, true)}</g>`

  const stride = (pose === 'jog' ? 15 : 9) * (frame === 0 ? 1 : 0.15)
  const lift = pose === 'jog' && frame === 0 ? 9 : 0
  const legs = drawLimb(`M48 62L${48 + stride} ${86 - lift / 3}h5`, look.legs) + drawLimb(`M48 62L${48 - stride} ${86 - lift}h5`, look.legs)
  const lean = pose === 'jog' ? 10 : 0
  return legs + `<g transform="translate(0 ${frame * -1.5}) rotate(${lean} 48 62)">${drawTop(look, frame, pose === 'jog')}</g>`
}

/** A leg or an arm. */
function drawLimb(path: string, color: string) {
  return `<path d="${path}" fill="none" stroke="${getEdgeColor(color)}" stroke-opacity="1" stroke-width="7.500"/><path d="${path}" fill="none" stroke="${color}" stroke-opacity="1" stroke-width="5.500"/>`
}

function drawTop(look: Look, frame: number, isFast: boolean) {
  const { coat, extra } = look
  const swing = frame === 0 ? 8 : -3
  const arm = isFast ? 'M46 45l8 8 9-5' : `M46 45L${46 + swing} 60`
  const behind = isFast ? '' : drawExtraBehind(extra, coat)
  const camera = extra === 'camera' ? '<path d="M52 47h12v9H52z" fill="#4a4a55"/><circle cx="60" cy="51.500" r="2.500" fill="#bfe3f2"/>' : ''
  const scarf = extra === 'scarf' ? '<path d="M40 35h16v5H40zM41 39l-7 12 6 2 6-13z" fill="#f5e6c4"/>' : ''
  return `${behind}<path d="M36 70Q37 36 48 35q12 1 13 35-12 5-25 0z" fill="${coat}"/>
<path d="M51 37q9 5 10 33-5 2-9 2 4-20-1-35z" fill="${getEdgeColor(coat)}" fill-opacity="0.450" stroke="none"/>${drawLimb(arm, coat)}${camera}${scarf}
<g transform="translate(48 25) scale(0.860) translate(-48 -22)">${drawHead(look)}</g>`
}

function drawHead({ skin, hair, coat, extra }: Look) {
  const beard = extra === 'beard' ? `<path d="M46 29q8 12 13-1z" fill="${hair}"/>` : ''
  const hat = extra === 'hat' ? `<path d="M34 18q0-14 14-14t14 14z" fill="${coat}"/><circle cx="48" cy="4" r="3" fill="#fffaf0"/>` : ''
  const sunHat = extra === 'camera' ? '<path d="M31 15h36M38 15q1-12 10-12t10 12z" fill="#eed9a0" stroke="#c9a95e" stroke-width="3"/>' : ''
  const bun = extra === 'bun' ? `<circle cx="37" cy="10" r="6" fill="${hair}"/>` : ''
  return `${bun}<circle cx="48" cy="22" r="13" fill="${skin}"/><path d="M35 23q-2-15 13-15 12 0 12 9-10 3-16-1-2 6-5 9z" fill="${hair}"/>${beard}${hat}${sunHat}
<circle cx="55" cy="21.500" r="1.500" fill="${INK}" stroke="none"/><circle cx="52" cy="27" r="3" fill="#e2705f" fill-opacity="0.400" stroke="none"/>`
}

function drawExtraBehind(extra: Look['extra'], coat: string) {
  if (extra === 'camera') return '<path d="M25 38h13v24H25z" fill="#4c9b8f"/>'
  if (extra === 'bag') return `<path d="M27 44h12v18H27z" fill="#b5773f"/>`
  if (extra === 'balloon') return `<path d="M42 50Q28 40 24 26" fill="none"/><ellipse cx="22" cy="15" rx="10" ry="12" fill="#ef5b6c"/>`
  if (extra === 'dog') {
    return `<path d="M56 56L74 72" fill="none" stroke-width="1.800"/><path d="M66 86v-9q-3-6 4-6h8l4-6 7 3v6h-5v12M71 86v-6h8" fill="#c08a52"/><circle cx="84" cy="69" r="1" fill="${coat}"/>`
  }
  return ''
}

function drawBicycle() {
  const wheel = (x: number) => `<circle cx="${x}" cy="75" r="12.500" fill="none" stroke-opacity="0.850" stroke-width="2.500"/>`
  return `${wheel(26)}${wheel(73)}<path d="M26 75l12-19h26l9 19M38 56l12 19 14-19M64 56l-3-9h7M33 54h11" fill="none" stroke="#bf5548" stroke-opacity="1" stroke-width="3"/>`
}

function drawCyclistLegs({ legs }: Look, frame: number) {
  return drawLimb(frame === 0 ? 'M42 50L58 58 52 72h5' : 'M42 50L56 64 50 80h5', legs)
}

function drawUmbrella(color: string) {
  return `<path d="M56 34v44" fill="none" stroke-width="3"/><path d="M18 36Q22 6 56 5q34 1 38 31-6-6-13 0-6-6-12 0-7-6-13 0-6-6-13 0-6-6-12 0-7-6-13 0z" fill="${color}"/>`
}

function drawScarf(color: string) {
  return `<path d="M38 33h20v7H38zM40 39l-9 12 6 4 9-14z" fill="${color}"/>`
}
