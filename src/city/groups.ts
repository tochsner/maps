import { getDistance, type Position } from './geometry'

export type Group = 'student' | 'banker' | 'artist' | 'tourist' | 'other'

/** How many people belong to each group where nothing attracts them. */
const SHARES: Record<Group, number> = { student: 0.12, banker: 0.07, artist: 0.13, tourist: 0.12, other: 0.56 }

const BANKERS = new Set([
  'banker', 'economist', 'actuary', 'tax adviser', 'yodeler and accountant', 'fund manager', 'private banker', 'trader', 'credit analyst',
  'compliance officer', 'investment adviser', 'vault keeper', 'risk manager', 'currency trader', 'auditor', 'mortgage adviser',
  'insurance broker', 'banknote designer',
])
const ARTISTS = new Set([
  'violin maker', 'opera singer', 'street musician', 'photographer', 'dancer', 'puppeteer', 'poet', 'illustrator of children’s books',
  'art restorer', 'sound engineer', 'acrobat', 'game designer', 'choir conductor', 'glassblower', 'set designer', 'flamenco guitarist',
  'furniture designer', 'alphorn player', 'stand-up comedian', 'crime novelist', 'potter', 'drag performer', 'mime', 'saxophonist',
  'product designer', 'luthier', 'circus director', 'tattoo artist', 'graphic designer', 'sound technician', 'architect',
])

/** Returns the group of someone who lives here. */
export function getGroup(profession: string): Group {
  if (profession.startsWith('student')) return 'student'
  if (BANKERS.has(profession)) return 'banker'
  return ARTISTS.has(profession) ? 'artist' : 'other'
}

type Attraction = { name: string; groups: Group[]; position: Position }

const ATTRACTIONS: Attraction[] = [
  // Zurich
  { name: 'ETH', groups: ['student'], position: [8.5476, 47.3763] },
  { name: 'University of Zurich', groups: ['student'], position: [8.5491, 47.3746] },
  { name: 'Irchel campus', groups: ['student'], position: [8.5492, 47.3972] },
  { name: 'Hönggerberg campus', groups: ['student'], position: [8.5075, 47.4085] },
  { name: 'Europaallee', groups: ['student', 'banker'], position: [8.5337, 47.3786] },
  { name: 'Zentralbibliothek', groups: ['student'], position: [8.5453, 47.3743] },
  { name: 'Paradeplatz', groups: ['banker'], position: [8.5388, 47.3697] },
  { name: 'Swiss National Bank', groups: ['banker'], position: [8.5406, 47.3678] },
  { name: 'Prime Tower', groups: ['banker'], position: [8.5173, 47.3861] },
  { name: 'Uetlihof', groups: ['banker'], position: [8.515, 47.3563] },
  { name: 'Toni-Areal', groups: ['student', 'artist'], position: [8.5117, 47.3902] },
  { name: 'Kunsthaus', groups: ['artist'], position: [8.548, 47.3702] },
  { name: 'Rote Fabrik', groups: ['artist'], position: [8.5365, 47.3433] },
  { name: 'Opera', groups: ['artist'], position: [8.5468, 47.365] },
  { name: 'Schiffbau', groups: ['artist'], position: [8.5191, 47.3888] },
  { name: 'Cabaret Voltaire', groups: ['artist'], position: [8.5441, 47.3717] },
  { name: 'Bürkliplatz', groups: ['tourist'], position: [8.5414, 47.3665] },
  { name: 'Grossmünster', groups: ['tourist'], position: [8.5439, 47.3701] },
  { name: 'Fraumünster', groups: ['tourist'], position: [8.5412, 47.3697] },
  { name: 'Lindenhof', groups: ['tourist'], position: [8.5408, 47.373] },
  { name: 'National Museum', groups: ['tourist'], position: [8.5407, 47.3792] },
  { name: 'Zurich Zoo', groups: ['tourist'], position: [8.5747, 47.3844] },

  // Basel
  { name: 'University of Basel', groups: ['student'], position: [7.5829, 47.5582] },
  { name: 'Biozentrum', groups: ['student'], position: [7.5807, 47.5643] },
  { name: 'Academy of Art and Design', groups: ['student', 'artist'], position: [7.6103, 47.5325] },
  { name: 'Bank for International Settlements', groups: ['banker'], position: [7.5918, 47.5481] },
  { name: 'Aeschenplatz', groups: ['banker'], position: [7.5954, 47.5514] },
  { name: 'Kunstmuseum Basel', groups: ['artist'], position: [7.5945, 47.5539] },
  { name: 'Theater Basel', groups: ['artist'], position: [7.5901, 47.5527] },
  { name: 'Kaserne', groups: ['artist'], position: [7.5901, 47.5634] },
  { name: 'Museum Tinguely', groups: ['artist', 'tourist'], position: [7.6123, 47.5592] },
  { name: 'Basel Minster', groups: ['tourist'], position: [7.5922, 47.5564] },
  { name: 'Basel Town Hall', groups: ['tourist'], position: [7.5885, 47.5583] },
  { name: 'Mittlere Brücke', groups: ['tourist'], position: [7.5897, 47.5601] },
  { name: 'Spalentor', groups: ['tourist'], position: [7.5815, 47.558] },
  { name: 'Basel Zoo', groups: ['tourist'], position: [7.5779, 47.5469] },

  // Bern
  { name: 'University of Bern', groups: ['student'], position: [7.4385, 46.9506] },
  { name: 'vonRoll campus', groups: ['student'], position: [7.4232, 46.9533] },
  { name: 'Unitobler', groups: ['student'], position: [7.4303, 46.9539] },
  { name: 'Bundesplatz', groups: ['banker', 'tourist'], position: [7.4442, 46.947] },
  { name: 'Reitschule', groups: ['artist'], position: [7.4407, 46.953] },
  { name: 'Zentrum Paul Klee', groups: ['artist', 'tourist'], position: [7.4744, 46.949] },
  { name: 'Stadttheater', groups: ['artist'], position: [7.4472, 46.9494] },
  { name: 'Kunstmuseum Bern', groups: ['artist'], position: [7.4431, 46.9512] },
  { name: 'PROGR', groups: ['artist'], position: [7.4439, 46.9503] },
  { name: 'Bärengraben', groups: ['tourist'], position: [7.4592, 46.9477] },
  { name: 'Zytglogge', groups: ['tourist'], position: [7.4478, 46.9479] },
  { name: 'Bern Minster', groups: ['tourist'], position: [7.4516, 46.9472] },
  { name: 'Rosengarten', groups: ['tourist'], position: [7.4603, 46.952] },
]

// how many times more of a group there are right at a place that attracts it
const PULL = 9

// how far the attraction reaches until most of it is gone
const REACH_METERS = 160

/** Picks a group at random, more likely one that is attracted by something close to the position. */
export function pickGroup(position: Position): Group {
  const weights = getGroupWeights(position)
  let rest = Math.random() * weights.reduce((sum, [, weight]) => sum + weight, 0)
  return weights.find(([, weight]) => (rest -= weight) < 0)?.[0] ?? 'other'
}

/** Returns how common each group is at a position, compared to the others. */
export function getGroupWeights(position: Position): [Group, number][] {
  return (Object.keys(SHARES) as Group[]).map((group) => {
    const nearest = Math.min(
      ...ATTRACTIONS.filter(({ groups }) => groups.includes(group)).map((attraction) => getDistance(position, attraction.position)),
    )
    return [group, SHARES[group] * (1 + PULL * Math.exp(-nearest / REACH_METERS))]
  })
}
