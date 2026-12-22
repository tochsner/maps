import { createPaintFilter, getEdgeColor } from './paint'

const INK = '#7d625f'
const SIZE = 200

const LIT_WINDOW = '#ffdf8a'
const DARK_WINDOW = '#71819a'

/** Paints watercolors for a children's book, cut out of paper. Shapes are SVG. */
export class Pen {
  private readonly isNight: boolean
  private shapes = ''
  private lights = ''

  constructor(isNight: boolean) {
    this.isNight = isNight
  }

  rect(x: number, y: number, width: number, height: number, color: string) {
    return this.path(`M${x} ${y}h${width}v${height}h${-width}z`, color)
  }

  circle(x: number, y: number, radius: number, color: string) {
    this.shapes += `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}" stroke="${getEdgeColor(color)}"/>`
    return this
  }

  /** A shape whose outline is closed. */
  path(data: string, color: string) {
    this.shapes += `<path d="${data}" fill="${color}" stroke="${getEdgeColor(color)}"/>`
    return this
  }

  line(data: string, color = INK, width = 2.5) {
    this.shapes += `<path d="${data}" fill="none" stroke="${color}" stroke-width="${width}"/>`
    return this
  }

  /** A pointed roof above a wall that starts at x, y. */
  roof(x: number, y: number, width: number, height: number, color: string) {
    return this.path(`M${x - 4} ${y}L${x + width / 2} ${y - height}L${x + width + 4} ${y}z`, color)
  }

  dome(x: number, y: number, width: number, height: number, color: string) {
    return this.path(`M${x} ${y}C${x} ${y - height * 1.3} ${x + width} ${y - height * 1.3} ${x + width} ${y}z`, color)
  }

  /** Windows in a row, which are lit at night. */
  windows(x: number, y: number, count: number, spacing: number, width = 7, height = 12) {
    for (let i = 0; i < count; i++) {
      const left = x + i * spacing
      this.lights += `<path d="M${left} ${y + height}v${-height + width / 2}a${width / 2} ${width / 2} 0 0 1 ${width} 0v${height - width / 2}z"/>`
    }
    return this
  }

  clock(x: number, y: number, radius: number, color = '#fdf6e0') {
    return this.circle(x, y, radius, color).line(`M${x} ${y}v${-radius * 0.65}M${x} ${y}h${radius * 0.45}`, INK, 2.5)
  }

  toUrl() {
    const filter = createPaintFilter('paint', { width: SIZE, height: SIZE, wobble: 6, margin: 2.5, isNight: this.isNight })
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE * 2}" height="${SIZE * 2}" viewBox="0 0 ${SIZE} ${SIZE}">
${filter}
<g filter="url(#paint)" stroke-width="1.300" stroke-linejoin="round" stroke-linecap="round">${this.shapes}</g>
<g fill="${this.isNight ? LIT_WINDOW : DARK_WINDOW}" fill-opacity="0.900">${this.lights}</g>
</svg>`
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }
}
