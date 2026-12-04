import { describe, expect, it, vi } from 'vitest'
import { loadPlugins, manifestOf, pluginURL } from './loader'
import { readOnly } from './readonly'

describe('plugin discovery and isolation', () => {
  const origin = 'https://westplay.cabin'
  const manifest = (id: string) => ({ id, name: id, version: '1.0', api: 1, entry: 'entry.js', styles: ['style.css'] })
  it('rejects escaped paths and unsupported APIs', () => {
    for (const file of ['../x.js', '/x.js', 'https://evil/x', '%2e%2e/x', 'a\\x', 'a/../x', 'x.js?q']) expect(() => pluginURL('baibu', file, origin)).toThrow()
    expect(() => manifestOf({ ...manifest('baibu'), api: 2 }, 'baibu', origin)).toThrow()
    expect(pluginURL('baibu', 'engine/entry.js', origin)).toBe(origin + '/plugins/baibu/engine/entry.js')
  })
  it('silently ignores a missing or malformed discovery file', async () => {
    for (const value of [null, {}, ['../x'], ['baibu', 3]]) {
      const report = vi.fn(), scope = vi.fn()
      await loadPlugins({ origin, fetch: async () => value, importModule: vi.fn(), style: vi.fn(), scope, report })
      expect(report).not.toHaveBeenCalled(); expect(scope).not.toHaveBeenCalled()
    }
  })
  it('cleans up failed plugins, activates the others once, and tears down styles', async () => {
    const disposed: string[] = [], committed: string[] = [], styles: string[] = [], reported: string[] = []
    const stop = await loadPlugins({ origin,
      fetch: async url => url.endsWith('plugins.json') ? ['broken', 'good', 'good'] : manifest(url.split('/')[4]),
      importModule: async url => ({ default: () => { if (url.includes('/broken/')) throw Error('intentional'); return () => disposed.push('module') } }),
      style: async url => () => { styles.push(url) },
      scope: m => ({ api: {}, commit: () => { committed.push(m.id) }, dispose: () => { disposed.push(m.id) } }),
      report: id => { reported.push(id) },
    })
    expect(committed).toEqual(['good']); expect(reported).toEqual(['broken']); expect(disposed).toContain('broken')
    stop(); expect(disposed).toContain('good'); expect(disposed).toContain('module'); expect(styles).toHaveLength(2)
  })
  it('times out one module without blocking another and never activates a late import', async () => {
    let late: ((value: { default: () => void }) => void) | undefined
    const activate = vi.fn(), dispose = vi.fn(), commit = vi.fn(), report = vi.fn()
    await loadPlugins({ origin, timeout: 20,
      fetch: async url => url.endsWith('plugins.json') ? ['slow', 'good'] : { ...manifest(url.split('/')[4]), styles: [] },
      importModule: async url => url.includes('/slow/') ? new Promise(resolve => { late = resolve }) : { default: () => {} },
      style: vi.fn(), scope: m => ({ api: {}, dispose, commit: () => commit(m.id) }), report,
    })
    late?.({ default: activate }); await Promise.resolve(); await Promise.resolve()
    expect(activate).not.toHaveBeenCalled(); expect(commit).toHaveBeenCalledExactlyOnceWith('good'); expect(dispose).toHaveBeenCalledOnce(); expect(report).toHaveBeenCalledOnce()
  })
  it('returns frozen data detached from mutable stores and retains route identity', () => {
    const route = { nodes: [[1, 2]] }, store = { route, telemetry: { speed: 20 }, setter() {} }
    const copy = readOnly(store)
    expect(copy).not.toBe(store); expect(Object.isFrozen(copy.route.nodes[0])).toBe(true)
    expect(copy.route).toBe(readOnly({ route }).route)
    expect(() => { copy.telemetry.speed = 0 }).toThrow()
    expect(store.telemetry.speed).toBe(20); expect('setter' in copy).toBe(false)
  })
  it('also removes styles when an activated plugin fails later', async () => {
    let fail: (() => void) | undefined
    const styleStop = vi.fn(), dispose = vi.fn()
    await loadPlugins({ origin, fetch: async url => url.endsWith('plugins.json') ? ['good'] : manifest('good'),
      importModule: async () => ({ default: () => {} }), style: async () => styleStop,
      scope: () => ({ api: {}, commit() {}, dispose, setFailureHandler: callback => { fail = callback } }), report: vi.fn(),
    })
    fail?.(); fail?.(); expect(styleStop).toHaveBeenCalledOnce(); expect(dispose).toHaveBeenCalledOnce()
  })
  it('does not report the same runtime failure again when async activation then rejects', async () => {
    let fail: (() => void) | undefined
    const report = vi.fn(), dispose = vi.fn()
    await loadPlugins({ origin, fetch: async url => url.endsWith('plugins.json') ? ['good'] : { ...manifest('good'), styles: [] },
      importModule: async () => ({ default: async () => { fail?.(); throw Error('scope already reported this error') } }), style: vi.fn(),
      scope: () => ({ api: {}, commit() {}, dispose, setFailureHandler: callback => { fail = callback } }), report,
    })
    expect(dispose).toHaveBeenCalledOnce(); expect(report).not.toHaveBeenCalled()
  })
})
