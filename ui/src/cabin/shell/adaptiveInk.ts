/**
 * Glass over the wallpaper adapts its words to what's behind them: Apple's glass "continuously adapts to what's behind
 * it". A card whose look's own words wouldn't read on what's under it — a light look's dark words over a dark wallpaper,
 * the dark look's white words over a bright one — takes the other look's words (`words-light` / `words-dark`:
 * shell.css) and gives them back when the wallpaper there changes. The glass itself stays as it is, so the wallpaper
 * keeps showing through it.
 *
 * The sidebar runs down a wallpaper's light and dark at once, so there each item decides for itself (the clock and the
 * signal at the top, the buttons at the bottom), not the bar as a whole.
 *
 * Cards filled by a picture of their own are the picture's to decide and are left alone (`img`, canvas or video: the
 * map, the photo). Now Playing is the one glass card whose words sit over a picture it carries: it decides by its album
 * cover, falling back to the wallpaper under it where the cover's pixels aren't ours to read (another origin's).
 */

import { averageOf, channelsLuminance, goesLight, luminance, pictureAt } from '../apps/music/contrast'

/** How often a card looks at what's under it (ms). */
const EVERY = 300

/** Points across a card: two rows of them, a share in from each side, as `useBackdropLight` looks at a bar. */
const ROWS = [0.28, 0.72]
const COLUMNS = 7

/** The sidebar's own words (shell/Sidebar.tsx): its clock and signal, and the glyph buttons under its apps. Its app
 * icons are pictures of their own and need nothing. */
const SIDEBAR_ITEMS = '.status, .sidebar-actions > button'

/** A card's own choice, and how many looks in a row have said the other one (changed only when two agree). */
interface Choosing {
  light: boolean
  pending: number
}

const choosing = new WeakMap<HTMLElement, Choosing>()

/** The light of each album cover read so far (`null` while being read, and where its pixels aren't ours to read). */
const covers = new Map<string, number | null>()

/** Whether a card is mostly its own picture (an `img` or a canvas filling it): its words the picture's to decide. */
function ownPicture(card: HTMLElement): boolean {
  const box = card.getBoundingClientRect()
  const area = box.width * box.height
  if (area <= 0) return true
  for (const picture of card.querySelectorAll<HTMLElement>('img, canvas, video')) {
    const at = picture.getBoundingClientRect()
    const across = Math.min(at.right, box.right) - Math.max(at.left, box.left)
    const down = Math.min(at.bottom, box.bottom) - Math.max(at.top, box.top)
    if (across > 0 && down > 0 && across * down >= area * 0.6) return true
  }
  return false
}

/** How light an element's own colour is, if it's solid enough to hide what's behind it (`null` if it isn't). */
function colourLight(element: HTMLElement): number | null {
  const colour = getComputedStyle(element).backgroundColor
  const parts = /^rgba?\(([^)]*)\)$/.exec(colour.trim())?.[1].split(/[\s,/]+/).map(Number)
  if (!parts || parts.length < 3 || parts.some((part) => Number.isNaN(part))) return null
  const solid = parts[3] ?? 1
  if (solid < 0.9) return null
  return luminance(`rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`)
}

/** How light the page is at `x, y`, under `card`: the wallpaper's own pixels where it shows, else the colour of
 * whatever solid thing covers it (`null` where neither is there to say — the frame behind the wallpaper is black
 * until its image loads, and that is not what the card sits on). */
function lightBehind(card: HTMLElement, x: number, y: number): number | null {
  for (const each of document.elementsFromPoint(x, y)) {
    if (card.contains(each)) continue
    if (each instanceof HTMLImageElement && each.classList.contains('wallpaper')) {
      const seen = pictureAt(each, x, y)
      if (seen !== null) return seen
      continue
    }
    // The wallpaper's dark frame: not what a card sits on.
    if (!(each instanceof HTMLElement) || each.classList.contains('wallpaper-stack')) continue
    const colour = colourLight(each)
    if (colour !== null) return colour
  }
  return null
}

/** The middle of a card's samples: what most of it is, so one bright corner can't keep dark words on a card that's
 * mostly dark (and the other way round). */
function median(lights: number[]): number {
  const sorted = [...lights].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle]
}

/** How light what's under a card is, on the whole (`null` where nothing under it could be read). */
function underLight(card: HTMLElement): number | null {
  const box = card.getBoundingClientRect()
  if (box.width <= 0 || box.height <= 0) return null
  const lights: number[] = []
  for (const row of ROWS) {
    for (let i = 1; i <= COLUMNS; i++) {
      const seen = lightBehind(card, box.left + (box.width * i) / (COLUMNS + 1), box.top + box.height * row)
      if (seen !== null) lights.push(seen)
    }
  }
  return lights.length === 0 ? null : median(lights)
}

/** How light the album cover a Now Playing card is tinted by is (`null` while it's being read, and where its pixels
 * are another origin's to keep — then the wallpaper under the card decides). */
function coverLight(card: HTMLElement): number | null {
  const art = card.querySelector<HTMLImageElement>('.np-tint img, .crossfade-layer img')
  const src = art?.currentSrc || art?.src
  if (!src) return null
  if (covers.has(src)) return covers.get(src) ?? null
  covers.set(src, null)
  void averageOf(src).then((read) => {
    covers.set(src, read ? channelsLuminance(read[0], read[1], read[2]) : null)
  })
  return null
}

/** Gives a card (or one of the sidebar's items) the words it reads in over what's under it, or its own where they
 * read. */
function adapt(where: HTMLElement, lightLook: boolean) {
  const light = (where.classList.contains('now-playing') ? coverLight(where) : null) ?? underLight(where)
  // Nothing under it could be read: its own look's words, as they were.
  if (light === null) return
  const known = choosing.get(where) ?? { light: lightLook, pending: 0 }
  const wanted = goesLight(light, known.light)
  if (wanted === known.light) {
    known.pending = 0
  } else if (++known.pending >= 2) {
    known.light = wanted
    known.pending = 0
  }
  choosing.set(where, known)
  // Over what the look's own words read on: its own words.
  const other = known.light !== lightLook
  where.classList.toggle('words-light', other && !known.light)
  where.classList.toggle('words-dark', other && known.light)
}

/**
 * Watches the CarPlay area's glass cards over the wallpaper, giving each the words it reads there. Returns how to
 * stop.
 */
export function startAdaptiveInk(root: HTMLElement): () => void {
  const look = () => {
    const lightLook = root.closest('.shell')?.classList.contains('appearance-light') ?? false
    for (const card of root.querySelectorAll<HTMLElement>('.glass.lg-system')) {
      if (card.classList.contains('sidebar')) {
        // A column down the whole wallpaper: each item over what's under it, not the bar as a whole.
        for (const item of card.querySelectorAll<HTMLElement>(SIDEBAR_ITEMS)) adapt(item, lightLook)
        continue
      }
      if (card.classList.contains('now-playing')) {
        adapt(card, lightLook)
        continue
      }
      // A picture fills it: the picture's to decide (the map, the photo).
      if (ownPicture(card)) continue
      adapt(card, lightLook)
    }
  }
  look()
  const timer = setInterval(look, EVERY)
  return () => clearInterval(timer)
}
