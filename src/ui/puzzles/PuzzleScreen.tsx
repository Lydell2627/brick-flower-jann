import { useEffect, useRef, useState } from 'react'
import { play } from '../../audio/sounds'
import { useStoryStore, type Hearts as Marks } from '../../state/storyStore'
import { TASKS } from '../../story/chapters'
import { personal } from '../../story/personal'
import type { PuzzleName, Task } from '../../story/types'
import { Company } from '../Company'
import { Icon } from '../Icon'
import { Hearts } from '../Hearts'
import { PipFace } from '../PipFace'
import { useStuck } from '../useStuck'
import { jarPuzzle } from './JarBoard'
import type { PuzzleKind } from './kind'
import { lanternPuzzle } from './LanternBoard'
import { letterPuzzle } from './LetterBoard'
import { orchard } from './OrchardBoard'
import { path } from './PathBoard'
import { pondPuzzle } from './PondBoard'
import { shadows } from './ShadowBoard'
import { spiral } from './SpiralBoard'
import { starPuzzle } from './StarBoard'
import { weavePuzzle } from './WeaveBoard'

const KINDS = {
  path,
  shadows,
  orchard,
  jars: jarPuzzle,
  spiral,
  lanterns: lanternPuzzle,
  pond: pondPuzzle,
  stars: starPuzzle,
  butterflies: weavePuzzle,
  letter: letterPuzzle,
} as unknown as Record<PuzzleName, PuzzleKind>

/** What is kept of a puzzle between visits. */
interface Kept {
  work: unknown
  /** Hints asked for, and answers that were wrong. */
  asked: number
}

/** A page of the journal with a question on it. */
export function PuzzleScreen() {
  const open = useStoryStore((state) => state.open)
  return open && <PuzzlePage key={open} name={open} />
}

function PuzzlePage({ name }: { name: PuzzleName }) {
  const task = TASKS.find((one) => one.kind === 'puzzle' && one.puzzle === name) as Extract<Task, { kind: 'puzzle' }>
  const kind = KINDS[name]
  const { keep, finish, openPuzzle } = useStoryStore.getState()
  const fresh: Kept = { work: kind.start, asked: 0 }
  // Solved before, it is there to be played with, and nobody else sees that. Otherwise the
  // page is the shared one, and may change under this person's hands.
  const [replay, setReplay] = useState<Kept | null>(() => (useStoryStore.getState().done[task.id] ? fresh : null))
  const shared = useStoryStore((state) => state.work[name]) as Kept | undefined
  const { work, asked } = replay ?? shared ?? fresh
  const [said, setSaid] = useState<{ text: string; key: number } | null>(null)
  const solved = kind.isSolved(work)
  const marks = Math.max(1, 3 - asked) as Marks
  // A puzzle deserves a good long think before anybody offers.
  const stuck = useStuck(asked, 0, { seconds: 240, inARow: 1 })

  const update = (next: Partial<Kept>) => {
    if (replay) return setReplay((now) => ({ ...now!, ...next }))
    const now = (useStoryStore.getState().work[name] as Kept | undefined) ?? fresh
    keep(name, { ...now, ...next })
  }

  const celebrated = useRef(false)
  useEffect(() => {
    if (!solved || celebrated.current) return
    celebrated.current = true
    play('solved', 0.15)
    setSaid(null)
  }, [solved])

  const ask = () => {
    const { say, work: helped } = kind.hint(work, asked)
    play('pip')
    setSaid({ text: say, key: Date.now() })
    update({ asked: asked + 1, ...(helped !== undefined && { work: helped }) })
  }
  const leave = () => {
    play('page')
    if (solved) finish(task.id, marks)
    openPuzzle(null)
  }

  const { Board } = kind
  return (
    <main className="puzzle" data-puzzle={name} data-solved={solved}>
      <header>
        <button type="button" className="round-button" aria-label="Close the journal" title="Close the journal" onClick={leave}>
          <Icon name="close" />
        </button>
        <h1>
          {task.title}
          {!replay && <Company with={task.id} />}
        </h1>
        <Hearts won={marks} />
      </header>
      <p className="handwritten puzzle-note">{task.note}</p>
      {kind.clue && !solved && (
        <p className="puzzle-clue">
          <b>Clue</b> {kind.clue}
        </p>
      )}
      <div className="puzzle-board">
        <Board
          work={work}
          set={(next) => {
            celebrated.current = false
            update({ work: next })
          }}
          slip={() => update({ asked: asked + 1 })}
          solved={solved}
        />
      </div>
      <footer>
        {solved ? (
          <button type="button" className="button primary" onClick={leave}>
            {replay ? 'Close the journal' : 'Turn the page'}
            <Icon name="forward" />
          </button>
        ) : (
          <>
            <p className="puzzle-say" role="status" key={said?.key ?? 'how'}>
              {said ? said.text : kind.how}
            </p>
            <button type="button" className="button ask" data-nudge={stuck} onClick={ask}>
              <PipFace />
              Ask {personal.guide}
            </button>
            <button type="button" className="button" onClick={() => update({ work: kind.start })}>
              Clear
            </button>
          </>
        )}
      </footer>
    </main>
  )
}
