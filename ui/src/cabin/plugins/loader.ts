/** Public discovery protocol. No Rust bridge or build-time knowledge of plugins. */
export const HOST_MARKER = 'westplay-plugin-host/1'
export const API_VERSION = 1
const ID = /^[a-z0-9][a-z0-9_-]{0,63}$/
/** A plugin's own picture on the truck's instrument cluster (百步 2026-12-07): the cluster's middle can show
 * `page` instead of WestPlay's dials and map, turned on in Settings › Display & Performance and flipped to with
 * the cluster's own key. */
export interface ClusterCard {
  /** The mode's name, said while it flips to it. */
  title: string
  /** The page in the plugin's folder, filling the cluster. */
  page: string
  /** The switch's own words in the settings. */
  setting: string
}
export interface Manifest {
  id: string
  name: string
  version: string
  api: 1
  entry: string
  styles?: string[]
  clusterCard?: ClusterCard
}
export function pluginURL(id: string, relative: string, origin: string): string {
  if (!ID.test(id) || typeof relative !== 'string' || !relative || /[\\?#%:]/.test(relative)) throw Error('Invalid plugin path')
  if (relative.startsWith('/') || relative.split('/').some(part => !part || part === '.' || part === '..')) throw Error('Invalid plugin path')
  const base = new URL(`/plugins/${id}/`, origin)
  const result = new URL(relative, base)
  if (!result.href.startsWith(base.href)) throw Error('Plugin path escaped its directory')
  return result.href
}
export function manifestOf(value: unknown, id: string, origin: string): Manifest {
  if (!value || typeof value !== 'object') throw Error('Invalid manifest')
  const m = value as Manifest
  if (m.id !== id || !m.name || typeof m.name !== 'string' || typeof m.version !== 'string' || m.api !== API_VERSION || (m.styles !== undefined && !Array.isArray(m.styles))) throw Error('Invalid manifest/API')
  pluginURL(id, m.entry, origin)
  for (const style of m.styles ?? []) pluginURL(id, style, origin)
  // A cluster card's page sits in the plugin's folder too (the cluster page loads it as it is, so the path must
  // stay inside: a bad one fails the whole manifest, as a bad entry does).
  if (m.clusterCard !== undefined) {
    const card = m.clusterCard as ClusterCard
    if (
      !card ||
      typeof card !== 'object' ||
      typeof card.title !== 'string' ||
      typeof card.setting !== 'string' ||
      typeof card.page !== 'string'
    )
      throw Error('Invalid cluster card')
    pluginURL(id, card.page, origin)
  }
  return m
}
export interface PluginScope {
  api: unknown
  commit(): void
  dispose(): void
  setFailureHandler?(callback: () => void): void
}
interface Environment {
  origin: string
  fetch(url: string, signal: AbortSignal): Promise<unknown>
  importModule(url: string): Promise<{ default?: (api: never) => unknown; activate?: (api: never) => unknown }>
  style(url: string, signal: AbortSignal): Promise<() => void>
  scope(manifest: Manifest): PluginScope
  report(id: string, error: unknown): void
  timeout?: number
}
export async function loadPlugins(env: Environment): Promise<() => void> {
  const timeout = env.timeout ?? 5000
  const cleanups: (() => void)[] = []
  const listAbort = new AbortController()
  let list: unknown
  let listTimer: ReturnType<typeof setTimeout> | undefined
  try {
    list = await Promise.race([
      env.fetch(new URL('/plugins/plugins.json', env.origin).href, listAbort.signal),
      new Promise((_, reject) => { listTimer = setTimeout(() => reject(Error('Discovery timed out')), timeout) }),
    ])
  } catch { return () => {} } finally { clearTimeout(listTimer); listAbort.abort() }
  // A malformed discovery file is equivalent to an absent file; never partly execute it.
  if (!Array.isArray(list) || list.length > 64 || !list.every(id => typeof id === 'string' && ID.test(id))) return () => {}
  await Promise.all([...new Set(list as string[])].map(async id => {
    const abort = new AbortController()
    let scope: PluginScope | undefined
    let closed = false
    const resources: (() => void)[] = []
    const dispose = () => { if (closed) return; closed = true; abort.abort(); scope?.dispose(); for (const stop of resources.splice(0).reverse()) stop() }
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        (async () => {
          const manifest = manifestOf(await env.fetch(pluginURL(id, 'plugin.json', env.origin), abort.signal), id, env.origin)
          if (closed) return
          scope = env.scope(manifest)
          scope.setFailureHandler?.(dispose)
          for (const file of manifest.styles ?? []) {
            const stop = await env.style(pluginURL(id, file, env.origin), abort.signal)
            if (closed) { stop(); return }
            resources.push(stop)
          }
          const module = await env.importModule(pluginURL(id, manifest.entry, env.origin))
          if (closed) return
          const activate = module.default ?? module.activate
          if (typeof activate !== 'function') throw Error('Entry must export activate(api) or default')
          const cleanup = await activate(scope.api as never)
          if (typeof cleanup === 'function') { if (closed) cleanup(); else resources.push(cleanup as () => void) }
          if (!closed) scope.commit()
        })(),
        new Promise((_, reject) => { timer = setTimeout(() => reject(Error('Plugin timed out')), timeout) }),
      ])
      cleanups.push(dispose)
    } catch (error) { const wasClosed = closed; dispose(); if (!wasClosed) env.report(id, error) } finally { clearTimeout(timer) }
  }))
  return () => { for (const stop of cleanups.splice(0).reverse()) stop() }
}
