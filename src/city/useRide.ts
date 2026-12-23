import { useCallback, useEffect, useRef, useState } from 'react'
import { pickCharacter, type Character } from './characters'
import { pickGroup } from './groups'
import type { Position } from './geometry'
import { placeVehicle, type Vehicle } from './vehicles'

export type Ride = {
  vehicle: Vehicle
  /** Who sits in the next seat. */
  neighbor: Character
  /** Looking around leaves the vehicle out of sight, but does not end the ride. */
  isWatching: boolean
}

/** Moves the camera to a position within some milliseconds. */
type MoveCamera = (center: Position, durationMs: number, isBoarding: boolean) => void

const BOARDING_MS = 1800
const STEP_MS = 900

// the next step starts a bit before the last one ends, so that the camera never stops in between
const OVERLAP_MS = 250

// without animations, the view only changes now and then
const STILL_STEP_MS = 5000

/** Lets the camera travel along with a vehicle. */
export function useRide(vehicles: Vehicle[], moveCamera: MoveCamera) {
  const [ride, setRide] = useState<Ride | null>(null)
  const isBoarding = useRef(false)

  // the timetable is refreshed on the way, and always knows only the next few stops
  const refreshed = ride && vehicles.find(({ trip }) => trip.id === ride.vehicle.trip.id)
  if (ride && refreshed && refreshed !== ride.vehicle) setRide({ ...ride, vehicle: refreshed })

  const vehicle = ride?.isWatching ? ride.vehicle : null
  useEffect(() => {
    if (!vehicle) return
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer: ReturnType<typeof setTimeout>
    const step = () => {
      const duration = isStill ? 0 : isBoarding.current ? BOARDING_MS : STEP_MS
      // meets the vehicle where it will be by then
      const target = placeVehicle(vehicle, Date.now() + duration, 0)
      if (!target) return
      moveCamera(target.center, duration, isBoarding.current)
      isBoarding.current = false
      timer = setTimeout(step, isStill ? STILL_STEP_MS : duration - OVERLAP_MS)
    }
    step()
    return () => clearTimeout(timer)
  }, [vehicle, moveCamera])

  const start = useCallback((boarded: Vehicle) => {
    isBoarding.current = true
    const seat = placeVehicle(boarded, Date.now(), 0)?.center
    setRide({ vehicle: boarded, neighbor: pickCharacter(seat ? pickGroup(seat) : 'other'), isWatching: true })
  }, [])
  const stop = useCallback(() => setRide(null), [])
  const lookAround = useCallback(() => setRide((current) => (current?.isWatching ? { ...current, isWatching: false } : current)), [])
  const lookBack = useCallback(() => {
    isBoarding.current = true
    setRide((current) => current && { ...current, isWatching: true })
  }, [])
  return { ride, start, stop, lookAround, lookBack }
}
