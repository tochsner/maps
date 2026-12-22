import { CompositeLayer, type DefaultProps } from '@deck.gl/core'

const FRAME_MS = 1000 / 24

/** A layer that draws itself again and again for the current time, without involving React. */
export abstract class AnimatedLayer<Props extends object> extends CompositeLayer<Props> {
  static layerName = 'AnimatedLayer'
  static defaultProps: DefaultProps = {}
  declare state: { now: number; timer: ReturnType<typeof setInterval> }

  initializeState() {
    const timer = setInterval(() => {
      if (!document.hidden) this.setState({ now: Date.now() })
    }, FRAME_MS)
    this.setState({ now: Date.now(), timer })
  }

  finalizeState(context: this['context']) {
    super.finalizeState(context)
    clearInterval(this.state.timer)
  }
}
