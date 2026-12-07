/**
 * The truck's own speakers, for the cabin page's own players.
 *
 * Every music page the host runs (Apple Music, YouTube, Bilibili) has its sound placed by `cab_sound.js`: split
 * to each speaker's band, pinned at the speaker with a `PannerNode` in HRTF around the driver's head, mixed for
 * the distance so it is as loud at the seat as the sound was. That is what "spatial audio" is in this truck. The
 * apps that draw themselves in the cabin page (KuGou, NetEase) played as plain stereo instead, because their
 * `Audio` element lives here, not in a page of the host's.
 *
 * The host now tells this page the same cab it tells the music pages (`{"type":"cab", …}`, `store.ts`), so this
 * module takes an app's element into the same graph — the numbers of `cab_sound.js`, kept the same.
 *
 * Off, the element still goes through the graph (it can never leave: `createMediaElementSource` takes it for
 * good), but the speakers are silent and the dry path is open, so what is heard is exactly what the element
 * gives. On, the dry path closes and the speakers open: a ramp, no reload.
 */

import type { CabHead, Equalizer, Speaker } from '../../shared/host'

/** A speaker's sound falls with its distance from the head past this, as in a cab (metres). */
const NEAR = 0.3

/** The camera outside the cab: level (dB) and lowpass (Hz) by distance, gliding between rows. */
const MUFFLE: [number, number, number][] = [
  [4, -6, 250],
  [5, -9, 224],
  [6, -12, 204],
  [8, -16, 177],
  [16, -24, 125],
]
const SILENT = 20

/** The tone's three bands, as a car stereo's. */
const TONE: [keyof Equalizer, BiquadFilterOptions][] = [
  ['bass', { type: 'lowshelf', frequency: 100 }],
  ['mid', { type: 'peaking', frequency: 1000, Q: 0.7 }],
  ['treble', { type: 'highshelf', frequency: 8000 }],
]

/** A head tracker never holds still; the sound moves only past these (a degree, 2 cm), to avoid a crackle. */
const STILL_TURN = 1 / 360
const STILL_MOVE = 0.02

/** The cab the host last told this page. */
export interface Cab {
  speakers: Speaker[] | null
  head: CabHead
  outside: boolean
  distance: number
  equalizer: Equalizer
}

let cab: Cab = {
  speakers: null,
  head: { x: 0, y: 0, z: 0, heading: 0, pitch: 0 },
  outside: false,
  distance: 0,
  equalizer: { bass: 0, mid: 0, treble: 0 },
}

/** The graphs listening to the cab, told as it changes. */
const graphs = new Set<CabGraph>()

/** The listeners outside the graphs (plugins, through `api.audio.onCab`), told the cab as it changes. */
const listeners = new Set<(cab: Cab) => void>()

/** The cab the host told this page (`store.ts`'s `cab` message). */
export function receiveCab(next: Cab): void {
  cab = next
  for (const graph of graphs) graph.rewire()
  for (const listener of listeners) {
    try {
      listener(cab)
    } catch {
      // A listener of a plugin's, which may throw on its own: the page's players are not to be lost to it.
    }
  }
}

/** The cab as last told (plugins' `api.audio.cab()`): the speakers, the head, the camera and the tone. */
export function currentCab(): Cab {
  return cab
}

/** Told each time the host tells the page a new cab (plugins' `api.audio.onCab`); returns the stop. */
export function onCab(listener: (cab: Cab) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** What an app holds: its element through the cab's speakers, and whether they are on. */
export interface CabSwitch {
  /** Whether the sound is through the speakers. */
  readonly on: boolean
  /** On or off; false: no cab to play through (the sound stays as it is). */
  set(next: boolean): boolean
  /** Wakes the context, which a browser keeps asleep until a gesture. */
  wake(): void
}

/**
 * One element's graph: its tone, a dry path (off) and the speakers (on), the walls, into the context.
 *
 * The source is made once — an element can be taken in once, and taken in it never plays on its own again — and
 * everything after it is rebuilt when the cab changes, so a truck swapped or a speaker moved rewires rather
 * than restarts the song.
 */
class CabGraph {
  readonly context: AudioContext
  readonly source: MediaElementAudioSourceNode
  private readonly bands: BiquadFilterNode[]
  private readonly trim: GainNode
  /** Where the dry path and the speakers part. */
  private readonly fork: GainNode
  /** Off: open. On: shut. */
  private readonly dry: GainNode
  /** On: open. Off: shut (so the speakers cost nothing while they are off). */
  private readonly speakersIn: GainNode
  private readonly walls: BiquadFilterNode
  private readonly through: GainNode
  private cabNodes: AudioNode[] = []
  private wired: Speaker[] | null | undefined = undefined
  private placed: CabHead | null = null
  /** Whether the speakers are really wired: with none (or a graph that failed to build) the dry path stays
   * open, so the sound is never lost to an effect that isn't there. */
  private cabBuilt = false
  on = false

  constructor(element: HTMLAudioElement) {
    this.context = new AudioContext()
    this.source = this.context.createMediaElementSource(element)
    this.bands = TONE.map(([, options]) => new BiquadFilterNode(this.context, options))
    this.trim = new GainNode(this.context)
    this.fork = new GainNode(this.context)
    this.dry = new GainNode(this.context, { gain: 1 })
    this.speakersIn = new GainNode(this.context, { gain: 0 })
    this.walls = new BiquadFilterNode(this.context, { type: 'lowpass', frequency: 20000, Q: Math.SQRT1_2 })
    this.through = new GainNode(this.context, { gain: 1 })

    this.bands.reduce((from, to) => (from.connect(to), to)).connect(this.trim)
    this.trim.connect(this.fork)
    this.source.connect(this.bands[0])
    this.fork.connect(this.dry)
    this.dry.connect(this.walls)
    this.fork.connect(this.speakersIn)
    this.walls.connect(this.through)
    this.through.connect(this.context.destination)
    this.setTone(true)
    this.rewire()
  }

  /** On or off, ramped (a click would be heard as the truck's walls closing). */
  apply(): void {
    const now = this.context.currentTime
    // Only with speakers wired is there a cab to play through: otherwise the sound is the element's, always.
    const playable = this.on && this.cabBuilt
    this.dry.gain.setTargetAtTime(playable ? 0 : 1, now, 0.06)
    this.speakersIn.gain.setTargetAtTime(playable ? 1 : 0, now, 0.06)
  }

  /** The tone, the walls, the speakers: set as the cab changed. */
  rewire(): void {
    if (this.context.state === 'suspended' && this.on) void this.context.resume().catch(() => {})
    try {
      this.setTone(false)
      this.setWalls()
      this.buildSpeakers()
      this.placeHead()
    } catch {
      // A node the browser refused: the speakers stay shut and the dry path open — the song plays as it is,
      // never to nothing.
      this.cabBuilt = false
    }
    this.apply()
  }

  private setTone(atOnce: boolean): void {
    const { currentTime } = this.context
    const at = (param: AudioParam, value: number): void => {
      if (atOnce) param.setValueAtTime(value, currentTime)
      else param.setTargetAtTime(value, currentTime, 0.05)
    }
    TONE.forEach(([band], i) => at(this.bands[i].gain, cab.equalizer[band] ?? 0))
    // Turned down by the most any band lifts, so a boost shapes the sound without pushing it past full.
    const lift = Math.max(0, ...TONE.map(([band]) => cab.equalizer[band] ?? 0))
    at(this.trim.gain, 10 ** (-lift / 20))
  }

  private setWalls(): void {
    const { currentTime } = this.context
    const muffle = muffled()
    const frequency = cab.outside ? muffle.frequency : 20000
    const gain = cab.outside ? muffle.gain : 1
    this.walls.frequency.setTargetAtTime(frequency, currentTime, 0.05)
    this.through.gain.setTargetAtTime(gain, currentTime, 0.05)
  }

  /** The speakers' own paths, rebuilt when the list changes (and only then). */
  private buildSpeakers(): void {
    const speakers = cab.speakers
    if (this.wired !== undefined && sameSpeakers(speakers, this.wired)) {
      // Nothing to rebuild; a speaker's own level may still have been retuned.
      return
    }
    for (const node of this.cabNodes) {
      try {
        node.disconnect()
      } catch {}
    }
    this.cabNodes = []
    this.speakersIn.disconnect()
    this.wired = speakers
    this.cabBuilt = false
    if (!speakers || speakers.length === 0) return

    const { context } = this
    const keep = <T extends AudioNode>(node: T): T => (this.cabNodes.push(node), node)
    const head = cab.head
    const fall = (at: number[]): number =>
      NEAR / Math.max(NEAR, Math.hypot(at[0] - head.x, at[1] - head.y, at[2] - head.z))

    // The elements both sides share: stereo only, then each side and both.
    const stereo = keep(
      new GainNode(context, { channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' }),
    )
    const split = keep(context.createChannelSplitter(2))
    this.speakersIn.connect(stereo)
    stereo.connect(split)
    const channels = {
      left: keep(context.createGain()),
      right: keep(context.createGain()),
      both: keep(new GainNode(context, { gain: 0.5 })),
    }
    split.connect(channels.left, 0)
    split.connect(channels.right, 1)
    split.connect(channels.both, 0)
    split.connect(channels.both, 1)

    // Made up for the distance, as the speakers' power adds up at the seat.
    const seat = Math.sqrt(
      speakers.reduce((sum, speaker) => sum + (fall(speaker.at) * 10 ** ((speaker.level ?? 0) / 20)) ** 2, 0),
    )
    const HEADROOM = 10 ** (-2 / 20)
    const out = keep(new GainNode(context, { gain: Math.min(6, Math.max(1, HEADROOM / Math.max(seat, 1e-6))) }))
    const limiter = keep(
      new DynamicsCompressorNode(context, { threshold: -3, knee: 0, ratio: 20, attack: 0.003, release: 0.1 }),
    )
    out.connect(limiter)
    limiter.connect(this.walls)

    for (const speaker of speakers) {
      let node: AudioNode = channels[speaker.channel] ?? channels.both
      const [from, to] = speaker.band
      const filters: [BiquadFilterType, number][] = [
        ...(from > 0 ? ([['highpass', from]] as [BiquadFilterType, number][]) : []),
        ...(to > 0 ? ([['lowpass', to]] as [BiquadFilterType, number][]) : []),
      ]
      // Two of each in a row (Linkwitz-Riley), so the parts add up to the whole.
      for (const [type, frequency] of filters) {
        for (let i = 0; i < 2; i++) {
          const filter = keep(new BiquadFilterNode(context, { type, frequency, Q: Math.SQRT1_2 }))
          node.connect(filter)
          node = filter
        }
      }
      const level = keep(new GainNode(context, { gain: 10 ** ((speaker.level ?? 0) / 20) }))
      node.connect(level)
      node = level
      if (speaker.delay > 0) {
        const late = keep(
          new DelayNode(context, { delayTime: Math.min(speaker.delay, 50) / 1000, maxDelayTime: 0.05 }),
        )
        node.connect(late)
        node = late
      }
      const [x, y, z] = speaker.at
      const panner = keep(
        new PannerNode(context, {
          panningModel: 'HRTF',
          distanceModel: 'inverse',
          refDistance: NEAR,
          rolloffFactor: 1,
          positionX: x,
          positionY: y,
          positionZ: z,
        }),
      )
      node.connect(panner)
      panner.connect(out)
    }
    // Every speaker placed: the cab is really there to be played through.
    this.cabBuilt = true
  }

  /** The head in the listener, moving only past the hold-still rule. */
  placeHead(): void {
    const head = cab.head
    if (!head) return
    const turn = (a: number, b: number): number => Math.abs(((a - b + 1.5) % 1) - 0.5)
    if (
      this.placed &&
      turn(head.heading, this.placed.heading) < STILL_TURN &&
      Math.abs(head.pitch - this.placed.pitch) < STILL_TURN &&
      Math.hypot(head.x - this.placed.x, head.y - this.placed.y, head.z - this.placed.z) < STILL_MOVE
    )
      return
    this.placed = { ...head }
    const { listener, currentTime } = this.context
    const across = head.heading * 2 * Math.PI
    const up = head.pitch * 2 * Math.PI
    const values = {
      positionX: head.x,
      positionY: head.y,
      positionZ: head.z,
      forwardX: -Math.sin(across) * Math.cos(up),
      forwardY: Math.sin(up),
      forwardZ: -Math.cos(across) * Math.cos(up),
      upX: Math.sin(across) * Math.sin(up),
      upY: Math.cos(up),
      upZ: Math.cos(across) * Math.sin(up),
    }
    for (const [name, value] of Object.entries(values)) {
      listener[name as 'positionX'].setTargetAtTime(value, currentTime, 0.03)
    }
  }
}

/** The camera's walls: how much they muffle, at this distance. */
function muffled(): { frequency: number; gain: number } {
  const last = MUFFLE[MUFFLE.length - 1]
  const d = Math.min(Math.max(MUFFLE[0][0], cab.distance), last[0])
  const after = Math.max(1, MUFFLE.findIndex(([at]) => at >= d))
  const [from, to] = [MUFFLE[after - 1], MUFFLE[after]]
  const t = Math.log2(d / from[0]) / Math.log2(to[0] / from[0])
  const level = from[1] + (to[1] - from[1]) * t
  const frequency = from[2] * (to[2] / from[2]) ** t
  const fade = Math.min(1, Math.max(0, (SILENT - cab.distance) / (SILENT - last[0])))
  return { frequency, gain: 10 ** (level / 20) * fade }
}

function sameSpeakers(a: Speaker[] | null, b: Speaker[] | null): boolean {
  if (a === b) return true
  if (!a || !b) return false
  if (a.length !== b.length) return false
  return a.every((speaker, i) => {
    const other = b[i]
    return (
      speaker.channel === other.channel &&
      speaker.level === other.level &&
      speaker.delay === other.delay &&
      speaker.band[0] === other.band[0] &&
      speaker.band[1] === other.band[1] &&
      speaker.at[0] === other.at[0] &&
      speaker.at[1] === other.at[1] &&
      speaker.at[2] === other.at[2]
    )
  })
}

/**
 * Takes `element` into the cab: its sound from the truck's speakers when on, its own when off.
 *
 * The graph is made on the first `set(true)` and not before: `createMediaElementSource` takes an element's own
 * output away for good, and an element taken in before it has a stream played to nothing (owner 2026-11-20) —
 * so the element is only taken in once it is really playing.
 */
export function attachCabSound(element: HTMLAudioElement): CabSwitch {
  let graph: CabGraph | null = null
  let broken = false
  let on = false
  let waiting = false

  const build = (): CabGraph | null => {
    if (broken) return null
    if (graph) return graph
    // Nothing to take in yet: a song is not started. It is taken in as it starts (below).
    if (!element.src || element.readyState < 1 || element.paused === true) {
      waiting = true
      return null
    }
    try {
      graph = new CabGraph(element)
      graphs.add(graph)
    } catch {
      broken = true
      return null
    }
    return graph
  }

  // The song started: the graph it was waiting for can be made now.
  const started = (): void => {
    if (!waiting) return
    waiting = false
    const made = build()
    if (made) {
      made.on = on
      made.apply()
      wake()
    }
  }
  element.addEventListener('playing', started)
  element.addEventListener('play', started)

  const wake = (): void => {
    if (graph && graph.context.state === 'suspended') void graph.context.resume().catch(() => {})
  }

  return {
    get on() {
      return on
    },
    set(next: boolean): boolean {
      on = next
      const made = build()
      if (!made) {
        // Asked for before the song started: it is taken in as it does, and off it is unchanged meanwhile.
        return !broken && (waiting || !next)
      }
      made.on = next
      made.apply()
      if (next) wake()
      return true
    },
    wake,
  }
}
