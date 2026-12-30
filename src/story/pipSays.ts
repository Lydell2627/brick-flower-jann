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

/** Said when somebody comes back, by the hour on their own clock. */
export function greeting(hour: number): string {
  if (hour < 5) return 'It’s very late{, name}. I won’t tell anyone. Come in.'
  if (hour < 12) return 'Good morning{, name}! I’ve been up for hours. I saved you the best bit.'
  if (hour < 18) return 'You came back! I wasn’t waiting. I just happened to be at the gate. All day.'
  return 'Good evening{, name}. I kept the garden warm for you.'
}

/* With two in the garden. Names go in as they are: nobody gets called he or she. */

const IN = [
  (who: string) => `${who} just came through the gate! Quick, look busy.`,
  (who: string) => `Look who it is! It’s ${who}! I knew it. I had a feeling in my feelers.`,
  (who: string) => `${who}’s here! That makes three of us. I counted twice.`,
]
let turns = Math.floor(Math.random() * IN.length)

/** Said when the other one turns up. */
export const cameIn = (who: string) => IN[turns++ % IN.length]!(who)

/** Said to someone who finds the other already there. */
export const alreadyHere = (who: string) => `There you are{, name}! ${who}’s here already. We were just talking about you. Nicely.`

/** What was finished while somebody was away: who did it, and up to a few things. */
export function whileAway(who: string, things: readonly string[]): string {
  const [first, ...rest] = things
  if (rest.length === 0) return `While you were away{, name}, ${who} built ${first}. I supervised.`
  if (rest.length === 1) return `While you were away{, name}, ${who} built ${first} and ${rest[0]}. I carried nothing, but with feeling.`
  return `While you were away{, name}, ${who} built ${first} and ${rest.length} other things. I’m exhausted, and I only watched.`
}
