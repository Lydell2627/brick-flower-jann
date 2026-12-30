import { useEffect, useRef, useState } from 'react'
import { savePicture } from '../scene/picture'
import { useBuildStore, useFlower, useLevels } from '../state/buildStore'
import { useGardenStore } from '../state/gardenStore'
import { useViewStore } from '../state/viewStore'
import { Icon } from './Icon'

/** Time to enjoy the bloom and the confetti before the flower leaves for the garden, in ms. */
const LINGER = 6000
/** How long lifting off takes. Matches the animation in globals.css. */
const LIFT = 1100

/** Takes the tray's place once every block is on. */
export function Finish() {
  const flower = useFlower()
  const celebration = useBuildStore((state) => state.celebration)
  const next = useLevels().find((level) => level.flower.level === flower.level + 1)?.flower
  const leaving = useViewStore((state) => state.leaving)
  const { openLevel } = useBuildStore.getState()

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
      useGardenStore.getState().visit(flower.id)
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
        <strong>{flower.name} is built</strong>
        {waiting ? 'Now it’s off to your garden' : 'It lives in your garden'}
      </p>
      <div className="finish-actions">
        <button type="button" className="button" onClick={() => void save()}>
          <Icon name="picture" />
          Save picture
        </button>
        {waiting ? (
          <button type="button" className="button primary" disabled={leaving} onClick={plant}>
            <Icon name="garden" />
            Plant it
          </button>
        ) : (
          <button type="button" className="button" onClick={() => useGardenStore.getState().visit()}>
            <Icon name="garden" />
            Garden
          </button>
        )}
        {!waiting && next && (
          <button type="button" className="button primary" onClick={() => openLevel(next)}>
            Next level
            <Icon name="forward" />
          </button>
        )}
      </div>
    </div>
  )
}
