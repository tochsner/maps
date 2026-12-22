import { promisify } from 'node:util'
import { gunzip, gzip } from 'node:zlib'
import { DiskCache } from './diskCache.ts'

const { env } = process
const REDIS_URL = env.KV_REST_API_URL ?? env.UPSTASH_REDIS_REST_URL
const REDIS_TOKEN = env.KV_REST_API_TOKEN ?? env.UPSTASH_REDIS_REST_TOKEN
const TIMEOUT_MS = 3000

const compress = promisify(gzip)
const decompress = promisify(gunzip)

type Cache<T> = {
  get(key: string): Promise<{ value: T } | undefined>
  set(key: string, value: T, lifetimeMs: number): Promise<void>
}

/** Keeps values in Redis, where all instances of the server find them. */
class RedisCache<T> implements Cache<T> {
  private readonly name: string

  constructor(name: string) {
    this.name = name
  }

  async get(key: string) {
    try {
      const text = await sendCommand<string | null>('GET', `${this.name}:${key}`)
      return text ? { value: JSON.parse((await decompress(Buffer.from(text, 'base64'))).toString()) as T } : undefined
    } catch (error) {
      console.warn('Could not read the shared cache:', error)
    }
  }

  async set(key: string, value: T, lifetimeMs: number) {
    try {
      const text = (await compress(JSON.stringify(value))).toString('base64')
      await sendCommand('SET', `${this.name}:${key}`, text, 'PX', lifetimeMs)
    } catch (error) {
      console.warn('Could not write to the shared cache:', error)
    }
  }
}

async function sendCommand<T>(...command: (string | number)[]): Promise<T> {
  const response = await fetch(REDIS_URL!, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${command[0]}`)
  return ((await response.json()) as { result: T }).result
}

const hasRedis = Boolean(REDIS_URL && REDIS_TOKEN)

/** Without Redis, values are kept in files, which only this server knows. */
function createCache<T>(name: string): Cache<T> {
  return hasRedis ? new RedisCache<T>(name) : new DiskCache<T>(name)
}

const counts = createCache<number>('counts')
const localCounts = new Map<string, number>()

/** Increases a counter that all instances share and returns its new value. */
export async function increaseCount(key: string, lifetimeMs: number) {
  const local = (localCounts.get(key) ?? (hasRedis ? 0 : ((await counts.get(key))?.value ?? 0))) + 1
  // another request may have counted in the meantime
  const count = Math.max(local, (localCounts.get(key) ?? 0) + 1)
  localCounts.set(key, count)
  if (!hasRedis) {
    await counts.set(key, count, lifetimeMs)
    return count
  }
  try {
    const shared = await sendCommand<number>('INCR', `counts:${key}`)
    if (shared === 1) await sendCommand('PEXPIRE', `counts:${key}`, lifetimeMs)
    return shared
  } catch (error) {
    console.warn('Could not reach the shared counter:', error)
    return count
  }
}

/** Remembers results by key. Simultaneous lookups share one request, failed ones are tried again. */
export function memoizeShared<T>(name: string, lifetimeMs: number, lookUp: (key: string) => Promise<T>) {
  const cache = createCache<T>(name)
  const pending = new Map<string, Promise<T>>()

  const find = async (key: string) => {
    const known = await cache.get(key)
    if (known) return known.value
    const value = await lookUp(key)
    await cache.set(key, value, lifetimeMs)
    return value
  }
  return (key: string) => {
    let result = pending.get(key)
    if (!result) {
      result = find(key).finally(() => pending.delete(key))
      pending.set(key, result)
    }
    return result
  }
}
