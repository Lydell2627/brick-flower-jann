import { useEffect, useRef, useState } from 'react'
import { isGuide, partInStory } from '../models'
import { savePicture } from '../scene/picture'
import { useBuildStore, useFlower } from '../state/buildStore'
import { useGardenStore } from '../state/gardenStore'
import { useStoryStore } from '../state/storyStore'
import { useMakers } from '../state/together'
import { useViewStore } from '../state/viewStore'
import { personal } from '../story/personal'
import { PRAISE } from '../story/pipSays'
import { Icon } from './Icon'
import { Hearts } from './Hearts'

/** Time to enjoy the bloom and the confetti before the flower leaves for the garden, in ms. */
const LINGER = 7000
/** How long lifting off takes. Matches the animation in globals.css. */
const LIFT = 1100

/** Takes the tray's place once every block is on. */
export function Finish() {
  const flower = useFlower()
  const celebration = useBuildStore((state) => state.celebration)
  const hearts = useStoryStore((state) => state.done[`build:${partInStory(flower.id)}`] ?? 1)
  const leaving = useViewStore((state) => state.leaving)
  const slips = useBuildStore((state) => state.slips)
  const first = isGuide(flower.id)
  const makers = useMakers(`build:${flower.id}`)

  // A flower just finished goes to the garden by itself, unless the player is busy with it.
  const [waiting, setWaiting] = useState(celebration > 0)
  const since = useRef(0)
  const busy = useRef(false)
  useEffect(() => {
    if (celebration === 0) return
    setWaiting(true)
    since.current = performance.now()
    const touch = () => {
      since.current = Math.max(since.current, performance.now() - LINGER * 0.4)
    }
    const timer = setInterval(() => {
      if (busy.current || document.hidden || useViewStore.getState().screen !== 'build') since.current = performance.now()
      else if (performance.now() - since.current > LINGER) {
        clearInterval(timer)
        plant()
      }
    }, 200)
    window.addEventListener('pointerdown', touch)
    window.addEventListener('pointermove', touch)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pointerdown', touch)
      window.removeEventListener('pointermove', touch)
    }
  }, [celebration])

  const plant = () => {
    if (useViewStore.getState().leaving) return
    useViewStore.setState({ leaving: true })
    setTimeout(() => {
      setWaiting(false)
      useViewStore.setState({ leaving: false })
      useGardenStore.getState().visit(partInStory(flower.id))
    }, LIFT)
  }
  const save = async () => {
    busy.current = true
    await savePicture(flower.name)
    busy.current = false
  }

  return (
    <div className="finish">
      <p>
        <strong>{first ? `${personal.guide} is built` : `${flower.name} ${/[^s]s$/.test(flower.name) ? 'are' : 'is'} built`}</strong>
        {first ? `Did ${personal.guide} just move?` : PRAISE[hearts][slips % PRAISE[hearts].length]}
      </p>
      {!first && <Hearts won={hearts} />}
      {makers && <small className="makers">Built {makers}</small>}
      <div className="finish-actions">
        <button type="button" className="button" onClick={() => void save()}>
          <Icon name="picture" />
          Save picture
        </button>
        {waiting ? (
          <button type="button" className="button primary" disabled={leaving} onClick={plant}>
            <Icon name="garden" />
            {first ? 'Take it outside' : 'To the garden'}
          </button>
        ) : (
          <button type="button" className="button" onClick={() => useGardenStore.getState().visit()}>
            <Icon name="garden" />
            Garden
          </button>
        )}
      </div>
    </div>
  )
}
