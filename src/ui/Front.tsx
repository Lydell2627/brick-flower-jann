import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { readSave, readStep, readWords, writeSave, writeStep, writeWords } from '../save/device'
import { settle } from '../save/save'
import type { Arrival } from '../save/visit'
import { fill, personalise, type Personal } from '../story/personal'
import { drawGoogleButton, inAnApp } from './google'
import { HEART } from './Hearts'

/** Fetched ahead of time, but only once the words in it are known. */
const loadGame = () => import('../Game')
const Game = lazy(loadGame)

type Gate =
  | { at: 'knocking' }
  | { at: 'locked'; clientId: string; nonce: string; note?: string }
  | { at: 'shut' }
  | { at: 'ready' }
  | { at: 'inside' }

/** Looking around while testing should not mean opening an envelope every time. */
const JUMPING = /[?&](chapter|story)=/.test(window.location.search)

/** The way in: an envelope with her name on it, that only opens for her. */
export default function Front() {
  const [gate, setGate] = useState<Gate>({ at: 'knocking' })

  const knock = useCallback(async (note?: string) => {
    let arrival: Arrival
    try {
      const response = await fetch('/api/garden', { cache: 'no-store' })
      if (!response.ok) throw new Error(String(response.status))
      arrival = (await response.json()) as Arrival
    } catch {
      // No connection. Someone who has been in before can still play from this device.
      if (!readStep()) return setGate({ at: 'shut' })
      welcome((readWords() ?? {}) as Partial<Personal>)
      return
    }
    if (arrival.state === 'locked') return setGate({ at: 'locked', clientId: arrival.clientId, nonce: arrival.nonce, ...(note && { note }) })

    const { account, kept, words } = arrival
    if (account) {
      const save = settle(readSave(), readStep(), account, kept)
      writeSave(save)
      writeStep({ owner: account, tag: kept?.tag ?? '', save: kept ? JSON.stringify(kept.save) : '' })
      writeWords(words)
    }
    welcome(words)
  }, [])

  const welcome = (words: Partial<Personal>) => {
    personalise(words)
    void loadGame()
    setGate({ at: JUMPING ? 'inside' : 'ready' })
  }

  useEffect(() => void knock(), [knock])

  return (
    <>
      {gate.at === 'inside' && (
        <Suspense fallback={null}>
          <Game />
        </Suspense>
      )}
      <Envelope gate={gate} onKnock={knock} onEnter={() => setGate({ at: 'inside' })} />
    </>
  )
}

interface EnvelopeProps {
  gate: Gate
  onKnock: (note?: string) => Promise<void>
  onEnter: () => void
}

const DRIFTING = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  scale: 0.5 + ((i * 13) % 10) / 9,
  animationDuration: `${11 + ((i * 7) % 9)}s`,
  animationDelay: `${-((i * 5) % 17)}s`,
}))

function Envelope({ gate, onKnock, onEnter }: EnvelopeProps) {
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(JUMPING)
  const ready = gate.at === 'ready' || gate.at === 'inside'
  const back = ready && Object.keys(readSave().story.done).length > 0
  if (gone && gate.at !== 'locked' && gate.at !== 'shut') return null

  const enter = () => {
    onEnter()
    setTimeout(() => setGone(true), 1500)
  }
  return (
    <main className="front" data-leaving={gate.at === 'inside'}>
      <div className="drifting" aria-hidden="true">
        {DRIFTING.map((style, i) => (
          <svg key={i} viewBox="0 0 20 20" style={style}>
            <path d={HEART} />
          </svg>
        ))}
      </div>
      <div className="envelope" data-open={open}>
        <div className="envelope-back" />
        <div className="envelope-letter">
          <p className="handwritten">
            {back
              ? fill('Welcome back{, name}. Everything is just as you left it, and somebody small has been watching the gate.')
              : 'There’s a garden in here. It has forgotten nearly everything, and it’s been waiting for someone exactly like you.'}
          </p>
          <button type="button" className="button primary" disabled={!open} onClick={enter}>
            {back ? 'Back to the garden' : 'Go in'}
          </button>
        </div>
        <div className="envelope-front">
          <span className="handwritten">{ready ? fill('For {name}') : 'For someone'}</span>
        </div>
        <div className="envelope-flap" />
        <button type="button" className="seal" disabled={!ready || open} aria-label="Open the envelope" onClick={() => setOpen(true)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={HEART} />
          </svg>
        </button>
      </div>
      <div className="front-foot" role="status">
        {gate.at === 'locked' && <SignIn key={gate.nonce} {...gate} onKnock={onKnock} />}
        {gate.at === 'shut' && (
          <>
            <p>The garden can’t be reached just now.</p>
            <button type="button" className="button" onClick={() => void onKnock()}>
              Try again
            </button>
          </>
        )}
        {gate.at === 'ready' && !open && <p>Tap the seal to open it</p>}
      </div>
    </main>
  )
}

const TROUBLE = {
  stranger: 'That’s a lovely account, but this garden is waiting for somebody else.',
  failed: 'That didn’t quite work. Once more?',
  blocked: 'Google’s button didn’t load. Check your connection, or switch off any blocker for this page.',
}

function SignIn({ clientId, nonce, note, onKnock }: { clientId: string; nonce: string; note?: string; onKnock: EnvelopeProps['onKnock'] }) {
  const place = useRef<HTMLDivElement>(null)
  const [trouble, setTrouble] = useState(note)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (inAnApp) return
    let current = true
    const signIn = async (credential: string) => {
      const response = await fetch('/api/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential }),
      }).catch(() => null)
      if (!current) return
      if (response?.status === 403) setTrouble(TROUBLE.stranger)
      // A failed try used the question up, so ask for a fresh one.
      else await onKnock(response?.ok ? undefined : TROUBLE.failed)
    }
    drawGoogleButton(place.current!, { clientId, nonce, onCredential: (credential) => void signIn(credential) }).catch(
      () => current && setTrouble(TROUBLE.blocked),
    )
    return () => {
      current = false
    }
  }, [clientId, nonce, onKnock])

  if (inAnApp) {
    const copy = () =>
      navigator.clipboard.writeText(window.location.origin).then(
        () => setCopied(true),
        () => {},
      )
    return (
      <>
        <p>Google won’t sign anyone in from inside another app. Open this page in Chrome or Safari instead.</p>
        <button type="button" className="button" onClick={() => void copy()}>
          {copied ? 'Copied' : 'Copy the link'}
        </button>
      </>
    )
  }
  return (
    <>
      <p>{trouble ?? 'It only opens for one person. Is that you?'}</p>
      <div className="google" ref={place} />
    </>
  )
}
