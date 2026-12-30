import { useEffect, useRef, useState } from 'react'
import { play } from '../../audio/sounds'
import { useIsDone, useStoryStore, type Petals as Marks } from '../../state/storyStore'
import { TASKS } from '../../story/chapters'
import type { PuzzleName, Task } from '../../story/types'
import { Icon } from '../Icon'
import { Petals } from '../Petals'
import { PipFace } from '../PipFace'
import { jarPuzzle } from './JarBoard'
import type { PuzzleKind } from './kind'
import { lanternPuzzle } from './LanternBoard'
import { letterPuzzle } from './LetterBoard'
import { orchard } from './OrchardBoard'
import { path } from './PathBoard'
import { shadows } from './ShadowBoard'
import { spiral } from './SpiralBoard'

const KINDS = {
  path,
  shadows,
  orchard,
  jars: jarPuzzle,
  spiral,
  lanterns: lanternPuzzle,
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
  const already = useIsDone(task.id)
  const { keep, finish, openPuzzle } = useStoryStore.getState()
  const [{ work, asked }, setKept] = useState<Kept>(
    () => (already ? null : (useStoryStore.getState().work[name] as Kept)) ?? { work: kind.start, asked: 0 },
  )
  const [said, setSaid] = useState<{ text: string; key: number } | null>(null)
  const solved = kind.isSolved(work)
  const marks = Math.max(1, 3 - asked) as Marks

  const update = (next: Partial<Kept>) =>
    setKept((now) => {
      const kept = { ...now, ...next }
      if (!already) keep(name, kept)
      return kept
    })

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
        <h1>{task.title}</h1>
        <Petals won={marks} />
      </header>
      <p className="handwritten puzzle-note">{task.note}</p>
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
            {already ? 'Close the journal' : 'Turn the page'}
            <Icon name="forward" />
          </button>
        ) : (
          <>
            <p className="puzzle-say" role="status" key={said?.key ?? 'how'}>
              {said ? said.text : kind.how}
            </p>
            <button type="button" className="button ask" onClick={ask}>
              <PipFace />
              Ask Pip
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
