/** Returns a number from 0 to 1 that looks random, but is always the same for a seed. */
export function getLuck(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}
