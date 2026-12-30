import type { NextRequest } from 'next/server'
import { personCalled, tidyGarden } from '../../../save/garden'
import { KEY_HEADER, type Company, type Knock, type Welcome } from '../../../save/visit'
import { keeper } from '../../../server/keeper'
import { isShared, mayEnter, personalWords } from '../../../server/settings'

/** Far more than a finished garden needs. */
const MOST = 200_000
const answer = (body: Welcome | null, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })

/** Trades copies of the garden with one device. */
export async function POST(request: NextRequest) {
  if (!isShared()) return answer({ alone: true })
  if (!mayEnter(request.headers.get(KEY_HEADER))) return answer(null, 403)
  const text = await request.text()
  if (text.length > MOST) return answer(null, 413)
  let knock: Partial<Knock>
  try {
    knock = Object(JSON.parse(text))
  } catch {
    return answer(null, 400)
  }
  const { print, garden, leaving, hello } = knock
  const reply = await keeper().call({
    print: String(print),
    garden: garden && tidyGarden(garden),
    visitor: visitorFrom(knock.visitor),
    leaving: leaving === true,
  })
  return answer({ ...reply, ...(hello && { words: personalWords() }) })
}

function visitorFrom(raw: Partial<Company> | undefined): Company | undefined {
  const me = personCalled(String(raw?.name ?? ''))
  return me ? { ...me, doing: String(raw?.doing ?? '').slice(0, 60) } : undefined
}
