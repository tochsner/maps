export type PlaceKind = 'restaurant' | 'cafe' | 'bar' | 'takeaway' | 'icecream' | 'market' | 'rink' | 'museum'

const SIGHTS: PlaceKind[] = ['market', 'rink', 'museum']

/** Tells whether a place is worth a visit for something else than food and drinks. */
export function isSight({ kind }: Place) {
  return SIGHTS.includes(kind)
}

export type Dish = [name: string, francs: number]

export type Place = {
  id: number
  kind: PlaceKind
  name: string
  /** Only if it differs. */
  germanName?: string
  cuisine: string
  longitude: number
  latitude: number
  isOpen: boolean
  /** Timestamp at which it closes or opens next, if known. */
  changesAt: number | null
  /** A few main dishes, if the menu is known. */
  dishes?: Dish[]
}
