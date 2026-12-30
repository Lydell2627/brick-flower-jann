import { useEffect, useRef, useState } from 'react'
import { play } from '../audio/sounds'
import { modelOf } from '../models'
import { reducedMotion } from '../motion'
import { useBuildStore } from '../state/buildStore'
import { useGardenStore, usePlantedCount } from '../state/gardenStore'
import { petalCount, useNextTask, useStoryStore } from '../state/storyStore'
import { useViewStore } from '../state/viewStore'
import { CHAPTERS, chapterOf } from '../story/chapters'
import type { Answer, Beat, Task } from '../story/types'
import { Icon } from './Icon'
import { Petals } from './Petals'

/** Whatever the story has to say in the garden right now. */
export function Story() {
  const next = useNextTask()
  const settled = useGardenStore((state) => state.settled)
  const closeUp = useGardenStore((state) => state.closeUp)
  const open = useStoryStore((state) => state.open)
  const chapter = next ? chapterOf(next) : CHAPTERS.length
  const titled = useStoryStore((state) => chapter === 0 || !next || state.seen.includes(`chapter:${chapter}`))

  if (open) return null
  if (closeUp && next?.kind !== 'scene') return <CloseUp id={closeUp} />
  if (!settled) return null
  if (!titled) return <ChapterTitle key={chapter} number={chapter} />
  if (!next) return <TheEnd />
  if (next.kind === 'scene') return <Scene key={next.id} task={next} />
  return <NextPage key={next.id} task={next} />
}

/* Scenes */

/** Milliseconds between letters as a line is said. */
const PACE = 26

/** Shows text letter by letter. Returns what to show so far, and a way to finish at once. */
function useTyped(text: string) {
  const [count, setCount] = useState(reducedMotion.matches ? text.length : 0)
  useEffect(() => {
    if (reducedMotion.matches) return
    const timer = setInterval(() => setCount((n) => Math.min(n + 1, text.length)), PACE)
    return () => clearInterval(timer)
  }, [text])
  return { count, complete: count >= text.length, finish: () => setCount(text.length) }
}

/** The whole text is always there, so the box never changes size as it fills in. */
function Typed({ text, count }: { text: string; count: number }) {
  return (
    <>
      <span aria-hidden="true">{text.slice(0, count)}</span>
      <span aria-hidden="true" className="unsaid">
        {text.slice(count)}
      </span>
      <span className="hidden">{text}</span>
    </>
  )
}

function Scene({ task }: { task: Extract<Task, { kind: 'scene' }> }) {
  const [at, setAt] = useState(0)
  /** What Pip said back to the last choice, shown before moving on. */
  const [reply, setReply] = useState<string | null>(null)
  const beat: Beat = reply !== null ? { pip: reply } : task.beats[at]!

  const { talk, look } = useGardenStore.getState()
  const speaks = 'pip' in beat ? beat.pip : null
  useEffect(() => {
    talk(speaks !== null)
    if (speaks && speaks !== '…') play('pip')
  }, [speaks, at, talk])
  useEffect(() => {
    if ('tell' in beat && beat.look) look(beat.look)
    if ('note' in beat) play('page')
  }, [beat, look])
  useEffect(() => () => talk(false), [talk])

  const end = () => useStoryStore.getState().finish(task.id)
  const on = () => {
    setReply(null)
    if (at + 1 < task.beats.length) setAt(at + 1)
    else end()
  }

  if ('ask' in beat) {
    return (
      <Choices
        answers={beat.ask}
        onChoose={(answer) => {
          play('lift')
          setReply(answer.reply)
        }}
      />
    )
  }
  const key = `${at} ${reply !== null}`
  if ('tell' in beat) return <Telling key={key} text={beat.tell} onNext={on} />
  if ('note' in beat) return <Note key={key} text={beat.note} onNext={on} />
  return <Speech key={key} text={beat.pip} onNext={on} onSkip={task.beats.length > 1 ? end : undefined} />
}

/** Enter or space moves on, wherever the focus is. */
function useNextKey(next: () => void) {
  const latest = useRef(next)
  latest.current = next
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if ((event.key !== 'Enter' && event.key !== ' ') || event.repeat) return
      if ((event.target as Element).closest?.('button')) return
      event.preventDefault()
      latest.current()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])
}

function Telling({ text, onNext }: { text: string; onNext: () => void }) {
  useNextKey(onNext)
  return (
    <button type="button" className="telling" onClick={onNext}>
      <span>{text}</span>
      <Icon name="forward" />
    </button>
  )
}

function Speech({ text, onNext, onSkip }: { text: string; onNext: () => void; onSkip?: (() => void) | undefined }) {
  const { count, complete, finish } = useTyped(text)
  const go = complete ? onNext : finish
  useNextKey(go)
  return (
    <div className="story-foot">
      <button type="button" className="speech" onClick={go}>
        <b>Pip</b>
        <p>
          <Typed text={text} count={count} />
        </p>
        <span className="speech-on" data-ready={complete}>
          <Icon name="forward" />
        </span>
      </button>
      {onSkip && (
        <button type="button" className="skip" onClick={onSkip}>
          Skip
        </button>
      )}
    </div>
  )
}

function Note({ text, onNext }: { text: string; onNext: () => void }) {
  useNextKey(onNext)
  return (
    <div className="story-foot">
      <button type="button" className="note" data-long={text.length > 260} onClick={onNext}>
        <p className="handwritten">{text}</p>
        <span className="speech-on" data-ready>
          <Icon name="forward" />
        </span>
      </button>
    </div>
  )
}

function Choices({ answers, onChoose }: { answers: readonly Answer[]; onChoose: (answer: Answer) => void }) {
  return (
    <div className="story-foot choices">
      {answers.map((answer) => (
        <button key={answer.say} type="button" className="button" onClick={() => onChoose(answer)}>
          {answer.say}
        </button>
      ))}
    </div>
  )
}

/* Between scenes */

const NUMBERS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']

function ChapterTitle({ number }: { number: number }) {
  const { title, epigraph } = CHAPTERS[number]!
  const on = () => {
    play('page')
    useStoryStore.getState().see([`chapter:${number}`])
  }
  useNextKey(on)
  return (
    <button type="button" className="chapter-title" onClick={on}>
      <small>Chapter {NUMBERS[number] ?? number}</small>
      <strong>{title}</strong>
      <span className="handwritten">{epigraph}</span>
      <span className="button primary">Begin</span>
    </button>
  )
}

const PAGE_SAYS = {
  guided: 'It’s sealed, and something in it rattles',
  clear: 'A clean page, numbers and all',
  faded: 'The rain got to this one',
  mirrored: 'This page has printed itself backwards',
  glimpse: 'Written in ink that vanishes',
  photograph: 'No drawings. Only a photograph',
} as const

/** The next thing to do, waiting at the bottom of the garden. */
function NextPage({ task }: { task: Exclude<Task, { kind: 'scene' }> }) {
  const start = () => {
    play('page')
    if (task.kind === 'puzzle') return useStoryStore.getState().openPuzzle(task.puzzle)
    useBuildStore.getState().openLevel(modelOf(task.model)!)
    useViewStore.getState().showScreen('build')
  }
  return (
    <section className="garden-card">
      <p>
        <strong>{task.kind === 'puzzle' ? task.title : task.model === 'pip' ? 'A paper bag' : 'The next page'}</strong>
        {task.kind === 'puzzle' ? 'A question to answer first' : PAGE_SAYS[task.twist]}
      </p>
      <button type="button" className="button primary" onClick={start}>
        {task.kind === 'puzzle' ? 'Open the journal' : task.call}
      </button>
    </section>
  )
}

function CloseUp({ id }: { id: string }) {
  const model = modelOf(id)
  const petals = useStoryStore((state) => state.done[`build:${id}`])
  if (!model) return null
  return (
    <section className="garden-card" key={id}>
      <p>
        <strong>{model.name}</strong>
        {model.pieces.length} blocks <Petals won={petals ?? 1} />
      </p>
      <button type="button" className="button" onClick={() => useGardenStore.getState().lookAt(null)}>
        Whole garden
      </button>
    </section>
  )
}

function TheEnd() {
  const done = useStoryStore((state) => state.done)
  const planted = usePlantedCount()
  const { won, all } = petalCount(done)
  const [shut, setShut] = useState(false)
  if (shut) return null
  return (
    <section className="garden-card">
      <p>
        <strong>{won === all ? 'Every last petal' : 'It’s all yours now'}</strong>
        {planted} things built, {won} of {all} petals. Tap anything to walk up to it
      </p>
      <button type="button" className="button" onClick={() => setShut(true)}>
        Just look
      </button>
    </section>
  )
}
