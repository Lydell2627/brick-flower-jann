import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { play } from '../audio/sounds'
import { blockOf } from '../models/partsList'
import { fitted, onMat, pileOf, pushApart, scatter, seeded, type Loose, type Spot } from '../models/pile'
import { canTurn } from '../models/placing'
import { blocksLeft } from '../models/progress'
import type { Bag } from '../models/types'
import { reducedMotion } from '../motion'
import { partDefinition } from '../parts/catalog'
import { aim } from '../scene/aim'
import { HOVER } from '../scene/HeldBlock'
import { loosePhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useBuildStore, useFlower, type Point } from '../state/buildStore'
import { HINT_SAID } from '../story/pipSays'
import { rulesFor } from '../story/rules'
import { BagArt } from './BagArt'
import { Icon } from './Icon'
import { personal } from '../story/personal'
import { PipFace } from './PipFace'
import { useStuck } from './useStuck'

/** Movement that turns a press into a drag. */
const DRAG_START = 7
/** Lifts a dragged block clear of the finger that would hide it. */
const FINGER_LIFT = 56
/** A block this small can be grabbed anywhere near it, not only exactly on it. */
const SMALL = 62
const NEARLY = 24

/** One press, from finger down to finger up. */
interface Grip {
  loose: Loose
  start: Point
  /** Where the block lay, in case it has to go back. */
  from: Spot
  /** From the finger to the middle of the block. */
  offset: Point
  /** Not moved yet; being pushed about in the pile; or picked up and out over the build. */
  state: 'pressed' | 'pushing' | 'out'
}

type Ids = Readonly<Record<number, readonly string[]>>

/**
 * The blocks from one bag, tipped out to search through. Inside the mat a block slides
 * among the others; pulled out over the top, it is in hand and ready to build with.
 */
export function Pile({ bag, pour }: { bag: Bag; pour: boolean }) {
  const flower = useFlower()
  const pile = useMemo(() => pileOf(flower, bag), [flower, bag])
  const placed = useBuildStore((state) => state.placed)
  const held = useBuildStore((state) => state.held)
  const inHand = useBuildStore((state) => state.pointer !== null)
  const refusal = useBuildStore((state) => state.notice)
  const found = useBookStore((state) => state.found)

  const mat = useRef<HTMLDivElement>(null)
  const elements = useRef(new Map<string, HTMLElement>())
  const [spots, setSpots] = useState<Readonly<Record<string, Spot>>>({})
  /** Width each block is drawn at: smaller when there are many. */
  const [sizes, setSizes] = useState<Readonly<Record<string, number>>>({})
  const [pushing, setPushing] = useState<string | null>(null)
  const [pouring, setPouring] = useState(pour && !reducedMotion.matches)

  /*
   * Blocks of a kind are interchangeable, but the one picked up must be the one that goes.
   * So each kind keeps its blocks in order: the first few, as many as are left, are in the
   * pile, and taking hold of one moves it to the end of those.
   */
  const [order, setOrder] = useState<Ids>(() => {
    const ids: Record<number, string[]> = {}
    for (const { number, id } of pile) (ids[number] ??= []).push(id)
    return ids
  })
  const here = useMemo(
    () =>
      new Set(
        Object.entries(order).flatMap(([number, ids]) => ids.slice(0, blocksLeft(flower, placed, Number(number)))),
      ),
    [order, flower, placed],
  )
  const lastOf = (number: number) => order[number]?.[blocksLeft(flower, placed, number) - 1]
  const heldId = held === null ? undefined : lastOf(held)

  const size = () => {
    const { clientWidth: width, clientHeight: height } = mat.current!
    return { width, height }
  }
  const topLayer = () => Math.max(...Object.values(spots).map(({ layer }) => layer)) + 1
  const move = (id: string, spot: Partial<Spot>) =>
    setSpots((current) => ({ ...current, [id]: { ...current[id]!, ...spot } }))
  /** Everything lying on the mat right now, at the size it is drawn. */
  const lying = () => pile.filter(({ id }) => here.has(id)).map(({ id }) => ({ id, size: sizes[id]! }))
  /** Moves a block and makes the others give way, as they would on a table. */
  const push = (id: string, spot: Partial<Spot>) => {
    const others = lying()
    setSpots((current) => pushApart({ ...current, [id]: { ...current[id]!, ...spot } }, others, size(), { held: id, passes: 8 }))
  }

  useLayoutEffect(() => {
    const drawn = () => {
      const fit = fitted(pile, size())
      setSizes(fit)
      return pile.map(({ id }) => ({ id, size: fit[id]! }))
    }
    setSpots(scatter(drawn(), size(), seeded(`${flower.id} ${bag.number} pile`)))
    let width = size().width
    const watcher = new ResizeObserver(() => {
      const now = drawn()
      setSpots((current) => {
        const inside = Object.fromEntries(now.map(({ id, size: wide }) => [id, { ...current[id]!, ...onMat(current[id]!, wide, size()) }]))
        return size().width === width ? inside : pushApart(inside, now, size(), { passes: 40 })
      })
      width = size().width
    })
    watcher.observe(mat.current!)
    return () => watcher.disconnect()
  }, [])

  // A block that comes back, with undo, finds itself a place among the others.
  const count = useRef(here.size)
  useLayoutEffect(() => {
    if (here.size > count.current && Object.keys(spots).length > 0) {
      const blocks = lying()
      setSpots((current) => pushApart(current, blocks, size(), { passes: 40 }))
    }
    count.current = here.size
  }, [here])

  // Tumble out of the bag, one after another.
  const poured = useRef(!pouring)
  useLayoutEffect(() => {
    if (poured.current || Object.keys(spots).length === 0) return
    poured.current = true
    const height = size().height
    pile.forEach(({ id }, i) => {
      const { x, y } = spots[id]!
      const spin = (i % 2 ? 1 : -1) * (120 + ((i * 47) % 140))
      elements.current.get(id)?.animate(
        [
          { transform: `translate(${-x}px, ${-height * 0.62 - y}px) rotate(${spin}deg) scale(0.35)`, opacity: 0, easing: 'ease-in' },
          { transform: `translate(${-x * 0.8}px, ${-height * 0.45 - y}px) rotate(${spin * 0.7}deg) scale(0.7)`, opacity: 1, offset: 0.18, easing: 'cubic-bezier(.4,0,.9,.6)' },
          { transform: 'none', offset: 0.68, easing: 'ease-out' },
          { transform: `translateY(-9px) rotate(${spin * 0.02}deg)`, offset: 0.82, easing: 'ease-in' },
          { transform: 'none' },
        ],
        { duration: 620, delay: 640 + (i / pile.length) * 560, fill: 'backwards' },
      )
    })
  }, [spots])

  useEffect(() => {
    if (!refusal?.refused) return
    const id = lastOf(refusal.refused)
    if (id) wiggle(elements.current.get(id))
  }, [refusal])

  // The book can point out a block: bring it to the top of the pile and make it hop.
  const answered = useRef(found)
  useEffect(() => {
    if (found === answered.current) return
    answered.current = found
    const id = found && lastOf(found.number)
    if (!id) return
    move(id, { layer: topLayer() })
    hop(elements.current.get(id))
  }, [found])

  const { numbered, guided } = rulesFor(flower)
  const turnable = pile.some(({ id, number }) => here.has(id) && canTurn(flower, number))
  const turned = useBuildStore((state) => state.turned)
  const hint = useBuildStore((state) => state.hint)
  const stuck = useStuck(
    useBuildStore((state) => state.placed.length),
    useBuildStore((state) => state.slips),
    { seconds: 75, inARow: 3 },
  )
  const askPip = () => {
    const { askPip: ask, tell, slips } = useBuildStore.getState()
    const spot = ask()
    if (!spot) return
    play('pip')
    tell(HINT_SAID[slips % HINT_SAID.length]!)
    useBookStore.getState().find(blockOf(flower, spot).number)
  }

  const shake = () => {
    play('shake')
    const shaken = scatter(lying(), size(), Math.random)
    // Blocks already built with keep their old places, in case undo brings them back.
    setSpots((current) => ({ ...current, ...shaken }))
  }

  /** The block under a point on screen: the topmost one that really has plastic there. */
  const blockAt = ({ x, y }: Point): Loose | undefined => {
    const box = mat.current!.getBoundingClientRect()
    const px = x - box.left - box.width / 2
    const py = y - box.top - box.height / 2
    const near = pile
      .filter(({ id }) => here.has(id) && spots[id])
      .sort((a, b) => spots[b.id]!.layer - spots[a.id]!.layer)
      .map((loose) => ({ loose, wide: sizes[loose.id]!, dx: px - spots[loose.id]!.x, dy: py - spots[loose.id]!.y }))
    return (
      near.find(
        ({ loose, wide, dx, dy }) =>
          (wide <= SMALL && Math.hypot(dx, dy) < NEARLY) ||
          (Math.max(Math.abs(dx), Math.abs(dy)) < wide / 2 && loosePhoto(loose).covers(dx / wide + 0.5, dy / wide + 0.5)),
      ) ?? near.filter(({ dx, dy }) => Math.hypot(dx, dy) < NEARLY).at(0)
    )?.loose
  }

  const takeHold = ({ id, number }: Loose) =>
    setOrder((current) => {
      const ids = [...current[number]!]
      const last = blocksLeft(flower, placed, number) - 1
      const i = ids.indexOf(id)
      ;[ids[i], ids[last]] = [ids[last]!, ids[i]!]
      return { ...current, [number]: ids }
    })

  const tap = (loose: Loose) => {
    const { pickUp, putDown } = useBuildStore.getState()
    const wasHeld = loose.id === heldId
    takeHold(loose)
    move(loose.id, { layer: topLayer() })
    if (wasHeld) putDown()
    else pickUp(loose.number)
  }

  const grip = useRef<Grip | null>(null)
  const pointOf = ({ pointerType, clientX: x, clientY: y }: PointerEvent): Point => ({
    x,
    y: pointerType === 'mouse' ? y : y - FINGER_LIFT,
  })

  const onPointerDown = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('.round-button')) return
    const at = { x: event.clientX, y: event.clientY }
    const loose = blockAt(at)
    if (!loose) {
      if (held !== null) useBuildStore.getState().putDown()
      return
    }
    const from = spots[loose.id]!
    const box = mat.current!.getBoundingClientRect()
    grip.current = {
      loose,
      start: at,
      from,
      offset: { x: from.x - (at.x - box.left - box.width / 2), y: from.y - (at.y - box.top - box.height / 2) },
      state: 'pressed',
    }
    mat.current!.setPointerCapture(event.pointerId)
  }

  const onPointerMove = (event: PointerEvent) => {
    const now = grip.current
    if (!now) return
    const { pickUp, movePointer, putDown } = useBuildStore.getState()
    const { id, number } = now.loose
    if (now.state === 'pressed') {
      if (Math.hypot(event.clientX - now.start.x, event.clientY - now.start.y) <= DRAG_START) return
      if (held !== null) putDown()
      now.state = 'pushing'
      takeHold(now.loose)
      move(id, { layer: topLayer() })
      setPushing(id)
      play('nudge')
    }
    const box = mat.current!.getBoundingClientRect()
    const outside = event.clientY < box.top
    if (outside && now.state === 'pushing') {
      now.state = 'out'
      setPushing(null)
      pickUp(number, pointOf(event))
    } else if (outside) {
      movePointer(pointOf(event))
    } else {
      if (now.state === 'out') {
        now.state = 'pushing'
        putDown()
        setPushing(id)
      }
      const at = { x: event.clientX - box.left - box.width / 2 + now.offset.x, y: event.clientY - box.top - box.height / 2 + now.offset.y }
      push(id, onMat(at, sizes[id]!, box))
    }
  }

  const onPointerUp = (event: PointerEvent) => {
    const now = grip.current
    grip.current = null
    setPushing(null)
    if (!now) return
    if (now.state === 'pressed') tap(now.loose)
    if (now.state !== 'out') return
    const { place, putDown } = useBuildStore.getState()
    const spot = aim.placeAt(pointOf(event))
    push(now.loose.id, { x: now.from.x, y: now.from.y })
    if (spot) place(spot, HOVER)
    else putDown()
  }

  const onPointerCancel = () => {
    const now = grip.current
    grip.current = null
    setPushing(null)
    if (now?.state === 'out') useBuildStore.getState().putDown()
  }

  const press = (loose: Loose) => {
    // Pointers are handled by the mat; this is the keyboard. See `useKeys` for the rest of it.
    const { trying, place } = useBuildStore.getState()
    if (loose.id === heldId && trying) place(trying, HOVER, true)
    else tap(loose)
  }
  const pressLatest = useRef(press)
  pressLatest.current = press
  const onPress = useCallback((loose: Loose) => pressLatest.current(loose), [])
  const register = useCallback((id: string, element: HTMLElement | null) => {
    if (element) elements.current.set(id, element)
    else elements.current.delete(id)
  }, [])

  return (
    <div
      className="mat"
      ref={mat}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      {pile.map(
        (loose) =>
          here.has(loose.id) &&
          spots[loose.id] && (
            <LooseBlock
              key={loose.id}
              loose={loose}
              spot={spots[loose.id]!}
              size={sizes[loose.id]!}
              numbered={numbered}
              state={pushing === loose.id ? 'pushing' : loose.id !== heldId ? 'lying' : inHand ? 'gone' : 'raised'}
              onPress={onPress}
              register={register}
            />
          ),
      )}
      <div className="mat-tools">
        {turnable && !guided && (
          <button
            type="button"
            className="round-button turn"
            aria-label="Turn long blocks"
            aria-pressed={turned}
            title="Turn long blocks (R)"
            // Answers to the press itself, so a second finger can turn a block while the first one drags it.
            onPointerDown={() => useBuildStore.getState().turn()}
          >
            <Icon name="turn" />
          </button>
        )}
        {here.size > 2 && (
          <button type="button" className="round-button" aria-label="Shake the pile" title="Shake the pile" onClick={shake}>
            <Icon name="shake" />
          </button>
        )}
      </div>
      {!guided && (
        <button type="button" className="round-button ask-pip" data-nudge={stuck && !hint} aria-label={`Ask ${personal.guide}. Costs a heart or part of one`} title={`Ask ${personal.guide}`} disabled={hint !== null} onClick={askPip}>
          <PipFace />
        </button>
      )}
      {pouring && (
        <div className="emptying" onAnimationEnd={(event) => event.target === event.currentTarget && setPouring(false)}>
          <BagArt number={bag.number} />
        </div>
      )}
    </div>
  )
}

interface LooseBlockProps {
  loose: Loose
  spot: Spot
  size: number
  /** `raised` is chosen with a tap; `gone` is out over the build. */
  state: 'lying' | 'pushing' | 'raised' | 'gone'
  numbered: boolean
  onPress: (loose: Loose) => void
  register: (id: string, element: HTMLElement | null) => void
}

const LooseBlock = memo(function LooseBlock({ loose, spot, size, state, numbered, onPress, register }: LooseBlockProps) {
  const { id, number, partType, color } = loose
  const picture = useCallback(
    (element: HTMLSpanElement | null) => element?.replaceChildren(loosePhoto(loose).canvas),
    [loose],
  )
  return (
    <button
      ref={(element) => register(id, element)}
      type="button"
      className="loose"
      data-state={state}
      aria-pressed={state === 'raised'}
      aria-label={`${partDefinition(partType).label}, ${color}`}
      style={{
        width: size,
        height: size,
        margin: -size / 2,
        translate: `${spot.x}px ${spot.y}px`,
        zIndex: state === 'lying' ? spot.layer : 100,
      }}
      onClick={() => onPress(loose)}
    >
      <span ref={picture} />
      {/* The number stays a surprise until the block is picked up. */}
      {numbered && (state === 'raised' || state === 'pushing') && <b className="tag">{number}</b>}
    </button>
  )
})

function wiggle(element?: HTMLElement) {
  if (reducedMotion.matches) return
  element?.animate(
    { transform: ['none', 'translateX(-7px)', 'translateX(6px)', 'translateX(-4px)', 'translateX(2px)', 'none'] },
    { duration: 380, delay: 120, easing: 'ease-out' },
  )
}

function hop(element?: HTMLElement) {
  const transform = reducedMotion.matches ? ['none', 'none'] : ['none', 'translateY(-16px) scale(1.12)', 'none', 'translateY(-8px)', 'none']
  element?.animate({ transform }, { duration: 760, easing: 'ease-in-out', delay: 180 })
}
