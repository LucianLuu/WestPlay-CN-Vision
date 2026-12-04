import { expect, it, vi } from 'vitest'
import { pluginMap, pluginFrame, pluginControl, providePluginMap, hasPluginFrames, type MapContext } from './mapBridge'
it('releases camera, route resting and paint when the last plugin releases the map', () => {
  const restore = vi.fn(), paint = vi.fn()
  const context = { map: { getLayer: () => true, setPaintProperty: paint } } as unknown as MapContext
  providePluginMap(() => context, restore)
  const stop = pluginMap.onFrame(() => ({ rest: true, camera: { zoomOffset: -1 }, paint: [{ layer: 'ground', property: 'background-color', value: '#123456' }] }))
  pluginFrame(context, null, 0)
  expect(pluginControl().rest).toBe(true); expect(paint).toHaveBeenCalledOnce()
  stop(); expect(pluginControl().rest).toBeUndefined()
  pluginFrame(context, null, 1)
  expect(restore).toHaveBeenCalledOnce(); expect(hasPluginFrames()).toBe(false)
})
