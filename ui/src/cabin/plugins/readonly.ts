/** Copies store data once per object identity; plugins cannot mutate the host's store through snapshots. */
const copies = new WeakMap<object, unknown>()
export function readOnly<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value
  if (copies.has(value)) return copies.get(value) as T
  const copy = (Array.isArray(value) ? [] : {}) as Record<string, unknown>
  copies.set(value, copy)
  for (const [key, item] of Object.entries(value)) if (typeof item !== 'function') copy[key] = readOnly(item)
  return Object.freeze(copy) as T
}
