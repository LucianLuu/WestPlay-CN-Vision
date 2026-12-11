import { expect, it, vi } from 'vitest'
import { pluginMap, pluginFrame, pluginControl, providePluginMap, hasPluginFrames, type MapContext } from './mapBridge'

/** A map as a plugin sees it: `lane` stands for the tile a plugin's own app wraps (MapView's `data-wp-lane-app`). */
const contextAt = (lane: boolean) => {
  const paint = vi.fn()
  const context = {
    map: { getLayer: () => true, setPaintProperty: paint },
    element: { closest: (selector: string) => (lane && selector === '[data-wp-lane-app]' ? { lane: true } : null) },
  } as unknown as MapContext
  return { context, paint }
}

it('releases camera, route resting and paint when the last plugin releases the map', () => {
  const restore = vi.fn()
  const { context, paint } = contextAt(true)
  providePluginMap(() => context, restore)
  const stop = pluginMap.onFrame(() => ({ rest: true, camera: { zoomOffset: -1 }, paint: [{ layer: 'ground', property: 'background-color', value: '#123456' }] }))
  pluginFrame(context, null, 0)
  expect(pluginControl().rest).toBe(true); expect(paint).toHaveBeenCalledOnce()
  stop(); expect(pluginControl().rest).toBeUndefined()
  pluginFrame(context, null, 1)
  expect(restore).toHaveBeenCalledOnce(); expect(hasPluginFrames()).toBe(false)
})

it('leaves WestPlay its own map look: a plugin asking for paint on a map that is not its own changes nothing', () => {
  const restore = vi.fn()
  const own = contextAt(false)
  const ours = contextAt(false)
  providePluginMap(() => own.context, restore)
  const stop = pluginMap.onFrame(() => ({ paint: [{ layer: 'route', property: 'line-color', value: '#0f0' }] }))
  pluginFrame(ours.context, null, 0)
  expect(ours.paint).not.toHaveBeenCalled()
  expect(restore).not.toHaveBeenCalled()
  stop()
})

it('applies a plugin’s table once, not every frame, while it asks for the same colours', () => {
  const { context, paint } = contextAt(true)
  providePluginMap(() => context, () => {})
  // The same table built anew each frame, as a plugin's own render does.
  const table = () => [{ layer: 'route', property: 'line-color', value: '#0f0' }]
  const stop = pluginMap.onFrame(() => ({ paint: table() }))
  for (let frame = 0; frame < 5; frame++) pluginFrame(context, null, frame)
  expect(paint).toHaveBeenCalledTimes(1)
  stop()
})

