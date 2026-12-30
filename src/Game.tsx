import { lazy, Suspense, useMemo, useRef, type MouseEvent, type PointerEvent } from 'react'
import { modelBounds, reachOf, stepBounds } from './models/bounds'
import { reducedMotion } from './motion'
import { aim } from './scene/aim'
import { BuiltPieces } from './scene/BuiltPieces'
import { Confetti } from './scene/Confetti'
import { frameBounds } from './scene/framing'
import { HeldBlock, HOVER } from './scene/HeldBlock'
import { Stage } from './scene/Stage'
import { PictureTaker } from './scene/picture'
import { useBuildStore, useFlower, useStep, type Point } from './state/buildStore'
import { useViewStore } from './state/viewStore'
import { Book } from './ui/Book'
import { Header } from './ui/Header'
import { Levels } from './ui/Levels'
import { Notice } from './ui/Notice'
import { Tray } from './ui/Tray'

/** Loaded when first visited: it is a world of its own. */
const Garden = lazy(() => import('./garden/Garden'))

/** How far a finger or mouse may wander and still count as a tap. */
const TAP_SLOP = 8
/** How far out a tapped block starts its drop. */
const DROP_FROM = 3

export default function Game() {
  const flower = useFlower()
  const step = useStep()
  const screen = useViewStore((state) => state.screen)
  const leaving = useViewStore((state) => state.leaving)
  const celebrating = useBuildStore((state) => state.celebration > 0)
  const spin = celebrating && screen === 'build' && !reducedMotion.matches
  const whole = useMemo(() => frameBounds(modelBounds(flower), reachOf(flower)), [flower])
  const framing = useMemo(
    () => (step < flower.steps.length ? frameBounds(stepBounds(flower, step), reachOf(flower, step), 52) : whole),
    [flower, step, whole],
  )

  const pressed = useRef<Point>({ x: 0, y: 0 })
  const press = ({ clientX: x, clientY: y }: PointerEvent) => {
    pressed.current = { x, y }
  }
  // A mouse carries a clicked block along with it; a finger has nothing to follow between taps.
  const carry = ({ pointerType, clientX: x, clientY: y }: PointerEvent) => {
    if (pointerType === 'mouse') useBuildStore.getState().movePointer({ x, y })
  }
  const tap = ({ clientX: x, clientY: y }: MouseEvent) => {
    const { held, pointer, place } = useBuildStore.getState()
    if (held === null || Math.hypot(x - pressed.current.x, y - pressed.current.y) > TAP_SLOP) return
    const spot = aim.spotAt({ x, y })
    if (spot) place(spot.id, pointer ? HOVER : DROP_FROM, true)
  }

  return (
    <>
      <Stage
        away={leaving}
        idle={screen === 'garden'}
        subject={flower.id}
        framing={framing}
        limits={whole}
        spin={spin}
        onPointerDown={press}
        onPointerMove={carry}
        onClick={tap}
      >
        <BuiltPieces />
        <HeldBlock />
        <Confetti />
        <PictureTaker />
      </Stage>
      {/* Hidden rather than removed, so the build is ready the moment a level opens. */}
      <div key={flower.id} inert={screen !== 'build'}>
        <Book />
        <Header />
        <Notice />
        <Tray />
      </div>
      {screen === 'levels' && <Levels />}
      {screen === 'garden' && (
        <Suspense fallback={<div className="garden" />}>
          <Garden />
        </Suspense>
      )}
    </>
  )
}
