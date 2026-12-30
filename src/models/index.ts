import type { FlowerModel } from './types'

/** Every file in `flowers/` is picked up automatically: add a file, get a level. */
const files = import.meta.glob<FlowerModel>('./flowers/*.ts', { eager: true, import: 'default' })

export const FLOWERS: readonly FlowerModel[] = Object.values(files).sort(
  (a, b) => a.level - b.level,
)
