import type { ServerResponse } from 'node:http'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'

const TIMEOUT_MS = 15_000
const MIN_COMPRESSED_LENGTH = 2000

const compress = promisify(gzip)

/** Returns the response, or null if there is nothing at this address. */
export async function load(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`)
  return response
}

export async function loadPage(url: string, init?: RequestInit) {
  const response = await load(url, init)
  if (!response) throw new Error(`Nothing found at ${url}`)
  return response.text()
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export async function loadJson<T>(url: string, init?: RequestInit): Promise<T> {
  return JSON.parse(await loadPage(url, init))
}

/** Returns the text of the first match in an HTML page, without tags. */
export function findText(html: string, pattern: RegExp) {
  return (html.match(pattern)?.[1] ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (entity, name) => ENTITIES[name] ?? entity)
    .trim()
}

/** Answers with JSON, which browsers and the CDN may reuse for some seconds. */
export async function sendJson(response: ServerResponse, status: number, body: unknown, maxAgeSeconds = 0) {
  const text = JSON.stringify(body)
  const accepted = `${response.req.headers['accept-encoding'] ?? ''}`
  const isCompressed = text.length >= MIN_COMPRESSED_LENGTH && accepted.includes('gzip')
  const content = isCompressed ? await compress(text) : text

  response.statusCode = status
  response.setHeader('Content-Type', 'application/json')
  response.setHeader('Vary', 'Accept-Encoding')
  response.setHeader('Cache-Control', maxAgeSeconds > 0 ? getCacheControl(maxAgeSeconds) : 'no-store')
  if (isCompressed) response.setHeader('Content-Encoding', 'gzip')
  response.end(content)
}

/** For a while longer, the CDN answers with what it has while it asks for something newer. */
function getCacheControl(seconds: number) {
  return `public, max-age=${seconds}, s-maxage=${seconds}, stale-while-revalidate=${Math.min(seconds * 4, 600)}`
}
