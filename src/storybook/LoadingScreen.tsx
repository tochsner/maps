import { useEffect, useState } from 'react'
import { t, type Text } from '../i18n'
import { LANDMARKS } from './landmarks'
import { Pen } from './Pen'
import './loading.css'

const LINES: Text[] = [
  ['Waking up the trams…', 'Die Trams werden geweckt…'],
  ['Asking the lake for its temperature…', 'Der See misst seine Temperatur…'],
  ['Handing out umbrellas…', 'Regenschirme werden verteilt…'],
  ['Buttering the popcorn…', 'Das Popcorn wird gebuttert…'],
  ['Tuning the concert pianos…', 'Die Konzertflügel werden gestimmt…'],
  ['Teaching the pigeons their routes…', 'Die Tauben lernen ihre Routen…'],
  ['Winding the church clocks…', 'Die Kirchenuhren werden aufgezogen…'],
]
const LINE_MS = 1800

const SKYLINE = ['fraumuenster', 'bears', 'grossmuenster', 'basel-muenster', 'zytglogge']

type Props = {
  /** From 0 to 1. */
  progress: number
  isNight: boolean
}

/** A page of the storybook that covers the map until the city is ready. */
export function LoadingScreen({ progress, isNight }: Props) {
  const [line, setLine] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setLine((value) => (value + 1) % LINES.length), LINE_MS)
    return () => clearInterval(timer)
  }, [])

  const [drawings] = useState(() => {
    return SKYLINE.map((id) => ({ id, url: LANDMARKS.find((landmark) => landmark.id === id)!.draw(new Pen(isNight)).toUrl() }))
  })

  return (
    <div className={`loading-screen ${progress >= 1 ? 'loading-done' : ''}`} role="status">
      <div className="loading-skyline">
        {drawings.map(({ id, url }, i) => (
          <img key={id} src={url} alt="" style={{ animationDelay: `${i * 0.14}s` }} />
        ))}
      </div>
      <div className="loading-track">
        <svg className="loading-tram" viewBox="0 0 120 50" style={{ left: `${Math.min(progress, 1) * 100}%` }} aria-hidden="true">
          <path d="M8 10q0-6 8-6h82q14 2 16 24v10q0 4-5 4H13q-5 0-5-5z" fill="#5b8fb0" />
          <path d="M8 27h106v5H8z" fill="#fffaf0" />
          <path d="M18 11h16v12H18zM40 11h16v12H40zM62 11h16v12H62z" fill="#ffe3a0" />
          <circle cx="30" cy="43" r="5" fill="#4a4a63" />
          <circle cx="88" cy="43" r="5" fill="#4a4a63" />
          <circle cx="92" cy="17" r="6.500" fill="#fff" />
          <circle cx="106" cy="19" r="6.500" fill="#fff" />
          <circle cx="94" cy="17" r="2.800" fill="#2f2838" />
          <circle cx="108" cy="19" r="2.800" fill="#2f2838" />
        </svg>
      </div>
      <p>{t(...LINES[line])}</p>
    </div>
  )
}
