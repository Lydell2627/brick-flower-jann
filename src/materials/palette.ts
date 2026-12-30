/**
 * Named plastic colours. Flower data refers to these by key. The shades follow real
 * building bricks, which are deeper and more natural than plain bright ones.
 */
export const PALETTE = {
  // Greens
  stem: '#1c7341',
  pine: '#154a2f',
  leaf: '#29b153',
  sage: '#7db594',
  lime: '#bcd64f',
  // Neutrals
  white: '#e6e3dc',
  sand: '#e6cd9b',
  soil: '#643018',
  bark: '#8d5c3a',
  stone: '#a9a496',
  charcoal: '#4a4a50',
  gold: '#dd9c34',
  teal: '#049c95',
  // Yellows to reds
  butter: '#fff091',
  sunshine: '#ffc60a',
  tangerine: '#ff8a1c',
  clay: '#c9560f',
  peach: '#ffc9a3',
  coral: '#f95a4d',
  scarlet: '#d81f2d',
  wine: '#7e102e',
  // Pinks to purples
  blossom: '#ffcbd9',
  blush: '#ff9bb8',
  pink: '#f65aa9',
  magenta: '#cc2b86',
  plum: '#8f1f76',
  lavender: '#d6b9f0',
  lilac: '#b283d9',
  violet: '#623db5',
} as const

export type ColorName = keyof typeof PALETTE
