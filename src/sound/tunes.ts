/** A song that people on the street listen to. */
export type Tune = {
  title: string
  artist: string
  /** An official preview of about 30 seconds. */
  previewUrl: string
  /** Where to hear all of it. */
  url: string
}

let tunes: Tune[] = []

/** Loads the songs once. Until then, nobody is listening to anything. */
export async function loadTunes() {
  try {
    const response = await fetch('/api/tunes')
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    tunes = await response.json()
  } catch (error) {
    console.warn('Could not load the songs of the people:', error)
  }
}

/** Returns the song for a taste from 0 to 1, which stays the same for as long as the page is open. */
export function getTune(taste: number | undefined): Tune | undefined {
  return taste === undefined ? undefined : tunes[Math.floor(taste * tunes.length)]
}
