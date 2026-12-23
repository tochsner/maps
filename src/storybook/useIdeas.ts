import { useCallback, useEffect, useRef, useState } from 'react'
import type { Text } from '../i18n'

const IDEAS = {
  person: ['Zoom in and click on a person to see where they are going tonight', 'Zoom hinein und klick auf einen Menschen, um zu sehen, wohin es heute Abend geht'],
  headphones: ['Find someone listening to music and click on them to listen along', 'Finde einen Menschen, der Musik hört, und klick, um mitzuhören'],
  volume: ['Turn up the volume to hear the city', 'Mach lauter, um die Stadt zu hören'],
  animal: ['Say hello to an animal: click on a duck, a cat or a swan', 'Sag einem Tier Hallo: Klick auf eine Ente, eine Katze oder einen Schwan'],
  tram: ['Click on a tram to ride along', 'Klick auf ein Tram, um mitzufahren'],
  legend: ['Find the purple books. Each one tells an old legend', 'Finde die violetten Bücher. Jedes erzählt eine alte Sage'],
  history: ['Find the green hourglasses to travel back in time', 'Finde die grünen Sanduhren und reise in der Zeit zurück'],
  concert: ['Get closer to a purple note to hear who is playing tonight', 'Geh näher an eine violette Note, um zu hören, wer heute Abend spielt'],
  cinema: ['Looking for a movie? Find a red popcorn icon', 'Lust auf einen Film? Such ein rotes Popcorn-Symbol'],
  neighborhood: ['What is going on in your neighborhood? Zoom in and have a look', 'Was ist in deinem Quartier los? Zoom hinein und schau nach'],
  music: ['Zoom in on a café or a bar until you hear its music', 'Zoom an ein Café oder eine Bar heran, bis du die Musik hörst'],
  postcard: ['Found a nice spot? Paint a postcard of it', 'Einen schönen Ort gefunden? Mal eine Postkarte davon'],
  time: ['Move the time in the settings and watch the light change', 'Verschieb in den Einstellungen die Zeit und schau zu, wie sich das Licht ändert'],
} satisfies Record<string, Text>

export type IdeaId = keyof typeof IDEAS

// need controls that small screens do not have
const IDEAS_FOR_LARGE_SCREENS: IdeaId[] = ['postcard', 'time']

export type Idea = { id: IdeaId; text: Text; isVisible: boolean; isDone: boolean }

const INTERVAL_MS = 30_000
const SHOW_MS = 9_000

type Options = {
  isActive: boolean
  isSmall: boolean
  /** Whether the sounds are off or low, which is then the first thing to suggest. */
  isQuiet: boolean
}

/** Suggests something to do from time to time. Ideas that nobody followed come back once all were shown. */
export function useIdeas({ isActive, isSmall, isQuiet }: Options) {
  const [waiting] = useState(() => {
    return (Object.keys(IDEAS) as IdeaId[])
      .map((id) => ({ id, luck: Math.random() }))
      .sort((a, b) => a.luck - b.luck)
      .map(({ id }) => id)
  })
  // the first one waits quietly until it is time for the next
  const [idea, setIdea] = useState({ id: waiting[0], isVisible: false, isDone: false })
  const shown = useRef(new Set([waiting[0]]))
  const done = useRef(new Set<IdeaId>())

  const isVisible = isActive && idea.isVisible
  useEffect(() => {
    if (!isActive) return
    const timer = setTimeout(
      () => {
        if (isVisible) return setIdea((current) => ({ ...current, isVisible: false }))
        const open = waiting.filter((other) => !done.current.has(other) && !(isSmall && IDEAS_FOR_LARGE_SCREENS.includes(other)))
        if (open.every((other) => shown.current.has(other))) shown.current.clear()
        const next = open.filter((other) => !shown.current.has(other))
        const id = isQuiet && next.includes('volume') ? 'volume' : next[0]
        if (!id) return
        shown.current.add(id)
        setIdea({ id, isVisible: true, isDone: false })
      },
      isVisible ? SHOW_MS : INTERVAL_MS - SHOW_MS,
    )
    return () => clearTimeout(timer)
  }, [isActive, isSmall, isQuiet, isVisible, waiting])

  /** Someone had the idea themselves. */
  const finishIdea = useCallback((id: IdeaId) => {
    done.current.add(id)
    setIdea((current) => (current.id === id ? { ...current, isVisible: false, isDone: true } : current))
  }, [])
  return { idea: { ...idea, text: IDEAS[idea.id], isVisible } as Idea, finishIdea }
}
