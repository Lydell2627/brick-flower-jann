import { useEffect, useMemo } from 'react'
import { blocksOf, stepBlocks, type Block } from '../models/partsList'
import { partDefinition } from '../parts/catalog'
import { blockPhoto, stepPhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useFlower, useStep } from '../state/buildStore'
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
        {page === step ? (
          <span>{page === lastPage ? 'The end' : `Step ${page + 1} of ${lastPage}`}</span>
        ) : (
          <button type="button" className="text-button" onClick={() => turnTo(null)}>
            {step === lastPage ? 'Go to the end' : `Go to step ${step + 1}`}
          </button>
        )}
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
  const photo = useMemo(() => stepPhoto(flower, step), [flower, step])
  return (
    <>
      <div className="page-title">
        <span className="step-number">{step + 1}</span>
        <h2>{flower.steps[step]}</h2>
      </div>
      <BlockList blocks={stepBlocks(flower, step)} />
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
        <h2>All blocks</h2>
      </div>
      <BlockList blocks={blocksOf(flower)} named />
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

function BlockList({ blocks, named = false }: { blocks: readonly Block[]; named?: boolean }) {
  const find = useBookStore((state) => state.find)
  return (
    <ul className="block-list" data-named={named}>
      {blocks.map((block) => (
        <li key={block.number}>
          <button
            type="button"
            onClick={() => find(block.number)}
            aria-label={`Find block ${block.number} in the tray, ${partDefinition(block.partType).label}, ${block.count} needed`}
          >
            <img src={blockPhoto(block)} alt="" />
            <b className="tag">{block.number}</b>
            <span className="block-count">{block.count}×</span>
            {named && <span className="block-name">{partDefinition(block.partType).label}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}
