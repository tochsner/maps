export type Box = { left: number; top: number; width: number; height: number }

export const ICON_SIZE = 34
export const CARD_WIDTH = 216
const GAP = 4

// YouTube asks for players of at least 200 by 200 pixels
export const VIDEO_WIDTH = 356
export const VIDEO_HEIGHT = 200
const CARD_PADDING = 10

/**
 * Finds a free spot next to its icon for each card, earlier cards first.
 * Cards without a free spot are null.
 */
export function placeCards(icons: { x: number; y: number }[], heights: number[]): (Box | null)[] {
  const taken = icons.map(({ x, y }) => ({
    left: x - ICON_SIZE / 2,
    top: y - ICON_SIZE / 2,
    width: ICON_SIZE,
    height: ICON_SIZE,
  }))
  return icons.map((icon, i) => {
    const spot = getSpots(icon, heights[i]).find((box) => !taken.some((other) => isOverlapping(box, other)))
    if (spot) taken.push(spot)
    return spot ?? null
  })
}

/** Lists the possible spots of a card, the preferred one first. */
export function getSpots({ x, y }: { x: number; y: number }, height: number): Box[] {
  const offset = ICON_SIZE / 2 + GAP
  const size = { width: CARD_WIDTH, height }
  return [
    { left: x + offset, top: y - ICON_SIZE / 2, ...size },
    { left: x - offset - CARD_WIDTH, top: y - ICON_SIZE / 2, ...size },
    { left: x - CARD_WIDTH / 2, top: y + offset, ...size },
    { left: x - CARD_WIDTH / 2, top: y - offset - height, ...size },
    { left: x + offset, top: y + ICON_SIZE / 2 - height, ...size },
    { left: x - offset - CARD_WIDTH, top: y + ICON_SIZE / 2 - height, ...size },
  ]
}

function isOverlapping(a: Box, b: Box) {
  return (
    a.left < b.left + b.width + GAP &&
    b.left < a.left + a.width + GAP &&
    a.top < b.top + b.height + GAP &&
    b.top < a.top + a.height + GAP
  )
}

/** Enlarges a card to fit a video, away from its icon and within the viewport. */
export function placeVideoCard(icon: { x: number; y: number }, card: Box, viewport: { width: number; height: number }): Box {
  const width = VIDEO_WIDTH + 2 * CARD_PADDING
  const height = card.height + VIDEO_HEIGHT + CARD_PADDING
  const isLeft = card.left + card.width < icon.x
  const isAbove = card.top + card.height < icon.y
  return {
    left: clamp(isLeft ? card.left + card.width - width : card.left, viewport.width - width),
    top: clamp(isAbove ? card.top + card.height - height : card.top, viewport.height - height),
    width,
    height,
  }
}

function clamp(value: number, max: number) {
  return Math.max(GAP, Math.min(value, max - GAP))
}
