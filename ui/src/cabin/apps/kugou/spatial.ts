/**
 * KuGou's spatial audio: the one `<audio>` the app plays through, listened to through a small Web Audio
 * graph — its stereo spread widened and a short made-up room added on top — so a song sits around the cab
 * instead of in front of it.
 *
 * The element may be read here at all only because the layer's stream route answers
 * `Access-Control-Allow-Origin: *` and the element is opened with `crossOrigin = 'anonymous'`: without that
 * the graph would be fed silence. The room is synthesized (no impulse file to ship): fading noise with a
 * few early reflections arriving apart per ear.
 *
 * The graph is built once and never rewired. Off is no room and no extra width, so switching it is a ramp,
 * not a reload — and if the graph cannot be built, the element simply keeps playing as it always did.
 */

/** How much room the effect adds when it is on, and how much wider it puts the stereo image. */
const ROOM = 0.22
const WIDTH = 1.85

/** How long the room takes to answer, seconds. */
const ROOM_SECONDS = 1.0

/**
 * The master's level with the effect on. Widening adds side energy on top of the mid, which alone would make
 * the song ~2 dB louder — so the switch would read as a volume change instead of a space. This brings it back.
 */
const LEVEL = 0.82

export interface SpatialSwitch {
  /** Whether the effect is on. */
  readonly on: boolean
  /** Turns the room and the extra width on or off, ramped over a moment. False: the graph could not be built. */
  set(next: boolean): boolean
  /** Wakes the context, which browsers keep asleep until a gesture. */
  wake(): void
}

interface Graph {
  context: AudioContext
  /** The dry path (the mix as it is) and the room's: off, the dry is the whole of it, untouched. */
  dry: GainNode
  wet: GainNode
  /** The graph's own output level, which keeps the effect from reading as a volume change. */
  master: GainNode
  /** The two halves of the side signal, which the extra width scales (and flips for the right channel). */
  sideL: GainNode
  sideR: GainNode
}

/** A room as an impulse response: noise that fades, with early reflections arriving apart per ear. */
function roomIR(context: BaseAudioContext): AudioBuffer {
  const rate = context.sampleRate
  const length = Math.max(1, Math.floor(rate * ROOM_SECONDS))
  const buffer = context.createBuffer(2, length, rate)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let seed = (0x9e3779b9 ^ (channel * 0x85ebca6b)) >>> 0
    for (let i = 0; i < length; i++) {
      // A cheap deterministic noise, so the room is the same every run.
      seed = (seed * 1664525 + 1013904223) >>> 0
      const noise = (seed / 0xffffffff) * 2 - 1
      const along = i / length
      data[i] = noise * Math.pow(1 - along, 2.6) * 0.55
    }
    // The two ears' early reflections at different moments: that is what reads as space.
    const taps = channel === 0 ? [0.009, 0.017, 0.028, 0.041] : [0.012, 0.021, 0.033, 0.047]
    for (let t = 0; t < taps.length; t++) {
      const at = Math.floor(taps[t] * rate)
      if (at < length) data[at] += (t % 2 === 0 ? 0.5 : -0.34) * (channel === 0 ? 1 : 0.86)
    }
  }
  return buffer
}

/** The graph, built on the element's own output: mid/side width, dry and room, into the speakers. */
function build(audio: HTMLAudioElement): Graph {
  const context = new AudioContext()
  const source = context.createMediaElementSource(audio)

  const split = context.createChannelSplitter(2)
  const merge = context.createChannelMerger(2)

  // Mid: half of each channel, summed — what both ears hear alike, kept centred.
  const midL = context.createGain()
  const midR = context.createGain()
  midL.gain.value = 0.5
  midR.gain.value = 0.5
  const mid = context.createGain()

  // Side: half of left minus half of right — what makes the image wide.
  const sideL = context.createGain()
  const sideR = context.createGain()
  sideL.gain.value = 0.5 * WIDTH
  sideR.gain.value = -0.5 * WIDTH
  const side = context.createGain()

  const outL = context.createGain()
  const outR = context.createGain()
  const flip = context.createGain()
  flip.gain.value = -1

  source.connect(split)
  split.connect(midL, 0)
  split.connect(midR, 1)
  split.connect(sideL, 0)
  split.connect(sideR, 1)
  midL.connect(mid)
  midR.connect(mid)
  sideL.connect(side)
  sideR.connect(side)
  mid.connect(outL)
  side.connect(outL)
  mid.connect(outR)
  side.connect(flip)
  flip.connect(outR)
  outL.connect(merge, 0, 0)
  outR.connect(merge, 0, 1)

  const dry = context.createGain()
  dry.gain.value = 1
  const room = context.createConvolver()
  room.normalize = false
  room.buffer = roomIR(context)
  const wet = context.createGain()
  wet.gain.value = 0
  const master = context.createGain()
  master.gain.value = 1

  merge.connect(dry)
  merge.connect(room)
  room.connect(wet)
  dry.connect(master)
  wet.connect(master)
  master.connect(context.destination)

  return { context, dry, wet, master, sideL, sideR }
}

/** Listens to `audio` through the graph, making it once; a failure leaves the element playing as it was. */
export function attachSpatial(audio: HTMLAudioElement): SpatialSwitch {
  let graph: Graph | undefined
  let broken = false
  let on = false

  const ensure = (): Graph | undefined => {
    if (broken) return undefined
    if (graph) return graph
    try {
      graph = build(audio)
    } catch {
      broken = true
      return undefined
    }
    return graph
  }

  const wake = (): void => {
    const made = graph
    if (made && made.context.state === 'suspended') void made.context.resume()
  }

  const scale = (next: boolean): void => {
    const made = ensure()
    if (!made) return
    const now = made.context.currentTime
    made.wet.gain.setTargetAtTime(next ? ROOM : 0, now, 0.09)
    // Off, the dry is exactly what came in: the mix is rebuilt only to be the same, sample for sample.
    made.dry.gain.setTargetAtTime(next ? 0.9 : 1, now, 0.09)
    made.master.gain.setTargetAtTime(next ? LEVEL : 1, now, 0.09)
    made.sideL.gain.setTargetAtTime(0.5 * (next ? WIDTH : 1), now, 0.09)
    made.sideR.gain.setTargetAtTime(-0.5 * (next ? WIDTH : 1), now, 0.09)
  }

  return {
    get on() {
      return on
    },
    set(next: boolean): boolean {
      on = next
      const built = !!ensure()
      scale(next)
      if (next && built) wake()
      return built
    },
    wake,
  }
}
