/** Background music for cafés and bars, all of it by Kevin MacLeod. */
export type Song = { title: string; file: string }

export const CAFE_SONGS: Song[] = [
  { title: 'Bossa Antigua', file: 'cafe-1' },
  { title: 'Lobby Time', file: 'cafe-2' },
  { title: 'Smooth Lovin', file: 'cafe-3' },
  { title: 'Samba Isobel', file: 'cafe-4' },
  { title: 'Airport Lounge', file: 'cafe-5' },
  { title: 'Local Forecast - Elevator', file: 'cafe-6' },
  { title: 'Shades of Spring', file: 'cafe-7' },
  { title: 'Carefree', file: 'cafe-8' },
  { title: 'Easy Lemon', file: 'cafe-9' },
  { title: 'Fretless', file: 'cafe-10' },
  { title: 'Almost Bliss', file: 'cafe-11' },
  { title: 'Porch Swing Days', file: 'cafe-12' },
]

export const BAR_SONGS: Song[] = [
  { title: 'Backbay Lounge', file: 'bar-1' },
  { title: 'George Street Shuffle', file: 'bar-2' },
  { title: 'Cool Vibes', file: 'bar-3' },
  { title: 'Backed Vibes Clean', file: 'bar-4' },
  { title: 'Dances and Dames', file: 'bar-5' },
  { title: 'Bass Vibes', file: 'bar-6' },
]

export const SONGS = [...CAFE_SONGS, ...BAR_SONGS]
