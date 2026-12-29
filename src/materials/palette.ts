/** Named plastic colours. Flower data refers to these by key. */
export const PALETTE = {
  terracotta: '#d9622f',
  soil: '#6b3f2a',
  sand: '#f1cf9b',
  stem: '#2f9e4f',
  leaf: '#57b947',
  coral: '#ff5a5f',
  blush: '#ff9fae',
  sunshine: '#ffc11f',
} as const

export type ColorName = keyof typeof PALETTE
