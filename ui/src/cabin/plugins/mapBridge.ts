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
  if (control.paint) {
    if (paintMap !== context.map || paintApplied !== control.paint) {
      try {
        for (const p of control.paint) if (context.map.getLayer(p.layer)) context.map.setPaintProperty(p.layer, p.property, p.value)
        paintMap = context.map
        paintApplied = control.paint
        hadPaint = true
      } catch { /* A map style still loading will be retried next frame. */ }
    }
  } else if (hadPaint) {
    hadPaint = false; paintApplied = undefined; paintMap = undefined; restorePaint?.()
  }
}
export const pluginControl = () => control
export const hasPluginFrames = () => frames.size > 0 || hadPaint
