import { afterEach, expect, it, vi } from 'vitest'
const fake = vi.hoisted(() => ({ reverse: false, listeners: new Set<(state: unknown) => void>() }))
vi.mock('../state/store', () => ({ useLive: { getState: () => ({ reverse: fake.reverse }), subscribe: (fn: (state: unknown) => void) => { fake.listeners.add(fn); return () => fake.listeners.delete(fn) } } }))
vi.mock('../reverse/reverse', () => ({ reversing: (state: { reverse: boolean }) => state.reverse }))
vi.mock('../apps/fade', () => ({ levelOf: () => null, fade: (_name: string, send: (n: number) => void, _from: number, to: number) => send(to) }))
import { duckMusic, providePluginPlayers } from './media'
function player(initial = 0.8) {
  let volume = initial
  const result = { name: 'test', volume: () => volume, sendVolume: (n: number) => { volume = n }, setVolume: (n: number) => { volume = n }, duck: vi.fn(), pauseHere() {}, resumeHere() {}, playingHere: () => false, skip() {}, subscribe: () => () => {} }
  providePluginPlayers([result])
  return result
}
afterEach(() => { fake.reverse = false; duckMusic('a', false); duckMusic('b', false); vi.useRealTimers() })
it('restores after the last owner and preserves a new volume chosen by the player', () => {
  const p = player()
  duckMusic('a', true); duckMusic('b', true); expect(p.volume()).toBe(0.2)
  duckMusic('a', false); expect(p.volume()).toBe(0.2)
  duckMusic('b', false); expect(p.volume()).toBe(0.8)
  duckMusic('a', true); p.sendVolume(0.1); duckMusic('a', false); expect(p.volume()).toBe(0.1)
})
it('does not turn up quiet music or interrupt the reverse fade', () => {
  vi.useFakeTimers()
  const quiet = player(0.1); duckMusic('a', true); duckMusic('a', false); expect(quiet.volume()).toBe(0.1); expect(quiet.duck).not.toHaveBeenCalled()
  const p = player(0.8); duckMusic('a', true)
  fake.reverse = true; for (const listener of fake.listeners) listener({reverse:true})
  p.sendVolume(0.15); duckMusic('a', false); expect(p.volume()).toBe(0.15)
  fake.reverse = false; p.sendVolume(0.2); for (const listener of fake.listeners) listener({reverse:false})
  vi.advanceTimersByTime(350); expect(p.volume()).toBe(0.8)
})
