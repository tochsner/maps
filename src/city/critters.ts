import type { Pen } from '../storybook/Pen'
import type { Position } from './geometry'

export type Critter = {
  id: string
  position: Position
  /** How wide the drawing is on the map. */
  meters: number
  /** How far it drifts around its position. */
  driftMeters: number
  kind: keyof typeof CRITTER_DRAWINGS
  /** Whether it only comes out when it is hot. */
  isSummery?: boolean
}

const WATER = '#9fd0e4'
const WHITE = '#ffffff'

export const CRITTER_DRAWINGS = {
  ducks: (pen: Pen) =>
    [
      [18, 0, '#8a6a4c', '#3f8f68'],
      [108, 14, '#c29a6c', '#a9794c'],
    ].reduce(
      (drawing, [x, y, body, head]) =>
        drawing
          .path(`M${x} ${Number(y) + 120}q34 14 48-8l18-12q4 52-30 54-36 2-36-34z`, `${body}`)
          .circle(Number(x) + 60, Number(y) + 92, 15, `${head}`)
          .path(`M${Number(x) + 73} ${Number(y) + 90}l16 5-15 6z`, '#f0a03a')
          .circle(Number(x) + 64, Number(y) + 88, 2, '#333333'),
      pen,
    ).path('M4 164q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v20H4z', WATER),

  rowboat: (pen: Pen) =>
    pen
      .rect(82, 92, 28, 40, '#e4574d')
      .circle(96, 74, 17, '#f2c9a5')
      .path('M77 70q4-24 38 0z', '#f3c553')
      .line('M104 108L150 164M88 108L42 164', '#a8764f', 6)
      .path('M20 128h156q-14 40-42 40H60q-30 0-40-40z', '#c58a54')
      .path('M4 168q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v16H4z', WATER),

  balloon: (pen: Pen) =>
    pen
      .path('M100 12C40 12 28 76 58 108l26 28h32l26-28C172 76 160 12 100 12z', '#e4574d')
      .path('M100 12C70 30 70 100 92 136h16C130 100 130 30 100 12z', '#fff3d0')
      .line('M86 136l4 24M114 136l-4 24')
      .rect(84, 158, 32, 24, '#b5773f'),

  snowman: (pen: Pen) =>
    pen
      .circle(100, 146, 38, WHITE)
      .circle(100, 90, 27, WHITE)
      .circle(100, 48, 20, WHITE)
      .path('M82 32h36v-6h-8V6H90v20h-8z', '#4a4a55')
      .path('M104 48l24 6-24 4z', '#f08a3c')
      .path('M80 66q20 10 40 0v9q-20 9-40 0z', '#e4574d')
      .circle(94, 44, 2, '#333333')
      .circle(107, 44, 2, '#333333')
      .line('M74 90L44 68M126 90l30-20', '#8a5a3a', 4),

  swimmer: (pen: Pen) =>
    pen
      .line('M118 128Q160 84 176 118', '#e3ae85', 13)
      .circle(98, 116, 24, '#e3ae85')
      .path('M74 112q2-28 26-26 22 0 22 24-24-8-48 2z', '#e4574d')
      .circle(108, 118, 2.5, '#333333')
      .path('M4 146q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v30H4z', WATER),

  cat: (pen: Pen) =>
    pen
      .line('M140 160q34 0 26-46', '#e09a4a', 12)
      .path('M66 182q-6-70 34-74 46 0 44 74z', '#e09a4a')
      .path('M62 62l4-34 20 16h24l20-16 4 34q2 46-36 46T62 62z', '#e09a4a')
      .circle(84, 70, 4, '#333333')
      .circle(112, 70, 4, '#333333')
      .line('M98 80q-6 8-12 2M98 80q6 8 12 2M56 74l-22-4M56 82l-22 4M140 74l22-4M140 82l22 4', '#4b3a3a', 2.5),

  fondue: (pen: Pen) =>
    pen
      .path('M66 184l12-34h44l12 34z', '#5a5a66')
      .path('M36 94h118q0 58-58 58T36 94z', '#d6453d')
      .path('M36 94q58-22 118 0-58 16-118 0z', '#f7d774')
      .line('M150 104l36-14', '#5a3a2a', 9)
      .line('M92 92L64 22M108 92l30-64', '#8a8a96', 4)
      .path('M84 78l18-6 6 16-18 6z', '#e8bd7a')
      .path('M70 158q8-14 12 0t12 0 12 0v10H70z', '#f3a13c'),
}

const isWinter = [11, 0, 1].includes(new Date().getMonth())

export const CRITTERS: Critter[] = [
  { id: 'limmat-ducks', kind: 'ducks', position: [8.54245, 47.3741], meters: 26, driftMeters: 9 },
  { id: 'lake-rower', kind: 'rowboat', position: [8.5412, 47.3622], meters: 90, driftMeters: 60 },
  { id: 'zurich-balloon', kind: 'balloon', position: [8.5335, 47.3745], meters: 110, driftMeters: 220 },
  { id: 'zurich-cat', kind: 'cat', position: [8.5419, 47.3719], meters: 24, driftMeters: 0 },
  { id: 'zurich-fondue', kind: 'fondue', position: [8.5447, 47.3726], meters: 34, driftMeters: 0 },
  { id: 'rhine-ducks', kind: 'ducks', position: [7.5917, 47.5595], meters: 34, driftMeters: 25 },
  { id: 'basel-balloon', kind: 'balloon', position: [7.5835, 47.553], meters: 110, driftMeters: 200 },
  { id: 'basel-cat', kind: 'cat', position: [7.5871, 47.5571], meters: 24, driftMeters: 0 },
  { id: 'bern-balloon', kind: 'balloon', position: [7.447, 46.9512], meters: 110, driftMeters: 200 },
  { id: 'bern-cat', kind: 'cat', position: [7.4505, 46.9484], meters: 24, driftMeters: 0 },
  { id: 'bern-fondue', kind: 'fondue', position: [7.4462, 46.9484], meters: 34, driftMeters: 0 },
  { id: 'lake-swimmer', kind: 'swimmer', position: [8.5444, 47.3609], meters: 30, driftMeters: 14, isSummery: true },
  { id: 'lake-swimmer-2', kind: 'swimmer', position: [8.5362, 47.3601], meters: 30, driftMeters: 18, isSummery: true },
  { id: 'rhine-swimmer', kind: 'swimmer', position: [7.5945, 47.5588], meters: 30, driftMeters: 14, isSummery: true },
  { id: 'aare-swimmer', kind: 'swimmer', position: [7.4478, 46.9431], meters: 26, driftMeters: 4, isSummery: true },
  ...(isWinter
    ? ([
        { id: 'zurich-snowman', kind: 'snowman', position: [8.5394, 47.3803], meters: 42, driftMeters: 0 },
        { id: 'basel-snowman', kind: 'snowman', position: [7.5905, 47.5502], meters: 42, driftMeters: 0 },
        { id: 'bern-snowman', kind: 'snowman', position: [7.4425, 46.9498], meters: 42, driftMeters: 0 },
      ] satisfies Critter[])
    : []),
]

const METERS_PER_DEGREE = 111_320

/** Returns where something is that drifts slowly in a loop. */
export function placeCritter({ position: [longitude, latitude], driftMeters }: Critter, now: number): Position {
  const angle = now / 60_000
  return [
    longitude + (Math.sin(angle) * driftMeters * 1.4) / METERS_PER_DEGREE,
    latitude + (Math.sin(angle * 2) * driftMeters * 0.35) / METERS_PER_DEGREE,
  ]
}
