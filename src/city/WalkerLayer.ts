import { IconLayer, ScatterplotLayer, TextLayer } from '@deck.gl/layers'
import { findCity } from '../cities'
import { ZOOMS } from '../zooms'
import { IS_SANTA_TIME } from '../season'
import { AnimatedLayer } from './AnimatedLayer'
import { BUBBLE_STYLE, getPop, type Bubble } from './bubbles'
import { COLD_DEGREES, getWeatherThoughts, WARM_DEGREES, type Conditions } from './conditions'
import { t, untranslated } from '../i18n'
import { CONVERSATIONS, DOG_CONVERSATION, HELLOS } from './conversations'
import { getDistance, type Position } from './geometry'
import { getLuck } from './luck'
import { getGearPicture, getPicture, PEOPLE_ATLAS, PEOPLE_MAPPING, type Gear } from './people'
import { findScenes, type Scene } from './scenes'
import { THOUGHTS } from './thoughts'
import { CHAT_MS, observeWalker, placeWalker, type Figure, type Gait, type Person, type Walker } from './walkers'

type Props = {
  walkers: Walker[]
  scenes: Scene[]
  conditions: Conditions
  /** Someone who is followed on their way, and who takes the place of an original. */
  journey: { walker: Walker; original: Person } | null
}

/** One of the pictures that a person consists of. */
type Sprite = Figure & { icon: string }

const STEP_MS: Record<Gait, number> = { stroll: 520, walk: 380, hurry: 260, jog: 190, cycle: 300 }

const SCENE_REFRESH_MS = 1000

// larger than life, to be recognizable
const PERSON_METERS = 8
const MIN_PERSON_PIXELS = 15
const FOLLOWED_SCALE = 1.4

const FOOTPRINT_COUNT = 6
const FOOTPRINT_MS = 1100

/** People in the streets, as dots from afar and as drawings from nearby. */
export class WalkerLayer extends AnimatedLayer<Props> {
  static layerName = 'WalkerLayer'

  private readonly isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
  private readonly seeds = new WeakMap<Person, number>()
  private nearby: { at: number; all: Scene[]; scenes: Scene[] } = { at: 0, all: [], scenes: [] }

  renderLayers() {
    const { journey, conditions } = this.props
    if (this.context.viewport.zoom < ZOOMS.people) return this.renderDots()

    const figures = this.findFigures()
    return [
      conditions.isSnowing && this.renderFootprints(figures),
      journey && this.renderSpotlight(journey.walker),
      this.renderPeople(figures),
      this.renderBubbles(figures),
    ]
  }

  private renderDots() {
    const { now } = this.state
    return new ScatterplotLayer<Walker>(this.getSubLayerProps({ id: 'dots' }), {
      data: this.props.walkers,
      getPosition: (walker) => placeWalker(walker, now),
      updateTriggers: { getPosition: now },
      getFillColor: ({ color }) => color,
      getLineColor: [30, 30, 50, 160],
      getRadius: 0.55,
      radiusMinPixels: 1.7,
      stroked: true,
      lineWidthUnits: 'pixels',
      getLineWidth: 0.6,
    })
  }

  private findFigures() {
    const { now } = this.state
    const { walkers, journey } = this.props
    const [west, south, east, north] = this.context.viewport.getBounds()
    const figures = [
      ...walkers.map((walker) => observeWalker(walker, now)),
      ...this.findNearbyScenes().flatMap((scene) => scene.place(now)),
    ].filter(({ person, position: [longitude, latitude] }) => {
      return longitude > west && longitude < east && latitude > south && latitude < north && person !== journey?.original
    })
    if (journey) figures.push({ ...observeWalker(journey.walker, now), scale: FOLLOWED_SCALE })

    // those in front hide those behind them
    return figures.sort((a, b) => b.position[1] - a.position[1])
  }

  private findNearbyScenes() {
    const { now } = this.state
    const { scenes } = this.props
    if (this.nearby.all !== scenes || now - this.nearby.at > SCENE_REFRESH_MS) {
      this.nearby = { at: now, all: scenes, scenes: findScenes(scenes, now, this.context.viewport.getBounds()) }
    }
    return this.nearby.scenes
  }

  private renderFootprints(figures: Figure[]) {
    const { now } = this.state
    const { isNight } = this.props.conditions
    const prints = figures.flatMap(({ person }) => {
      if (!('street' in person) || person.gait === 'cycle') return []
      const walker = person as Walker
      // steps stay where they were made
      const last = Math.floor(now / FOOTPRINT_MS) * FOOTPRINT_MS
      return Array.from({ length: FOOTPRINT_COUNT }, (_, i) => ({
        position: placeWalker(walker, last - i * FOOTPRINT_MS),
        opacity: 1 - i / FOOTPRINT_COUNT,
      }))
    })
    return new ScatterplotLayer<(typeof prints)[number]>(this.getSubLayerProps({ id: 'footprints' }), {
      data: prints,
      pickable: false,
      getPosition: ({ position }) => position,
      getFillColor: ({ opacity }) => (isNight ? [214, 226, 250, 170 * opacity] : [110, 125, 160, 150 * opacity]),
      getRadius: 0.5,
      radiusMinPixels: 1.2,
    })
  }

  private renderSpotlight(walker: Walker) {
    return new ScatterplotLayer<Walker>(this.getSubLayerProps({ id: 'spotlight' }), {
      data: [walker],
      pickable: false,
      getPosition: (followed) => placeWalker(followed, this.state.now),
      updateTriggers: { getPosition: this.state.now },
      getFillColor: [255, 214, 120, 130],
      getLineColor: [255, 236, 180],
      getRadius: 20,
      radiusUnits: 'pixels',
      stroked: true,
      lineWidthUnits: 'pixels',
      getLineWidth: 2.5,
    })
  }

  private renderPeople(figures: Figure[]) {
    return new IconLayer<Sprite>(this.getSubLayerProps({ id: 'people' }), {
      data: figures.flatMap((figure) => this.getSprites(figure)),
      iconAtlas: PEOPLE_ATLAS,
      iconMapping: PEOPLE_MAPPING,
      getPosition: ({ position }) => position,
      getIcon: ({ icon }) => icon,
      getSize: ({ scale }) => PERSON_METERS * scale,
      sizeUnits: 'meters',
      // people who appear are smaller than the minimum
      sizeMinPixels: 0,
      sizeScale: Math.max(1, (MIN_PERSON_PIXELS * this.context.viewport.metersPerPixel) / PERSON_METERS),
      sizeMaxPixels: 44,
    })
  }

  private getSprites(figure: Figure): Sprite[] {
    const { person, isLeft, isStanding } = figure
    const seed = this.getSeed(person)
    const step = isStanding ? 1 : this.isStill ? 0 : Math.floor(this.state.now / STEP_MS[person.gait] + seed) % 2
    return [
      { ...figure, icon: getPicture(person.look, isStanding ? 'walk' : person.gait, step, isLeft) },
      ...this.getGear(figure, seed).map((gear) => ({ ...figure, icon: getGearPicture(gear, isLeft) })),
    ]
  }

  /** Returns what someone carries, which depends on the weather. */
  private getGear({ person, isStanding, doing, chat, drink }: Figure, seed: number): Gear[] {
    const { temperature, isRaining, isSnowing, isNight } = this.props.conditions
    // hands are needed for other things
    if (person.gait === 'jog' || person.gait === 'cycle') return []

    const gear: Gear[] = []
    if (IS_SANTA_TIME && getLuck(seed + 6) < SANTA_SHARE) gear.push('santa')
    const isExhaling = (this.state.now + seed * BREATH_MS) % BREATH_MS < EXHALE_MS
    if (!this.isStill && temperature < VISIBLE_BREATH_DEGREES && isExhaling) gear.push('breath')
    if (drink) gear.push(drink)
    if (temperature < COLD_DEGREES && getLuck(seed + 1) < 0.7) gear.push(getLuck(seed + 2) < 0.5 ? 'scarf-0' : 'scarf-1')
    if (!drink && (isRaining || isSnowing) && getLuck(seed + 3) < (isSnowing ? 0.35 : 0.8)) {
      gear.push(`umbrella-${Math.floor(getLuck(seed + 4) * 4) as 0 | 1 | 2 | 3}`)
    } else if (person.isTourist && isStanding && !doing && !chat) {
      gear.push('camera')
    } else if (!drink && temperature >= WARM_DEGREES && !isNight && getLuck(seed + 5) < 0.3) {
      gear.push('icecream')
    }
    return gear
  }

  private getSeed(person: Person) {
    let seed = this.seeds.get(person)
    if (seed === undefined) {
      seed = Math.random() * 1000
      this.seeds.set(person, seed)
    }
    return seed
  }

  private renderBubbles(figures: Figure[]) {
    return new TextLayer<Bubble>(this.getSubLayerProps({ id: 'bubbles' }), {
      ...BUBBLE_STYLE,
      data: this.keepReadable([...this.getSpeech(figures), ...this.getThoughts(figures)]),
      getPixelOffset: [0, -38],
    })
  }

  /** Leaves out bubbles that would cover an earlier one. */
  private keepReadable(bubbles: Bubble[]) {
    const taken: { x: number; y: number; width: number }[] = []
    return bubbles.filter(({ position, text }) => {
      const [x, y] = this.context.viewport.project(position)
      const width = text.length * LETTER_PIXELS + BUBBLE_PADDING
      if (taken.some((other) => Math.abs(other.x - x) < (other.width + width) / 2 && Math.abs(other.y - y) < BUBBLE_HEIGHT)) return false
      taken.push({ x, y, width })
      return true
    })
  }

  /** Lets a few people think out loud at a time, among them the one who is followed. */
  private getThoughts(figures: Figure[]): Bubble[] {
    const { now } = this.state
    const { journey, conditions } = this.props
    const round = Math.floor(now / THOUGHT_MS)
    const scale = this.getPop(now % THOUGHT_MS, THOUGHT_MS)
    const options = getWeatherThoughts(conditions)

    // everyone has their own moment, so that thoughts do not jump when people enter the view
    return figures
      .filter(({ isStanding, doing }) => !isStanding && !doing)
      .map(({ person, position }) => {
        const isFollowed = person === journey?.walker
        return { position, luck: getLuck(this.getSeed(person) + round * 131), rank: isFollowed ? -1 : 0 }
      })
      .sort((a, b) => a.rank - b.rank || a.luck - b.luck)
      .slice(0, THINKER_COUNT)
      .map(({ position, luck }) => {
        const pick = Math.floor(luck * 1e6)
        const thoughts = pick % 5 < 2 && options.length > 0 ? options : THOUGHTS
        return { position, text: t(...thoughts[Math.floor(pick / 5) % thoughts.length]), scale }
      })
  }

  /** Lets those talk who meet closest to the center. */
  private getSpeech(figures: Figure[]): Bubble[] {
    const { longitude, latitude } = this.context.viewport as unknown as { longitude: number; latitude: number }
    const center: Position = [longitude, latitude]
    const hello = HELLOS[findCity(center)?.id ?? 'zurich']
    return figures
      .flatMap(({ person, position, chat }) => (chat ? [{ ...chat, person, position }] : []))
      .sort((a, b) => getDistance(a.position, center) - getDistance(b.position, center))
      .slice(0, SPEAKING_COUNT)
      .map(({ elapsedMs, round, partner, areDogs, person, position }) => {
        const turnMs = CHAT_MS / 4
        const turn = Math.min(Math.floor(elapsedMs / turnMs), 3)
        const topic = CONVERSATIONS[Math.floor(getLuck(this.getSeed(person) + round) * CONVERSATIONS.length)]
        const greeting = untranslated(`${hello}!`)
        const lines = [greeting, greeting, ...(areDogs ? DOG_CONVERSATION : topic)]
        return {
          position: turn % 2 === 0 ? position : partner,
          text: t(...lines[turn]),
          scale: this.getPop(elapsedMs % turnMs, turnMs),
        }
      })
  }

  /** Bubbles stay the same size for those who prefer less motion. */
  private getPop(age: number, lifetime: number) {
    return this.isStill ? 1 : getPop(age, lifetime)
  }
}

const THOUGHT_MS = 6000
const THINKER_COUNT = 3
const SPEAKING_COUNT = 3

// roughly the size of bubbles in pixels
const LETTER_PIXELS = 7
const BUBBLE_PADDING = 22
const BUBBLE_HEIGHT = 30

const SANTA_SHARE = 0.08

const BREATH_MS = 3400
const EXHALE_MS = 900
const VISIBLE_BREATH_DEGREES = 7
