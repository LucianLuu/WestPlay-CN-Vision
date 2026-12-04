import { fade, levelOf } from '../apps/fade'
import type { MusicPlayer } from '../apps/musicWithGame'
import { reversing } from '../reverse/reverse'
import { useLive } from '../state/store'
let players: readonly MusicPlayer[] = []
const owners = new Set<string>()
const saved = new Map<string, number | null>()
let stopWatching: (() => void) | undefined
let timer: ReturnType<typeof setTimeout> | undefined
export function providePluginPlayers(value: readonly MusicPlayer[]) { players = value }
function attenuate() {
  for (const player of players) {
    try {
      const volume = player.volume()
      if (volume !== null && volume <= 0.205) continue
      if (!saved.has(player.name)) saved.set(player.name, volume)
      player.duck?.(0.2)
      if (volume !== null) fade(player.name, player.sendVolume, levelOf(player.name) ?? volume, 0.2, 300)
    } catch { /* One media provider cannot prevent the others being ducked. */ }
  }
}
function restore() {
  if (owners.size || reversing(useLive.getState())) return
  for (const player of players) {
    if (!saved.has(player.name)) continue
    const previous = saved.get(player.name)
    saved.delete(player.name)
    try {
      const volume = player.volume()
      player.duck?.(null)
      if (previous !== null && previous !== undefined) fade(player.name, player.sendVolume, levelOf(player.name) ?? volume ?? previous, volume !== null && Math.abs(volume - 0.2) > 0.005 ? volume : previous, 300)
    } catch { /* A page may have closed during the prompt. */ }
  }
  stopWatching?.(); stopWatching = undefined
}
function watchReversing() {
  if (stopWatching) return
  let was = reversing(useLive.getState())
  stopWatching = useLive.subscribe(state => {
    const now = reversing(state)
    if (was && !now) {
      clearTimeout(timer)
      // The stock reverse fade finishes first, then voice either reclaims .2 or restores its saved level.
      timer = setTimeout(() => { timer = undefined; if (owners.size) attenuate(); else restore() }, 350)
    }
    was = now
  })
}
/** Multiple plugins share one duck; release waits until the stock reverse fade has completed. */
export function duckMusic(owner: string, on: boolean) {
  if (on) {
    if (owners.has(owner)) return
    owners.add(owner)
    if (owners.size !== 1) return
    watchReversing()
    attenuate()
  } else {
    if (!owners.delete(owner) || owners.size) return
    restore()
  }
}
