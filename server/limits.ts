import type { IncomingMessage } from 'node:http'

// generous for a single visitor, who needs about ten requests per minute
const BURST = 150
const PER_SECOND = 3

const MAX_VISITORS = 5000

const visitors = new Map<string, { tokens: number; time: number }>()

/** Keeps a single visitor from using up what everyone shares. Returns whether the request may continue. */
export function admit(request: IncomingMessage) {
  const address = getAddress(request)
  const now = Date.now()
  const { tokens, time } = visitors.get(address) ?? { tokens: BURST, time: now }
  const available = Math.min(BURST, tokens + ((now - time) / 1000) * PER_SECOND)

  // the visitor who was seen the longest ago comes first
  visitors.delete(address)
  visitors.set(address, { tokens: Math.max(available - 1, 0), time: now })
  if (visitors.size > MAX_VISITORS) visitors.delete(visitors.keys().next().value!)
  return available >= 1
}

function getAddress({ headers, socket }: IncomingMessage) {
  // visitors could send any address in this header, but Vercel overwrites it
  const forwarded = process.env.VERCEL ? headers['x-forwarded-for'] : undefined
  return `${forwarded ?? socket.remoteAddress}`
}
