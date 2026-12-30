import type { FlowerModel } from './types'

/** Every file in these folders is picked up automatically. The story decides when each is built. */
const flowers = import.meta.glob<FlowerModel>('./flowers/*.ts', { eager: true, import: 'default' })
const things = import.meta.glob<FlowerModel>('./things/*.ts', { eager: true, import: 'default' })

/** Nearest the garden gate first. */
export const FLOWERS: readonly FlowerModel[] = Object.values(flowers).sort((a, b) => a.bed! - b.bed!)
export const THINGS: readonly FlowerModel[] = Object.values(things)
export const MODELS: readonly FlowerModel[] = [...FLOWERS, ...THINGS]

export const modelOf = (id: string | null | undefined) => MODELS.find((model) => model.id === id)
