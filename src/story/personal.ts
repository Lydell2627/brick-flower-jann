/*
 * The parts of the story that are meant for the people in it. The words here are the
 * story's own. Real ones come from the server, and only to someone with the garden's link:
 * see `src/server/settings.ts`. They must never be written into this public code.
 */

export interface Personal {
  /** What the guide is called. */
  guide: string
  /** What Pip calls whoever is playing. Each says so at the gate. */
  name: string
  /** Who the gardener turns out to be. */
  from: string
  /** The sentence hidden in the last puzzle. 25 to 60 letters works best. */
  secret: string
  /** The note at the very end. */
  letter: string
  /** Little notes hidden in the garden, one for each chapter. */
  notes: readonly string[]
}

export const personal: Personal = {
  guide: 'Pip',
  name: '',
  from: 'The gardener',
  secret: 'Every garden is a love letter written slowly',
  letter:
    'I never needed a garden. I wanted to find out what would happen if I gave one to the person who always asks one more question. You looked closely, you got things wrong, you kept going, and look: everything grew. It was always going to be you.',
  notes: [
    'You found one! I’ve hidden a note in every part of the garden. This one just says hello. Hello.',
    'Stop for a second and look how far the path goes now. That was you.',
    'I hid this one badly on purpose. I wanted it to be found.',
    'Things I would save first: this journal, the small {kind}, and whoever is reading this.',
    'You make difficult things look as if they were only waiting for you.',
    'It’s late, and the lanterns are on. In case nobody has said it today: you’re lovely.',
    'I put this one by the water, so that you’d stop for a minute. That’s all it says. Stop for a minute.',
    'Somewhere, somebody is looking at the same moon as you are. I’d bet this whole garden on it.',
    'You stayed up all night for a garden. I’m never going to get over that.',
    'That was my last hiding place. I knew you’d find them all. I’d have been so disappointed if you hadn’t.',
  ],
}

/** Must happen before the story itself is loaded. */
export function personalise(words: Partial<Personal>) {
  Object.assign(personal, words)
  // A guide with a name of its own turns out to have been the gardener all along.
  if (words.guide && !words.from) personal.from = words.guide
}

/**
 * Fills in the gaps left for a name. `{, name}` brings its own comma and vanishes without
 * a name; `{name}` becomes "you".
 */
export const fill = (text: string) =>
  text
    .replaceAll('{, name}', personal.name && `, ${personal.name}`)
    .replaceAll('{name}', personal.name || 'you')
    .replaceAll('{guide}', personal.guide)
