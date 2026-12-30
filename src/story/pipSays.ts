/* What Pip says while something is being built. */

const SLIPS = {
  turn: ['Right stud, wrong way round. Try turning it.', 'So close. Give it a quarter turn.'],
  later: ['Good block. Bad timing.', 'That one’s for later. I peeked.', 'Not yet. Look at the page again.'],
  place: [
    'It clicks. It isn’t right, but it clicks.',
    'Hmm. The page says otherwise.',
    'Close! Well. Closer than I’d get.',
    'Same block, different stud.',
    'Look again. I’ll wait. I’m very good at waiting.',
    'That’s what I’d have done, which should worry you.',
    'The gardener did that once. Only once.',
  ],
} as const

/** Something kind about a mistake: never the same thing twice running. */
export const slipSaid = (why: keyof typeof SLIPS, slips: number) => SLIPS[why][slips % SLIPS[why].length]!

export const HINT_SAID = ['There. You didn’t hear it from me.', 'I’m not saying anything. I’m just hovering. Here.', 'Psst.']

/** Said when a build is done, by how many petals it earned. */
export const PRAISE = {
  3: ['Not one petal lost. Show-off.', 'Clean as a whistle. Did you do this in a past life?', 'I have nothing to add. That’s rare.'],
  2: ['Very nearly perfect, which is my favourite kind.', 'A few extra clicks. I enjoyed all of them.'],
  1: ['It’s standing up. That’s the main thing.', 'You and that page had words. You won.'],
} as const
