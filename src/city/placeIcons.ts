import type { PlaceKind } from './places'

export const PLACE_COLORS: Record<PlaceKind, string> = {
  restaurant: '#e8893a',
  cafe: '#a9714b',
  bar: '#c94f8a',
  takeaway: '#d9a514',
  icecream: '#4fb3bf',
  market: '#2e8b57',
  rink: '#3f8fd9',
  museum: '#6a6fc0',
}
const CLOSED_COLOR = '#8a8f9c'

const SYMBOLS: Record<PlaceKind, string> = {
  // fork and knife
  restaurant: '<path d="M20 14v10a5 5 0 0 0 4 5v21h3V29a5 5 0 0 0 4-5V14h-2.500v9h-2V14h-2.500v9h-2V14zM41 14c-4 2-6 7-6 13v6h4v17h3.500V14z"/>',
  // steaming cup
  cafe: '<path d="M17 28h24v3h3a6 6 0 0 1 0 12h-4a10 10 0 0 1-9 6h-4a10 10 0 0 1-10-10zm24 6v5h3a2.500 2.500 0 0 0 0-5zM24 15q4 4 0 9h3q4-5 0-9zM32 15q4 4 0 9h3q4-5 0-9z"/>',
  // cocktail glass
  bar: '<path d="M15 16h34L34 34v11h7v4H23v-4h7V34zm8 4 4 5h10l4-5z"/>',
  // burger
  takeaway: '<path d="M15 29a17 13 0 0 1 34 0zM14 32h36v5H14zM15 40h34v3a6 6 0 0 1-6 6H21a6 6 0 0 1-6-6z"/>',
  // fir tree
  market: '<path d="M32 10 21 25h5l-8 11h5l-8 11h14v7h6v-7h14l-8-11h5l-8-11h5z"/>',
  // ice skate
  rink: '<path d="M21 13h12v14l13 5a5 5 0 0 1 3 5v4H21zM17 47h34a4 4 0 0 0 3-3h2a6 6 0 0 1-6 6H17zM24 41h4v7h-4zM41 41h4v7h-4z"/>',
  // temple
  museum: '<path d="M32 13 50 23v4H14v-4zM17 29h5v14h-5zM29.500 29h5v14h-5zM42 29h5v14h-5zM14 45h36v5H14z"/>',
  // cone
  icecream: '<path d="M21 30a11 11 0 1 1 22 0zM22 33h20L32 53z"/>',
}

/** Returns a round icon for a place, which is gray while it is closed. */
export function getPlaceIcon(kind: PlaceKind, isOpen: boolean) {
  const color = isOpen ? PLACE_COLORS[kind] : CLOSED_COLOR
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="${color}" stroke="#fff" stroke-width="4"/><g fill="#fff">${SYMBOLS[kind]}</g></svg>`
  return {
    id: `${kind}-${isOpen}`,
    url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: 64,
    height: 64,
  }
}
