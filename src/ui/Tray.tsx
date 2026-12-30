import { useEffect, useRef } from 'react'
import { useBag, useBuildStore, useFlower } from '../state/buildStore'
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

  useEffect(() => {
    const drop = (event: KeyboardEvent) => event.key === 'Escape' && useBuildStore.getState().putDown()
    window.addEventListener('keydown', drop)
    return () => window.removeEventListener('keydown', drop)
  }, [])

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
