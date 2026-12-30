import { stepBlocks } from '../models/partsList'
import { blockPhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useBuildStore, useFlower, useStep } from '../state/buildStore'
import { useViewStore } from '../state/viewStore'
import { Icon } from './Icon'
import { SoundButton } from './SoundButton'
import { useInset } from './useInset'

export function Header() {
  const element = useInset<HTMLElement>('top')
  const flower = useFlower()
  const placed = useBuildStore((state) => state.placed.length)
  const canUndo = useBuildStore((state) => state.placed.length > 0 || state.cleared !== null)
  const { undo, startOver } = useBuildStore.getState()
  const { resetView, showScreen } = useViewStore.getState()
  const total = flower.pieces.length

  return (
    <header className="header" ref={element}>
      <div className="header-row">
        <button
          type="button"
          className="round-button"
          aria-label="All levels"
          title="All levels"
          onClick={() => showScreen('levels')}
        >
          <Icon name="levels" />
        </button>
        <h1>
          <small>Level {flower.level}</small>
          {flower.name}
        </h1>
        <button type="button" className="round-button" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}>
          <Icon name="undo" />
        </button>
        <button
          type="button"
          className="round-button"
          aria-label="Start over"
          title="Start over"
          disabled={placed === 0}
          onClick={startOver}
        >
          <Icon name="clear" />
        </button>
        <button type="button" className="round-button" aria-label="Reset view" title="Reset view" onClick={resetView}>
          <Icon name="view" />
        </button>
        <SoundButton />
      </div>
      <div className="progress">
        <progress value={placed} max={total} aria-label="Blocks placed" />
        <span>
          {placed} of {total}
        </span>
      </div>
      <StepCard />
    </header>
  )
}

/** The current page in brief, for screens too narrow to keep the book open. */
function StepCard() {
  const flower = useFlower()
  const step = useStep()
  const openBook = useBookStore((state) => state.openBook)
  if (step === flower.steps.length) return null
  return (
    <button type="button" className="step-card" onClick={openBook}>
      <span className="step-number">{step + 1}</span>
      <span className="step-card-blocks">
        {stepBlocks(flower, step).map((block) => (
          <span key={block.number} className="step-card-block">
            <img src={blockPhoto(block)} alt={`Block ${block.number}`} />
            <b className="tag">{block.number}</b>
            <span>{block.count}×</span>
          </span>
        ))}
      </span>
      <span className="step-card-open">
        <Icon name="book" />
        Book
      </span>
    </button>
  )
}
