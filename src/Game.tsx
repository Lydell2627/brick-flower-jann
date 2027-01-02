import { lazy, Suspense, useEffect, useMemo, useRef, type MouseEvent, type PointerEvent } from 'react'
import { startMusic } from './audio/music'
import { modelBounds, reachOf, stepBounds } from './models/bounds'
import { reducedMotion } from './motion'
import { aim } from './scene/aim'
import { BuiltPieces } from './scene/BuiltPieces'
import { Confetti } from './scene/Confetti'
import { frameBounds } from './scene/framing'
import { HeldBlock, HOVER } from './scene/HeldBlock'
import { Snap } from './scene/Snap'
import { Stage } from './scene/Stage'
import { PictureTaker } from './scene/picture'
import { useBuildStore, useFlower, useStep, type Point } from './state/buildStore'
import { useGardenStore } from './state/gardenStore'
import { keepForOffline } from './state/offline'
import { startSync } from './state/sync'
import { useViewStore } from './state/viewStore'
import { rulesFor } from './story/rules'
import { Book } from './ui/Book'
import { Header } from './ui/Header'
import { Journal } from './ui/Journal'
import { noPageZoom } from './ui/noPageZoom'
import { Notice } from './ui/Notice'
import { PuzzleScreen } from './ui/puzzles/PuzzleScreen'
import { PipFace } from './ui/PipFace'
import { Tray } from './ui/Tray'

/** Loaded when first visited: it is a world of its own. */
const Garden = lazy(() => import('./garden/Garden'))

/** How far a finger or mouse may wander and still count as a tap. */
const TAP_SLOP = 8
/** How far out a tapped block starts its drop. */
const DROP_FROM = 3

export default function Game() {
  useEffect(startSync, [])
  useEffect(noPageZoom, [])
  useEffect(startMusic, [])
  useEffect(keepForOffline, [])
  const flower = useFlower()
  const step = useStep()
  const screen = useViewStore((state) => state.screen)
  const leaving = useViewStore((state) => state.leaving)
  const visits = useGardenStore((state) => state.visits)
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
    const { held, pointer, trying, place, tryAt } = useBuildStore.getState()
    if (held === null || Math.hypot(x - pressed.current.x, y - pressed.current.y) > TAP_SLOP) return
    const spot = aim.placeAt({ x, y })
    if (!spot) return tryAt(null)
    // A mouse shows the place before the click. A finger can't, so it taps once to see and again to be sure.
    const sure = pointer !== null || rulesFor(flower).guided || trying?.piece.id === spot.piece.id
    if (sure) place(spot, pointer ? HOVER : trying ? HOVER : DROP_FROM, true)
    else tryAt(spot)
  }

  return (
    <>
      {/* A table of its own for every level. Kept between them, a phone had two 3D scenes to
          carry at once, and could be left looking at a picture of the last one. */}
      {screen === 'build' && (
        <Stage
          key={`table ${flower.id}`}
          away={leaving}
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
          <Snap />
          <Confetti />
          <PictureTaker />
        </Stage>
      )}
      {/* Hidden rather than removed, so the build is ready the moment a level opens. */}
      <div key={flower.id} inert={screen !== 'build'}>
        <Book />
        <Header />
        <Notice />
        <Tray />
        {screen === 'build' && (
          <div className="turn-upright">
            <PipFace />
            <p className="handwritten">We need a taller table for this. Could you turn your phone upright?</p>
          </div>
        )}
      </div>
      {screen === 'journal' && <Journal />}
      <PuzzleScreen />
      {screen === 'garden' && (
        <Suspense fallback={<div className="garden" />}>
          <Garden key={visits} />
        </Suspense>
      )}
    </>
  )
}
