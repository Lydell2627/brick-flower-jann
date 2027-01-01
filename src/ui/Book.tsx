import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { play } from '../audio/sounds'
import { bagBlocks, isBlock, stepBlocks, type Block } from '../models/partsList'
import { blocksLeft, piecesLeft } from '../models/progress'
import type { Bag } from '../models/types'
import { partDefinition } from '../parts/catalog'
import { blockPhoto, realPhoto, stepPhoto } from '../scene/photos'
import { useBookStore } from '../state/bookStore'
import { useBag, useBuildStore, useFlower, useStep } from '../state/buildStore'
import { SHORT_NOTES, TWIST_NOTES } from '../story/chapters'
import type { Twist } from '../story/types'
import { rulesFor } from '../story/rules'
import { BagArt } from './BagArt'
import { Icon } from './Icon'
import { useInset } from './useInset'

const LIST_PAGE = -1

/** The gardener's journal, open at the page being built. Some pages have had a hard life. */
export function Book() {
  const element = useInset<HTMLElement>('left')
  const flower = useFlower()
  const { loose, twist } = rulesFor(flower)
  const step = useStep()
  const finished = step === flower.steps.length
  const lastPage = flower.steps.length
  const current = finished ? lastPage : step
  const firstPage = loose ? 0 : LIST_PAGE
  const { page: chosen, open, turnTo, closeBook } = useBookStore()
  const page = chosen ?? current
  const turn = (to: number | null) => {
    play('page')
    turnTo(to)
  }

  // Finishing a step turns the page, wherever the reader had wandered off to.
  useEffect(() => turnTo(null), [current, turnTo])
  useEffect(() => {
    if (!open) return
    const close = (event: KeyboardEvent) => event.key === 'Escape' && closeBook()
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open, closeBook])

  const name = loose ? 'Photograph' : 'Step'
  return (
    <section className="book" data-open={open} data-twist={twist} ref={element} aria-label="Building book">
      <button type="button" className="round-button book-close" aria-label="Close book" onClick={closeBook}>
        <Icon name="close" />
      </button>
      <div className="page" key={page}>
        {page === LIST_PAGE ? (
          <ListPage />
        ) : page === lastPage ? (
          <LastPage finished={finished} />
        ) : loose ? (
          <PhotographPage step={page} />
        ) : (
          <StepPage step={page} />
        )}
      </div>
      <nav className="book-nav">
        <button
          type="button"
          className="round-button"
          aria-label="Previous page"
          disabled={page === firstPage}
          onClick={() => turn(page - 1)}
        >
          <Icon name="back" />
        </button>
        <div className="book-place">
          {page === current ? (
            <span>{page === lastPage ? 'The end' : `${name} ${page + 1} of ${lastPage}`}</span>
          ) : (
            <button type="button" className="text-button" onClick={() => turn(null)}>
              {finished ? 'Go to the end' : `Go to ${name.toLowerCase()} ${current + 1}`}
            </button>
          )}
          <input
            type="range"
            aria-label="Page"
            min={firstPage}
            max={lastPage}
            value={page}
            style={{ '--read': `${((page - firstPage) / (lastPage - firstPage)) * 100}%` } as CSSProperties}
            onChange={(event) => turnTo(event.currentTarget.valueAsNumber)}
          />
        </div>
        <button
          type="button"
          className="round-button"
          aria-label="Next page"
          disabled={page === lastPage}
          onClick={() => turn(page + 1)}
        >
          <Icon name="forward" />
        </button>
      </nav>
    </section>
  )
}

const bagOf = (bags: readonly Bag[], step: number) => bags.find(({ first, last }) => step >= first && step <= last)!

/** What happened to the pages of this book: the whole story on the first, a word on the others. */
function PageNote({ twist, first }: { twist: Twist; first: boolean }) {
  const note = (first ? TWIST_NOTES : SHORT_NOTES)[twist]
  return note ? <p className="handwritten page-note">{note}</p> : null
}

/** Turns a picture round to show the back of it. */
function BackButton({ back, onClick }: { back: boolean; onClick: () => void }) {
  return (
    <button type="button" className="button other-side" aria-pressed={back} onClick={onClick}>
      <Icon name="turn" />
      {back ? 'From the front' : 'From behind'}
    </button>
  )
}

function StepPage({ step }: { step: number }) {
  const flower = useFlower()
  const { twist, numbered } = rulesFor(flower)
  const placed = useBuildStore((state) => state.placed)
  const left = piecesLeft(flower, placed, { first: step, last: step })
  const bag = bagOf(flower.bags, step)
  const [back, setBack] = useState(false)
  const [inMirror, holdMirror] = useMirror(twist === 'mirrored')
  const photo = useMemo(() => stepPhoto(flower, step, { back, plain: !numbered }), [flower, step, back, numbered])
  return (
    <>
      <div className="page-top">
        <BlockList
          blocks={stepBlocks(flower, step)}
          numbered={numbered}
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
      <PageNote twist={twist} first={step === 0} />
      <div className="page-picture">
        <Ink vanishing={twist === 'glimpse'}>
          <div className="step-photo">
            <img
              src={photo.src}
              data-cropped={photo.cropped}
              data-mirrored={twist === 'mirrored' && !inMirror}
              alt={`The build after step ${step + 1}`}
            />
            {numbered &&
              photo.tags.map((tag) => (
                <b key={tag.id} className="tag" style={{ left: `${tag.left}%`, top: `${tag.top}%` }}>
                  {tag.number}
                </b>
              ))}
          </div>
        </Ink>
      </div>
      <div className="page-buttons">
        {twist === 'mirrored' && (
          <button type="button" className="button other-side" aria-pressed={inMirror} onClick={holdMirror}>
            <Icon name="mirror" />
            {inMirror ? 'The right way round' : 'Hold up a mirror'}
          </button>
        )}
        <BackButton back={back} onClick={() => setBack(!back)} />
      </div>
    </>
  )
}

/** Seconds a mirror can be held still. */
const STEADY = 12

/** Shows a page that printed itself backwards the right way round, for a while. */
function useMirror(useful: boolean): [boolean, () => void] {
  const [until, setUntil] = useState(0)
  useEffect(() => {
    if (!until) return
    const timer = setTimeout(() => setUntil(0), STEADY * 1000)
    return () => clearTimeout(timer)
  }, [until])
  return [useful && until > 0, () => setUntil(until ? 0 : Date.now())]
}

/** Seconds that vanishing ink stays readable. */
const READABLE = 14

/** Shows a drawing for as long as its ink lasts. */
function Ink({ vanishing, children }: { vanishing: boolean; children: React.ReactNode }) {
  const [look, setLook] = useState(0)
  const [faded, setFaded] = useState(false)
  const open = useBookStore((state) => state.open)
  useEffect(() => {
    if (!vanishing) return
    setFaded(false)
    const timer = setTimeout(() => setFaded(true), READABLE * 1000)
    return () => clearTimeout(timer)
  }, [vanishing, look, open])
  if (!vanishing) return children
  return (
    <div className="ink" data-faded={faded}>
      <div className="ink-drawing" key={`${look} ${open}`} style={{ animationDuration: `${READABLE}s` }}>
        {children}
      </div>
      {faded && (
        <button type="button" className="button" onClick={() => setLook(look + 1)}>
          Breathe on the page
        </button>
      )}
    </div>
  )
}

function PhotographPage({ step }: { step: number }) {
  const flower = useFlower()
  const bag = bagOf(flower.bags, step)
  const placed = useBuildStore((state) => state.placed)
  const left = piecesLeft(flower, placed, { first: step, last: step })
  const [back, setBack] = useState(false)
  const src = useMemo(() => realPhoto(flower, step, back), [flower, step, back])
  return (
    <>
      <div className="page-top">
        <BlockList blocks={stepBlocks(flower, step)} numbered={false} isDone={(block) => !left.some((piece) => isBlock(piece, block))} />
        <span className="page-bag" title={`From bag ${bag.number}, ${bag.name}`}>
          <BagArt number={bag.number} />
          <span className="hidden">From bag {bag.number}</span>
        </span>
      </div>
      <PageNote twist="photograph" first={step === 0} />
      <div className="page-picture">
        <figure className="snapshot">
          <img src={src} alt={`${flower.name} after ${flower.steps[step]}, from ${back ? 'behind' : 'the front'}`} />
          <figcaption className="handwritten">{back ? 'the same, from behind' : flower.steps[step]}</figcaption>
        </figure>
      </div>
      <div className="page-buttons">
        <BackButton back={back} onClick={() => setBack(!back)} />
      </div>
    </>
  )
}

function ListPage() {
  const flower = useFlower()
  const { numbered } = rulesFor(flower)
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
          <BlockList blocks={bagBlocks(flower, bag)} numbered={numbered} named />
        </section>
      ))}
    </>
  )
}

function LastPage({ finished }: { finished: boolean }) {
  const flower = useFlower()
  const { twist } = rulesFor(flower)
  // Pages that hide something should not give it away at the end of the book.
  const hidden = !finished && twist !== 'guided' && twist !== 'clear'
  const photo = useMemo(() => (hidden ? null : stepPhoto(flower, flower.steps.length)), [flower, hidden])
  return (
    <>
      <div className="page-title">
        <h2>{finished ? `${flower.name}, all built` : 'The end'}</h2>
      </div>
      {photo ? (
        <div className="step-photo">
          <img src={photo.src} alt="The finished build" />
        </div>
      ) : (
        <p className="handwritten page-note">Skipping to the end? I left it blank. I know you.</p>
      )}
    </>
  )
}

interface BlockListProps {
  blocks: readonly Block[]
  numbered: boolean
  named?: boolean
  /** Ticks off blocks that are already on the build. */
  isDone?: (block: Block) => boolean
}

function BlockList({ blocks, numbered, named = false, isDone }: BlockListProps) {
  const flower = useFlower()
  const { bag, open } = useBag()
  const point = ({ number }: Block) => {
    const { placed, tell } = useBuildStore.getState()
    useBookStore.getState().find(number)
    if (!bag) return
    if (open && blocksLeft(flower, placed, number) > 0) return
    const next = flower.bags.find(
      (other) => other.number >= bag.number && bagBlocks(flower, other).some((block) => block.number === number),
    )
    tell(
      !next || (open && next === bag)
        ? 'Those are all on already'
        : next === bag
          ? `Open bag ${bag.number} first`
          : `That one is in bag ${next.number}`,
    )
  }
  return (
    <ul className="block-list" data-named={named}>
      {blocks.map((block) => {
        const label = partDefinition(block.partType).label
        return (
          <li key={block.number}>
            <button
              type="button"
              data-done={isDone?.(block)}
              onClick={() => point(block)}
              aria-label={numbered ? `Find block ${block.number} in the pile, ${label}, ${block.count} needed` : `Find ${label} in the pile`}
            >
              <img src={blockPhoto(block)} alt="" />
              {numbered && <b className="tag">{block.number}</b>}
              <span className="block-count">{isDone?.(block) ? <Icon name="check" /> : `${block.count}×`}</span>
              {named && <span className="block-name">{label}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
