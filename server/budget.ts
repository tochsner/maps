import { increaseCount } from './sharedCache.ts'

const DAY_MS = 24 * 60 * 60_000

/** Counts the requests to a service over a day, across restarts, to stay below its limit. */
export class DailyBudget {
  private readonly name: string
  private readonly limit: number

  constructor(name: string, limit: number) {
    this.name = name
    this.limit = limit
  }

  /** Reserves a request, or throws if there are none left today. */
  async spend() {
    const day = new Date().toISOString().slice(0, 10)
    const used = await increaseCount(`${this.name}/${day}`, 2 * DAY_MS)
    if (used > this.limit) throw new Error(`The daily budget for ${this.name} is used up.`)
  }
}
