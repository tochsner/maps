import type { Text } from '../i18n'
import { IS_CHRISTMAS_TREE_TIME, IS_WINTER } from '../season'
import type { Pen } from '../storybook/Pen'
import type { Position } from './geometry'

export type Critter = {
  id: string
  position: Position
  /** How wide the drawing is on the map. */
  meters: number
  /** How far it drifts around its position. */
  driftMeters: number
  kind: Kind
  /** When it comes out, unless it is always there. */
  when?: 'warm' | 'day' | 'night'
}

/** The second picture of something shows it with closed eyes or with other lights on. */
type Drawing = (pen: Pen, frame: 0 | 1) => Pen

type Kind = 'ducks' | 'rowboat' | 'balloon' | 'snowman' | 'swimmer' | 'cat' | 'fondue' | 'swan' | 'squirrel' | 'fox' | 'bear' | 'tree'

const WATER = '#9fd0e4'
const WHITE = '#ffffff'

const EYE = '#333333'

export const CRITTER_DRAWINGS: Record<Kind, Drawing> = {
  ducks: (pen, frame) =>
    [
      [18, 0, '#8a6a4c', '#3f8f68'],
      [108, 14, '#c29a6c', '#a9794c'],
    ].reduce(
      (drawing, [x, y, body, head]) =>
        drawing
          .path(`M${x} ${Number(y) + 120}q34 14 48-8l18-12q4 52-30 54-36 2-36-34z`, `${body}`)
          .circle(Number(x) + 60, Number(y) + 92, 15, `${head}`)
          .path(`M${Number(x) + 73} ${Number(y) + 90}l16 5-15 6z`, '#f0a03a')
          .circle(Number(x) + 64, Number(y) + 88, frame === 0 ? 2 : 0.5, EYE),
      pen,
    ).path('M4 164q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v20H4z', WATER),

  rowboat: (pen) =>
    pen
      .rect(82, 92, 28, 40, '#e4574d')
      .circle(96, 74, 17, '#f2c9a5')
      .path('M77 70q4-24 38 0z', '#f3c553')
      .line('M104 108L150 164M88 108L42 164', '#a8764f', 6)
      .path('M20 128h156q-14 40-42 40H60q-30 0-40-40z', '#c58a54')
      .path('M4 168q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v16H4z', WATER),

  balloon: (pen) =>
    pen
      .path('M100 12C40 12 28 76 58 108l26 28h32l26-28C172 76 160 12 100 12z', '#e4574d')
      .path('M100 12C70 30 70 100 92 136h16C130 100 130 30 100 12z', '#fff3d0')
      .line('M86 136l4 24M114 136l-4 24')
      .rect(84, 158, 32, 24, '#b5773f'),

  snowman: (pen) =>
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

  swimmer: (pen) =>
    pen
      .line('M118 128Q160 84 176 118', '#e3ae85', 13)
      .circle(98, 116, 24, '#e3ae85')
      .path('M74 112q2-28 26-26 22 0 22 24-24-8-48 2z', '#e4574d')
      .circle(108, 118, 2.5, '#333333')
      .path('M4 146q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v30H4z', WATER),

  cat: (pen, frame) =>
    drawEyes(
      pen
      .line('M140 160q34 0 26-46', '#e09a4a', 12)
      .path('M66 182q-6-70 34-74 46 0 44 74z', '#e09a4a')
      .path('M62 62l4-34 20 16h24l20-16 4 34q2 46-36 46T62 62z', '#e09a4a')
      .line('M98 80q-6 8-12 2M98 80q6 8 12 2M56 74l-22-4M56 82l-22 4M140 74l22-4M140 82l22 4', '#4b3a3a', 2.5),
      [84, 112],
      70,
      4,
      frame === 1,
    ),

  fondue: (pen) =>
    pen
      .path('M66 184l12-34h44l12 34z', '#5a5a66')
      .path('M36 94h118q0 58-58 58T36 94z', '#d6453d')
      .path('M36 94q58-22 118 0-58 16-118 0z', '#f7d774')
      .line('M150 104l36-14', '#5a3a2a', 9)
      .line('M92 92L64 22M108 92l30-64', '#8a8a96', 4)
      .path('M84 78l18-6 6 16-18 6z', '#e8bd7a')
      .path('M70 158q8-14 12 0t12 0 12 0v10H70z', '#f3a13c'),

  swan: (pen, frame) =>
    pen
      .path('M52 128q50 22 92-4l26-22q6 62-52 64-60 0-66-38z', WHITE)
      .path('M84 122q32-22 66-4-20 28-66 4z', '#f1f4fa')
      .line('M64 138Q30 112 48 84Q58 62 44 52', '#c9d0de', 17)
      .line('M64 138Q30 112 48 84Q58 62 44 52', WHITE, 14)
      .circle(42, 50, 13, WHITE)
      .path('M32 46L10 58l24 2z', '#f0833a')
      .circle(38, 47, frame === 0 ? 2.5 : 0.5, EYE)
      .path('M4 164q12-10 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v20H4z', WATER),

  squirrel: (pen, frame) =>
    drawEyes(
      pen
        .path('M122 180q58-4 52-66-4-50-44-46-30 6-20 34 8-12 20-6 16 14-10 44z', '#b5552f')
        .path('M66 182q-10-64 30-68 40 2 34 68z', '#c8683a')
        .path('M82 182q-6-44 14-46 22 4 16 46z', '#f7e3c8')
        .path('M58 58l2-30 16 16h20l16-16 4 30q0 44-30 44T58 58z', '#c8683a')
        .circle(86, 80, 3.5, EYE)
        .path('M76 128q0-14 13-14t13 14q0 18-13 20-13-2-13-20z', '#8a5a34')
        .path('M73 126q16-20 32 0z', '#6b4426'),
      [74, 100],
      66,
      4,
      frame === 1,
    ),

  fox: (pen, frame) =>
    drawEyes(
      pen
        .path('M128 180q62 2 58-56-32 0-52 34z', '#e0703a')
        .path('M186 124q2 22-12 36-8-16 12-36z', WHITE)
        .path('M62 182q-6-66 36-72 44 4 40 72z', '#e0703a')
        .path('M82 182q-4-46 16-50 22 4 18 50z', WHITE)
        .path('M50 34l24 18h48l24-18q4 56-48 80-52-24-48-80z', '#e0703a')
        .path('M54 82q22-2 44 32 22-34 44-32-10 24-44 38-34-14-44-38z', WHITE)
        .circle(98, 112, 5, EYE),
      [80, 116],
      78,
      4,
      frame === 1,
    ),

  bear: (pen, frame) =>
    drawEyes(
      pen
        .path('M24 182q-6-66 62-74 88-4 92 74z', '#8a5f42')
        .circle(36, 98, 13, '#8a5f42')
        .circle(88, 98, 13, '#8a5f42')
        .circle(62, 128, 40, '#9a6c4c')
        .circle(62, 144, 18, '#dcbf9f')
        .circle(62, 136, 6, EYE)
        .line('M62 142v8M62 150q-7 6-12 1M62 150q7 6 12 1', '#4b3a3a', 2.5),
      [46, 78],
      120,
      4,
      // bears sleep through the winter
      IS_WINTER || frame === 1,
    ),

  tree: (pen, frame) => {
    const tree = pen
      .rect(90, 156, 20, 28, '#a8764f')
      .path('M100 86l58 74H42z', '#4f8f63')
      .path('M100 52l46 62H54z', '#5a9c6d')
      .path('M100 22l34 50H66z', '#66a878')
      .path('M100 2l6 13 14 1-11 9 4 14-13-8-13 8 4-14-11-9 14-1z', '#f7cf5a')
    const lights = [[88, 58], [112, 64], [76, 98], [100, 92], [124, 102], [62, 146], [88, 138], [114, 142], [138, 148]]
    return lights.reduce((drawing, [x, y], i) => drawing.circle(x, y, 5, i % 2 === frame ? '#ffe27a' : i % 3 === 0 ? '#d6453d' : '#c9744a'), tree)
  },
}

/** Two open eyes, or two closed ones that smile. */
function drawEyes(pen: Pen, [left, right]: number[], y: number, radius: number, areClosed: boolean) {
  if (!areClosed) return pen.circle(left, y, radius, EYE).circle(right, y, radius, EYE)
  const lid = (x: number) => `M${x - 6} ${y}q6 6 12 0`
  return pen.line(`${lid(left)}${lid(right)}`, EYE, 3)
}

type Motion = { isBlinking?: boolean; isSwimming?: boolean; isTwinkling?: boolean }

export const MOTIONS: Record<Kind, Motion> = {
  ducks: { isBlinking: true, isSwimming: true },
  swan: { isBlinking: true, isSwimming: true },
  rowboat: { isSwimming: true },
  swimmer: { isSwimming: true },
  cat: { isBlinking: true },
  squirrel: { isBlinking: true },
  fox: { isBlinking: true },
  bear: { isBlinking: true },
  tree: { isTwinkling: true },
  balloon: {},
  snowman: {},
  fondue: {},
}

/** What they say to someone who clicks on them. */
export const ANSWERS: Record<Kind, Text> = {
  ducks: ['Quack! Quack?', 'Quak! Quak?'],
  swan: ['I am the pretty one', 'Ich bin die Schönheit hier'],
  rowboat: ['Ahoy!', 'Ahoi!'],
  swimmer: ['Come in, it is lovely!', 'Komm rein, es ist herrlich!'],
  balloon: ['You look tiny from up here!', 'Von hier oben bist du winzig!'],
  snowman: ['Do you smell carrots?', 'Riecht es hier nach Karotten?'],
  cat: ['Meow. Now scratch my chin.', 'Miau. Und jetzt kraulen.'],
  fondue: ['Blub. Stir me!', 'Blubb. Rühr mich!'],
  squirrel: ['This nut is mine!', 'Das ist meine Nuss!'],
  fox: ['Psst. You did not see me.', 'Psst. Du hast mich nicht gesehen.'],
  bear: IS_WINTER ? ['Zzz... five more weeks...', 'Zzz... noch fünf Wochen...'] : ['Got any honey?', 'Hast du Honig dabei?'],
  tree: ['Jingle!', 'Klingeling!'],
}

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
  { id: 'lake-swan', kind: 'swan', position: [8.544, 47.3641], meters: 30, driftMeters: 16 },
  { id: 'lake-swan-2', kind: 'swan', position: [8.5397, 47.3647], meters: 26, driftMeters: 14 },
  { id: 'aare-ducks', kind: 'ducks', position: [7.4506, 46.9451], meters: 24, driftMeters: 4 },
  { id: 'zurich-squirrel', kind: 'squirrel', position: [8.5401, 47.3796], meters: 22, driftMeters: 0, when: 'day' },
  { id: 'basel-squirrel', kind: 'squirrel', position: [7.5744, 47.5521], meters: 22, driftMeters: 0, when: 'day' },
  { id: 'bern-squirrel', kind: 'squirrel', position: [7.4603, 46.952], meters: 22, driftMeters: 0, when: 'day' },
  { id: 'zurich-fox', kind: 'fox', position: [8.541, 47.373], meters: 24, driftMeters: 0, when: 'night' },
  { id: 'basel-fox', kind: 'fox', position: [7.5835, 47.5591], meters: 24, driftMeters: 0, when: 'night' },
  { id: 'bern-fox', kind: 'fox', position: [7.4404, 46.9456], meters: 24, driftMeters: 0, when: 'night' },
  { id: 'bern-bear', kind: 'bear', position: [7.459, 46.9469], meters: 40, driftMeters: 0 },
  { id: 'lake-swimmer', kind: 'swimmer', position: [8.5444, 47.3609], meters: 30, driftMeters: 14, when: 'warm' },
  { id: 'lake-swimmer-2', kind: 'swimmer', position: [8.5362, 47.3601], meters: 30, driftMeters: 18, when: 'warm' },
  { id: 'rhine-swimmer', kind: 'swimmer', position: [7.5945, 47.5588], meters: 30, driftMeters: 14, when: 'warm' },
  { id: 'aare-swimmer', kind: 'swimmer', position: [7.4478, 46.9431], meters: 26, driftMeters: 4, when: 'warm' },
  ...(IS_WINTER
    ? ([
        { id: 'zurich-snowman', kind: 'snowman', position: [8.5394, 47.3803], meters: 42, driftMeters: 0 },
        { id: 'basel-snowman', kind: 'snowman', position: [7.5905, 47.5502], meters: 42, driftMeters: 0 },
        { id: 'bern-snowman', kind: 'snowman', position: [7.4425, 46.9498], meters: 42, driftMeters: 0 },
      ] satisfies Critter[])
    : []),
  ...(IS_CHRISTMAS_TREE_TIME
    ? ([
        { id: 'zurich-tree', kind: 'tree', position: [8.53974, 47.37482], meters: 40, driftMeters: 0 },
        { id: 'basel-tree', kind: 'tree', position: [7.59162, 47.5563], meters: 40, driftMeters: 0 },
        { id: 'bern-tree', kind: 'tree', position: [7.44416, 46.947], meters: 40, driftMeters: 0 },
      ] satisfies Critter[])
    : []),
]

/** Whether something is outside at this time. */
export function isOut({ when }: Critter, isNight: boolean, isWarm: boolean) {
  if (when === 'night') return isNight
  if (when === 'day') return !isNight
  return when !== 'warm' || (isWarm && !isNight)
}

const METERS_PER_DEGREE = 111_320

/** Returns where something is that drifts slowly in a loop. */
export function placeCritter({ position: [longitude, latitude], driftMeters }: Critter, now: number): Position {
  const angle = now / 60_000
  return [
    longitude + (Math.sin(angle) * driftMeters * 1.4) / METERS_PER_DEGREE,
    latitude + (Math.sin(angle * 2) * driftMeters * 0.35) / METERS_PER_DEGREE,
  ]
}
