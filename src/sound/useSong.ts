import { useEffect, useRef } from 'react'
import type { Tune } from './tunes'

// as loud as headphones that someone shares with you
const LOUDNESS = 0.45

type Options = { song: Tune | undefined; isPaused: boolean; volume: number }

/** Plays a song again and again, until there is another one or none. */
export function useSong({ song, isPaused, volume }: Options) {
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!song) return
    const player = new Audio(song.previewUrl)
    player.loop = true
    audio.current = player
    return () => {
      player.pause()
      audio.current = null
    }
  }, [song])

  useEffect(() => {
    if (audio.current) audio.current.volume = Math.min(LOUDNESS * volume, 1)
  }, [song, volume])

  useEffect(() => {
    const player = audio.current
    if (!player) return
    if (isPaused) player.pause()
    // it may be replaced before it starts
    else player.play().catch((error: Error) => error.name !== 'AbortError' && console.warn('Could not play a song:', error))
  }, [song, isPaused])
}
