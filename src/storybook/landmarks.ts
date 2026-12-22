import type { Text } from '../i18n'
import type { Position } from '../city/geometry'
import type { Pen } from './Pen'

export type Landmark = {
  id: string
  name: Text
  position: Position
  /** How wide the drawing is on the map. */
  meters: number
  draw: (pen: Pen) => Pen
}

const STONE = '#eadfc8'
const SAND = '#e3cfa4'
const RED_STONE = '#d98068'
const RED_ROOF = '#cf6a4c'
const GREEN_ROOF = '#7fb8a0'
const SLATE = '#8494a8'
const GOLD = '#f3c553'
const WATER = '#9fd0e4'
const WHITE = '#ffffff'
const INK_GRAY = '#8f9ab0'

/** Drawings stand on a ground line at a height of 185 out of 200. */
export const LANDMARKS: Landmark[] = [
  {
    id: 'grossmuenster',
    name: ['Grossmünster', 'Grossmünster'],
    position: [8.5439, 47.3701],
    meters: 150,
    draw: (pen) =>
      [44, 118]
        .reduce(
          (tower, x) =>
            tower
              .rect(x, 72, 38, 113, STONE)
              .rect(x - 3, 66, 44, 8, SAND)
              .dome(x + 1, 66, 36, 30, SLATE)
              .rect(x + 14, 28, 10, 12, SLATE)
              .roof(x + 14, 28, 10, 16, GOLD)
              .windows(x + 7, 84, 2, 16)
              .windows(x + 7, 112, 2, 16),
          pen.rect(60, 120, 80, 65, STONE).roof(66, 120, 68, 34, RED_ROOF),
        )
        .path('M90 185v-24a10 10 0 0 1 20 0v24z', '#a8764f')
        .windows(95, 128, 1, 0, 10, 14),
  },
  {
    id: 'fraumuenster',
    name: ['Fraumünster', 'Fraumünster'],
    position: [8.5412, 47.3697],
    meters: 130,
    draw: (pen) =>
      pen
        .rect(72, 122, 96, 63, STONE)
        .path('M68 122l16-34h70l18 34z', RED_ROOF)
        .rect(40, 84, 34, 101, STONE)
        .path('M36 84L57 8L78 84z', GREEN_ROOF)
        .clock(57, 100, 10)
        .windows(84, 136, 4, 20, 9, 26)
        .windows(52, 124, 1, 0, 9, 18),
  },
  {
    id: 'st-peter',
    name: ['St. Peter, with one of the largest clock faces in Europe', 'St. Peter, mit einem der grössten Zifferblätter Europas'],
    position: [8.5408, 47.3711],
    meters: 115,
    draw: (pen) =>
      pen
        .rect(100, 130, 70, 55, STONE)
        .path('M96 130l12-26h56l10 26z', RED_ROOF)
        .rect(48, 70, 56, 115, STONE)
        .path('M43 70L76 6L109 70z', SLATE)
        .clock(76, 98, 23, GOLD)
        .windows(64, 136, 2, 18, 8, 18)
        .windows(118, 142, 3, 17, 8, 20),
  },
  {
    id: 'opera',
    name: ['Opera House', 'Opernhaus'],
    position: [8.5464, 47.365],
    meters: 130,
    draw: (pen) =>
      [38, 58, 78, 114, 134, 154]
        .reduce((columns, x) => columns.rect(x, 118, 7, 52, WHITE), pen.rect(30, 108, 140, 77, STONE))
        .rect(24, 100, 152, 10, SAND)
        .roof(66, 100, 68, 28, SAND)
        .dome(78, 76, 44, 26, GREEN_ROOF)
        .circle(100, 48, 5, GOLD)
        .windows(89, 124, 1, 0, 20, 44),
  },
  {
    id: 'eth',
    name: ['ETH, the university under the dome', 'ETH, die Hochschule unter der Kuppel'],
    position: [8.548, 47.3764],
    meters: 150,
    draw: (pen) =>
      pen
        .rect(20, 118, 160, 67, SAND)
        .rect(64, 94, 72, 91, STONE)
        .dome(66, 94, 68, 50, RED_ROOF)
        .rect(92, 34, 16, 14, STONE)
        .roof(92, 34, 16, 12, SLATE)
        .windows(30, 132, 2, 16, 8, 16)
        .windows(74, 108, 4, 15, 8, 18)
        .windows(146, 132, 2, 16, 8, 16)
        .windows(74, 146, 4, 15, 8, 18),
  },
  {
    id: 'landesmuseum',
    name: ['National Museum, a castle that never saw a knight', 'Landesmuseum, ein Schloss, das nie einen Ritter sah'],
    position: [8.5407, 47.3792],
    meters: 130,
    draw: (pen) =>
      pen
        .rect(20, 116, 160, 69, STONE)
        .path('M16 116l12-28h144l12 28z', RED_ROOF)
        .rect(78, 66, 40, 119, SAND)
        .path('M73 66L98 14L123 66z', RED_ROOF)
        .rect(22, 96, 26, 89, SAND)
        .roof(22, 96, 26, 42, SLATE)
        .path('M88 185v-22a10 10 0 0 1 20 0v22z', '#8c6548')
        .line('M98 14V2l14 5-14 5', RED_ROOF)
        .windows(88, 80, 2, 14)
        .windows(30, 112, 1, 0, 9, 14)
        .windows(128, 134, 3, 16, 8, 18),
  },
  {
    id: 'prime-tower',
    name: ['Prime Tower', 'Prime Tower'],
    position: [8.5173, 47.3861],
    meters: 130,
    draw: (pen) =>
      pen
        .path('M66 185V84l-8-6V16l84-4v72l8 6v95z', '#8fc4b4')
        .windows(72, 28, 4, 16, 9, 9)
        .windows(72, 50, 4, 16, 9, 9)
        .windows(74, 96, 4, 16, 9, 9)
        .windows(74, 118, 4, 16, 9, 9)
        .windows(74, 140, 4, 16, 9, 9),
  },
  {
    id: 'uetliberg',
    name: ['Uetliberg, the mountain of the city', 'Uetliberg, der Hausberg der Stadt'],
    position: [8.4907, 47.3499],
    meters: 420,
    draw: (pen) =>
      [38, 62, 146, 168]
        .reduce(
          (trees, x, i) => trees.roof(x - 11, 178 - (i % 2) * 14, 22, 42, '#5f9a6b'),
          pen.path('M6 185Q58 96 104 100Q152 104 194 185z', '#8fbf7f'),
        )
        .line('M92 102L101 30L110 102M95 78h12M97 56h8', '#c55a4a', 4)
        .rect(90, 24, 22, 8, WHITE)
        .line('M101 24V6'),
  },
  {
    id: 'zoo-zurich',
    name: ['Zoo Zurich', 'Zoo Zürich'],
    position: [8.5776, 47.3869],
    meters: 200,
    draw: (pen) =>
      pen
        .path('M62 185v-44Q48 82 104 82Q160 82 160 134v51h-22v-32h-32v32z', '#a9b3c6')
        .circle(64, 98, 30, '#a9b3c6')
        .path('M74 78Q108 74 100 110Q84 124 76 112z', '#c6cddb')
        .line('M40 112Q26 140 34 164Q40 178 52 170', INK_GRAY, 13)
        .circle(54, 92, 2.5, '#333333')
        .line('M160 118q14 8 10 28', INK_GRAY, 5),
  },
  {
    id: 'steamboat',
    name: ['Paddle steamer on Lake Zurich', 'Raddampfer auf dem Zürichsee'],
    position: [8.545, 47.3565],
    meters: 260,
    draw: (pen) =>
      pen
        .path('M10 138h180l-18 34H30z', WHITE)
        .rect(40, 112, 116, 26, SAND)
        .rect(88, 62, 18, 50, RED_ROOF)
        .circle(98, 150, 21, GOLD)
        .line('M98 131v38M79 150h38M85 137l26 26M111 137l-26 26', '#a8764f', 3)
        .path('M108 54q14-20 30-8q16-14 24 4q-6 14-26 10q-18 8-28-6z', WHITE)
        .path('M4 176q12-12 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v12H4z', WATER)
        .windows(48, 118, 3, 13, 8, 10)
        .windows(118, 118, 3, 12, 8, 10),
  },
  {
    id: 'swans',
    name: ['Swans at the outflow of the lake', 'Schwäne am Seebecken'],
    position: [8.5432, 47.3655],
    meters: 85,
    draw: (pen) =>
      pen
        .path('M44 150Q40 172 90 172Q158 172 172 118Q128 122 104 140Q82 156 76 136Q74 118 88 98Q104 66 78 58Q54 54 50 78L62 80Q70 70 76 82Q80 92 64 114Q46 134 44 150z', WHITE)
        .path('M50 78l-20 10l24 4z', '#ee8b3a')
        .circle(66, 70, 2.5, '#333333')
        .path('M14 172q14-10 28 0t28 0t28 0t28 0t28 0t28 0v14H14z', WATER),
  },
  {
    id: 'basel-muenster',
    name: ['Basel Minster', 'Basler Münster'],
    position: [7.5922, 47.5564],
    meters: 150,
    draw: (pen) =>
      [42, 122]
        .reduce(
          (tower, x) =>
            tower
              .rect(x, 84, 34, 101, RED_STONE)
              .path(`M${x - 4} 84L${x + 17} 8L${x + 38} 84z`, '#e39a80')
              .windows(x + 12, 100, 1, 0, 10, 22)
              .windows(x + 12, 140, 1, 0, 10, 22),
          pen.rect(60, 122, 80, 63, RED_STONE).path('M70 122L99 78L128 122z', '#6fae7e'),
        )
        .line('M84 108l15 12 15-12M91 97l8 7 8-7', GOLD, 4)
        .path('M89 185v-24a10 10 0 0 1 20 0v24z', '#8c5a48'),
  },
  {
    id: 'basel-rathaus',
    name: ['Town Hall of Basel', 'Basler Rathaus'],
    position: [7.5885, 47.5583],
    meters: 95,
    draw: (pen) =>
      pen
        .rect(26, 98, 112, 87, '#c9503e')
        .path('M20 98l14-30h96l14 30z', '#7fae72')
        .line('M36 88l10-14 10 14 10-14 10 14 10-14 10 14 10-14 10 14 10-14', GOLD, 3)
        .rect(134, 54, 32, 131, '#c9503e')
        .roof(134, 54, 32, 46, '#7fae72')
        .clock(82, 114, 12, GOLD)
        .path('M36 185v-26a10 10 0 0 1 20 0v26zM70 185v-26a10 10 0 0 1 20 0v26zM104 185v-26a10 10 0 0 1 20 0v26z', '#6b4038')
        .windows(38, 108, 2, 16)
        .windows(106, 108, 2, 16)
        .windows(145, 74, 1, 0, 10, 20),
  },
  {
    id: 'tinguely',
    name: ['Tinguely Fountain', 'Tinguely-Brunnen'],
    position: [7.5906, 47.5541],
    meters: 90,
    draw: (pen) =>
      pen
        .path('M10 164h180l-14 21H24z', WATER)
        .circle(64, 122, 24, '#e5574e')
        .circle(64, 122, 8, GOLD)
        .line('M64 146v18M120 164V92l30-22', '#333333', 5)
        .circle(150, 66, 15, '#4f8fd0')
        .path('M108 92q-20-40 6-52q26 10 14 52z', '#f0a63c')
        .line('M44 104Q20 60 8 116M164 58q24-10 26 50M118 38q4-26 26-14', '#7fbfe0', 4),
  },
  {
    id: 'rhine-ferry',
    name: ['Ferry on the Rhine, which only the current moves', 'Rheinfähre, die nur die Strömung bewegt'],
    position: [7.5937, 47.5573],
    meters: 95,
    draw: (pen) =>
      pen
        .line('M4 40Q100 54 196 40M100 48L92 96', '#6a6a72', 3)
        .path('M14 138h172q-10 36-40 36H54q-30 0-40-36z', '#a8764f')
        .rect(56, 104, 76, 34, SAND)
        .path('M48 104l10-14h72l10 14z', RED_ROOF)
        .line('M160 138V88l22 7-22 8', '#c9503e', 4)
        .path('M4 178q12-12 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0v10H4z', WATER)
        .windows(66, 112, 4, 15, 9, 14),
  },
  {
    id: 'zoo-basel',
    name: ['Zoo Basel, which everyone calls Zolli', 'Zoo Basel, den alle Zolli nennen'],
    position: [7.5785, 47.5475],
    meters: 150,
    draw: (pen) =>
      pen
        .line('M104 128v56M104 184h14M118 124l14 30-22 10', '#e0704f', 5)
        .path('M70 104Q80 76 122 82Q164 88 168 116Q134 138 100 132Q72 126 70 104z', '#f49bb0')
        .line('M80 106Q46 96 62 70Q80 46 62 34Q48 28 42 42', '#f49bb0', 13)
        .path('M48 36l-20 12 8 12 12-10z', '#3d3a40')
        .circle(56, 34, 2.5, '#333333'),
  },
  {
    id: 'roche',
    name: ['Roche Towers', 'Roche-Türme'],
    position: [7.6075, 47.5586],
    meters: 170,
    draw: (pen) =>
      pen
        .path('M24 185V80h12V66h12V52h12V38h12V26h20v159z', WHITE)
        .path('M104 185V62h12V46h12V32h12V20h12V8h22v177z', WHITE)
        .line('M26 100h64M26 124h64M26 148h64M106 78h66M106 102h66M106 126h66M106 150h66', '#b9c3d2', 5)
        .windows(52, 84, 2, 18, 9, 9)
        .windows(126, 60, 2, 20, 9, 9)
        .windows(118, 134, 3, 18, 9, 9),
  },
  {
    id: 'bundeshaus',
    name: ['Federal Palace, the Swiss parliament', 'Bundeshaus, das Schweizer Parlament'],
    position: [7.4443, 46.9465],
    meters: 170,
    draw: (pen) =>
      [80, 97, 114]
        .reduce(
          (arches, x) => arches.path(`M${x - 4} 185v-26a6 6 0 0 1 12 0v26z`, '#7a6a5c'),
          pen
            .rect(12, 124, 176, 61, STONE)
            .rect(62, 96, 76, 89, STONE)
            .dome(64, 96, 72, 56, GREEN_ROOF)
            .rect(92, 30, 16, 12, GOLD)
            .roof(92, 30, 16, 16, GOLD)
            .rect(20, 104, 24, 81, STONE)
            .dome(20, 104, 24, 22, GREEN_ROOF)
            .rect(156, 104, 24, 81, STONE)
            .dome(156, 104, 24, 22, GREEN_ROOF),
        )
        .windows(74, 108, 4, 15, 8, 20)
        .windows(28, 122, 1, 0, 8, 16)
        .windows(164, 122, 1, 0, 8, 16),
  },
  {
    id: 'zytglogge',
    name: ['Zytglogge', 'Zytglogge'],
    position: [7.4478, 46.9479],
    meters: 100,
    draw: (pen) =>
      pen
        .rect(56, 78, 88, 107, STONE)
        .path('M44 78L100 18L156 78z', RED_ROOF)
        .rect(92, 10, 16, 18, STONE)
        .roof(92, 10, 16, 8, SLATE)
        .clock(100, 104, 22, '#4f7fb0')
        .path('M82 185v-34a18 18 0 0 1 36 0v34z', '#7a5a48')
        .circle(100, 134, 6, GOLD)
        .windows(62, 142, 1, 0, 9, 16)
        .windows(129, 142, 1, 0, 9, 16),
  },
  {
    id: 'bern-muenster',
    name: ['Minster of Bern, with the tallest church tower in Switzerland', 'Berner Münster, mit dem höchsten Kirchturm der Schweiz'],
    position: [7.4516, 46.9472],
    meters: 140,
    draw: (pen) =>
      pen
        .rect(84, 124, 94, 61, SAND)
        .path('M80 124l14-36h70l18 36z', RED_ROOF)
        .rect(42, 72, 46, 113, SAND)
        .path('M48 72L65 4L82 72z', '#d6bd8c')
        .path('M40 72l4-16 6 16zM80 72l6-16 4 16z', '#d6bd8c')
        .path('M54 185v-26a11 11 0 0 1 22 0v26z', '#7a5a48')
        .windows(52, 86, 2, 17, 9, 26)
        .windows(96, 138, 4, 20, 9, 28),
  },
  {
    id: 'bears',
    name: ['Bear Park', 'BärenPark'],
    position: [7.4596, 46.9477],
    meters: 120,
    draw: (pen) =>
      pen
        .path('M4 185q96-34 192 0z', '#8fbf7f')
        .path('M44 178v-40Q42 92 100 92Q164 92 164 140v38h-24v-26h-68v26z', '#94664a')
        .circle(46, 78, 11, '#94664a')
        .circle(80, 74, 11, '#94664a')
        .circle(62, 100, 30, '#a5764f')
        .circle(56, 112, 13, '#e2c49c')
        .circle(52, 107, 4, '#333333')
        .circle(52, 92, 2.5, '#333333')
        .circle(74, 92, 2.5, '#333333'),
  },
]
