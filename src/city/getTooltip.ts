import type { PickingInfo } from '@deck.gl/core'
import type { Listing } from '../events/useListings'
import { t, untranslated, type Text } from '../i18n'
import { getPersonTint, getTintedPanel, TINTS } from '../tints'
import type { Aircraft } from './aircraft'
import { describeOrigin } from './countries'
import { translateCuisine } from './cuisines'
import { describeTrip } from './describeVehicle'
import { getDestination } from './destinations'
import { formatTime } from './format'
import { PLACE_COLORS } from './placeIcons'
import type { Dish, Place, PlaceKind } from './places'
import type { PlacedVehicle } from './vehicles'
import { getRemainingMeters, type Figure, type Gait, type Walker } from './walkers'

const KIND_NAMES: Record<PlaceKind, Text> = {
  restaurant: untranslated('Restaurant'),
  cafe: untranslated('Café'),
  bar: untranslated('Bar'),
  takeaway: untranslated('Takeaway'),
  icecream: ['Ice cream', 'Glace'],
  market: ['Christmas market', 'Weihnachtsmarkt'],
  rink: ['Ice rink', 'Eisbahn'],
  museum: untranslated('Museum'),
}

const DAY_MS = 86_400_000

/** Describes the vehicle, aircraft, place or person under the cursor. */
export function getTooltip({ layer, object }: PickingInfo, places: Place[], listings: Listing[], riddenId?: string) {
  if (!object) return null
  switch (layer?.id) {
    case 'places':
      return createTooltip(describePlace(object), PLACE_COLORS[(object as Place).kind])
    case 'vehicles':
      return createTooltip(describeVehicle(object, riddenId), (object as PlacedVehicle).vehicle.trip.color)
    case 'walkers':
      return createTooltip(describePerson(object, places, listings), getPersonTint(getPerson(object).character.name))
    case 'aircraft':
      return createTooltip(describeAircraft(object), TINTS.aircraft)
    default:
      return null
  }
}

function createTooltip(text: string, tint: string) {
  return { text, className: 'tooltip', style: { backgroundColor: getTintedPanel(tint) } }
}

function getPerson(object: Walker | Figure) {
  return 'person' in object ? object.person : object
}

const GAIT_NAMES: Record<Gait, Text> = {
  stroll: ['Strolling', 'Schlendert'],
  walk: ['Walking', 'Geht'],
  hurry: ['Hurrying', 'Eilt'],
  jog: ['Jogging', 'Joggt'],
  cycle: ['Cycling', 'Fährt Velo'],
}

/** Describes someone, who is a dot from afar and a figure from nearby. */
function describePerson(object: Walker | Figure, places: Place[], listings: Listing[]) {
  const { person, doing, chat } = 'person' in object ? object : { person: object }
  const { name, age, country, funFact } = person.character
  const profession = t(...person.character.profession)
  const isFollowed = 'street' in person && (person as Walker).course.kind === 'journey'
  const hint = isFollowed ? '' : `\n${t('Click to follow', 'Klicken zum Folgen')}`
  const activity = doing ? t(...doing) : (chat ? t('Has just met a friend', 'Hat gerade jemanden getroffen') : 'street' in person ? describeGoal(person as Walker, places, listings) : '')
  return `${name}, ${age}\n${describeOrigin(country)}${person.isTourist ? t(', on vacation', ', in den Ferien') : ''}\n${profession[0].toUpperCase()}${profession.slice(1)}\n${activity}\n★ ${t(...funFact)}${hint}`
}

function describeGoal(walker: Walker, places: Place[], listings: Listing[]) {
  const destination = getDestination(walker, places, listings)
  const event = destination?.event && `\n${destination.event.title}, ${destination.event.time}`
  const [gait, germanGait] = GAIT_NAMES[walker.gait]
  if (!destination) return t(`${gait} home`, `${germanGait} nach Hause`)
  const [name, germanName] = destination.name
  const hasArrived = walker.course.kind === 'journey' && getRemainingMeters(walker, Date.now()) <= 0
  if (hasArrived) return `${t(`Arrived: ${name}`, `Angekommen: ${germanName}`)}${event ?? ''}`
  return `${t(`${gait} to ${name} tonight`, `${germanGait} · Ziel heute Abend: ${germanName}`)}${event ?? ''}`
}

function describePlace({ name, germanName = name, kind, cuisine, isOpen, changesAt, dishes }: Place) {
  const isSoon = changesAt !== null && changesAt - Date.now() < DAY_MS
  const change = isSoon ? ` ${isOpen ? t('until', 'bis') : t('· opens at', '· öffnet um')} ${formatTime(changesAt)}` : ''
  return `${t(name, germanName)}\n${t(...KIND_NAMES[kind])}${cuisine && ` · ${t(...translateCuisine(cuisine))}`}\n${isOpen ? t('Open', 'Offen') : t('Closed', 'Geschlossen')}${change}${dishes ? describeMenu(dishes) : ''}`
}

// when the dishes were read from the websites
const MENU_DATE: Text = ['December 2026', 'Dezember 2026']

function describeMenu(dishes: Dish[]) {
  const lines = dishes.map(([name, francs]) => `· ${name}  ${francs.toFixed(2)}`)
  return `\n\n${t('On the menu', 'Auf der Karte')} (CHF, ${t(...MENU_DATE)})\n${lines.join('\n')}`
}

function describeVehicle({ vehicle }: PlacedVehicle, riddenId: string | undefined) {
  const { title, next, punctuality } = describeTrip(vehicle, Date.now())
  const { type, id } = vehicle.trip
  const hint = type === 'tram' && id !== riddenId && t('Click to ride along', 'Klicken zum Mitfahren')
  return [title, next, punctuality, hint].filter(Boolean).join('\n')
}

// slower changes of the altitude are part of level flight
const MIN_CLIMB_RATE = 1.5

function describeAircraft({ flight, model, altitudeMeters, climbRate, speed }: Aircraft) {
  const trend = climbRate > MIN_CLIMB_RATE ? t(', climbing', ', steigt') : climbRate < -MIN_CLIMB_RATE ? t(', descending', ', sinkt') : ''
  const altitude = Math.round(altitudeMeters / 50) * 50
  return `${[flight || t('Aircraft', 'Flugzeug'), model].filter(Boolean).join(' · ')}\n${t(`${altitude} m up`, `${altitude} m hoch`)}${trend}\n${Math.round(speed * 3.6)} km/h`
}
