const TIMEOUT_MS = 15_000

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
