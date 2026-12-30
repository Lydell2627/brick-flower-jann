import { getCache } from '@vercel/functions'

/*
 * Somewhere fast that every copy of the server shares, for what changes from second to
 * second. It may forget anything at any time: nothing may depend on it remembering.
 */

export interface Quick {
  get: (key: string) => Promise<unknown>
  set: (key: string, value: unknown) => Promise<void>
}

const MONTH = 30 * 24 * 3600

const onVercel: Quick = {
  get: (key) =>
    getCache({ namespace: 'garden' })
      .get(key)
      .catch(() => null),
  set: (key, value) =>
    getCache({ namespace: 'garden' })
      .set(key, value, { ttl: MONTH })
      .catch(() => {}),
}

const held = new Map<string, string>()
const inMind: Quick = {
  get: async (key) => JSON.parse(held.get(key) ?? 'null'),
  set: async (key, value) => void held.set(key, JSON.stringify(value)),
}

export const quick = (): Quick => (process.env.VERCEL ? onVercel : inMind)
