import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play } from '../audio/sounds'
import { isPuzzled, remembered } from '../garden/growth'
import { GUIDE, modelOf } from '../models'
import { reducedMotion } from '../motion'
import type { FlowerModel } from '../models/types'
import { bringAlong, leaveBehind, useLeftBehind } from '../state/ahead'
import { useBuildStore } from '../state/buildStore'
import { guideNow, modelInStory, say, useMustChoose } from '../state/guide'
import { plantedModels, useGardenStore, usePlantedCount } from '../state/gardenStore'
import { heartCount, nextTask, useIsDone, useNextTask, useStoryStore } from '../state/storyStore'
import { useMakers, useTogetherStore } from '../state/together'
import { useViewStore } from '../state/viewStore'
import { CHAPTERS, chapterOf, TASKS, untold } from '../story/chapters'
import { JUMP } from '../story/jump'
import { noteKey } from '../story/notes'
import type { Line } from '../story/line'
import { personal } from '../story/personal'
import { alreadyHere, farAhead, greeting, leftBehind, whileAway } from '../story/pipSays'
import type { Answer, Beat, Task } from '../story/types'
import { ChooseGuide } from './ChooseGuide'
import { Icon } from './Icon'
import { Hearts } from './Hearts'

/** Whatever the story has to say in the garden right now. */
export function Story() {
  const next = useNextTask()
  const settled = useGardenStore((state) => state.settled)
  const closeUp = useGardenStore((state) => state.closeUp)
  const open = useStoryStore((state) => state.open)
  const chapter = next ? chapterOf(next) : CHAPTERS.length
  const titled = useStoryStore((state) => chapter === 0 || !next || state.seen.includes(`chapter:${chapter}`))

  const chat = useGardenStore((state) => state.chat)
  const note = useGardenStore((state) => state.note)
  const scene = useGardenStore((state) => state.scene)
  const missing = useMissing()
  const choosing = useGardenStore((state) => state.choosing)
  const mustChoose = useMustChoose()
  const awake = useIsDone('scene:wake')
  const news = useTogetherStore((state) => state.news.length > 0) && awake
  const forgotten = useLeftBehind()
  const done = useStoryStore((state) => state.done)
  const behind = useGardenStore((state) => !state.toldAll) && awake && JUMP === 0 && untold(done).length >= FAR
  const returning = useReturning()
  useGreeting()

  if (open) return null
  if (note !== null) return <FoundNote note={note} />
  if (closeUp && next?.kind !== 'scene') return <CloseUp id={closeUp} />
  if (!settled) return null
  if (scene === null && (choosing || (mustChoose && next && next.id !== TASKS[0]!.id && JUMP === 0))) return <ChooseGuide />
  // Seeing it comes before talking about it.
  if (returning && scene === null) return null
  if (missing && (scene === null || scene !== next?.id)) return <Arrival key={missing} id={missing} />
  if (forgotten.length > 0 && awake && scene === null) return <LeftBehind things={forgotten} />
  if (behind && scene === null) return <CatchUp />
  if (news && scene === null) return <News />
  if (!titled) return <ChapterTitle key={chapter} number={chapter} />
  if (!next) return chat ? <Chat key={chat} text={chat} /> : <TheEnd />
  if (next.kind === 'scene') return <Scene key={next.id} task={next} />
  if (chat) return <Chat key={chat} text={chat} />
  return <NextPage key={next.id} task={next} />
}

/** Longer than any part of the garden takes to come back, in ms. */
const LONG_ENOUGH = 14_000

/** Whether a part of the garden that a puzzle has earned is still on its way back. */
function useReturning(): boolean {
  const coming = useStoryStore(({ done, seen }) => remembered(done).find((feature) => isPuzzled(feature) && !seen.includes(feature)) ?? null)
  const open = useStoryStore((state) => state.open)
  useEffect(() => {
    if (!coming || open) return
    // The story must go on, even if the garden can't be drawn just now.
    const timer = setTimeout(() => useStoryStore.getState().see([coming]), LONG_ENOUGH)
    return () => clearTimeout(timer)
  }, [coming, open])
  return coming !== null
}

/** Something the other one has built since this garden was planted, or null. */
function useMissing(): string | null {
  const standing = useGardenStore((state) => state.standing)
  const done = useStoryStore((state) => state.done)
  return plantedModels(done).find(({ id }) => !standing.includes(id))?.id ?? null
}

/** Lets it come down into the garden, just as if it had been built here. */
function Arrival({ id }: { id: string }) {
  useEffect(() => {
    // The garden may only just have been planted, with this in it.
    const { standing, visit } = useGardenStore.getState()
    if (!standing.includes(id)) visit(id)
  }, [id])
  return null
}

/** Pip tells someone coming back what the other one has been up to. Before anything else: it can't wait. */
function News() {
  const [text] = useState(() => {
    const { news } = useTogetherStore.getState()
    const { who } = news[0]!
    return say(whileAway(who, news.filter((one) => one.who === who).map(({ what }) => called(modelOf(what)?.name ?? 'something'))))
  })
  useEffect(() => {
    greeted = true
    play('pip')
    useGardenStore.getState().talk(true)
    return () => useGardenStore.getState().talk(false)
  }, [])
  return <Speech text={text} onNext={() => useTogetherStore.setState({ news: [] })} />
}

/** Scenes nobody has told this person yet, before it is worth asking about. */
const FAR = 3

/** The other one is chapters ahead: go there, or hear it all first. */
function CatchUp() {
  const go = () => {
    const { done, finish, see } = useStoryStore.getState()
    for (const scene of untold(done)) finish(scene.id)
    const next = nextTask(useStoryStore.getState().done)
    see(CHAPTERS.slice(0, next ? chapterOf(next) : CHAPTERS.length).map((_, i) => `chapter:${i}`))
    useTogetherStore.setState({ news: [] })
  }
  return (
    <Question
      text={say(farAhead(whoIsAhead()))}
      yes="Take me there"
      no="Tell me everything"
      onYes={go}
      onNo={() => useGardenStore.setState({ toldAll: true })}
    />
  )
}

/** Whoever had a hand in the latest thing this person hadn't. */
function whoIsAhead(): string {
  const { me, hands, names } = useTogetherStore.getState()
  const { done } = useStoryStore.getState()
  const makers = TASKS.filter(({ id }) => done[id]).flatMap(({ id }) => (hands[id] ?? []).filter((who) => who !== me && !hands[id]!.includes(me)))
  const who = makers.at(-1)
  return (who && names[who]) || 'Somebody'
}

/** Things finished behind a look-ahead link, which never reached this garden. */
function LeftBehind({ things }: { things: readonly FlowerModel[] }) {
  return (
    <Question
      text={say(leftBehind(things.map(({ name }) => called(name))))}
      yes={things.length > 1 ? 'Yes, bring them' : 'Yes, bring it'}
      no="No, leave it there"
      onYes={bringAlong}
      onNo={leaveBehind}
    />
  )
}

interface QuestionProps {
  text: string
  yes: string
  no: string
  onYes: () => void
  onNo: () => void
}

/** Something the guide asks, with two ways to answer. */
function Question({ text, yes, no, onYes, onNo }: QuestionProps) {
  const { count } = useTyped(text)
  useEffect(() => {
    greeted = true
    play('pip')
    useGardenStore.getState().talk(true)
    return () => useGardenStore.getState().talk(false)
  }, [])
  return (
    <div className="story-foot">
      <div className="speech question">
        <b>{personal.guide}</b>
        <p>
          <Typed text={text} count={count} />
        </p>
        <div className="question-answers">
          <button type="button" className="button primary" onClick={onYes}>
            {yes}
          </button>
          <button type="button" className="button" onClick={onNo}>
            {no}
          </button>
        </div>
      </div>
    </div>
  )
}

/** What Pip says to someone coming back when nothing has happened. */
function hello(): Line {
  const { here } = useTogetherStore.getState()
  return here[0] ? alreadyHere(here[0].name) : greeting(new Date().getHours())
}

/** "The hive" is "the hive" in the middle of a sentence, and "Sundial" is "the sundial". */
const called = (name: string) => `the ${name.replace(/^The /, '').replace(/^(?!California)./, (letter) => letter.toLowerCase())}`

/** Whether Pip has said hello yet on this visit to the page. */
let greeted = false

/** Pip says hello once, to someone coming back. */
function useGreeting() {
  const known = useStoryStore((state) => !!state.done['scene:wake'])
  const next = useNextTask()
  const quiet = useGardenStore((state) => state.settled && !state.arriving)
  const story = next?.kind === 'scene'
  useEffect(() => {
    if (greeted) return
    // Someone meeting Pip for the first time has already been introduced.
    if (!known || !quiet || story) return void (greeted ||= !known || story)
    greeted = true
    const timer = setTimeout(() => {
      play('pip')
      useGardenStore.getState().say(say(hello()))
    }, 2600)
    return () => clearTimeout(timer)
  }, [known, quiet, story])
}

/** How long a passing remark stays, by how long it is, in ms. */
const chatTime = (text: string) => 2600 + text.length * 48

/** Something Pip says in passing. Goes away by itself, or with a tap. */
function Chat({ text }: { text: string }) {
  const words = say(text)
  const { count } = useTyped(words)
  useEffect(() => {
    const timer = setTimeout(() => useGardenStore.getState().say(null), chatTime(words))
    return () => clearTimeout(timer)
  }, [words])
  return (
    <div className="story-foot">
      <button type="button" className="speech" onClick={() => useGardenStore.getState().say(null)}>
        <b>{personal.guide}</b>
        <p>
          <Typed text={words} count={count} />
        </p>
      </button>
    </div>
  )
}

/** One of the notes hidden about the garden. */
function FoundNote({ note }: { note: number }) {
  const close = () => {
    play('step')
    useGardenStore.getState().read(null)
    useStoryStore.getState().see([noteKey(note)])
  }
  return (
    <div className="found-note">
      <p className="found">
        <Hearts won={1} of={1} /> A hidden note, {note + 1} of {personal.notes.length}
      </p>
      <Note text={say(personal.notes[note] ?? '')} onNext={close} />
    </div>
  )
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
  const [reply, setReply] = useState<Line | null>(null)
  const beat: Beat = reply !== null ? { pip: reply } : task.beats[at]!

  // Whatever the other one does meanwhile waits until this has been told.
  useLayoutEffect(() => {
    useGardenStore.setState({ scene: task.id })
    return () => useGardenStore.setState({ scene: null })
  }, [task.id])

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
  return <Speech key={key} text={say(beat.pip)} onNext={on} onSkip={task.beats.length > 1 ? end : undefined} />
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
        <b>{personal.guide}</b>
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
  photograph: 'No drawings. Only photographs',
} as const

/** The next thing to do, waiting at the bottom of the garden. */
function NextPage({ task }: { task: Exclude<Task, { kind: 'scene' }> }) {
  const busy = useTogetherStore((state) => state.here.find(({ doing }) => doing === task.id))
  // Whoever closed the page in between still needs to see where the bag is.
  const bag = task.kind === 'build' && task.model === GUIDE
  useEffect(() => {
    if (bag) useGardenStore.getState().look('stone')
  }, [bag])
  const start = () => {
    play('page')
    if (task.kind === 'puzzle') return useStoryStore.getState().openPuzzle(task.puzzle)
    useBuildStore.getState().openLevel(modelInStory(task.model, guideNow()))
    useViewStore.getState().showScreen('build')
  }
  return (
    <section className="garden-card">
      <p>
        <strong>{task.kind === 'puzzle' ? task.title : task.model === GUIDE ? 'A paper bag' : 'The next page'}</strong>
        {busy ? `${busy.name} has already started` : task.kind === 'puzzle' ? 'A question to answer first' : PAGE_SAYS[task.twist]}
      </p>
      <button type="button" className="button primary" onClick={start}>
        {busy ? 'Join in' : task.kind === 'puzzle' ? 'Open the journal' : task.call}
      </button>
    </section>
  )
}

function CloseUp({ id }: { id: string }) {
  const model = modelOf(id)
  const hearts = useStoryStore((state) => state.done[`build:${id}`])
  const makers = useMakers(`build:${id}`)
  if (!model) return null
  return (
    <section className="garden-card" key={id}>
      <p>
        <strong>{model.name}</strong>
        {model.pieces.length} blocks {makers} <Hearts won={hearts ?? 1} />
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
  const { won, all } = heartCount(done)
  const [shut, setShut] = useState(false)
  if (shut) return null
  return (
    <section className="garden-card">
      <p>
        <strong>{won === all ? 'Every last heart' : 'It’s all yours now'}</strong>
        {planted} things built, {won} of {all} hearts. Tap anything to walk up to it
      </p>
      <button type="button" className="button" onClick={() => setShut(true)}>
        Just look
      </button>
    </section>
  )
}
