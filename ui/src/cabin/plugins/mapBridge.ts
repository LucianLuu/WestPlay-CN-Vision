import type maplibregl from 'maplibre-gl'
import type { TruckSample } from '../maps/camera'
import type { MapData } from '../maps/mapData'
import type { Progress, Spans } from '../maps/route'
import type { LiveState } from '../state/store'

/** API 1 map snapshot. Raw MapLibre handles are intentional; host bookkeeping stays private. */
export interface MapContext {
  map: maplibregl.Map
  element: HTMLElement
  puck: maplibregl.Marker
  data: MapData
  routeShown: { route: LiveState['route']; spans: Spans; active: Spans } | null
  progress: Progress | null
  northUp: boolean
  flat: boolean
  mode: 'follow' | 'browse' | 'return'
}
export interface FrameControl {
  rest?: boolean
  camera?: { zoomOffset?: number; pitch?: number; padding?: Partial<{ top: number; bottom: number; left: number; right: number }> }
  /** A list of MapLibre paint overrides. The base day/night paint is restored on release. */
  paint?: { layer: string; property: string; value: unknown }[]
}
type Frame = (context: MapContext, pose: TruckSample | null, now: number) => FrameControl | void
const frames = new Set<Frame>()
let provider: (() => MapContext | null) | undefined
let control: FrameControl = {}
let hadPaint = false
let paintMap: maplibregl.Map | undefined
let paintApplied: FrameControl['paint']
let paintKey: string | undefined
let restorePaint: (() => void) | undefined
export const pluginMap = {
  current: () => provider?.() ?? null,
  onFrame(callback: Frame) { frames.add(callback); return () => { frames.delete(callback); if (!frames.size) control = {} } },
}
export function providePluginMap(read: () => MapContext | null, restore: () => void) { provider = read; restorePaint = restore }
export function pluginFrame(context: MapContext, pose: TruckSample | null, now: number) {
  control = {}
  for (const callback of frames) {
    const next = callback(context, pose, now)
    if (next) control = { ...control, ...next }
  }
  // A plugin's map only: the MapView wrapped in a plugin app's own screen marks its tile with `data-wp-lane-app`
  // (MapView.tsx). WestPlay's own map — the Maps app, the Dashboard when no plugin's map holds it — is not such a
  // tile, and keeps its own light/dark look: without this, what a plugin asked of its map stayed on ours, so 百步's
  // green route and yellow roads were still drawn over WestPlay's map after its own had been opened (owner
  // 2026-12-11: the blue route and white roads must come back).
  if (!context.element?.closest?.('[data-wp-lane-app]')) control = {}
  if (control.paint) {
    // The table's own words, not the array it came in: a plugin that builds the same table anew each frame (a new
    // array of new entries, same values) is asking for nothing, and re-setting every layer of it each frame is what
    // made a zoom stutter (owner 2026-12-11: 百步's table rebuilt, the whole style re-applied while the camera
    // moved). The key is only worked out when the array isn't the same one as last frame's.
    const key = paintApplied === control.paint ? paintKey : paintWords(control.paint)
    if (paintMap !== context.map || key !== paintKey) {
      try {
        for (const p of control.paint) if (context.map.getLayer(p.layer)) context.map.setPaintProperty(p.layer, p.property, p.value)
        paintMap = context.map
        paintApplied = control.paint
        paintKey = key
        hadPaint = true
      } catch { /* A map style still loading will be retried next frame. */ }
    }
  } else if (hadPaint) {
    hadPaint = false; paintApplied = undefined; paintKey = undefined; paintMap = undefined; restorePaint?.()
  }
}

/** A paint table's values as one string: the same table built again reads the same. */
function paintWords(paint: NonNullable<FrameControl['paint']>): string {
  let words = ''
  for (const p of paint) words += `${p.layer}\u0001${p.property}\u0001${String(p.value)}\u0002`
  return words
}
export const pluginControl = () => control
export const hasPluginFrames = () => frames.size > 0 || hadPaint
