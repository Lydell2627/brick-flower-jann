import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import { gardenKey, gardenLink, keepKeyFrom, readCopy, readLocal, readMe, readWords, setAside, writeCopy, writeLocal, writeMe, writeWords } from '../save/device'
import { absorb, BARE, merge, personCalled, tidyGarden, tidyLocal, viewOf, type Garden, type Me } from '../save/garden'
import { KEY_HEADER, type Knock, type Welcome } from '../save/visit'
import { listed, useTogetherStore } from '../state/together'
import { fill, personalise } from '../story/personal'
import { HEART } from './Hearts'

/** Fetched ahead of time, but only once the words and the garden in it are known. */
const loadGame = () => import('../Game')
const Game = lazy(loadGame)

/** Looking around while testing should not mean opening an envelope every time. */
const JUMPING = /[?&](chapter|story)=/.test(window.location.search)

type Gate =
  | { at: 'knocking' }
  /** A link that only looks ahead: what is built there stays there. */
  | { at: 'ahead' }
  /** Without the garden's own link nobody comes in. */
  | { at: 'closed' }
  | { at: 'shut' }
  /** `theirs` is the server's copy; null without a connection, or when nothing is shared. */
  | { at: 'ready'; shared: boolean; theirs: Garden | null }

/** The way in: an envelope for two. */
export default function Front() {
  const [gate, setGate] = useState<Gate>({ at: 'knocking' })
  const [inside, setInside] = useState(false)

  const knock = useCallback(async () => {
    if (JUMPING) return setGate({ at: 'ahead' })
    try {
      const response = await fetch('/api/garden', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json', [KEY_HEADER]: gardenKey() },
        body: JSON.stringify({ print: '', hello: true } satisfies Knock),
        // One bar of signal must not keep anybody at the gate who could play without.
        signal: AbortSignal.timeout(readCopy() ? 6000 : 20_000),
      })
      if (response.status === 403) return setGate({ at: 'closed' })
      if (!response.ok) throw new Error(String(response.status))
      const reply = (await response.json()) as Welcome
      if (reply.alone) return setGate({ at: 'ready', shared: false, theirs: null })
      writeWords(reply.words ?? {})
      personalise(reply.words ?? {})
      keepLink()
      setGate({ at: 'ready', shared: true, theirs: tidyGarden(reply.garden) })
    } catch {
      // No connection. Someone who has been in before can still play from this device.
      if (!readMe() || !readCopy()) return setGate({ at: 'shut' })
      personalise(readWords())
      setGate({ at: 'ready', shared: true, theirs: null })
    }
  }, [])

  useEffect(() => {
    void knock()
    // The right link, opened in a tab that already has this page.
    const other = () => window.location.reload()
    window.addEventListener('hashchange', other)
    return () => window.removeEventListener('hashchange', other)
  }, [knock])

  return (
    <>
      {inside && (
        <Suspense fallback={null}>
          <Game />
        </Suspense>
      )}
      {gate.at === 'ahead' && !inside && <LookingAhead onLook={() => setInside(true)} />}
      {!JUMPING && <Envelope gate={gate} inside={inside} onKnock={() => void knock()} onEnter={() => setInside(true)} />}
    </>
  )
}

/**
 * Says what a look-ahead link is before anybody builds something in there. Without this it
 * looks just like the real garden, and a whole evening's work would be seen by nobody.
 */
function LookingAhead({ onLook }: { onLook: () => void }) {
  return (
    <main className="front">
      <div className="front-foot looking-ahead">
        <h1 className="handwritten">This link only looks ahead</h1>
        <p>Nothing you build here is kept, and nobody else can see it. Your real garden is waiting for you.</p>
        <a className="button primary" href={gardenLink()}>
          Go to our garden
        </a>
        <button type="button" className="text-button" onClick={onLook}>
          Just look around
        </button>
      </div>
    </main>
  )
}

/** Puts the key back in the address, so that a bookmark or a home screen icon has it as well. */
function keepLink() {
  if (!window.location.hash) window.history.replaceState(null, '', `#${encodeURIComponent(gardenKey())}`)
}

/** Whether a garden was begun on this device before it had anything to do with the shared one. */
const hasOld = () => readCopy() === null && Object.keys(readLocal().done).length > 0

/** Gets everything in place for one person to play, before the game itself is loaded. */
function join(me: Me, theirs: Garden | null, shared: boolean, bring: boolean) {
  writeMe(me)
  personalise({ name: me.name })
  if (shared) {
    const copy = readCopy()
    const bare = { ...BARE, life: theirs?.life ?? 0 }
    if (!copy && !bring && hasOld()) setAside(readLocal())
    const mine = copy ?? absorb(bare, me, { ...(bring ? readLocal() : tidyLocal(null)), life: bare.life })
    const garden = theirs ? merge(mine, theirs) : mine
    // Somebody new gets a place of their own; everybody else is in there already.
    const settled = garden.people[me.id] ? garden : absorb(garden, me, viewOf(garden, me))
    if (copy && copy.life === settled.life) useTogetherStore.setState({ news: newsSince(copy, settled, me) })
    writeCopy(settled)
    writeLocal(viewOf(settled, me))
  }
  void loadGame()
}

/** What the others have built since this device last looked. */
const newsSince = (before: Garden, now: Garden, me: Me) =>
  Object.keys(now.done)
    .filter((task) => task.startsWith('build:') && !before.done[task])
    .flatMap((task) => {
      const who = (now.hands[task] ?? []).find((id) => id !== me.id)
      return who && !now.hands[task]!.includes(me.id) ? [{ who: now.people[who]?.name ?? 'somebody', what: task.slice(6) }] : []
    })

interface EnvelopeProps {
  gate: Gate
  inside: boolean
  onKnock: () => void
  onEnter: () => void
}

const DRIFTING = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  scale: 0.5 + ((i * 13) % 10) / 9,
  animationDuration: `${11 + ((i * 7) % 9)}s`,
  animationDelay: `${-((i * 5) % 17)}s`,
}))

const namesIn = (garden: Garden | null) => Object.values((garden ?? readCopy())?.people ?? {}).map(({ name }) => name)

function Envelope({ gate, inside, onKnock, onEnter }: EnvelopeProps) {
  const [open, setOpen] = useState(false)
  const [gone, setGone] = useState(false)
  if (gone) return null

  const ready = gate.at === 'ready'
  const names = ready && gate.shared ? namesIn(gate.theirs) : []
  const enter = () => {
    onEnter()
    setTimeout(() => setGone(true), 1500)
  }
  return (
    <main className="front" data-leaving={inside}>
      <div className="drifting" aria-hidden="true">
        {DRIFTING.map((style, i) => (
          <svg key={i} viewBox="0 0 20 20" style={style}>
            <path d={HEART} />
          </svg>
        ))}
      </div>
      <div className="envelope" data-open={open}>
        <div className="envelope-back" />
        <div className="envelope-letter">{ready && <Letter gate={gate} open={open} onEnter={enter} />}</div>
        <div className="envelope-front">
          <span className="handwritten" data-long={listed(names).length > 14}>
            For {names.length > 0 ? listed(names) : 'the two of us'}
          </span>
        </div>
        <div className="envelope-flap" />
        <button type="button" className="seal" disabled={!ready || open} aria-label="Open the envelope" onClick={() => setOpen(true)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={HEART} />
          </svg>
        </button>
      </div>
      <div className="front-foot" role="status">
        {gate.at === 'closed' && <PasteLink onKnock={onKnock} />}
        {gate.at === 'shut' && (
          <>
            <p>The garden can’t be reached just now.</p>
            <button type="button" className="button" onClick={onKnock}>
              Try again
            </button>
          </>
        )}
        {ready && !open && <p>Open the seal</p>}
      </div>
    </main>
  )
}

/** For a home screen icon or another browser, which may not know the garden's link yet. */
function PasteLink({ onKnock }: { onKnock: () => void }) {
  const [wrong, setWrong] = useState(false)
  return (
    <>
      <p>{wrong ? 'That doesn’t look like the garden’s link.' : 'This garden only opens from its own link. Open the one you were sent, or paste it here.'}</p>
      <input
        className="paste-link"
        type="url"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-label="The garden’s link"
        placeholder="Paste the link"
        onChange={(event) => {
          const good = keepKeyFrom(event.target.value)
          setWrong(!good && event.target.value !== '')
          if (good) onKnock()
          // If it was right, this is gone before anyone can read it.
          if (good) setTimeout(() => setWrong(true), 1200)
        }}
      />
    </>
  )
}

/** What the letter inside asks and says, one thing at a time. */
function Letter({ gate, open, onEnter }: { gate: Extract<Gate, { at: 'ready' }>; open: boolean; onEnter: () => void }) {
  const { shared, theirs } = gate
  const [me, setMe] = useState<Me | null>(readMe)
  /** Whether to bring along what was built here before. Null while that is still to be asked. */
  const [bring, setBring] = useState<boolean | null>(() => (shared && hasOld() ? null : false))
  const settled = me !== null && bring !== null
  const [joined, setJoined] = useState(false)

  useEffect(() => {
    if (!settled || joined) return
    join(me, theirs, shared, bring)
    setJoined(true)
  }, [settled, joined, me, bring, theirs, shared])

  if (!me) return <Signature names={namesIn(theirs)} open={open} onSign={setMe} />
  if (bring === null) {
    return (
      <>
        <p className="handwritten">There’s a garden on this device already{me && `, ${me.name}`}. Shall we bring it along?</p>
        <div className="letter-choices">
          <button type="button" className="button" disabled={!open} onClick={() => setBring(false)}>
            Leave it
          </button>
          <button type="button" className="button primary" disabled={!open} onClick={() => setBring(true)}>
            Bring it
          </button>
        </div>
      </>
    )
  }
  if (!joined) return null
  const back = Object.keys(viewOf(readCopy() ?? BARE, me).done).some((task) => task.startsWith('scene:')) || (!shared && Object.keys(readLocal().done).length > 0)
  const others = shared ? Object.entries((readCopy() ?? BARE).people).flatMap(([id, { name }]) => (id === me.id ? [] : [name])) : []
  return (
    <>
      <p className="handwritten">{welcome(back, others)}</p>
      <button type="button" className="button primary" disabled={!open} onClick={onEnter}>
        {back ? 'Back to the garden' : 'Go in'}
      </button>
      <button
        type="button"
        className="text-button"
        disabled={!open}
        onClick={() => {
          writeMe(null)
          window.location.reload()
        }}
      >
        Not {me.name}?
      </button>
    </>
  )
}

function welcome(back: boolean, others: readonly string[]): string {
  if (back) {
    return others.length > 0
      ? fill(`Welcome back{, name}. Somebody small has been watching the gate, and ${listed(others)} may have been busy.`)
      : fill('Welcome back{, name}. Everything is just as you left it, and somebody small has been watching the gate.')
  }
  return others.length > 0
    ? `${listed(others)} got here first. There’s a garden in here that has forgotten nearly everything. It was always going to take two.`
    : 'There’s a garden in here. It has forgotten nearly everything, and it’s been waiting for exactly the two of you.'
}

/** Asks who is there, so that Pip knows what to call them. */
function Signature({ names, open, onSign }: { names: readonly string[]; open: boolean; onSign: (me: Me) => void }) {
  const [text, setText] = useState('')
  const me = personCalled(text)
  const sign = (event: FormEvent) => {
    event.preventDefault()
    if (me) onSign(me)
  }
  return (
    <>
      <p className="handwritten">{names.length > 0 ? 'Who’s this?' : 'Before you go in: what should we call you?'}</p>
      {names.length > 0 && (
        <div className="letter-choices">
          {names.map((name) => (
            <button key={name} type="button" className="button" disabled={!open} onClick={() => onSign(personCalled(name)!)}>
              {name}
            </button>
          ))}
        </div>
      )}
      <form className="signature" onSubmit={sign}>
        <input
          className="handwritten"
          value={text}
          disabled={!open}
          maxLength={20}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="done"
          spellCheck={false}
          aria-label="Your name"
          placeholder={names.length > 0 ? 'or somebody new' : 'your name'}
          onChange={(event) => setText(event.target.value)}
        />
        {me && (
          <button type="submit" className="button primary">
            That’s me
          </button>
        )}
      </form>
    </>
  )
}
