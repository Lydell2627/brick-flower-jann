import { useEffect, useMemo, type CSSProperties } from 'react'
import { bagBlocks, isBlock, stepBlocks, type Block } from '../models/partsList'
import { blocksLeft, piecesLeft } from '../models/progress'
import { partDefinition } from '../parts/catalog'
import { blockPhoto, stepPhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useBag, useBuildStore, useFlower, useStep } from '../state/buildStore'
import { BagArt } from './BagArt'
import { Icon } from './Icon'
import { useInset } from './useInset'

const LIST_PAGE = -1

export function Book() {
  const element = useInset<HTMLElement>('left')
  const flower = useFlower()
  const lastPage = flower.steps.length
  const step = useStep()
  const { page: chosen, open, turnTo, closeBook } = useBookStore()
  const page = chosen ?? step

  // Finishing a step turns the page, wherever the reader had wandered off to.
  useEffect(() => turnTo(null), [step, turnTo])
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => event.key === 'Escape' && closeBook()
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open, closeBook])

  return (
    <section className="book" data-open={open} ref={element} aria-label="Building book">
      <button type="button" className="round-button book-close" aria-label="Close book" onClick={closeBook}>
        <Icon name="close" />
      </button>
      <div className="page" key={page}>
        {page === LIST_PAGE ? <ListPage /> : page === lastPage ? <LastPage /> : <StepPage step={page} />}
      </div>
      <nav className="book-nav">
        <button
          type="button"
          className="round-button"
          aria-label="Previous page"
          disabled={page === LIST_PAGE}
          onClick={() => turnTo(page - 1)}
        >
          <Icon name="back" />
        </button>
        <div className="book-place">
          {page === step ? (
            <span>{page === lastPage ? 'The end' : `Step ${page + 1} of ${lastPage}`}</span>
          ) : (
            <button type="button" className="text-button" onClick={() => turnTo(null)}>
              {step === lastPage ? 'Go to the end' : `Go to step ${step + 1}`}
            </button>
          )}
          <input
            type="range"
            aria-label="Page"
            min={LIST_PAGE}
            max={lastPage}
            value={page}
            style={{ '--read': `${((page - LIST_PAGE) / (lastPage - LIST_PAGE)) * 100}%` } as CSSProperties}
            onChange={(event) => turnTo(event.currentTarget.valueAsNumber)}
          />
        </div>
        <button
          type="button"
          className="round-button"
          aria-label="Next page"
          disabled={page === lastPage}
          onClick={() => turnTo(page + 1)}
        >
          <Icon name="forward" />
        </button>
      </nav>
    </section>
  )
}

function StepPage({ step }: { step: number }) {
  const flower = useFlower()
  const placed = useBuildStore((state) => state.placed)
  const left = piecesLeft(flower, placed, { first: step, last: step })
  const bag = flower.bags.find(({ first, last }) => step >= first && step <= last)!
  const photo = useMemo(() => stepPhoto(flower, step), [flower, step])
  return (
    <>
      <div className="page-top">
        <BlockList
          blocks={stepBlocks(flower, step)}
          isDone={(block) => !left.some((piece) => isBlock(piece, block))}
        />
        <span className="page-bag" title={`From bag ${bag.number}, ${bag.name}`}>
          <BagArt number={bag.number} />
          <span className="hidden">From bag {bag.number}</span>
        </span>
      </div>
      <div className="page-title">
        <span className="step-number">{step + 1}</span>
        <h2>{flower.steps[step]}</h2>
      </div>
      <div className="step-photo">
        <img src={photo.src} data-cropped={photo.cropped} alt={`The build after step ${step + 1}`} />
        {photo.tags.map((tag) => (
          <b key={tag.id} className="tag" style={{ left: `${tag.left}%`, top: `${tag.top}%` }}>
            {tag.number}
          </b>
        ))}
      </div>
    </>
  )
}

function ListPage() {
  const flower = useFlower()
  return (
    <>
      <div className="page-title">
        <h2>What’s in the bags</h2>
      </div>
      {flower.bags.map((bag) => (
        <section key={bag.number} className="bag-list">
          <h3>
            <BagArt number={bag.number} />
            {bag.name}
          </h3>
          <BlockList blocks={bagBlocks(flower, bag)} named />
        </section>
      ))}
    </>
  )
}

function LastPage() {
  const flower = useFlower()
  const photo = useMemo(() => stepPhoto(flower, flower.steps.length), [flower])
  return (
    <>
      <div className="page-title">
        <h2>{flower.name}, all built</h2>
      </div>
      <div className="step-photo">
        <img src={photo.src} alt="The finished build" />
      </div>
    </>
  )
}

interface BlockListProps {
  blocks: readonly Block[]
  named?: boolean
  /** Ticks off blocks that are already on the build. */
  isDone?: (block: Block) => boolean
}

function BlockList({ blocks, named = false, isDone }: BlockListProps) {
  const flower = useFlower()
  const { bag, open } = useBag()
  const point = ({ number }: Block) => {
    const { placed, tell } = useBuildStore.getState()
    useBookStore.getState().find(number)
    if (!bag) return
    if (open && blocksLeft(flower, placed, number) > 0) return
    const next = flower.bags.find((other) =>
      other.number >= bag.number && bagBlocks(flower, other).some((block) => block.number === number),
    )
    tell(
      !next || (open && next === bag)
        ? 'Those are all on the build already'
        : next === bag
          ? `Open bag ${bag.number} first`
          : `That one is in bag ${next.number}`,
    )
  }
  return (
    <ul className="block-list" data-named={named}>
      {blocks.map((block) => (
        <li key={block.number}>
          <button
            type="button"
            data-done={isDone?.(block)}
            onClick={() => point(block)}
            aria-label={`Find block ${block.number} in the pile, ${partDefinition(block.partType).label}, ${block.count} needed`}
          >
            <img src={blockPhoto(block)} alt="" />
            <b className="tag">{block.number}</b>
            <span className="block-count">{isDone?.(block) ? <Icon name="check" /> : `${block.count}×`}</span>
            {named && <span className="block-name">{partDefinition(block.partType).label}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
