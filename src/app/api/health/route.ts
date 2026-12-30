import { load, Overtaken, store } from '../../../server/saves'
import { lock, personalWords } from '../../../server/settings'

/*
 * Whether everything is set up, for whoever is setting it up. Says only yes or no, never
 * what any of it is.
 */

const AGAIN = 60_000
let last: { at: number; saving: string } | undefined

/** Writes and reads back one small file, at most once a minute. */
async function saving(): Promise<string> {
  if (last && Date.now() - last.at < AGAIN) return last.saving
  let result: string
  try {
    const before = await load('health')
    const stamp = String(Date.now())
    await store('health', { stamp }, before?.tag ?? null)
    const after = (await load('health'))?.save as { stamp?: string } | undefined
    result = after?.stamp === stamp ? 'works' : 'wrote, but read back something else'
  } catch (error) {
    // Two checks at once still show that both can reach the store.
    result = error instanceof Overtaken ? 'works' : 'fails'
    if (result === 'fails') console.error(error)
  }
  last = { at: Date.now(), saving: result }
  return result
}

export async function GET() {
  let signIn: string
  try {
    signIn = lock() ? 'on: only invited accounts can come in' : 'off: set GOOGLE_CLIENT_ID and GARDEN_EMAILS'
  } catch {
    signIn = 'half set up: set GARDEN_EMAILS as well'
  }
  const words = personalWords()
  return Response.json(
    {
      signIn,
      saving: await saving(),
      written: Object.fromEntries((['name', 'from', 'secret', 'letter', 'notes'] as const).map((part) => [part, part in words])),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
