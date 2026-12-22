import { t } from '../i18n'
import { useEffect, useRef } from 'react'
import { VIDEO_HEIGHT, VIDEO_WIDTH } from './placeCards'

const PLAYER_ORIGIN = 'https://www.youtube-nocookie.com'
const STEP_MS = 100

// the part of the way to the new volume that is covered in each step
const FADE = 0.12

type Props = {
  youtubeId: string
  title: string
  /** From 0 to 100, changes fade in and out. */
  volume: number
  startSeconds: number
}

export function VideoPlayer({ youtubeId, title, volume, startSeconds }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const targetVolume = useRef(volume)
  useEffect(() => {
    targetVolume.current = volume
  }, [volume])

  useEffect(() => {
    let isReady = false
    let isMuted = true
    let current = 0
    let sent = -1

    const send = (message: object) =>
      frame.current?.contentWindow?.postMessage(JSON.stringify(message), PLAYER_ORIGIN)
    const command = (func: string, ...args: unknown[]) => send({ event: 'command', func, args })

    // the player answers once it listens to commands
    const receive = ({ source, origin }: MessageEvent) => {
      if (origin === PLAYER_ORIGIN && source === frame.current?.contentWindow) isReady = true
    }

    const step = () => {
      if (!isReady) return send({ event: 'listening', id: youtubeId, channel: 'widget' })
      // browsers refuse to play sound before the first click or key press on the page
      if (!navigator.userActivation?.hasBeenActive) return

      const target = document.hidden ? 0 : targetVolume.current
      current = Math.abs(target - current) < 0.5 ? target : current + (target - current) * FADE

      // only sends changes, so that the controls of the player keep working
      const next = Math.round(current)
      if (next !== sent) command('setVolume', next)
      sent = next
      if (isMuted) command('unMute')
      isMuted = false
    }

    window.addEventListener('message', receive)
    const timer = setInterval(step, STEP_MS)
    return () => {
      window.removeEventListener('message', receive)
      clearInterval(timer)
    }
  }, [youtubeId])

  return (
    <iframe
      ref={frame}
      // starts silently, because the volume can only be set once it plays
      src={`${PLAYER_ORIGIN}/embed/${youtubeId}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1&start=${startSeconds}&origin=${encodeURIComponent(location.origin)}`}
      title={t(`Video of ${title}`, `Video zu ${title}`)}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      allow="autoplay; encrypted-media; fullscreen"
      // YouTube refuses to play without a referrer
      referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}
