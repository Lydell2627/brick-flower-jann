/** Named plastic colours. Flower data refers to these by key. */
export const PALETTE = {
  teal: '#1f9e9a',
  soil: '#6b3f2a',
  sand: '#f1cf9b',
  stem: '#2f9e4f',
  leaf: '#57b947',
  coral: '#ff5a5f',
  blush: '#ff9fae',
  sunshine: '#ffc11f',
  clay: '#d8693a',
  violet: '#8458d6',
  lilac: '#c2a2f5',
  plum: '#b5307c',
  magenta: '#e0428f',
  scarlet: '#dd2438',
  tangerine: '#ff7f3f',
  blossom: '#ffc3cf',
  charcoal: '#45434a',
} as const

export type ColorName = keyof typeof PALETTE
