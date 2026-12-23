import { IconLayer, TextLayer } from '@deck.gl/layers'
import { t } from '../i18n'
import { Pen } from '../storybook/Pen'
import { AnimatedLayer } from './AnimatedLayer'
import { BUBBLE_STYLE, getPop, type Bubble } from './bubbles'
import { ANSWERS, CRITTER_DRAWINGS, CRITTERS, isOut, MOTIONS, placeCritter, type Critter } from './critters'
import { getLuck } from './luck'

/** An animal that someone clicked on. */
export type Greeting = { critter: Critter; at: number }

type Props = { isNight: boolean; isWarm: boolean; greeting: Greeting | null }

/** One of the two pictures of something, of which only one is visible at a time. */
type Frame = { critter: Critter; frame: 0 | 1; isVisible: boolean }

const MIN_PIXELS = 22
const MAX_PIXELS = 130

const SPEECH_MS = 2600
const JUMP_MS = 380
const JUMP_COUNT = 2
const JUMP_PIXELS = 16

const ROCK_MS = 700
const ROCK_DEGREES = 3

const BLINK_EVERY_MS = 4300
const BLINK_MS = 180
const TWINKLE_MS = 1100

const urls = new Map<string, string>()

function getDrawing({ kind }: Critter, frame: 0 | 1, isNight: boolean) {
  const id = `${kind}-${frame}-${isNight}`
  const url = urls.get(id) ?? CRITTER_DRAWINGS[kind](new Pen(isNight), frame).toUrl()
  urls.set(id, url)
  return { id, url, width: 400, height: 400, anchorY: 372 }
}

/** Animals, boats and other small things to discover, some of which drift around, blink or answer. */
export class CritterLayer extends AnimatedLayer<Props> {
  static layerName = 'CritterLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches

  renderLayers() {
    const { isNight, isWarm } = this.props
    const now = this.isStill ? 0 : this.state.now
    const critters = CRITTERS.filter((critter) => isOut(critter, isNight, isWarm))
    return [
      new IconLayer<Frame>(this.getSubLayerProps({ id: 'drawings' }), {
        // both pictures are always there, so that none has to load in the middle of a blink
        data: critters.flatMap((critter): Frame[] => {
          const current = this.getFrame(critter, now)
          return [0, 1].map((frame) => ({ critter, frame: frame as 0 | 1, isVisible: frame === current }))
        }),
        getPosition: ({ critter }) => placeCritter(critter, now),
        getIcon: ({ critter, frame }) => getDrawing(critter, frame, isNight),
        getColor: ({ isVisible }) => [0, 0, 0, isVisible ? 255 : 0],
        getSize: ({ critter }) => critter.meters,
        getAngle: ({ critter }) => this.getAngle(critter, now),
        getPixelOffset: ({ critter }) => [0, -this.getJump(critter)],
        sizeUnits: 'meters',
        sizeMinPixels: MIN_PIXELS,
        sizeMaxPixels: MAX_PIXELS,
      }),
      this.renderAnswer(now),
    ]
  }

  private getFrame(critter: Critter, now: number): 0 | 1 {
    const motion = MOTIONS[critter.kind]
    const shifted = now + getLuck(critter.position[0]) * BLINK_EVERY_MS
    if (motion.isTwinkling) return Math.floor(shifted / TWINKLE_MS) % 2 === 0 ? 0 : 1
    return motion.isBlinking && !this.isStill && shifted % BLINK_EVERY_MS < BLINK_MS ? 1 : 0
  }

  /** Lets everything that swims rock on the waves. */
  private getAngle({ kind, position }: Critter, now: number) {
    return MOTIONS[kind].isSwimming ? Math.sin(now / ROCK_MS + position[0] * 1000) * ROCK_DEGREES : 0
  }

  private getJump(critter: Critter) {
    const { greeting } = this.props
    if (this.isStill || greeting?.critter !== critter) return 0
    const age = this.state.now - greeting.at
    if (age < 0 || age > JUMP_MS * JUMP_COUNT) return 0
    return Math.abs(Math.sin((age / JUMP_MS) * Math.PI)) * JUMP_PIXELS
  }

  private renderAnswer(now: number) {
    const { greeting } = this.props
    const age = greeting ? this.state.now - greeting.at : SPEECH_MS
    if (!greeting || age < 0 || age >= SPEECH_MS) return null

    const { critter } = greeting
    const pixels = critter.meters / this.context.viewport.metersPerPixel
    const height = Math.min(Math.max(pixels, MIN_PIXELS), MAX_PIXELS)
    return new TextLayer<Bubble>(this.getSubLayerProps({ id: 'answer' }), {
      ...BUBBLE_STYLE,
      data: [{ position: placeCritter(critter, now), text: t(...ANSWERS[critter.kind]), scale: this.isStill ? 1 : getPop(age, SPEECH_MS) }],
      getPixelOffset: [0, -height - this.getJump(critter) - 12],
    })
  }
}
