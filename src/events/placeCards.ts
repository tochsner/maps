export type Box = { left: number; top: number; width: number; height: number }

export const ICON_SIZE = 34
export const CARD_WIDTH = 216
const GAP = 4

// YouTube asks for players of at least 200 by 200 pixels
export const VIDEO_WIDTH = 356
export const VIDEO_HEIGHT = 200
const CARD_PADDING = 10

// space that the panels take up at the sides, unless the window is too narrow for a video between them
const PANELS = { left: 285, right: 305 }
const MIN_WIDTH_BETWEEN_PANELS = PANELS.left + PANELS.right + VIDEO_WIDTH + 2 * CARD_PADDING + 2 * GAP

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

/** Enlarges a card to fit a video, away from its icon and between the panels at the sides. */
export function placeVideoCard(icon: { x: number; y: number }, card: Box, viewport: { width: number; height: number }): Box {
  const width = VIDEO_WIDTH + 2 * CARD_PADDING
  const height = card.height + VIDEO_HEIGHT + CARD_PADDING
  const panels = viewport.width >= MIN_WIDTH_BETWEEN_PANELS ? PANELS : { left: 0, right: 0 }
  const isLeft = card.left + card.width < icon.x
  const isAbove = card.top + card.height < icon.y
  return {
    left: clamp(isLeft ? card.left + card.width - width : card.left, panels.left, viewport.width - panels.right - width),
    top: clamp(isAbove ? card.top + card.height - height : card.top, 0, viewport.height - height),
    width,
    height,
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min + GAP, Math.min(value, max - GAP))
}
