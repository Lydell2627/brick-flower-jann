import { useMemo } from 'react'
import { isGuide, partInStory } from '../models'
import { isBlock, stepBlocks } from '../models/partsList'
import { piecesLeft } from '../models/progress'
import { partDefinition } from '../parts/catalog'
import { blockPhoto, realPhoto, stepPhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useBuildStore, useFlower, useStep } from '../state/buildStore'
import { useGardenStore } from '../state/gardenStore'
import { useViewStore } from '../state/viewStore'
import { buildTask, chapterOf } from '../story/chapters'
import { personal } from '../story/personal'
import { heartsFor, rulesFor } from '../story/rules'
import { Company } from './Company'
import { Icon } from './Icon'
import { Hearts } from './Hearts'
import { Menu } from './Menu'
import { useInset } from './useInset'

export function Header() {
  const element = useInset<HTMLElement>('top')
  const flower = useFlower()
  const ids = useBuildStore((state) => state.placed)
  const placed = ids.length
  const canUndo = useBuildStore((state) => state.placed.length > 0 || state.cleared !== null)
  const { undo, startOver } = useBuildStore.getState()
  const slips = useBuildStore((state) => state.slips)
  const { resetView } = useViewStore.getState()
  const total = flower.pieces.length

  return (
    <header className="header" ref={element}>
      <div className="header-row">
        <button
          type="button"
          className="round-button"
          aria-label="Back to the garden"
          title="Back to the garden"
          onClick={() => useGardenStore.getState().visit()}
        >
          <Icon name="garden" />
        </button>
        <h1>
          <small>{chapterOf(buildTask(flower.id)) === 0 ? 'A paper bag' : `Chapter ${chapterOf(buildTask(flower.id))}`}</small>
          {isGuide(flower.id) ? personal.guide : flower.name}
        </h1>
        <button type="button" className="round-button" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}>
          <Icon name="undo" />
        </button>
        <Menu>
          {(close) => (
            <>
              <button
                type="button"
                onClick={() => {
                  resetView()
                  close()
                }}
              >
                <Icon name="view" />
                Straighten the view
              </button>
              <button
                type="button"
                disabled={placed === 0}
                onClick={() => {
                  startOver()
                  close()
                }}
              >
                <Icon name="clear" />
                Take it apart
              </button>
              <hr />
            </>
          )}
        </Menu>
      </div>
      <div className="progress">
        <div
          className="bag-bars"
          role="progressbar"
          aria-label="Blocks placed"
          aria-valuenow={placed}
          aria-valuemin={0}
          aria-valuemax={total}
        >
          {flower.bags.map((bag) => {
            const size = piecesLeft(flower, [], bag).length
            const used = size - piecesLeft(flower, ids, bag).length
            return (
              <span key={bag.number} style={{ flexGrow: size }}>
                <i style={{ width: `${(used / size) * 100}%` }} />
              </span>
            )
          })}
        </div>
        <span>
          {placed} of {total}
        </span>
        {!rulesFor(flower).guided && <Hearts won={heartsFor(slips, total)} />}
      </div>
      <StepCard />
      <Company with={`build:${partInStory(flower.id)}`} />
    </header>
  )
}

/** The current page in brief, for screens too narrow to keep the book open. */
function StepCard() {
  const flower = useFlower()
  const step = useStep()
  const placed = useBuildStore((state) => state.placed)
  const openBook = useBookStore((state) => state.openBook)
  const { loose, numbered, twist } = rulesFor(flower)
  const finished = step === flower.steps.length
  const picture = useMemo(
    () => (finished ? '' : loose ? realPhoto(flower, step) : stepPhoto(flower, step, { plain: !numbered }).src),
    [flower, step, finished, loose, numbered],
  )
  if (finished) return null
  return (
    <button type="button" className="step-card" onClick={openBook}>
      <span className="step-number">{step + 1}</span>
      <span className="step-card-blocks">
        {stepBlocks(flower, step).map((block) => {
          const left = piecesLeft(flower, placed, { first: step, last: step }).filter((piece) => isBlock(piece, block))
          return (
            <span key={block.number} className="step-card-block" data-done={left.length === 0}>
              <img src={blockPhoto(block)} alt={partDefinition(block.partType).label} />
              {numbered && <b className="tag">{block.number}</b>}
              <span>{left.length === 0 ? <Icon name="check" /> : `${left.length}×`}</span>
            </span>
          )
        })}
      </span>
      {/* What it should look like, without having to open the book for every block. */}
      <span className="step-card-page" data-twist={twist}>
        <img src={picture} alt="" />
        <Icon name="book" />
      </span>
    </button>
  )
}
