import bee from './guides/bee'
import bunny from './guides/bunny'
import butterfly from './guides/butterfly'
import kitten from './guides/kitten'
import panda from './guides/panda'
import redPanda from './guides/redPanda'
import type { FlowerModel } from './types'

/** Every file in these folders is picked up automatically. The story decides when each is built. */
const flowers = import.meta.glob<FlowerModel>('./flowers/*.ts', { eager: true, import: 'default' })
const things = import.meta.glob<FlowerModel>('./things/*.ts', { eager: true, import: 'default' })

/** Nearest the garden gate first. */
export const FLOWERS: readonly FlowerModel[] = Object.values(flowers).sort((a, b) => a.bed! - b.bed!)
export const THINGS: readonly FlowerModel[] = Object.values(things)
/** Everything that ends up standing in the garden. */
export const MODELS: readonly FlowerModel[] = [...FLOWERS, ...THINGS]

/** Whoever might turn out to be in the paper bag, in the order they are offered. Only one of them ever is. */
export const GUIDES: readonly FlowerModel[] = [panda, butterfly, redPanda, bunny, kitten, bee]
/** Who it is until somebody chooses. */
export const FIRST_GUIDE = bee

export const EVERYTHING: readonly FlowerModel[] = [...MODELS, ...GUIDES]

export const modelOf = (id: string | null | undefined) => EVERYTHING.find((model) => model.id === id)

/** What the story calls the guide, whichever one was chosen. */
export const GUIDE = 'pip'
export const isGuide = (id: string) => GUIDES.some((guide) => guide.id === id)
/** The name the story knows a build by. */
export const partInStory = (id: string) => (isGuide(id) ? GUIDE : id)
