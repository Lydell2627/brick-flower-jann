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

/** Said when a build is done, by how many hearts it earned. */
export const PRAISE = {
  3: ['Not one heart lost. Show-off.', 'Clean as a whistle. Did you do this in a past life?', 'I have nothing to add. That’s rare.'],
  2: ['Very nearly perfect, which is my favourite kind.', 'A few extra clicks. I enjoyed all of them.'],
  1: ['It’s standing up. That’s the main thing.', 'You and that page had words. You won.'],
} as const

/** Said when somebody pets Pip. */
export const PETTED = [
  'Hehe. That tickles my stripes.',
  'Again! No, wait. All right, again.',
  'I have a brain the size of a sesame seed and all of it is happy.',
  'I was doing something important. I’ve forgotten it now. Good.',
  'You have the nicest hands of anyone who has ever built me.',
  'Did you know bees have hairy eyes? I just thought you should know who you’re dealing with.',
  'If I go quiet it’s because I’m purring. Bees can purr. I’ve decided.',
  'My bow is on straight, isn’t it{, name}? Be honest. Actually, don’t.',
  'I told the poppies about you. They blushed. It’s hard to tell, but they did.',
  'I’m keeping this one for later.',
  'Bees sleep holding each other’s feet. I’m only mentioning it.',
  'You’re my favourite. There isn’t a list, but you’re at the top of it.',
] as const

/** Said when she comes back, by the hour on her own clock. */
export function greeting(hour: number): string {
  if (hour < 5) return 'It’s very late{, name}. I won’t tell anyone. Come in.'
  if (hour < 12) return 'Good morning{, name}! I’ve been up for hours. I saved you the best bit.'
  if (hour < 18) return 'You came back! I wasn’t waiting. I just happened to be at the gate. All day.'
  return 'Good evening{, name}. I kept the garden warm for you.'
}
