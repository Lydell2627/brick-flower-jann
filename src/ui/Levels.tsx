import { useEffect, useState } from 'react'
import type { FlowerModel } from '../models/types'
import { stepPhoto } from '../scene/photos'
import { useBuildStore, useLevels, type LevelStatus } from '../state/buildStore'
import { useViewStore } from '../state/viewStore'
import { Icon } from './Icon'
import { SoundButton } from './SoundButton'

export function Levels() {
  const levels = useLevels()
  return (
    <main className="levels">
      <header>
        <h1>Brick flower</h1>
        <SoundButton />
      </header>
      <ol>
        {levels.map((level) => (
          <li key={level.flower.id}>
            <LevelCard {...level} />
          </li>
        ))}
      </ol>
    </main>
  )
}

const waiting = new Set<() => void>()

/** Takes one picture per turn of the event loop, so the page can draw and respond in between. */
function takeNext() {
  const [take] = waiting
  if (!take) return
  waiting.delete(take)
  take()
  setTimeout(takeNext)
}

function LevelPhoto({ flower }: { flower: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    const take = () => setSrc(stepPhoto(flower, flower.steps.length).src)
    if (waiting.size === 0) setTimeout(takeNext)
    waiting.add(take)
    return () => void waiting.delete(take)
  }, [flower])
  return src && <img src={src} alt="" />
}

function LevelCard({ flower, placed, finished, open }: LevelStatus) {
  const total = flower.pieces.length
  const start = () => {
    useBuildStore.getState().openLevel(flower)
    useViewStore.getState().showScreen('build')
  }
  const status = !open
    ? `Finish level ${flower.level - 1} first`
    : placed > 0 && placed < total
      ? `${placed} of ${total} blocks`
      : `${total} blocks`
  return (
    <button type="button" className="level-card" disabled={!open} onClick={start}>
      <span className="level-photo">
        <LevelPhoto flower={flower} />
      </span>
      <span className="step-number">{flower.level}</span>
      <span className="level-mark" data-finished={finished}>
        {finished ? <Icon name="check" /> : !open && <Icon name="lock" />}
      </span>
      <span className="level-name">{flower.name}</span>
      <span className="level-status">
        {status}
        {finished && <span className="hidden">, finished</span>}
      </span>
      <progress value={placed} max={total} aria-hidden="true" />
    </button>
  )
}
