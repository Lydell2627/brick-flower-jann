import { useEffect, useState } from 'react'
import { modelOf } from '../models'
import type { FlowerModel } from '../models/types'
import { flowerPhoto } from '../scene/photos'
import { useBuildStore } from '../state/buildStore'
import { useGardenStore } from '../state/gardenStore'
import { heartCount, useNextTask, useStoryStore } from '../state/storyStore'
import { useViewStore } from '../state/viewStore'
import { signOut, useSyncStore } from '../state/sync'
import { CHAPTERS } from '../story/chapters'
import { noteKey } from '../story/notes'
import { personal } from '../story/personal'
import type { Chapter, Task } from '../story/types'
import { Icon } from './Icon'
import { inTurn } from './inTurn'
import { Hearts } from './Hearts'
import { SoundButton } from './SoundButton'

/** The contents page: every chapter so far, what was made in it, and how well. */
export function Journal() {
  const done = useStoryStore((state) => state.done)
  const next = useNextTask()
  const { won, all } = heartCount(done)
  const now = next ? CHAPTERS.findIndex(({ tasks }) => tasks.includes(next)) : CHAPTERS.length
  const back = () => useGardenStore.getState().visit()
  return (
    <main className="journal">
      <header>
        <button type="button" className="round-button" aria-label="Back to the garden" title="Back to the garden" onClick={back}>
          <Icon name="back" />
        </button>
        <h1>The journal</h1>
        <SoundButton />
      </header>
      <p className="journal-hearts">
        <Hearts won={1} of={1} />
        {won} of {all} hearts
      </p>
      <ol>
        {CHAPTERS.map((chapter, i) => (
          <li key={chapter.title} data-shut={i > now}>
            <ChapterEntry chapter={chapter} number={i} state={i > now ? 'shut' : i === now ? 'open' : 'done'} next={next} />
          </li>
        ))}
      </ol>
      <FoundNotes />
      {now > 0 && <StartAgain />}
      <Keeping />
    </main>
  )
}

interface ChapterEntryProps {
  chapter: Chapter
  number: number
  state: 'shut' | 'open' | 'done'
  next: Task | null
}

function ChapterEntry({ chapter, number, state, next }: ChapterEntryProps) {
  const done = useStoryStore((story) => story.done)
  if (state === 'shut') {
    return (
      <h2>
        <small>Chapter {number}</small>
        <Icon name="lock" />
      </h2>
    )
  }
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
  if (task.kind === 'puzzle') {
    return (
      <button type="button" className="entry" onClick={() => useStoryStore.getState().openPuzzle(task.puzzle)}>
        <span className="entry-page handwritten">?</span>
        <span className="entry-name">{task.title}</span>
        {hearts ? <Hearts won={hearts} /> : <span className="quiet">Unanswered</span>}
      </button>
    )
  }
  if (task.kind !== 'build') return null
  const model = modelOf(task.model)!
  const open = () => {
    useBuildStore.getState().openLevel(model)
    useViewStore.getState().showScreen('build')
  }
  return (
    <button type="button" className="entry" onClick={open}>
      <span className="entry-page">{hearts ? <ModelPhoto model={model} /> : <span className="handwritten">…</span>}</span>
      <span className="entry-name">{hearts ? model.name : 'Next page'}</span>
      {hearts ? <Hearts won={hearts} /> : <span className="quiet">Not built yet</span>}
    </button>
  )
}

function ModelPhoto({ model }: { model: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(flowerPhoto(model))), [model])
  return src && <img src={src} alt="" />
}

/** Every hidden note she has found, to read again. */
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
          {text}
        </p>
      ))}
    </section>
  )
}

const KEPT = {
  here: 'Your garden is kept on this device only',
  saved: 'Your garden is safe. It’ll be here on any device you sign in on',
  saving: 'Putting your garden somewhere safe…',
  away: 'No connection. Your garden is kept here until there is one',
} as const

/** Says where the garden is kept, and lets her leave. */
function Keeping() {
  const status = useSyncStore((state) => state.status)
  const [leaving, setLeaving] = useState(false)
  return (
    <footer className="keeping">
      <p role="status">
        <Hearts won={status === 'saved' ? 1 : 0} of={1} /> {KEPT[status]}
      </p>
      {(status === 'saved' || status === 'saving') && (
        <button
          type="button"
          className="text-button"
          disabled={leaving}
          onClick={() => {
            setLeaving(true)
            void signOut()
          }}
        >
          Sign out
        </button>
      )}
    </footer>
  )
}

/** Closes the story and goes back to the very first page, after asking twice. */
function StartAgain() {
  const [asking, setAsking] = useState(false)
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
      <p>The garden will forget everything you’ve built.</p>
      <button type="button" className="button" onClick={() => setAsking(false)}>
        Keep my garden
      </button>
      <button type="button" className="button primary" onClick={again}>
        Start again
      </button>
    </div>
  )
}
