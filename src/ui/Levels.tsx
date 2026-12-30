import { useEffect, useState } from 'react'
import type { FlowerModel } from '../models/types'
import { stepPhoto } from '../scene/photos'
import { useBuildStore, useLevels, type LevelStatus } from '../state/buildStore'
import { useViewStore } from '../state/viewStore'
import { Icon } from './Icon'
import { inTurn } from './inTurn'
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

function LevelPhoto({ flower }: { flower: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(stepPhoto(flower, flower.steps.length).src)), [flower])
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
      : `${total} blocks in ${flower.bags.length} bags`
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
