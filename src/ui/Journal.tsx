import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GUIDE } from '../models'
import type { FlowerModel } from '../models/types'
import { gardenLink } from '../save/device'
import { flowerPhoto } from '../scene/photos'
import { useBuildStore } from '../state/buildStore'
import { useGardenStore } from '../state/gardenStore'
import { kindOf, modelInStory, say, useGuide } from '../state/guide'
import { heartCount, useNextTask, useStoryStore } from '../state/storyStore'
import { useViewStore } from '../state/viewStore'
import { changePerson } from '../state/sync'
import { listed, useMakers, useTogetherStore } from '../state/together'
import { CHAPTERS } from '../story/chapters'
import { noteKey } from '../story/notes'
import { ANIMALS } from '../story/line'
import { personal } from '../story/personal'
import type { Chapter, Task } from '../story/types'
import { Icon } from './Icon'
import { inTurn } from './inTurn'
import { Hearts } from './Hearts'
import { PipFace } from './PipFace'
import { Menu } from './Menu'

const NUMBERS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven']

/** The contents page: every chapter so far, what was made in it, and how well. */
export function Journal() {
  const done = useStoryStore((state) => state.done)
  const next = useNextTask()
  const { won, all } = heartCount(done)
  const now = next ? CHAPTERS.findIndex(({ tasks }) => tasks.includes(next)) : CHAPTERS.length
  // Whatever the other one has done is in here too, even if this person hasn't been told that far.
  const reached = Math.max(now, CHAPTERS.findLastIndex(({ tasks }) => tasks.some(({ kind, id }) => kind !== 'scene' && done[id])))
  const left = CHAPTERS.length - 1 - reached
  const back = () => useGardenStore.getState().visit()
  // Opens where the ribbon is: at the chapter being read.
  const here = useRef<HTMLLIElement>(null)
  useLayoutEffect(() => {
    if (now > 1) here.current?.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <main className="journal">
      <header>
        <button type="button" className="round-button" aria-label="Back to the garden" title="Back to the garden" onClick={back}>
          <Icon name="back" />
        </button>
        <h1>The journal</h1>
        <Menu />
      </header>
      <p className="journal-hearts">
        <Hearts won={1} of={1} /> {won} of {all} hearts
      </p>
      <ol>
        {CHAPTERS.slice(0, reached + 1).map((chapter, i) => (
          <li key={chapter.title} ref={i === now ? here : undefined}>
            <ChapterEntry chapter={chapter} number={i} next={next} />
          </li>
        ))}
      </ol>
      {left > 0 && (
        <p className="still-shut">
          <Icon name="lock" />
          {left === 1 ? 'One more chapter' : `${NUMBERS[left] ?? left} more chapters`}, still shut
        </p>
      )}
      {now > 0 && <WhoItIs />}
      <FoundNotes />
      {now > 0 && <StartAgain />}
      <Keeping />
    </main>
  )
}

interface ChapterEntryProps {
  chapter: Chapter
  number: number
  next: Task | null
}

function ChapterEntry({ chapter, number, next }: ChapterEntryProps) {
  const done = useStoryStore((story) => story.done)
  const shown = chapter.tasks.filter((task) => task.kind !== 'scene' && (done[task.id] || task === next))
  return (
    <>
      <h2>
        <small>{number === 0 ? 'Before' : `Chapter ${number}`}</small>
        {chapter.title}
      </h2>
      <p className="handwritten">{chapter.epigraph}</p>
      <ul className="entries">
        {shown.map((task) => (
          <li key={task.id}>
            <Entry task={task} hearts={done[task.id]} />
          </li>
        ))}
      </ul>
    </>
  )
}

function Entry({ task, hearts }: { task: Task; hearts: number | undefined }) {
  const guide = useGuide()
  const makers = useMakers(task.kind === 'build' && task.model === GUIDE ? `build:${guide.id}` : task.id)
  if (task.kind === 'puzzle') {
    return (
      <button type="button" className="entry" onClick={() => useStoryStore.getState().openPuzzle(task.puzzle)}>
        <span className="entry-page handwritten">?</span>
        <span className="entry-name">{task.title}</span>
        {hearts ? <Hearts won={hearts} /> : <span className="quiet">Unanswered</span>}
        {hearts && makers && <span className="makers">{makers}</span>}
      </button>
    )
  }
  if (task.kind !== 'build') return null
  const model = modelInStory(task.model, guide)
  const open = () => {
    useBuildStore.getState().openLevel(model)
    useViewStore.getState().showScreen('build')
  }
  return (
    <button type="button" className="entry" onClick={open}>
      <span className="entry-page">{hearts ? <ModelPhoto model={model} /> : <span className="handwritten">…</span>}</span>
      <span className="entry-name">{!hearts ? 'Next page' : model === guide ? personal.guide : model.name}</span>
      {hearts ? <Hearts won={hearts} /> : <span className="quiet">Not built yet</span>}
      {hearts && makers && <span className="makers">{makers}</span>}
    </button>
  )
}

function ModelPhoto({ model }: { model: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(flowerPhoto(model))), [model])
  return src && <img src={src} alt="" />
}

/** Who the guide is, and a way to change one's mind. */
function WhoItIs() {
  const guide = useGuide()
  const change = () => {
    useGardenStore.getState().visit()
    useGardenStore.setState({ choosing: true })
  }
  return (
    <section className="who-it-is">
      <PipFace />
      <p>
        {personal.guide} is {ANIMALS[kindOf(guide)].one}
      </p>
      <button type="button" className="text-button" onClick={change}>
        Change
      </button>
    </section>
  )
}

/** Every hidden note this person has found, to read again. */
function FoundNotes() {
  const seen = useStoryStore((state) => state.seen)
  const found = personal.notes.filter((_, note) => seen.includes(noteKey(note)))
  if (found.length === 0) return null
  return (
    <section className="found-notes">
      <h2>
        <small>
          {found.length} of {personal.notes.length}
        </small>
        Notes you found
      </h2>
      {found.map((text) => (
        <p key={text} className="handwritten">
          {say(text)}
        </p>
      ))}
    </section>
  )
}

const KEPT = {
  here: 'Your garden is kept on this device only',
  saved: 'Your garden is safe. It’ll be here on any device that opens its link',
  saving: 'Putting your garden somewhere safe…',
  away: 'No connection just now. Play on: it’s all kept here, and goes to the cloud when you’re back',
} as const

/** Says where the garden is kept, and how to get back to it from somewhere else. */
function Keeping() {
  const { status, me, names, offline } = useTogetherStore()
  const [copied, setCopied] = useState(false)
  const copy = () =>
    navigator.clipboard.writeText(gardenLink()).then(
      () => setCopied(true),
      () => window.prompt('Your garden’s link', gardenLink()),
    )
  return (
    <footer className="keeping">
      <p role="status">
        <Hearts won={status === 'saved' ? 1 : 0} of={1} /> {KEPT[status]}
        {offline && status !== 'away' && '. You can play without internet too'}
      </p>
      {status !== 'here' && (
        <>
          <button type="button" className="text-button" onClick={() => void copy()}>
            {copied ? 'Copied' : 'Copy the garden’s link'}
          </button>
          <button type="button" className="text-button" onClick={() => void changePerson()}>
            Not {names[me]}?
          </button>
        </>
      )}
    </footer>
  )
}

/** Closes the story and goes back to the very first page, after asking twice. */
function StartAgain() {
  const [asking, setAsking] = useState(false)
  const { me, names } = useTogetherStore()
  const others = Object.keys(names).filter((id) => id !== me)
  if (!asking) {
    return (
      <button type="button" className="text-button" onClick={() => setAsking(true)}>
        Tell the story from the beginning
      </button>
    )
  }
  const again = () => {
    useStoryStore.getState().startAgain()
    useBuildStore.getState().forget()
    useGardenStore.getState().visit()
  }
  return (
    <div className="start-again">
      <p>
        The garden will forget everything you’ve built{others.length > 0 && `, for ${listed(others.map((id) => names[id]!))} as well as you`}.
      </p>
      <button type="button" className="button" onClick={() => setAsking(false)}>
        Keep my garden
      </button>
      <button type="button" className="button primary" onClick={again}>
        Start again
      </button>
    </div>
  )
}
