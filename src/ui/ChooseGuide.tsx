import { useEffect, useState, type MouseEvent } from 'react'
import { play } from '../audio/sounds'
import { GUIDES } from '../models'
import type { FlowerModel } from '../models/types'
import { portrait } from '../scene/photos'
import { useGardenStore } from '../state/gardenStore'
import { choose, kindOf, say, useGuide, useMustChoose, useStandIn } from '../state/guide'
import { useIsDone } from '../state/storyStore'
import { ANIMALS, isNamesake } from '../story/line'
import { personal } from '../story/personal'
import { CHANGED } from '../story/pipSays'
import { burst } from './burst'
import { Icon } from './Icon'
import { inTurn } from './inTurn'

/** Who is going to be in the paper bag. Whoever it is goes by the same name. */
export function ChooseGuide() {
  const guide = useGuide()
  const mustChoose = useMustChoose()
  const standIn = useStandIn()
  const built = useIsDone('build:pip')
  const [picked, setPicked] = useState<FlowerModel | null>(mustChoose ? null : guide)
  const self = isNamesake(personal.name)
  const name = personal.guide

  const close = () => useGardenStore.setState({ choosing: false })
  const settle = (event: MouseEvent) => {
    burst(event.clientX || window.innerWidth / 2, event.clientY || window.innerHeight * 0.8)
    play('solved')
    choose(picked!)
    close()
    // Already flying about: it notices.
    if (built && picked !== guide) setTimeout(() => useGardenStore.getState().say(say(CHANGED)), 500)
  }

  return (
    <main className="choose" aria-label={`Who is ${name}?`}>
      {!mustChoose && (
        <button type="button" className="round-button" aria-label="Never mind" title="Never mind" onClick={close}>
          <Icon name="close" />
        </button>
      )}
      <h1 className="handwritten">
        {self ? 'This isn’t really yours to choose.' : `Choose the one you love, the one that reminds you of ${name}.`}
      </h1>
      <p>
        {self
          ? `Somebody who loves you gets to say which of these is ${name}. Pick one for now.`
          : standIn && mustChoose
            ? `${name} went with ${ANIMALS[kindOf(standIn)].one} for now. But only you can really say.`
            : `Whoever you pick is ${name} from now on, and will help you all the way.`}
      </p>
      <div className="chosen">
        {picked ? <Portrait key={picked.id} of={picked} /> : <span className="handwritten">?</span>}
      </div>
      <p className="handwritten about" role="status">
        {picked ? ANIMALS[kindOf(picked)].about : 'Take your time.'}
      </p>
      <ul>
        {GUIDES.map((one) => (
          <li key={one.id}>
            <button
              type="button"
              aria-pressed={picked === one}
              onClick={() => {
                play('lift')
                setPicked(one)
              }}
            >
              <Portrait of={one} />
              {one.name}
            </button>
          </li>
        ))}
      </ul>
      <footer>
        <button type="button" className="button primary" disabled={!picked} onClick={settle}>
          {picked ? `This is ${name}` : `Which one is ${name}?`}
        </button>
      </footer>
    </main>
  )
}

function Portrait({ of: guide }: { of: FlowerModel }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => inTurn(() => setSrc(portrait(guide))), [guide])
  return <span className="portrait">{src && <img src={src} alt="" />}</span>
}
