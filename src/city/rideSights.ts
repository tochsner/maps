import { t, type Text } from '../i18n'
import { LANDMARKS } from '../storybook/landmarks'
import { STORIES } from '../storybook/stories'
import { getDistance, type Position } from './geometry'

/** Something to tell while passing by. */
export type Sight = { id: string; name: Text; text?: Text; position: Position }

const SIGHTS: Sight[] = [
  ...STORIES.map(({ id, title, text, position }) => ({ id, name: title, text, position })),
  ...LANDMARKS.map(({ id, name, position }) => ({ id: `landmark-${id}`, name, position })),
]

const SIGHT_METERS = 220

/** Returns the closest sight that was not told yet. */
export function findSight(position: Position, told: Set<string>): Sight | null {
  let closest: Sight | null = null
  let distance = SIGHT_METERS
  for (const sight of SIGHTS) {
    const meters = getDistance(position, sight.position)
    if (meters < distance && !told.has(sight.id)) {
      closest = sight
      distance = meters
    }
  }
  return closest
}

// in degrees from the direction of travel
const AHEAD = 35
const BEHIND = 130

/** Tells where to look, for someone who faces the front of the vehicle. */
export function describeSide(body: Position[], target: Position) {
  const [back, front] = [body[0], body[body.length - 1]]
  const stretch = Math.cos((front[1] * Math.PI) / 180)
  const course = Math.atan2((front[0] - back[0]) * stretch, front[1] - back[1])
  const direction = Math.atan2((target[0] - front[0]) * stretch, target[1] - front[1])
  const turn = ((((direction - course) * 180) / Math.PI + 540) % 360) - 180

  if (Math.abs(turn) < AHEAD) return t('Ahead', 'Vor uns')
  if (Math.abs(turn) > BEHIND) return t('Behind us', 'Hinter uns')
  return turn < 0 ? t('On the left', 'Links') : t('On the right', 'Rechts')
}
