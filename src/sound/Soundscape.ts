/** How present each sound is around the listener, from 0 to 1. */
export type Mix = {
  river: number
  lake: number
  tram: number
  train: number
  /** Music from cafés and restaurants, and from bars. */
  cafe: number
  bar: number
  /** People who talk in restaurants. */
  voices: number
  station: number
  rain: number
  wind: number
  bells: number
}

export const SILENCE: Mix = { river: 0, lake: 0, tram: 0, train: 0, cafe: 0, bar: 0, voices: 0, station: 0, rain: 0, wind: 0, bells: 0 }

type Channel = keyof Mix

// quiet enough to stay in the background
const LOUDNESS: Mix = {
  river: 0.03,
  lake: 0.035,
  tram: 0.07,
  train: 0.07,
  cafe: 0.09,
  bar: 0.09,
  voices: 0.025,
  station: 0.05,
  rain: 0.012,
  wind: 0.02,
  bells: 0.06,
}

type Recording = {
  /** Several files are songs, which play one after the other. */
  files: string[]
  speed: number
  filter?: { type: BiquadFilterType; frequency: number }
}

// see the data sources in the app for their authors
const RECORDINGS: Partial<Record<Channel, Recording>> = {
  // without the deep tones, which rumble like an engine
  river: { files: ['river'], speed: 1, filter: { type: 'highpass', frequency: 350 } },
  lake: { files: ['lake'], speed: 0.9, filter: { type: 'highpass', frequency: 140 } },
  // without the rumble, which sounds like an airplane, and with trains as heavier trams
  tram: { files: ['tram'], speed: 1, filter: { type: 'highpass', frequency: 180 } },
  train: { files: ['tram'], speed: 0.8, filter: { type: 'highpass', frequency: 140 } },
  // as if the door was half open
  cafe: { files: ['cafe-1', 'cafe-2', 'cafe-3', 'cafe-4', 'cafe-5', 'cafe-6', 'cafe-7'], speed: 1, filter: { type: 'lowpass', frequency: 3800 } },
  bar: { files: ['bar-1', 'bar-2', 'bar-3', 'bar-4', 'bar-5', 'bar-6'], speed: 1, filter: { type: 'lowpass', frequency: 3000 } },
}

const FADE_SECONDS = 0.8
const NOISE_SECONDS = 6
const LOOP_OVERLAP_SECONDS = 0.5

const MOMENT_MS = 140
const CLINK_CHANCE = 0.02
const CHIME_CHANCE = 0.01
const STEP_CHANCE = 0.45
const WHISTLE_CHANCE = 0.002

// how often a drop falls close by, and how long a gust lasts in seconds
const DROP_CHANCE = 0.5
const GUST_SECONDS = 5

// where vowels have their energy, in hertz
const FORMANTS = [320, 640, 1150, 1900]

/** The quiet sounds of the city, from recordings that are loaded when they are first heard, and from noise. */
export class Soundscape {
  private readonly context = new AudioContext()
  private readonly output: GainNode
  private readonly channels = new Map<Channel, GainNode>()
  private readonly loaded = new Set<Channel>()
  private readonly noise: AudioBuffer
  private readonly speakers: GainNode[]
  private readonly gust: GainNode
  private nextGust = 0
  private readonly timer: ReturnType<typeof setInterval>
  private mix = SILENCE

  constructor() {
    const { context } = this
    this.output = context.createGain()
    this.output.connect(context.destination)
    this.noise = createNoise(context)
    for (const name of Object.keys(SILENCE) as Channel[]) {
      const channel = context.createGain()
      channel.gain.value = 0
      channel.connect(this.output)
      this.channels.set(name, channel)
    }

    this.speakers = FORMANTS.map((frequency) => {
      const speaker = context.createGain()
      speaker.gain.value = 0
      speaker.connect(this.channels.get('voices')!)
      this.addNoise(speaker, 'bandpass', frequency, 5)
      return speaker
    })
    this.addNoise(this.channels.get('rain')!, 'highpass', 2600, 0.3)
    this.gust = context.createGain()
    this.gust.gain.value = 0
    this.gust.connect(this.channels.get('wind')!)
    this.addNoise(this.gust, 'bandpass', 420, 0.9)
    this.timer = setInterval(() => this.playMoment(), MOMENT_MS)
  }

  setMix(mix: Mix) {
    this.mix = mix
    for (const [name, channel] of this.channels) {
      if (mix[name] > 0) void this.loadRecording(name)
      channel.gain.setTargetAtTime(mix[name] * LOUDNESS[name], this.context.currentTime, FADE_SECONDS)
    }
  }

  /** Sets the volume of everything together, where 1 is the usual one. */
  setVolume(volume: number) {
    this.output.gain.setTargetAtTime(volume, this.context.currentTime, 0.1)
  }

  /** Strikes a church bell after a delay in seconds. */
  strikeBell(pitch: number, delay: number, closeness: number) {
    if (this.context.state !== 'running') return
    // the overtones of a bell, the higher of which fade first
    ;[0.5, 1, 1.2, 1.5, 2, 2.67].forEach((ratio, i) => {
      this.playTone('bells', pitch * ratio, delay, 3.6 / (1 + i * 0.5), (0.5 * closeness) / (1 + i * 0.6))
    })
  }

  /** Browsers only allow sound after the first click or key. */
  setActive(isActive: boolean) {
    void (isActive ? this.context.resume() : this.context.suspend()).catch(() => undefined)
  }

  close() {
    clearInterval(this.timer)
    void this.context.close()
  }

  private async loadRecording(name: Channel) {
    const recording = RECORDINGS[name]
    if (!recording || this.loaded.has(name)) return
    this.loaded.add(name)
    const { files } = recording
    await this.playFile(name, recording, Math.floor(Math.random() * files.length))
  }

  private async playFile(name: Channel, recording: Recording, index: number) {
    const { files, speed, filter } = recording
    try {
      const response = await fetch(`/sounds/${files[index]}.m4a`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const source = this.context.createBufferSource()
      source.buffer = await this.context.decodeAudioData(await response.arrayBuffer())
      source.playbackRate.value = speed
      if (files.length === 1) {
        blendEnds(source.buffer)
        source.loop = true
        source.loopStart = LOOP_OVERLAP_SECONDS
      } else {
        // any other song
        const next = (index + 1 + Math.floor(Math.random() * (files.length - 1))) % files.length
        source.onended = () => void this.playFile(name, recording, next)
      }
      this.connectFiltered(source, this.channels.get(name)!, filter)
      source.start()
    } catch (error) {
      if (this.context.state !== 'closed') console.warn(`Could not play ${files[index]}:`, error)
    }
  }

  private connectFiltered(source: AudioNode, target: AudioNode, filter: Recording['filter']) {
    if (!filter) return void source.connect(target)
    const node = this.context.createBiquadFilter()
    node.type = filter.type
    node.frequency.value = filter.frequency
    source.connect(node).connect(target)
  }

  private addNoise(target: AudioNode, type: BiquadFilterType, frequency: number, q: number) {
    const source = this.context.createBufferSource()
    source.buffer = this.noise
    source.loop = true

    const filter = this.context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q

    source.connect(filter).connect(target)
    // sounds that share the noise start at different points
    source.start(0, Math.random() * NOISE_SECONDS)
  }

  private playMoment() {
    if (this.context.state !== 'running') return
    if (this.mix.voices > 0.02) {
      for (const speaker of this.speakers) {
        speaker.gain.setTargetAtTime(Math.random() ** 1.6, this.context.currentTime, MOMENT_MS / 2500)
      }
      if (Math.random() < CLINK_CHANCE) this.playTone('voices', 2300 + Math.random() * 2200, 0, 0.22, 0.16)
    }
    if (this.mix.station > 0.1) this.playStation()
    if (Math.random() < DROP_CHANCE * this.mix.rain) {
      this.playKnock('rain', 2500 + Math.random() * 3000, Math.random() * 0.1, 2 + 3 * Math.random())
    }
    if (this.mix.wind > 0) this.blowGust()
  }

  /** Lets the wind swell and die down, never twice the same way. */
  private blowGust() {
    const now = this.context.currentTime
    if (now < this.nextGust) return
    this.gust.gain.setTargetAtTime(Math.random() ** 2, now, GUST_SECONDS / 4)
    this.nextGust = now + GUST_SECONDS * (0.5 + 0.7 * Math.random())
  }

  /** Footsteps in the hall, the chime before an announcement, and now and then the whistle of a conductor. */
  private playStation() {
    if (Math.random() < STEP_CHANCE) this.playKnock('station', 900 + Math.random() * 900, Math.random() * 0.1, 0.25 + 0.35 * Math.random())
    if (Math.random() < CHIME_CHANCE) {
      ;[659, 523, 587].forEach((frequency, i) => this.playTone('station', frequency, i * 0.42, 1.4, 0.16))
    }
    if (Math.random() < WHISTLE_CHANCE) {
      ;[2350, 2420].forEach((frequency) => this.playTone('station', frequency, 0, 0.7, 0.05))
    }
  }

  private playKnock(channel: Channel, frequency: number, delay: number, volume: number) {
    const start = this.context.currentTime + delay
    const source = this.context.createBufferSource()
    source.buffer = this.noise
    const filter = this.context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = 2
    const envelope = this.context.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + 0.006)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + 0.12)
    source.connect(filter).connect(envelope).connect(this.channels.get(channel)!)
    source.start(start, Math.random() * (NOISE_SECONDS - 1), 0.15)
  }

  private playTone(channel: Channel, frequency: number, delay: number, duration: number, volume: number) {
    const start = this.context.currentTime + delay
    const tone = this.context.createOscillator()
    tone.frequency.value = frequency
    const envelope = this.context.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + 0.008)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    tone.connect(envelope).connect(this.channels.get(channel)!)
    tone.start(start)
    tone.stop(start + duration)
  }
}

/** Creates noise that is softer in the high tones, as in nature. */
function createNoise(context: AudioContext) {
  const buffer = context.createBuffer(1, NOISE_SECONDS * context.sampleRate, context.sampleRate)
  const samples = buffer.getChannelData(0)
  let slow = 0
  let medium = 0
  for (let i = 0; i < samples.length; i++) {
    const white = Math.random() * 2 - 1
    slow = 0.985 * slow + 0.12 * white
    medium = 0.8 * medium + 0.25 * white
    samples[i] = 0.5 * (slow + medium) + 0.12 * white
  }
  return buffer
}

/** Blends the end into the beginning, which the loop then leaves out, so that it has no gap. */
function blendEnds(buffer: AudioBuffer) {
  const overlap = Math.floor(LOOP_OVERLAP_SECONDS * buffer.sampleRate)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < overlap; i++) {
      const t = i / overlap
      const end = samples.length - overlap + i
      samples[end] = samples[end] * (1 - t) + samples[i] * t
    }
  }
}
