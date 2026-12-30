import { useEffect, useRef } from 'react'
import { useBag, useBuildStore, useFlower, usePlaces } from '../state/buildStore'
import { useViewStore } from '../state/viewStore'
import { Finish } from './Finish'
import { Pile } from './Pile'
import { SealedBag } from './SealedBag'
import { useInset } from './useInset'

/** The table's near edge: the next bag, then the blocks tipped out of it, then the ending. */
export function Tray() {
  const element = useInset<HTMLElement>('bottom')
  const flower = useFlower()
  const { bag, open } = useBag()
  /** Set by tearing a bag open, so its blocks pour out only then and not after a reload. */
  const justOpened = useRef(0)

  useKeys()

  const tearOpen = (number: number) => {
    justOpened.current = number
    useBuildStore.getState().openBag(number)
  }

  return (
    <section className="tray" ref={element} aria-label="Blocks" data-finished={bag === null}>
      {bag === null ? (
        <Finish />
      ) : open ? (
        <Pile key={`${flower.id} ${bag.number}`} bag={bag} pour={justOpened.current === bag.number} />
      ) : (
        <SealedBag key={`${flower.id} ${bag.number}`} bag={bag} onOpen={() => tearOpen(bag.number)} />
      )}
    </section>
  )
}

/** Escape puts a block down, R turns it, and the arrows try it in one place after another. */
function useKeys() {
  const places = usePlaces()
  useEffect(() => {
    const press = ({ key, target }: KeyboardEvent) => {
      if (useViewStore.getState().screen !== 'build' || target instanceof HTMLInputElement) return
      const { held, trying, putDown, turn, tryAt } = useBuildStore.getState()
      if (key === 'Escape') putDown()
      if (key === 'r' || key === 'R') turn()
      const step = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0
      if (!step || held === null || places.length === 0) return
      const now = places.findIndex(({ piece }) => piece.id === trying?.piece.id)
      tryAt(places[(now + step + places.length) % places.length]!)
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [places])
}
