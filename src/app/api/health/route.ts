import { keeper } from '../../../server/keeper'
import { isShared, personalWords } from '../../../server/settings'

/*
 * Whether everything is set up, for whoever is setting it up. Says only yes or no, never
 * what any of it is. Asking costs next to nothing: it writes only if nothing ever has.
 */
export async function GET() {
  const words = personalWords()
  let shared: string
  let saving: unknown
  try {
    shared = isShared() ? 'yes, with whoever has the link' : 'no: set GARDEN_KEY'
    saving = isShared() ? await keeper().check() : null
  } catch (error) {
    console.error(error)
    shared = 'something is wrong: see the logs'
  }
  return Response.json(
    {
      shared,
      saving,
      written: Object.fromEntries((['guide', 'from', 'secret', 'letter', 'notes'] as const).map((part) => [part, part in words])),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
