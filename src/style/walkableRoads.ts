import type { ExpressionSpecification } from 'maplibre-gl'

/** Matches roads that pedestrians may use, which rules out motorways, their ramps and expressways. */
export const IS_WALKABLE: ExpressionSpecification = ['all',
  ['!=', ['get', 'class'], 'motorway'],
  ['!=', ['get', 'expressway'], 1],
  ['!=', ['get', 'foot'], 'no'],
]
