type Paper = {
  width: number
  height: number
  /** How far edges wander, in units of the drawing. */
  wobble: number
  /** How far the paper shows around the drawing. */
  margin: number
  isNight?: boolean
}

const PAPER = '#fffaf0'

/** Returns an SVG filter that makes flat shapes look like watercolors that were cut out of paper. */
export function createPaintFilter(id: string, { width, height, wobble, margin, isNight = false }: Paper) {
  // the moon takes most of the color
  const light = isNight ? '0.6 0 0 0 0  0 0.62 0 0 0  0 0 0.8 0 0  0 0 0 1 0' : '1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0'
  return `<filter id="${id}" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="waves"/>
<feDisplacementMap in="SourceGraphic" in2="waves" scale="${wobble}" result="drawing"/>
<feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="4" seed="11"/>
<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.700 0 0 0 -0.620" result="pale"/>
<feComposite in="pale" in2="drawing" operator="in" result="washes"/>
<feMorphology in="drawing" operator="dilate" radius="${margin}"/><feGaussianBlur stdDeviation="${margin / 3}" result="wide"/>
<feFlood flood-color="${PAPER}" flood-opacity="0.850"/><feComposite in2="wide" operator="in" result="sheet"/>
<feMerge result="page"><feMergeNode in="sheet"/><feMergeNode in="drawing"/><feMergeNode in="washes"/></feMerge>
<feColorMatrix in="page" values="${light}"/>
</filter>`
}

/** Returns the darker tone that gathers at the edge of a color as it dries. */
export function getEdgeColor(color: string) {
  const channels = [1, 3, 5].map((i) => Number.parseInt(color.slice(i, i + 2), 16))
  const shadow = [70, 52, 88]
  return `#${channels.map((value, i) => Math.round(value * 0.72 + shadow[i] * 0.28).toString(16).padStart(2, '0')).join('')}`
}
