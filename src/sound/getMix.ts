import type { Viewport } from '@deck.gl/core'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { getDistance, type Position } from '../city/geometry'
import type { Place, PlaceKind } from '../city/places'
import { getCurrentLeg, placeVehicle, type Vehicle } from '../city/vehicles'
import type { Mix } from './Soundscape'

// stations fade in between these zooms, and the weather gets louder
const FIRST_ZOOM = 15
const FULL_ZOOM = 17

// everything else can only be heard from nearby
const FIRST_NEARBY_ZOOM = 17.6
const FULL_NEARBY_ZOOM = 18.6

// music gets louder all the way down to the door
const FULL_MUSIC_ZOOM = 19.6

// where to look for water, in pixels from the center
const SAMPLE_SPACING = 70
const SAMPLES = [-2, -1, 0, 1, 2]

const MUSIC_KINDS: PlaceKind[] = ['cafe', 'icecream', 'restaurant', 'bar']
const TALKATIVE_KINDS: PlaceKind[] = ['restaurant', 'takeaway']
const PLACE_METERS = 30
const MUSIC_METERS = 22
const AUDIBLE_METERS = 70
const FULL_VOICES = 5
const TRAM_METERS = 70
const TRAIN_METERS = 130
const STATION_METERS = 170

// how present a vehicle is at least while it moves through the view
const IN_SIGHT = 0.3

// in meters per second, a lighter breeze makes no sound
const FIRST_WIND = 4
const FULL_WIND = 13

type Surroundings = {
  viewport: Viewport
  map: MapLibreMap | undefined
  places: Place[]
  vehicles: Vehicle[]
  stations: Position[]
  rain: number
  windSpeed: number
}

/** Finds out what there is to hear around the center of the view. */
export function getMix({ viewport, map, places, vehicles, stations, rain, windSpeed }: Surroundings): Mix {
  const { longitude, latitude, zoom } = viewport as Viewport & { longitude: number; latitude: number }
  const presence = getShare(zoom, FIRST_ZOOM, FULL_ZOOM)
  const nearby = getShare(zoom, FIRST_NEARBY_ZOOM, FULL_NEARBY_ZOOM)
  const indoors = 0.08 + 0.92 * getShare(zoom, FIRST_NEARBY_ZOOM, FULL_MUSIC_ZOOM) ** 2
  const outdoors = 0.5 + 0.5 * presence

  const center: Position = [longitude, latitude]
  const getCloseness = (position: Position, reach: number) => Math.exp(-getDistance(center, position) / reach)
  const isNearDoors = zoom >= FIRST_NEARBY_ZOOM
  const voices = places
    .filter(({ isOpen, kind }) => isNearDoors && isOpen && TALKATIVE_KINDS.includes(kind))
    .reduce((sum, place) => sum + getCloseness([place.longitude, place.latitude], PLACE_METERS), 0)
  const source = findMusicSource(viewport, places)
  const music = source ? indoors * getCloseness([source.longitude, source.latitude], MUSIC_METERS) : 0
  const station = Math.max(0, ...stations.map((position) => getCloseness(position, STATION_METERS)))
  const water = map && nearby > 0 ? findWater(map, viewport) : { river: 0, lake: 0 }
  return {
    river: nearby * water.river,
    lake: nearby * water.lake,
    tram: nearby * findVehicle(vehicles, 'tram', viewport, (position) => getCloseness(position, TRAM_METERS)),
    train: nearby * findVehicle(vehicles, 'train', viewport, (position) => getCloseness(position, TRAIN_METERS)),
    cafe: source?.kind === 'bar' ? 0 : music,
    bar: source?.kind === 'bar' ? music : 0,
    // the crowd in a station is always audible
    voices: Math.max(indoors * Math.min(voices / FULL_VOICES, 1), presence * station * 0.7),
    station: presence * station,
    rain: outdoors * rain,
    wind: outdoors * getShare(windSpeed, FIRST_WIND, FULL_WIND),
    // each stroke knows how far away it is
    bells: 1,
  }
}

/** Returns the open place closest to the center, whose music can be heard. Two songs at once are no music. */
export function findMusicSource(viewport: Viewport, places: Place[]): Place | null {
  const { longitude, latitude, zoom } = viewport as Viewport & { longitude: number; latitude: number }
  if (zoom < FIRST_NEARBY_ZOOM) return null

  let source: Place | null = null
  let closest = AUDIBLE_METERS
  for (const place of places) {
    if (!place.isOpen || !MUSIC_KINDS.includes(place.kind)) continue
    const meters = getDistance([longitude, latitude], [place.longitude, place.latitude])
    if (meters < closest) {
      source = place
      closest = meters
    }
  }
  return source
}

/** Returns how far a value is on its way between two others, from 0 to 1. */
function getShare(value: number, from: number, to: number) {
  return Math.min(Math.max((value - from) / (to - from), 0), 1)
}

/** Returns how close the closest vehicle is that is in view and on its way. */
function findVehicle(vehicles: Vehicle[], type: 'tram' | 'train', viewport: Viewport, getCloseness: (position: Position) => number) {
  const now = Date.now()
  const [west, south, east, north] = viewport.getBounds()
  let closest = 0
  for (const vehicle of vehicles) {
    if (vehicle.trip.type !== type) continue

    const leg = getCurrentLeg(vehicle, now)
    const isMoving = leg && now > leg.departure && now < leg.arrival
    const center = isMoving && placeVehicle(vehicle, now, 0)?.center
    if (!center || center[0] < west || center[0] > east || center[1] < south || center[1] > north) continue
    // whatever is in sight can be heard
    closest = Math.max(closest, getCloseness(center), IN_SIGHT)
  }
  return closest
}

/** Returns how much of the area around the center is water, where a part is enough for the full sound. */
function findWater(map: MapLibreMap, { width, height }: Viewport) {
  const layers = ['water'].filter((id) => map.getLayer(id))
  let river = 0
  let lake = 0
  for (const x of SAMPLES) {
    for (const y of SAMPLES) {
      const point: [number, number] = [width / 2 + x * SAMPLE_SPACING, height / 2 + y * SAMPLE_SPACING]
      const [feature] = layers.length > 0 ? map.queryRenderedFeatures(point, { layers }) : []
      if (feature?.properties.class === 'river') river++
      else if (feature?.properties.class === 'lake') lake++
    }
  }
  const enough = SAMPLES.length ** 2 / 3
  return { river: Math.min(river / enough, 1), lake: Math.min(lake / enough, 1) }
}
