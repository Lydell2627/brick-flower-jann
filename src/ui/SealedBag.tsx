import { useEffect, useState } from 'react'
import { pileOf } from '../models/pile'
import type { Bag } from '../models/types'
import { bagPhoto, loosePhoto } from '../scene/photos'
import { useFlower } from '../state/buildStore'
import { BagArt } from './BagArt'
import { inTurn } from './inTurn'

/** How many of the bags still to come show behind the next one. */
const PEEKING = 2

/** The next bag, waiting to be torn open. */
export function SealedBag({ bag, onOpen }: { bag: Bag; onOpen: () => void }) {
  const flower = useFlower()
  const [makes, setMakes] = useState<string>()
  const pile = pileOf(flower, bag)

  // Take the pictures while the bag is still shut, so it pours without a stutter.
  useEffect(() => {
    const jobs = [
      inTurn(() => setMakes(bagPhoto(flower, bag))),
      ...pile.map((loose) => inTurn(() => void loosePhoto(loose))),
    ]
    return () => jobs.forEach((callOff) => callOff())
  }, [flower, bag, pile])

  const later = flower.bags.slice(bag.number, bag.number + PEEKING)
  return (
    <button type="button" className="sealed" onClick={onOpen}>
      <span className="bag-stack">
        {later.toReversed().map((other) => (
          <BagArt key={other.number} number={other.number} />
        ))}
        <BagArt number={bag.number} />
      </span>
      <span className="sealed-about">
        <span className="quiet">
          Bag {bag.number} of {flower.bags.length}
        </span>
        <strong>{bag.name}</strong>
        <span className="quiet">{pile.length} blocks</span>
        <span className="button primary">Tear open</span>
      </span>
      <span className="sealed-makes">{makes && <img src={makes} alt="" />}</span>
    </button>
  )
}
