import { randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { tidy } from '../../../save/save'
import type { Arrival } from '../../../save/visit'
import { load, Overtaken, store } from '../../../server/saves'
import { COOKIE, fromHere, NONCE_COOKIE, visitorFromCookie } from '../../../server/session'
import { lock, personalWords } from '../../../server/settings'

/** Far more than a finished story needs. */
const MOST = 200_000
const HEADERS = { 'Cache-Control': 'private, no-store' }
const answer = (body: unknown, status = 200) => Response.json(body, { status, headers: HEADERS })

/** What to show at the gate: the garden, or a way to sign in. */
export async function GET() {
  const locked = lock()
  if (!locked) return answer({ state: 'open', words: personalWords(), account: null, kept: null } satisfies Arrival)

  const jar = await cookies()
  const visitor = await visitorFromCookie(locked, jar.get(COOKIE)?.value)
  if (!visitor) {
    const nonce = randomUUID()
    jar.set(NONCE_COOKIE, nonce, { httpOnly: true, secure: isSecure(), sameSite: 'lax', path: '/', maxAge: 3600 })
    return answer({ state: 'locked', clientId: locked.clientId, nonce } satisfies Arrival)
  }
  return answer(await welcome(visitor.id))
}

async function welcome(id: string): Promise<Arrival> {
  const kept = await load(id)
  return {
    state: 'open',
    words: personalWords(),
    account: id,
    kept: kept && { save: tidy(kept.save), tag: kept.tag },
  }
}

const isSecure = () => !!process.env.VERCEL

/** Keeps a save. Answers 409 with the newer one if another device got there first. */
export async function PUT(request: NextRequest) {
  const locked = lock()
  if (!locked || !fromHere(request)) return answer({}, 403)
  const visitor = await visitorFromCookie(locked, request.cookies.get(COOKIE)?.value)
  if (!visitor) return answer({}, 401)

  const text = await request.text()
  if (text.length > MOST) return answer({}, 413)
  let body: { save?: unknown; tag?: unknown }
  try {
    body = JSON.parse(text)
  } catch {
    return answer({}, 400)
  }
  try {
    const tag = await store(visitor.id, tidy(body.save), typeof body.tag === 'string' ? body.tag : null)
    return answer({ tag })
  } catch (error) {
    if (!(error instanceof Overtaken)) throw error
    const kept = await load(visitor.id)
    return answer(kept && { save: tidy(kept.save), tag: kept.tag }, 409)
  }
}
