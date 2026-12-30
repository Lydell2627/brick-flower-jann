import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { COOKIE, fromHere, mayEnter, NONCE_COOKIE, SESSION_SECONDS, sign, visitorFromGoogle } from '../../../server/session'
import { lock } from '../../../server/settings'

const answer = (status: number) => new NextResponse(null, { status, headers: { 'Cache-Control': 'no-store' } })

/** Signs in with what Google's button gave the page. 403 means a real account, but not an invited one. */
export async function POST(request: NextRequest) {
  const locked = lock()
  if (!locked || !fromHere(request)) return answer(400)
  const { credential } = (await request.json().catch(() => ({}))) as { credential?: unknown }
  const nonce = request.cookies.get(NONCE_COOKIE)?.value ?? ''
  const visitor = typeof credential === 'string' ? await visitorFromGoogle(locked, credential, nonce) : null
  if (!visitor) return answer(401)
  if (!mayEnter(locked, visitor)) return answer(403)

  const response = answer(204)
  response.cookies.set(COOKIE, await sign(locked, visitor), {
    httpOnly: true,
    secure: !!process.env.VERCEL,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  })
  response.cookies.delete(NONCE_COOKIE)
  return response
}

export async function DELETE(request: NextRequest) {
  if (!fromHere(request)) return answer(400)
  const response = answer(204)
  response.cookies.delete(COOKIE)
  return response
}
