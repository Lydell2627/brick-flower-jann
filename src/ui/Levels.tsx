import { useEffect, useState } from 'react'
import type { FlowerModel } from '../models/types'
import { flowerPhoto } from '../scene/photos'
import { FLOWERS } from '../models'
import { useBuildStore, useLevels, type LevelStatus } from '../state/buildStore'
import { useGardenStore, usePlanted } from '../state/gardenStore'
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
      <GardenGate />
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

/** The way into the garden, showing it as it was last left. */
function GardenGate() {
  const planted = usePlanted().length
  const picture = useGardenStore((state) => state.picture)
  return (
    <button type="button" className="garden-gate" onClick={() => useGardenStore.getState().visit()}>
      {picture && <img src={picture} alt="" />}
      <span>
        <strong>Your garden</strong>
        {planted === 0 ? 'Every flower you finish grows here' : `${planted} of ${FLOWERS.length} flowers planted`}
      </span>
      <Icon name="forward" />
    </button>
  )
}

function LevelPhoto({ flower }: { flower: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(flowerPhoto(flower))), [flower])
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
