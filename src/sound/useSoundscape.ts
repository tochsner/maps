import { useEffect, useRef, type RefObject } from 'react'
import type { Viewport } from '@deck.gl/core'
import type { MapRef } from 'react-map-gl/maplibre'
import { BELLS, findStrokes } from '../city/bells'
import { getDistance, type Position } from '../city/geometry'
import type { Place } from '../city/places'
import { findMusicSource, getMix } from './getMix'
import type { Vehicle } from '../city/vehicles'
import { Soundscape } from './Soundscape'

const UPDATE_MS = 500

// concerts, trailers and headphones come first
const DUCKED = 0.12

// how far bells carry
const BELL_METERS = 350
const FIRST_BELL_ZOOM = 14

type Options = {
  isEnabled: boolean
  /** Called with the place whose music can be heard, or null. */
  onMusic: (place: Place | null) => void
  /** From 0 to 2, where 1 is the usual one. */
  volume: number
  /** Whether something else plays, for which everything around gets quiet. */
  isHushed: boolean
  viewport: Viewport | null
  map: RefObject<MapRef | null>
  places: Place[]
  vehicles: Vehicle[]
  stations: Position[]
  /** From 0 to 1. */
  rain: number
  /** Meters per second. */
  windSpeed: number
}

/** Plays what there is to hear around the center of the map. */
export function useSoundscape(options: Options) {
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })

  const { isEnabled, onMusic } = options
  useEffect(() => {
    if (!isEnabled) return
    let soundscape: Soundscape | undefined
    let planned = Date.now()

    const update = () => {
      // browsers block sound until the first click or key
      if (!navigator.userActivation?.hasBeenActive) return
      soundscape ??= new Soundscape()
      soundscape.setActive(!document.hidden)

      const { viewport, map, places, vehicles, stations, rain, windSpeed, volume, isHushed } = latest.current
      if (!viewport) return
      const mix = getMix({ viewport, map: map.current?.getMap(), places, vehicles, stations, rain, windSpeed })
      soundscape.setMix(mix)
      onMusic(volume > 0 && !isHushed ? findMusicSource(viewport, places) : null)
      soundscape.setVolume(volume * (isHushed ? DUCKED : 1))
      planned = planBells(soundscape, viewport, planned)
    }
    const timer = setInterval(update, UPDATE_MS)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
      soundscape?.close()
      onMusic(null)
    }
  }, [isEnabled, onMusic])
}

/** Plans the strokes until a bit after the next update, and returns until when. */
function planBells(soundscape: Soundscape, viewport: Viewport, planned: number) {
  const now = Date.now()
  const until = now + 2 * UPDATE_MS
  if (viewport.zoom < FIRST_BELL_ZOOM) return until

  const { longitude, latitude } = viewport as Viewport & { longitude: number; latitude: number }
  for (const bell of BELLS) {
    const closeness = Math.exp(-getDistance([longitude, latitude], bell.position) / BELL_METERS)
    for (const { startsAt, pitch } of findStrokes(bell, Math.max(planned, now), until)) {
      soundscape.strikeBell(pitch, (startsAt - now) / 1000, closeness)
    }
  }
  return until
}
