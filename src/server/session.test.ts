import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { fromHere, mayEnter, sign, visitorFromCookie, visitorFromGoogle } from './session'
import { lock, personalWords, type Lock } from './settings'

const LOCK: Lock = { clientId: 'garden.apps.example', secret: 'a'.repeat(40), emails: ['her@example.com'] }
const CLAIMS = { sub: '123', email: 'Her@example.com', email_verified: true, nonce: 'asked' }

let keys: ReturnType<typeof createLocalJWKSet>
let google: CryptoKey
let forger: CryptoKey

beforeAll(async () => {
  const pair = await generateKeyPair('RS256')
  google = pair.privateKey
  forger = (await generateKeyPair('RS256')).privateKey
  keys = createLocalJWKSet({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: 'k', alg: 'RS256' }] })
})

const token = (claims: object = {}, { key = google, issuer = 'https://accounts.google.com', audience = LOCK.clientId, expires = '1h' } = {}) =>
  new SignJWT({ ...CLAIMS, ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'k' })
    .setIssuedAt()
    .setIssuer(issuer)
    .setAudience(audience)
    .setExpirationTime(expires)
    .sign(key)

describe('signing in with Google', () => {
  it('lets a real token through', async () => {
    expect(await visitorFromGoogle(LOCK, await token(), 'asked', keys)).toEqual({ id: '123', email: 'Her@example.com' })
  })

  it('turns away anything forged, borrowed, stale or unasked for', async () => {
    const bad = {
      forged: await token({}, { key: forger }),
      'for another site': await token({}, { audience: 'someone-else' }),
      'from another issuer': await token({}, { issuer: 'https://example.com' }),
      expired: await token({}, { expires: '-1m' }),
      'with an unverified address': await token({ email_verified: false }),
      'for another browser': await token({ nonce: 'other' }),
      nonsense: 'not.a.token',
    }
    for (const [name, credential] of Object.entries(bad)) {
      expect(await visitorFromGoogle(LOCK, credential, 'asked', keys), name).toBeNull()
    }
    expect(await visitorFromGoogle(LOCK, await token({ nonce: '' }), '', keys)).toBeNull()
  })

  it('only invites the people on the list, however they write their address', () => {
    expect(mayEnter(LOCK, { id: '1', email: 'HER@example.com' })).toBe(true)
    expect(mayEnter(LOCK, { id: '1', email: 'other@example.com' })).toBe(false)
  })
})

describe('the cookie', () => {
  const her = { id: '123', email: 'her@example.com' }

  it('remembers who it is for', async () => {
    expect(await visitorFromCookie(LOCK, await sign(LOCK, her))).toEqual(her)
  })

  it('is worthless if tampered with, signed elsewhere, or no longer invited', async () => {
    const cookie = await sign(LOCK, her)
    expect(await visitorFromCookie(LOCK, `${cookie.slice(0, -3)}abc`)).toBeNull()
    expect(await visitorFromCookie({ ...LOCK, secret: 'b'.repeat(40) }, cookie)).toBeNull()
    expect(await visitorFromCookie({ ...LOCK, emails: ['someone@example.com'] }, cookie)).toBeNull()
    expect(await visitorFromCookie(LOCK, undefined)).toBeNull()
  })

  it('is only honoured for requests from our own pages', () => {
    const from = (origin?: string) =>
      new Request('https://garden.example/api', { headers: { host: 'garden.example', ...(origin && { origin }) } })
    expect(fromHere(from('https://garden.example'))).toBe(true)
    expect(fromHere(from('https://evil.example'))).toBe(false)
    expect(fromHere(from('null'))).toBe(false)
    expect(fromHere(from())).toBe(false)
  })
})

describe('the settings', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('are never half open', () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', '')
    expect(lock()).toBeNull()
    vi.stubEnv('GOOGLE_CLIENT_ID', 'id')
    expect(lock).toThrow()
    vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'token')
    expect(lock).toThrow()
    vi.stubEnv('GARDEN_EMAILS', ' Her@Example.com, him@example.com ')
    expect(lock()?.emails).toEqual(['her@example.com', 'him@example.com'])
    expect(lock()?.secret).toMatch(/^[0-9a-f]{64}$/)
    vi.stubEnv('SESSION_SECRET', 'too short')
    expect(lock).toThrow()
  })

  it('leave the story’s own words where nothing is written', () => {
    expect(personalWords()).toEqual({})
    vi.stubEnv('STORY_NAME', 'Rose')
    vi.stubEnv('STORY_NOTES', 'one\n\n two ')
    expect(personalWords()).toEqual({ name: 'Rose', notes: ['one', 'two'] })
  })
})
