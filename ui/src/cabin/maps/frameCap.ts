/**
 * How often the map is drawn: at the rate the host hands the game the page's frames (Settings › Display &
 * Performance › Screen Refresh Rate: 60 a second, 30, or every display frame when it follows the display —
 * crates/host capture.rs), on every display frame on a display no faster than that and every 2nd, 3rd... on a
 * faster one, evenly. Drawn faster than that, the frames the host takes are up to one older than the last and the
 * map moves in steps the eye catches (owner 2026-12-09: the map stepping through a zoom in the cab's card and in
 * its app, a 165 Hz display and 82 frames a second drawn beside the 55 a second Windows' capture handed over;
 * measured, 2026-12-03: the page itself at 165 a second, the map 84, the handoff 20–55). Drawn at that pace, each
 * frame taken is one the map just drew. Where rounding to a slower pace would fall clearly short of it (90 Hz with
 * 60 a second: every 2nd is 45), every frame instead.
 */

/** How many display frames' lengths the display's is measured over (the mean of their middle half: a frame the page
 * was late for doesn't move it, nor frames whose timing wavers either way). */
const MEASURED = 32

/** The display frames from one the map is drawn on to the next, at a display frame of `frameMs`, with the game
 * handed at most `rate` frames a second (`0`: the display's own rate, every frame). */
export function framesApart(frameMs: number, rate: number): number {
  if (rate <= 0) return 1
  const apart = Math.max(1, Math.round(1000 / frameMs / rate))
  return 1000 / frameMs / apart < rate * 0.85 ? Math.max(1, apart - 1) : apart
}

/** The display's frame length, ms, from the times between the last display frames (`gaps`, newest last); a 60th
 * of a second until there are any. */
export function displayFrameMs(gaps: readonly number[]): number {
  if (gaps.length === 0) return 1000 / 60
  const sorted = [...gaps].sort((a, b) => a - b)
  const middle = sorted.slice(Math.floor(sorted.length / 4), Math.max(Math.ceil((sorted.length * 3) / 4), 1))
  return middle.reduce((sum, gap) => sum + gap, 0) / middle.length
}

/** Whether the display frame at `now` is one the map is drawn on, the map last drawn at `last` (ms), the game handed
 * `rate` frames a second: when [`framesApart`] frames have gone by since (half a frame early is in time: a frame's
 * timing wavers). After a pause, at once. */
export function mapFrameDue(now: number, last: number, frameMs: number, rate: number): boolean {
  return now - last >= (framesApart(frameMs, rate) - 0.5) * frameMs
}

/** The display's frames as they come: their lengths, kept for [`displayFrameMs`]. */
export function displayClock(): { tick(now: number): number } {
  const gaps: number[] = []
  let previous: number | null = null
  return {
    /** The display frame at `now`: the display's frame length, measured with it. */
    tick(now: number) {
      if (previous !== null && now > previous) {
        gaps.push(now - previous)
        if (gaps.length > MEASURED) gaps.shift()
      }
      previous = now
      return displayFrameMs(gaps)
    },
  }
}
