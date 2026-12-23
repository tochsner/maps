import type { PickingInfo } from '@deck.gl/core'
import type { Listing } from '../events/useListings'
import { t, untranslated, type Text } from '../i18n'
import { getPersonTint, getTintedPanel, TINTS } from '../tints'
import type { Aircraft } from './aircraft'
import { translateCuisine } from './cuisines'
import { describeActivity, describeBackground, describeTraits, type Fact } from './describePerson'
import { describeTrip } from './describeVehicle'
import { formatTime } from './format'
import { PLACE_COLORS } from './placeIcons'
import type { Dish, Place, PlaceKind } from './places'
import type { PlacedVehicle } from './vehicles'
import type { Figure, Walker } from './walkers'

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
export function getTooltip(info: PickingInfo, places: Place[], listings: Listing[], riddenId?: string) {
  const { layer, object } = info
  if (!object) return null
  const createTooltip = (html: string, tint: string) => ({
    html,
    className: 'tooltip',
    style: { backgroundColor: getTintedPanel(tint), translate: getShift(info) },
  })
  switch (layer?.id) {
    case 'places':
      return createTooltip(formatText(describePlace(object)), PLACE_COLORS[(object as Place).kind])
    case 'vehicles':
      return createTooltip(formatText(describeVehicle(object, riddenId)), (object as PlacedVehicle).vehicle.trip.color)
    case 'walkers':
      return createTooltip(describePerson(object, places, listings), getPersonTint(getPerson(object).character.name))
    case 'aircraft':
      return createTooltip(formatText(describeAircraft(object)), TINTS.aircraft)
    default:
      return null
  }
}

/** Lets a tooltip open towards the middle of the map, so that it does not run over the edge. */
function getShift({ x, y, viewport }: PickingInfo) {
  if (!viewport) return '0 0'
  return `${x > viewport.width / 2 ? '-100%' : '0'} ${y > viewport.height / 2 ? '-100%' : '0'}`
}

/** Makes the first line of a text its title. */
function formatText(text: string) {
  const [title, ...lines] = text.split('\n')
  return `<h3>${escape(title)}</h3><p>${escape(lines.join('\n'))}</p>`
}

/** Keeps names from the internet from being read as HTML. */
function escape(text: string) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function getPerson(object: Walker | Figure) {
  return 'person' in object ? object.person : object
}

/** Describes someone, who is a dot from afar and a figure from nearby. */
function describePerson(object: Walker | Figure, places: Place[], listings: Listing[]) {
  const person = getPerson(object)
  const { name, age } = person.character
  const activity = describeActivity(object, places, listings)
  const facts = [...(activity ? [activity] : []), ...describeTraits(person)]
  const isFollowed = 'street' in person && (person as Walker).course.kind === 'journey'
  const hint = isFollowed ? '' : `<footer>${t('Click to follow', 'Klicken zum Folgen')}</footer>`
  return `<h3>${escape(name)} <small>${age}</small></h3><p>${escape(describeBackground(person))}</p><dl>${facts.map(formatFact).join('')}</dl>${hint}`
}

function formatFact({ label, value, detail }: Fact) {
  return `<dt>${escape(label)}</dt><dd>${escape(value)}${detail ? `<small>${escape(detail)}</small>` : ''}</dd>`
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
