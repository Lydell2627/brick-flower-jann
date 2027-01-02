import { useEffect, useState } from 'react'
import { MODELS } from '../../models'
import { bloomPhoto } from '../../scene/photos'
import { personal } from '../../story/personal'
import { cipherOf, encode, isRead } from '../../story/puzzles/letter'
import { inTurn } from '../inTurn'
import type { BoardProps, PuzzleKind } from './kind'

/** The letter she has given each flower. */
type Work = Readonly<Record<number, string>>

const WORDS = encode(personal.secret)
const KINDS = [...cipherOf(personal.secret).values()]
const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
/** Flowers first, then the other things she has built. A message that needs still more letters recolours them. */
const ELSEWHERE = new Set([
  // Too much like something else, or not built yet by the time the letter is read.
  ...['lantern', 'rosebuds', 'rose-arch'],
  // Added later. With these among them, every sign in the letter would change.
  ...['water-lily', 'frog', 'bridge', 'moonflower', 'edelweiss', 'telescope', 'passion-flower', 'monarch', 'bamboo'],
])
const SIGNS = MODELS.filter(({ id }) => !ELSEWHERE.has(id))

function Sign({ kind }: { kind: number }) {
  const model = SIGNS[kind % SIGNS.length]!
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(bloomPhoto(model))), [model])
  return src ? <img src={src} alt="" style={kind >= SIGNS.length ? { filter: 'hue-rotate(150deg)' } : undefined} /> : <i />
}

function LetterBoard({ work, set, solved }: BoardProps<Work>) {
  const [chosen, setChosen] = useState<number | null>(null)
  const nameOf = (kind: number) => SIGNS[kind % SIGNS.length]!.name
  const usedBy = (letter: string) => KINDS.find((kind) => work[kind] === letter)

  const give = (letter: string | null) => {
    if (chosen === null || solved) return
    const { [chosen]: _, ...rest } = work
    if (letter === null) return set(rest)
    // A letter can only belong to one flower, so it leaves the last one it was given to.
    const others = Object.fromEntries(Object.entries(rest).filter(([, given]) => given !== letter))
    set({ ...others, [chosen]: letter })
  }

  useEffect(() => {
    const press = ({ key, ctrlKey, metaKey }: KeyboardEvent) => {
      if (ctrlKey || metaKey) return
      if (/^[a-z]$/i.test(key)) give(key.toUpperCase())
      if (key === 'Backspace' || key === 'Delete') give(null)
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })

  return (
    <div className="letter-puzzle" data-solved={solved}>
      <div className="letter-words">
        {WORDS.map((word, w) => (
          <span key={w} className="letter-word">
            {word.map((sign, i) =>
              typeof sign === 'number' ? (
                <button
                  key={i}
                  type="button"
                  className="sign"
                  data-chosen={chosen === sign && !solved}
                  aria-label={`${nameOf(sign)}, ${work[sign] ?? 'no letter yet'}`}
                  onClick={() => setChosen(sign)}
                >
                  <Sign kind={sign} />
                  <b>{work[sign] ?? ''}</b>
                </button>
              ) : (
                <span key={i} className="mark">
                  {sign}
                </span>
              ),
            )}
          </span>
        ))}
      </div>
      {!solved && (
        <div className="alphabet" aria-disabled={chosen === null}>
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              type="button"
              data-used={usedBy(letter) !== undefined}
              disabled={chosen === null}
              onClick={() => give(work[chosen!] === letter ? null : letter)}
            >
              {letter}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export const letterPuzzle: PuzzleKind<Work> = {
  start: {},
  how: 'Choose a flower, then the letter you think it stands for.',
  isSolved: (work) => isRead(personal.secret, work),
  hint: (work, asked) => {
    const cipher = [...cipherOf(personal.secret)]
    const wrong = cipher.find(([letter, kind]) => work[kind] && work[kind] !== letter)
    if (wrong) {
      const { [wrong[1]]: _, ...rest } = work
      return { say: 'One of those letters isn’t right. I’ve taken it back.', work: rest }
    }
    if (asked === 0) return { say: 'Look for the smallest words first. And whichever flower turns up most is probably E. It usually is.' }
    const [letter, kind] = cipher.find(([, sign]) => !work[sign])!
    return { say: `I do know this one. That’s ${letter}.`, work: { ...work, [kind]: letter } }
  },
  Board: LetterBoard,
}
