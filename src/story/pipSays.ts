import { isNamesake, type Kind, type Line } from './line'

/* What the guide says while something is being built. */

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

/** Said after two wrong places running, when the right ones light up. */
export const SHOWN = 'Pick it up again and look: I’ve lit up where it goes. That one’s on me.'

export const HINT_SAID = ['There. You didn’t hear it from me.', 'I’m not saying anything. I’m just hovering. Here.', 'Psst.']

/** Said when a build is done, by how many hearts it earned. */
export const PRAISE = {
  3: ['Not one heart lost. Show-off.', 'Clean as a whistle. Did you do this in a past life?', 'I have nothing to add. That’s rare.'],
  2: ['Very nearly perfect, which is my favourite kind.', 'A few extra clicks. I enjoyed all of them.'],
  1: ['It’s standing up. That’s the main thing.', 'You and that page had words. You won.'],
} as const

/** Said when somebody pets the guide. */
const PETTED: readonly Line[] = [
  { any: 'Hehe. That tickles.', bee: 'Hehe. That tickles my stripes.', butterfly: 'Hehe. Mind the dust, I’ve only got so much.' },
  'Again! No, wait. All right, again.',
  'I was doing something important. I’ve forgotten it now. Good.',
  'You have the nicest hands of anyone who has ever built me.',
  {
    any: 'My bow is on straight, isn’t it{, name}? Be honest. Actually, don’t.',
    panda: 'I’m minding this heart for somebody{, name}. I can’t say who. It’s you.',
    'red-panda': 'I’m minding this heart for somebody{, name}. I can’t say who. It’s you.',
    butterfly: 'I’m minding this heart for somebody{, name}. I can’t say who. It’s you.',
  },
  'I told the poppies about you. They blushed. It’s hard to tell, but they did.',
  'I’m keeping this one for later.',
  { any: 'You’re my favourite. There isn’t a list, but you’re at the top of it.', self: 'Being nice to yourself, are you? Good. Somebody should.' },
]

/** Things worth knowing about each of them. All true. */
const ABOUT_ME: Record<Kind, readonly string[]> = {
  panda: [
    'Some pandas do handstands to leave their scent higher up a tree. I’m not proud of it. I’m a bit proud of it.',
    'A panda can spend more than half the day eating. I’d call that a career.',
    'A newborn panda weighs less than an apple. Look at me now.',
  ],
  butterfly: [
    'Butterflies taste with their feet. So I can tell you, as a fact, that you’re sweet.',
    'My wings are really see-through. All the colour is tiny scales. Please don’t blow.',
    'Some butterflies fly from Canada to Mexico for the winter. I flew to you. It’s the same thing.',
  ],
  'red-panda': [
    'We were called pandas first, you know. By more than forty years. I’m not bitter.',
    'When a red panda is startled it stands up and puts its arms in the air. It’s meant to be terrifying. Is it working?',
    'My tail is also my blanket. I’d share it. There’d be room for two.',
  ],
  bunny: [
    'When a rabbit is really happy, it leaps up and twists in the air. It’s called a binky. I’m doing one on the inside.',
    'Rabbits can see nearly all the way round without turning. So I saw that smile.',
    'A rabbit’s teeth never stop growing. Neither does my opinion of you.',
  ],
  kitten: [
    'When a cat blinks at you slowly, it means it trusts you. *blinks slowly*',
    'Every cat’s nose has its own print, like a finger. Mine says you were here.',
    'Cats mostly save their miaows for people. We hardly bother with each other. So. Miaow.',
  ],
  bee: [
    'Did you know bees have hairy eyes? I just thought you should know who you’re dealing with.',
    'I have a brain the size of a sesame seed and all of it is happy.',
    'Some bees sleep holding each other’s feet. I’m only mentioning it.',
  ],
}

/** One after another, with something worth knowing in between. */
export const pettedLines = (kind: Kind): readonly Line[] =>
  PETTED.flatMap((line, i) => (i % 3 === 1 ? [line, ABOUT_ME[kind][(i - 1) / 3]!] : [line]))

/** Said after turning into somebody else. */
export const CHANGED: Line = 'Ooh. Is this me? I feel different. I feel like {a kind}. I love it.'

/** Said when somebody comes back, by the hour on their own clock. */
export function greeting(hour: number): Line {
  return { any: byHour(hour), self: 'Oh, it’s me! Come in, come in. I’ve been keeping the garden warm for us.' }
}

function byHour(hour: number): string {
  if (hour < 5) return 'It’s very late{, name}. I won’t tell anyone. Come in.'
  if (hour < 12) return 'Good morning{, name}! I’ve been up for hours. I saved you the best bit.'
  if (hour < 18) return 'You came back! I wasn’t waiting. I just happened to be at the gate. All day.'
  return 'Good evening{, name}. I kept the garden warm for you.'
}

/* With two in the garden. Names go in as they are: nobody gets called he or she. */

const IN = [
  (who: string) => `${who} just came through the gate! Quick, look busy.`,
  (who: string) => `Look who it is! It’s ${who}! I knew it. I had a feeling.`,
  (who: string) => `${who}’s here! That makes three of us. I counted twice.`,
]
/** For when it is the person the guide is named after. */
const ITS_ME = [
  'That’s me at the gate! The big me, with the thumbs. Quick, look busy.',
  'I’m here! No, over there. The other me. I’m very hard to miss today.',
]
let turns = Math.floor(Math.random() * IN.length)

/** Said when the other one turns up. */
export const cameIn = (who: string) => {
  turns++
  return isNamesake(who) ? ITS_ME[turns % ITS_ME.length]! : IN[turns % IN.length]!(who)
}

/** Said to someone who finds the other already there. */
export const alreadyHere = (who: string) =>
  isNamesake(who)
    ? 'There you are{, name}! I’m here already. Both of me. We were just talking about you. Nicely.'
    : `There you are{, name}! ${who}’s here already. We were just talking about you. Nicely.`

/** Said to somebody the other one has left chapters behind. */
export const farAhead = (who: string) =>
  isNamesake(who)
    ? 'I’ve been busy{, name}. The big me got chapters ahead of you. Shall I take you straight there, or tell you everything first?'
    : `${who} has got chapters ahead of us{, name}! Shall I take you straight there, or tell you everything first?`

/** Said when something was built behind a link that keeps nothing. */
export const leftBehind = (things: readonly string[]) =>
  `I found something on this device{, name}. ${upper(few(things))}, finished, in a garden nobody else can see! Shall I carry ${things.length > 1 ? 'them' : 'it'} over to ours?`

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** The first couple of things, and how many more there are. */
const few = ([first, ...rest]: readonly string[]) =>
  rest.length === 0 ? first! : rest.length === 1 ? `${first} and ${rest[0]}` : `${first} and ${rest.length} other things`

/** What was finished while somebody was away: who did it, and up to a few things. */
export function whileAway(who: string, things: readonly string[]): string {
  const what = few(things)
  if (isNamesake(who)) return `While you were away{, name}, I built ${what}. The big me did the clicking. The small me supervised.`
  const after = [
    'I supervised.',
    'I carried nothing, but with feeling.',
    'I’m exhausted, and I only watched.',
  ][Math.min(things.length - 1, 2)]
  return `While you were away{, name}, ${who} built ${what}. ${after}`
}
