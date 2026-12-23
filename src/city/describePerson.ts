import type { Listing } from '../events/useListings'
import { t, type Text } from '../i18n'
import { getTune } from '../sound/tunes'
import { describeOrigin } from './countries'
import { getDestination } from './destinations'
import type { Place } from './places'
import type { Figure, Gait, Person, Walker } from './walkers'

/** A fact about someone, under a small label. */
export type Fact = { label: string; value: string; detail?: string }

const GAIT_NAMES: Record<Gait, Text> = {
  stroll: ['Strolling', 'Schlendert'],
  walk: ['Walking', 'Zu Fuss'],
  hurry: ['In a hurry', 'In Eile'],
  jog: ['Jogging', 'Joggt'],
  cycle: ['Cycling', 'Mit dem Velo'],
}

/** Returns the profession and origin of someone. */
export function describeBackground({ character, isTourist }: Person) {
  const profession = t(...character.profession)
  const origin = `${describeOrigin(character.country)}${isTourist ? t(', on vacation', ', in den Ferien') : ''}`
  return `${profession[0].toUpperCase()}${profession.slice(1)}\n${origin}`
}

/** Returns what someone is doing or where they are going. */
export function describeActivity(object: Walker | Figure, places: Place[], listings: Listing[]): Fact | null {
  const { person, doing, chat } = 'person' in object ? object : { person: object }
  const label = t('Right now', 'Gerade jetzt')
  if (doing) return { label, value: t(...doing) }
  if (chat) return { label, value: t('Has just met a friend', 'Hat jemanden getroffen') }
  return 'street' in person ? describeGoal(person as Walker, places, listings) : null
}

function describeGoal(walker: Walker, places: Place[], listings: Listing[]): Fact {
  const destination = getDestination(walker, places, listings)
  const event = destination?.event && `${destination.event.title}, ${destination.event.time}`
  return {
    label: getGoalLabel(),
    value: destination ? t(...destination.name) : t('Home', 'Nach Hause'),
    detail: [t(...GAIT_NAMES[walker.gait]), event].filter(Boolean).join(' · '),
  }
}

export function getGoalLabel() {
  return t('Tonight', 'Heute Abend')
}

/** Returns what there is to know about someone wherever they are. */
export function describeTraits({ character, taste }: Person): Fact[] {
  const tune = getTune(taste)
  return [
    ...(tune ? [{ label: t('♪ Listening to', '♪ Hört gerade'), value: tune.title, detail: tune.artist }] : []),
    { label: t('★ By the way', '★ Übrigens'), value: t(...character.funFact) },
  ]
}
