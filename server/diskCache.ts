import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

// Vercel only allows to write temporary files
const FOLDER = process.env.VERCEL
  ? pathToFileURL(`${tmpdir()}/live-city/`)
  : new URL('../node_modules/.cache/live-city/', import.meta.url)
const SAVE_DELAY_MS = 500

type Entry<T> = { expires: number; value: T }

const caches = new Set<DiskCache<unknown>>()

/** Frees the memory of all caches, which are read from their files again. */
export function releaseDiskCaches() {
  for (const cache of caches) cache.release()
}

/** A JSON file that keeps values beyond restarts of the server. */
export class DiskCache<T> {
  private readonly file: URL
  private entries: Promise<Map<string, Entry<T>>> | undefined
  private saveTimer: ReturnType<typeof setTimeout> | undefined

  constructor(name: string) {
    this.file = new URL(`${name}.json`, FOLDER)
    caches.add(this as DiskCache<unknown>)
  }

  async get(key: string): Promise<{ value: T } | undefined> {
    const entry = (await this.load()).get(key)
    return entry && entry.expires > Date.now() ? entry : undefined
  }

  async set(key: string, value: T, lifetimeMs: number) {
    const entries = await this.load()
    entries.set(key, { expires: Date.now() + lifetimeMs, value })
    clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => {
      this.save(entries).catch((error) => console.warn('Could not save a cache:', error))
    }, SAVE_DELAY_MS)
  }

  /** Frees the memory, but keeps the file. */
  release() {
    this.entries = undefined
  }

  private load() {
    this.entries ??= readFile(this.file, 'utf8').then(
      (text) => new Map<string, Entry<T>>(JSON.parse(text)),
      () => new Map(),
    )
    return this.entries
  }

  private async save(entries: Map<string, Entry<T>>) {
    const current = [...entries].filter(([, { expires }]) => expires > Date.now())
    await mkdir(FOLDER, { recursive: true })

    // replaces the file at once, so that it is never read half-written
    const temporary = new URL(`${this.file.href}.${process.pid}.tmp`)
    await writeFile(temporary, JSON.stringify(current))
    await rename(temporary, this.file)
  }
}
