import { routeKey } from './navigation'
import { useCabin, useLive } from './store'

/** A frame this long (ms) or longer counts as slow: the page waited (for the processor or the graphics card). */
const SLOW_MS = 50

/** What the page says with each of the host's performance lines (`westplayReport()`). */
export interface FrameReport {
  /** Its animation frames since the last line. */
  frames: number
  /** Of them, those that came [`SLOW_MS`] or more after the one before. */
  slow: number
  /** The seconds each screen was shown (`maps`, `home`, `dashboard`, `off`, `truck`…). */
  screens: Record<string, number>
  /** The gaps between its frames (ms), averaged: the page's own rhythm (a map's zoom steps where these are uneven). */
  mean: number
  /** Of those gaps, the middle one, the 95th and the worst. */
  p50: number
  p95: number
  max: number
  /** The rate the host holds this page to (0: the display's own), and how often the hold ran a frame late. */
  pace: number
  deferred: number
}

/** The pacer's own counts, as the host's script keeps them (`webview.rs` `PACE_INSTALL`). */
interface Pacing {
  fps: number
  flushes: number
  deferred: number
}

const pacing = () => (window as { __westplayPacing?: () => Pacing }).__westplayPacing?.()

/** The screen the cab shows now, by name (an app by its own: `maps`). */
export function screenName(): string {
  const { power, truckScreen, navigation } = useCabin.getState()
  if (power.phase !== 'on') return 'off'
  if (truckScreen) return 'truck'
  return routeKey(navigation.route).replace(/^app:/, '')
}

/** A gap in milliseconds, to a tenth: the line it goes in needs no more. */
const round = (ms: number) => Math.round(ms * 10) / 10

/**
 * The cab page's own frame clock, for the host's performance line (crates/host performance.rs): its animation
 * frames counted while the game runs, those that came late (the page waiting for the processor or the graphics
 * card), and the screen shown each second; taken by the host with each line (`westplayReport()`, which starts the
 * counts again). Beside the frames Windows captured of the page, it says which is slow when the screen is: the page
 * itself, or Windows' capture of it (players' screens at a few frames a second, 2026-10-27); and which screen was
 * slow (a player's Maps, 2026-11-09).
 */
export function meterFrames(): () => void {
  let frames = 0
  let slow = 0
  let screens: Record<string, number> = {}
  // The gaps between its frames since the last line, kept whole so the line can say how even they were.
  let gaps: number[] = []
  // The pacer's counts at the last line, to take the difference.
  let pacingThen = { fps: 0, flushes: 0, deferred: 0 }
  // The loop counting now (each start is a new one; an older one stops at its next frame).
  let loop = 0
  let running = false
  let shownEach: ReturnType<typeof setInterval> | undefined
  const follow = (on: boolean) => {
    if (on === running) return
    running = on
    const mine = ++loop
    clearInterval(shownEach)
    if (!on) return
    let last: number | null = null
    const tick = (now: number) => {
      if (mine !== loop) return
      frames++
      if (last !== null) {
        gaps.push(now - last)
        if (now - last >= SLOW_MS) slow++
      }
      last = now
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    shownEach = setInterval(() => {
      const name = screenName()
      screens[name] = (screens[name] ?? 0) + 1
    }, 1000)
  }
  const taker = window as { westplayReport?: () => FrameReport }
  taker.westplayReport = () => {
    // Percentiles off a sorted copy: a page at 60 fps evenly has them all at 16.7 ms, one paced in skipping
    // steps shows the long ones here.
    const sorted = [...gaps].sort((a, b) => a - b)
    const at = (share: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))] ?? 0
    const mean = sorted.length === 0 ? 0 : sorted.reduce((sum, gap) => sum + gap, 0) / sorted.length
    const now = pacing() ?? { fps: 0, flushes: 0, deferred: 0 }
    const report: FrameReport = {
      frames,
      slow,
      screens,
      mean: round(mean),
      p50: round(at(0.5)),
      p95: round(at(0.95)),
      max: round(sorted[sorted.length - 1] ?? 0),
      pace: now.fps,
      deferred: Math.max(0, now.deferred - pacingThen.deferred),
    }
    frames = 0
    slow = 0
    screens = {}
    gaps = []
    pacingThen = now
    return report
  }
  follow(useLive.getState().telemetry !== null)
  const stop = useLive.subscribe((live) => follow(live.telemetry !== null))
  return () => {
    stop()
    follow(false)
    clearInterval(shownEach)
    delete taker.westplayReport
  }
}
