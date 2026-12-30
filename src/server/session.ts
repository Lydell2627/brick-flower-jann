import { createRemoteJWKSet, jwtVerify, SignJWT, type JWTVerifyGetKey } from 'jose'
import type { Lock } from './settings'

const GOOGLE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com']

export interface Visitor {
  /** Google's own id for the account, which never changes. */
  id: string
  email: string
}

export const COOKIE = 'garden'
export const NONCE_COOKIE = 'garden-nonce'
/** A year: nobody should have to sign in to their own garden twice. */
export const SESSION_SECONDS = 60 * 60 * 24 * 365

const keyOf = ({ secret }: Lock) => new TextEncoder().encode(secret)
export const mayEnter = ({ emails }: Lock, { email }: Visitor) => emails.includes(email.toLowerCase())

/**
 * Checks a token from Google's sign-in button: signed by Google, meant for this site, still
 * fresh, for a verified address, and answering the question this browser was asked.
 * Returns null for anything else.
 */
export async function visitorFromGoogle(
  { clientId }: Lock,
  credential: string,
  nonce: string,
  keys: JWTVerifyGetKey = GOOGLE_KEYS,
): Promise<Visitor | null> {
  if (!nonce) return null
  try {
    const { payload } = await jwtVerify(credential, keys, { issuer: ISSUERS, audience: clientId, algorithms: ['RS256'] })
    const { sub, email, email_verified: verified } = payload
    if (payload.nonce !== nonce || !sub || typeof email !== 'string' || verified !== true) return null
    return { id: sub, email }
  } catch {
    return null
  }
}

export const sign = (lock: Lock, { id, email }: Visitor) =>
  new SignJWT({ email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(keyOf(lock))

/** Who a cookie belongs to, if it is ours and they are still invited. */
export async function visitorFromCookie(lock: Lock, cookie: string | undefined): Promise<Visitor | null> {
  if (!cookie) return null
  try {
    const { payload } = await jwtVerify(cookie, keyOf(lock), { algorithms: ['HS256'] })
    const visitor = { id: payload.sub!, email: String(payload.email) }
    return mayEnter(lock, visitor) ? visitor : null
  } catch {
    return null
  }
}

/** Changes are only taken from this site's own pages. */
export function fromHere(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host === request.headers.get('host')
  } catch {
    return false
  }
}
