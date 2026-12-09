import { describe, expect, it } from 'vitest'
import { displayClock, displayFrameMs, framesApart, mapFrameDue } from './frameCap'

/** The display's frames over `seconds` at `hz` (each a little early or late by `waver` of a frame, in turn): those
 * the map is drawn on with the game handed `rate` frames a second, as liveMap.ts asks. */
function drawn(hz: number, rate: number, seconds = 2, waver = 0): number[] {
  const clock = displayClock()
  let last = -Infinity
  const at: number[] = []
  for (let tick = 0; tick < hz * seconds; tick++) {
    const now = ((tick + (tick % 2 ? waver : -waver)) * 1000) / hz
    const frameMs = clock.tick(now)
    if (!mapFrameDue(now, last, frameMs, rate)) continue
    last = now
    at.push(now)
  }
  // The second second's: the display measured by then.
  return at.filter((time) => time >= 1000)
}

/** The display frames from each one drawn on to the next. */
function apart(hz: number, rate: number, waver = 0): Set<number> {
  const at = drawn(hz, rate, 2, waver)
  return new Set(at.slice(1).map((time, i) => Math.round(((time - at[i]) * hz) / 1000)))
}

/** How many the map is drawn a second. */
function pace(hz: number, rate: number): number {
  return hz / [...apart(hz, rate)][0]
}

describe('the map drawn at the rate the game is handed frames', () => {
  it('on every frame of a display no faster than it', () => {
    for (const hz of [30, 50, 60, 75]) {
      expect(apart(hz, 60), `${hz} Hz`).toEqual(new Set([1]))
      expect(apart(hz, 60, 0.1), `${hz} Hz, wavering`).toEqual(new Set([1]))
    }
  })

  it('on every 2nd, 3rd... of a faster one, evenly and at that rate', () => {
    for (const [hz, every] of [
      [120, 2],
      [144, 2],
      [165, 3],
      [240, 4],
      [360, 6],
    ] as const) {
      expect(apart(hz, 60), `${hz} Hz`).toEqual(new Set([every]))
      expect(apart(hz, 60, 0.1), `${hz} Hz, wavering`).toEqual(new Set([every]))
      // Within 15% of the rate, not far short of it.
      expect(pace(hz, 60), `${hz} Hz`).toBeGreaterThanOrEqual(60 * 0.85)
    }
  })

  it('on every frame where the next pace would fall short of it (90 Hz with 60 a second)', () => {
    expect(apart(90, 60)).toEqual(new Set([1]))
    expect(pace(90, 60)).toBe(90)
  })

  it('on every frame at any display rate when the setting follows the display', () => {
    for (const hz of [60, 90, 144, 165, 240]) expect(apart(hz, 0), `${hz} Hz`).toEqual(new Set([1]))
  })

  it('slower with 30 a second, still within 15% of it', () => {
    for (const hz of [60, 90, 120, 144, 165]) {
      expect(pace(hz, 30), `${hz} Hz`).toBeGreaterThanOrEqual(30 * 0.85)
      expect(pace(hz, 30), `${hz} Hz`).toBeLessThanOrEqual(30 * 1.15)
    }
  })

  it('measures the display by its frames, a frame the page was late for not counting', () => {
    expect(displayFrameMs([])).toBeCloseTo(1000 / 60)
    const at75 = 1000 / 75
    expect(displayFrameMs([at75, at75, 3 * at75, at75, at75])).toBeCloseTo(at75)
  })

  it('draws at once after a pause', () => {
    expect(mapFrameDue(5000, 100, 1000 / 144, 60)).toBe(true)
  })

  it('knows the frames apart at a display frame of a 165 Hz display', () => {
    expect(framesApart(1000 / 165, 60)).toBe(3)
    expect(framesApart(1000 / 165, 30)).toBe(6)
    expect(framesApart(1000 / 165, 0)).toBe(1)
  })
})
