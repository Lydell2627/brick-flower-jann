import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'
import { blocksOf, type Block } from '../models/partsList'
import { blocksLeft, openSpots } from '../models/progress'
import { reducedMotion } from '../motion'
import { partDefinition } from '../parts/catalog'
import { aim } from '../scene/aim'
import { HOVER } from '../scene/HeldBlock'
import { blockPhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useBuildStore, useFlower, useStep, type Point } from '../state/buildStore'
import { Finish } from './Finish'
import { useInset } from './useInset'

/** Every block still to be used, sorted by number, to pick from. Makes way for the ending. */
export function Tray() {
  const element = useInset<HTMLElement>('bottom')
  const flower = useFlower()
  const finished = useStep() === flower.steps.length
  useEffect(() => {
    const drop = (event: KeyboardEvent) => event.key === 'Escape' && useBuildStore.getState().putDown()
    window.addEventListener('keydown', drop)
    return () => window.removeEventListener('keydown', drop)
  }, [])
  return (
    <section className="tray" ref={element} aria-label="Blocks">
      {finished ? (
        <Finish />
      ) : (
        <ul>
          {blocksOf(flower).map((block) => (
            <TrayBlock key={block.number} block={block} />
          ))}
        </ul>
      )}
    </section>
  )
}

/** Movement that turns a press into a drag. */
const DRAG_START = 7
/** Lifts a dragged block clear of the finger that would hide it. */
const FINGER_LIFT = 56

function TrayBlock({ block }: { block: Block }) {
  const left = useBuildStore((state) => blocksLeft(state.flower, state.placed, block.number))
  return left > 0 && <LooseBlock block={block} left={left} />
}

function LooseBlock({ block, left }: { block: Block; left: number }) {
  const { number } = block
  const button = useRef<HTMLButtonElement>(null)
  const flower = useFlower()
  const held = useBuildStore((state) => state.held === number)
  const refusal = useBuildStore((state) => (state.notice?.refused === number ? state.notice.key : 0))
  const found = useBookStore((state) => (state.found?.number === number ? state.found.key : 0))
  const { pickUp, movePointer, putDown, place, refuse } = useBuildStore.getState()

  useEffect(() => {
    if (refusal) wiggle(button.current!)
  }, [refusal])
  // A request made before this block was in the tray is not meant for it.
  const answered = useRef(found)
  useEffect(() => {
    if (found === answered.current) return
    answered.current = found
    if (!found) return
    button.current!.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    hop(button.current!)
  }, [found])

  const start = useRef<Point | null>(null)
  const dragging = useRef(false)

  const pointOf = ({ pointerType, clientX: x, clientY: y }: PointerEvent): Point => ({
    x,
    y: pointerType === 'mouse' ? y : y - FINGER_LIFT,
  })

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    dragging.current = false
    if (!event.isPrimary || event.button !== 0) return
    start.current = { x: event.clientX, y: event.clientY }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent) => {
    if (!start.current) return
    if (dragging.current) {
      movePointer(pointOf(event))
    } else if (
      Math.hypot(event.clientX - start.current.x, event.clientY - start.current.y) > DRAG_START
    ) {
      dragging.current = true
      pickUp(number, pointOf(event))
    }
  }

  const onPointerUp = (event: PointerEvent) => {
    start.current = null
    if (!dragging.current) return
    const spot = aim.spotAt(pointOf(event))
    const overTray = event.clientY >= button.current!.closest('.tray')!.getBoundingClientRect().top
    if (spot) place(spot.id, HOVER)
    else if (!overTray && openSpots(flower, useBuildStore.getState().placed, number).length === 0) refuse(number)
    else putDown()
  }

  const onPointerCancel = () => {
    start.current = null
    if (dragging.current) putDown()
  }

  const onClick = (event: MouseEvent) => {
    // The browser also sends a click after a drag.
    if (dragging.current) {
      dragging.current = false
      return
    }
    const spots = openSpots(flower, useBuildStore.getState().placed, number)
    const fromKeyboard = event.detail === 0
    if (held && fromKeyboard && spots[0]) place(spots[0].id, 3, true)
    else if (held) putDown()
    else if (spots.length === 0) refuse(number)
    else pickUp(number)
  }

  return (
    <li>
      <button
        ref={button}
        type="button"
        className="tray-block"
        aria-pressed={held}
        aria-label={`Block ${number}, ${partDefinition(block.partType).label}, ${left} left`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={onClick}
      >
        <img src={blockPhoto(block)} alt="" draggable={false} />
        <b className="tag">{number}</b>
        <span className="block-count">{left}×</span>
      </button>
    </li>
  )
}

function wiggle(element: HTMLElement) {
  if (reducedMotion.matches) return
  element.animate(
    { transform: ['none', 'translateX(-7px)', 'translateX(6px)', 'translateX(-4px)', 'translateX(2px)', 'none'] },
    { duration: 380, easing: 'ease-out' },
  )
}

function hop(element: HTMLElement) {
  const transform = reducedMotion.matches ? ['none', 'none'] : ['none', 'translateY(-10px)', 'none', 'translateY(-5px)', 'none']
  element.animate({ transform }, { duration: 620, easing: 'ease-in-out', delay: 180 })
}
