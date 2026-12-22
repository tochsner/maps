import { getSwissDate } from '../src/events/program.ts'
import { memoizeShared } from './sharedCache.ts'

const CACHE_MS = 30 * 60_000
const RETRY_MS = 60_000

/** Reuses what was loaded for a while, but never beyond the day it was loaded for. */
export function cacheForToday<T>(name: string, loadForDate: (date: string) => Promise<T>) {
  const loadShared = memoizeShared(name, CACHE_MS, loadForDate)
  let cached: { date: string; value: T } | undefined
  let pending: Promise<void> | undefined
  let nextLoad = 0

  async function refresh(date: string) {
    try {
      cached = { date, value: await loadShared(date) }
      nextLoad = Date.now() + CACHE_MS
    } catch (error) {
      nextLoad = Date.now() + RETRY_MS
      console.warn('Could not load a program:', error)
    }
  }

  return async (): Promise<T | undefined> => {
    const date = getSwissDate(new Date())
    if (Date.now() >= nextLoad || (cached && cached.date !== date)) {
      // all requests share one load, to go easy on the source
      pending ??= refresh(date).finally(() => (pending = undefined))
      await pending
    }
    return cached?.date === date ? cached.value : undefined
  }
}

/** Remembers results by key. Failed lookups are tried again the next time. */
export function memoize<T>(lookUp: (key: string) => Promise<T>, results = new Map<string, Promise<T>>()) {
  return (key: string) => {
    let result = results.get(key)
    if (!result) {
      result = lookUp(key)
      results.set(key, result)
      result.catch(() => results.delete(key))
    }
    return result
  }
}
