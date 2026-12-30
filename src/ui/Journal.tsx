import { useEffect, useState } from 'react'
import { modelOf } from '../models'
import type { FlowerModel } from '../models/types'
import { flowerPhoto } from '../scene/photos'
import { useBuildStore } from '../state/buildStore'
import { useGardenStore } from '../state/gardenStore'
import { petalCount, useNextTask, useStoryStore } from '../state/storyStore'
import { useViewStore } from '../state/viewStore'
import { CHAPTERS } from '../story/chapters'
import type { Chapter, Task } from '../story/types'
import { Icon } from './Icon'
import { inTurn } from './inTurn'
import { Petals } from './Petals'
import { SoundButton } from './SoundButton'

/** The contents page: every chapter so far, what was made in it, and how well. */
export function Journal() {
  const done = useStoryStore((state) => state.done)
  const next = useNextTask()
  const { won, all } = petalCount(done)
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
      <p className="journal-petals">
        <Petals won={1} of={1} />
        {won} of {all} petals
      </p>
      <ol>
        {CHAPTERS.map((chapter, i) => (
          <li key={chapter.title} data-shut={i > now}>
            <ChapterEntry chapter={chapter} number={i} state={i > now ? 'shut' : i === now ? 'open' : 'done'} next={next} />
          </li>
        ))}
      </ol>
      {now > 0 && <StartAgain />}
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
            <Entry task={task} petals={done[task.id]} />
          </li>
        ))}
      </ul>
    </>
  )
}

function Entry({ task, petals }: { task: Task; petals: number | undefined }) {
  if (task.kind === 'puzzle') {
    return (
      <button type="button" className="entry" onClick={() => useStoryStore.getState().openPuzzle(task.puzzle)}>
        <span className="entry-page handwritten">?</span>
        <span className="entry-name">{task.title}</span>
        {petals ? <Petals won={petals} /> : <span className="quiet">Unanswered</span>}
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
      <span className="entry-page">{petals ? <ModelPhoto model={model} /> : <span className="handwritten">…</span>}</span>
      <span className="entry-name">{petals ? model.name : 'Next page'}</span>
      {petals ? <Petals won={petals} /> : <span className="quiet">Not built yet</span>}
    </button>
  )
}

function ModelPhoto({ model }: { model: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(flowerPhoto(model))), [model])
  return src && <img src={src} alt="" />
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
