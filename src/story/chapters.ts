import { GUIDE, MODELS, partInStory } from '../models'
import type { Line } from './line'
import { personal } from './personal'
import type { Beat, Chapter, PuzzleName, Task, Twist } from './types'

/*
 * The whole story, in order. A scene plays in the garden; a puzzle opens a page of the
 * journal; a build is what the page says to make.
 */

const scene = (id: string, ...beats: Beat[]): Task => ({ kind: 'scene', id: `scene:${id}`, beats })
/** A few words before a build, for whoever has not built it yet. */
const opener = (id: string, model: string, ...beats: Beat[]): Task => ({ ...scene(id, ...beats), opens: `build:${model}` }) as Task
const puzzle = (name: PuzzleName, title: string, note: string): Task => ({ kind: 'puzzle', id: `puzzle:${name}`, puzzle: name, title, note })
const build = (model: string, twist: Twist, call: string): Task => ({ kind: 'build', id: `build:${model}`, model, twist, call })

/** Something the guide says, whoever that is. */
const pip = (line: Line): Beat => ({ pip: line })
/** A guide with a name of its own has a secret, which comes out at the very end. */
const HAS_SECRET = personal.guide !== 'Pip'
const note = (text: string): Beat => ({ note: text })
const tell = (text: string): Beat => ({ tell: text })

const STORY: readonly Chapter[] = [
  {
    title: 'Under a stone',
    epigraph: 'Start with the small one.',
    tasks: [
      scene(
        'arrive',
        tell('There was a garden here once.'),
        tell('It didn’t die. It forgot. First it forgot the path, then the trees, and last of all the colour green.'),
        { tell: 'All that’s left is grass, a few stones, and, under the smallest stone, a paper bag.', look: 'stone' },
        note('To whoever was curious enough to look under a stone: start with the small one.'),
      ),
      build(GUIDE, 'guided', 'Open the paper bag'),
      scene(
        'wake',
        pip('…'),
        pip({ any: 'Oh! I have wings. Two of them. Is that the right number?', butterfly: 'Oh! I have wings. Four of them. Is that the right number?' }),
        pip({
          any: 'Hello. I’m {guide}. I’m {a kind}, I’m sure of that part. The wings are as much of a surprise to me as they are to you.',
          bee: 'Hello. I’m {guide}. I’m a bee, and I’m fairly sure about both of those.',
          butterfly: 'Hello. I’m {guide}. I’m a butterfly, and I’m fairly sure about both of those.',
          self: 'Hello. I’m {guide}. Hang on. You’re {guide}. Well, one of us is {a kind}, and I’ve just checked.',
        }),
        pip('And somebody picked me. Out of everybody! I’m going to be unbearable about it for days.'),
        {
          ask: [
            { say: 'I just built you.', reply: { any: 'Did you? You have very steady hands. My left ear points a bit left, but I think that’s just who I am.', bee: 'Did you? You have very steady hands. My left feeler points a bit left, but I think that’s just who I am.', butterfly: 'Did you? You have very steady hands. My left feeler points a bit left, but I think that’s just who I am.' } },
            { say: 'Who’s the gardener?', reply: 'The one who planted all this. Gone, or busy. With the gardener it was always one or the other.' },
            { say: 'It’s exactly right. You look great.', reply: 'I’ve been awake for nine seconds and this is already my best day.' },
          ],
        },
        pip('There’s a journal. Every page tells you how to bring back one piece of the garden. But the gardener never trusted locks.'),
        note('Keys belong to people who own things. A garden should belong to someone who thinks about it. So I have locked mine with questions.'),
        pip({
          any: 'I’ve tried the first page eleven times. In my defence, I was asleep for nine of them.',
          panda: 'I’ve tried the first page eleven times. In my defence, I was also eating.',
          butterfly: 'I’ve tried the first page eleven times. In my defence, I kept landing on the interesting bit.',
          bunny: 'I’ve tried the first page eleven times. In my defence, it smells faintly of carrots.',
          bee: 'I’ve tried the first page eleven times. In my defence, my brain is the size of a sesame seed.',
        }),
        pip('Yours looks bigger{, name}. Shall we?'),
      ),
    ],
  },
  {
    title: 'The path',
    epigraph: 'A garden without a path is only a field with opinions.',
    tasks: [
      puzzle(
        'path',
        'The first page',
        'The path runs from the gate to the old stump. Each stone leads to exactly one next stone, and stones that are not a step apart never sit side by side. The numbers count the stones in that row or column. Where I left no number, I trusted you.',
      ),
      scene(
        'path-found',
        pip('Listen to that! That’s the sound of stones remembering where they were going.'),
        pip('Now, a warning. From here on the journal shows you what to build, but never where. A block will click on to any stud that fits. Only one of them is right.'),
        pip('Every page is worth three hearts, and wrong clicks cost you. I don’t make the rules. I just enjoy them.'),
      ),
      build('little-violet', 'clear', 'Turn the page'),
      scene(
        'violet',
        note('Violet. In the language of flowers: faithfulness.'),
        pip('Smell it. Now smell it again. Gone, isn’t it? Violets tire out the exact bit of your nose that can smell them. Then it comes back. They’re flirting, basically.'),
      ),
      build('california-poppy', 'clear', 'Turn the page'),
      scene(
        'poppy',
        note('California poppy. In the language of flowers: do not refuse me.'),
        pip('It shuts at night, and when it’s cloudy. A flower that goes home when the weather’s bad. I respect that.'),
      ),
    ],
  },
  {
    title: 'The shadow',
    epigraph: 'Light is only interesting where something stands in its way.',
    tasks: [
      opener(
        'rain',
        'pink-daisy',
        pip('It’s still so grey. The sun is up there somewhere. I think it’s shy.'),
        pip('Next page. Ah. It’s been rained on. The numbers have washed off.'),
        {
          ask: [
            { say: 'I don’t need numbers.', reply: 'That’s exactly what the gardener used to say, usually just before asking for the numbers.' },
            { say: 'That seems unfair.', reply: 'It’s a journal, not a referee. But yes. A little.' },
          ],
        },
      ),
      build('pink-daisy', 'faded', 'Turn the page'),
      scene(
        'daisy',
        pip({
          any: 'Look closely. That isn’t a flower. It’s a few hundred flowers pretending to be one. Every speck in the middle is a whole blossom with its own nectar. A bee once told me, at length.',
          butterfly: 'Look closely. That isn’t a flower. It’s a few hundred flowers pretending to be one. Every speck in the middle is a whole blossom with its own nectar. I would know.',
          bee: 'Look closely. That isn’t a flower. It’s a few hundred flowers pretending to be one. Every speck in the middle is a whole blossom with its own nectar. I would know.',
        }),
      ),
      scene(
        'grey',
        pip('The gardener told the time by shadows. The next page is nothing but shadows. I turned it upside down and it didn’t help.'),
      ),
      puzzle(
        'shadows',
        'Two walls',
        'I built towers of stones on this square. In the morning they threw one shadow, by evening another. No two towers touched, not even at a corner. I had exactly seventeen stones, and I remember thinking it was only just enough.',
      ),
      scene(
        'shadows-found',
        pip('One stone, two shadows. That’s the trick, isn’t it? Everything has to do two jobs.'),
      ),
      build('sundial', 'faded', 'Build it by eye'),
      scene(
        'sundial',
        note('I count only the sunny hours. It is carved on half the sundials in the world, and it is the best advice any of them give.'),
        pip('Look at that light! It’s coming through! Hello! HELLO! Are you seeing this{, name}?'),
        pip('Sorry. I’ve been a very small {kind} in a very grey field for a very long time.'),
      ),
      build('moth-orchid', 'mirrored', 'Read the stained page'),
      scene(
        'orchid',
        pip('The page had printed itself backwards and you noticed. I walked into it.'),
        pip('Darwin was once sent an orchid with a nectar tube as long as your forearm. He said there must be a moth somewhere with a tongue to match. People laughed at him.'),
        pip('Forty-one years later, somebody found the moth.'),
      ),
    ],
  },
  {
    title: 'The wood',
    epigraph: 'Plant tall things behind short things, unless you like surprises.',
    tasks: [
      opener('edges', 'white-daisies', pip('Daisies first. If you want a wood, start at the edges and work your way in.')),
      build('white-daisies', 'mirrored', 'Read the stained page'),
      scene(
        'white-daisies',
        note('Daisy, from the old English for “the day’s eye”. It opens at dawn and closes at dusk, and has never once been late.'),
      ),
      scene(
        'quiet',
        pip('Can you hear that?'),
        pip('No. Exactly. No birds. Birds need somewhere to sit and disagree.'),
        pip('There was an orchard, five trees by five. The gardener was very proud of the view, which was different from every side.'),
      ),
      puzzle(
        'orchard',
        'Five by five',
        'Every row and every column has five trees of five different heights. A number at the edge says how many trees you can see standing there, when the tall ones hide whatever is behind them.',
      ),
      scene(
        'orchard-found',
        pip('Twenty-five trees and not one out of place. It took the gardener three winters.'),
        pip('Now the big one.'),
      ),
      build('old-oak', 'faded', 'Raise the old oak'),
      scene(
        'oak',
        pip('BIRDS!'),
        note('An oak spends three hundred years growing, three hundred years resting, and three hundred years declining gracefully. I hope to copy at least the middle part.'),
        pip('They’ve been waiting years to finish that conversation.'),
      ),
      build('snapdragon', 'glimpse', 'Read quickly'),
      scene(
        'snapdragon',
        pip('Squeeze the sides and it opens its mouth. But leave it till autumn, and the seed pods look exactly like tiny skulls.'),
        pip('Same flower. I find that very honest.'),
      ),
    ],
  },
  {
    title: 'The hive',
    epigraph: 'Sweetness should be checked for accuracy.',
    tasks: [
      opener('welcome', 'lavender', pip('We’re expecting company. So first we need something worth coming home to.')),
      build('lavender', 'photograph', 'Work from the photograph'),
      scene(
        'lavender',
        note('The old books say lavender means distrust. The old books were written by people who never sat next to it in July.'),
      ),
      scene(
        'family',
        pip('This next one is personal.'),
        pip({
          any: 'My oldest friends lived here. Bees, every one of them. They left twelve jars of honey on a shelf. Eleven are perfect. One is a fake, and it weighs wrong. A little heavy, or a little light. Nobody wrote down which.',
          bee: 'My family lived here. They left twelve jars of honey on a shelf. Eleven are perfect. One is a fake, and it weighs wrong. A little heavy, or a little light. Nobody wrote down which.',
        }),
        pip('You can use the scales as often as you like. But I should warn you, they never give a lucky answer. I think they do it on purpose.'),
      ),
      puzzle(
        'jars',
        'Twelve jars',
        'One jar is false. Find it, and tell me if it is too heavy or too light. Guessing will not work. I have met these scales.',
      ),
      scene(
        'jars-found',
        pip('You found it! You know, people passed that puzzle around during the war, and it wasted so many hours that somebody suggested dropping it on the enemy.'),
        pip('Come on. Let’s get everyone home.'),
      ),
      build('hive', 'glimpse', 'Build them a home'),
      scene(
        'hive',
        pip('They’re back{, name}. All of them.'),
        pip('…Give me a moment.'),
        pip({
          any: 'Right! Bees can count, you know. Up to four. And they understand zero, which took humans rather longer.',
          bee: 'Right! Bees can count, you know. Up to four. And we understand zero, which took humans rather longer.',
        }),
      ),
      build('aster', 'glimpse', 'Read quickly'),
      scene(
        'aster',
        note('Aster is Greek for star. They say a goddess once cried because there were so few of them, and these came up where the tears landed. In the language of flowers: patience.'),
        pip('You’ve got plenty of that{, name}. I’ve been watching.'),
      ),
    ],
  },
  {
    title: 'The spiral',
    epigraph: 'Nature has no opinions about numbers. It just keeps using the same ones.',
    tasks: [
      opener('no-name', 'coral-bloom', pip('This page doesn’t have a name on it. I like it already.')),
      build('coral-bloom', 'mirrored', 'Read the stained page'),
      scene(
        'coral',
        pip('That one isn’t in any of my books.'),
        note('Coral bloom. Not a real flower. Someone told me you can’t simply invent one. I have met people like that.'),
      ),
      scene(
        'dial',
        pip('This page only has one line on it. “How far should the next seed turn?”'),
        pip('No other words. Just that, and a dial.'),
      ),
      puzzle(
        'spiral',
        'The next seed',
        'A sunflower sets one seed, turns a little, and sets another, for ever. Turn too neatly and the seeds stand in rows with bare earth between. Find the angle that wastes nothing. Then count what you have made.',
      ),
      scene(
        'spiral-found',
        pip('A hundred and thirty-seven and a half degrees, near enough. The most stubborn angle there is. You’d get on.'),
        pip('Turn by it as often as you like, and you never once line up with where you’ve been. So nobody has to stand in anybody’s light.'),
        note('Thirteen one way, twenty-one the other. Pine cones use numbers from the same family, and so do pineapples and daisies. Not one of them can count.'),
      ),
      build('sunflower', 'photograph', 'Work from the photograph'),
      scene(
        'sunflower',
        note('Young sunflowers follow the sun from east to west all day long. Old ones stop, and face the sunrise for good.'),
        pip({
          any: 'They warm up sooner that way, so more bees call round. The hive never stops going on about it.',
          bee: 'They warm up sooner that way, so more bees call round. We do notice.',
        }),
      ),
      build('grand-dahlia', 'glimpse', 'Read quickly'),
      scene(
        'dahlia',
        pip('When dahlias first reached Europe from Mexico, people tried them as vegetables. You can eat the roots. Nobody was very impressed, so they kept the flowers.'),
      ),
    ],
  },
  {
    title: 'The lanterns',
    epigraph: 'If you cannot see the end of the path, light the next step.',
    hour: 'dusk',
    tasks: [
      opener('last-light', 'tulip-trio', pip('Quick, one more while there’s still some light to see by.')),
      build('tulip-trio', 'mirrored', 'Read the stained page'),
      scene(
        'tulips',
        note('Tulip, red. In the language of flowers: a declaration.'),
        pip('In 1637, one tulip bulb was on sale for the price of a house on a canal. Then one morning, nobody wanted any. The tulips hadn’t changed at all.'),
      ),
      scene(
        'dusk',
        pip('It gets dark at the bottom of the garden. There used to be lanterns.'),
        pip('Twenty-five of them, and they’re a bit… social. Wake one and you wake its neighbours. Unless they were awake already. Then they go back to sleep, just to be difficult.'),
      ),
      puzzle(
        'lanterns',
        'All at once',
        'Touch a lantern and it changes, and so does every lantern beside it. I have seen most of them lit many times. I have only seen all of them lit once.',
      ),
      scene('lanterns-found', pip('All of them. At the same time!'), pip('I’ve only ever seen most of them.')),
      build('lantern', 'photograph', 'Work from the photograph'),
      scene('lantern', pip('Now nobody has to go home when it gets late.')),
      build('cherry-blossom', 'photograph', 'Work from the photograph'),
      scene(
        'blossom',
        pip('It only lasts about a week. In Japan, the weather report tells you where the blossom has got to.'),
        note('It isn’t sad that it falls. It’s the reason everyone looks up.'),
      ),
    ],
  },
  {
    title: 'The pond',
    epigraph: 'Still water is only pretending to do nothing.',
    hour: 'night',
    tasks: [
      opener(
        'moonrise',
        'bridge',
        pip('Look up. There’s the moon. I’d forgotten it did that.'),
        pip('This page is a bridge. I’ve checked twice, and there isn’t anything to cross.'),
        {
          ask: [
            { say: 'Maybe the water comes later.', reply: 'That’s what the gardener always said about everything. Annoyingly, it was usually true.' },
            { say: 'A bridge is never wrong.', reply: 'I’m going to think about that for the rest of the night.' },
          ],
        },
      ),
      build('bridge', 'faded', 'Build it anyway'),
      scene('bridge', pip('It’s a very good bridge. It goes all the way from some grass to some other grass.')),
      scene(
        'hollow',
        pip('Hang on. That dip underneath. That isn’t a dip. That’s a pond that’s forgotten it’s a pond.'),
        pip('There was a frog. Every evening it went right round the water, one lily pad at a time, and never touched the same pad twice. I think the water only stayed to watch.'),
        note('Frog, common. Blinks when it swallows, because it pushes the food down with the backs of its eyes. It has never once been embarrassed about this.'),
      ),
      puzzle(
        'pond',
        'The frog’s way',
        'Each pad leans the way the frog jumped next, near or far. It began on one, ended on another, and landed on every pad exactly once.',
      ),
      scene(
        'pond-found',
        pip('Listen. That’s water.'),
        pip('And there are two moons now. I like the wobbly one best.'),
      ),
      build('water-lily', 'mirrored', 'Read the stained page'),
      scene(
        'lily',
        note('Water lily. In the language of flowers: purity of heart. Monet painted his about two hundred and fifty times, and went on when he could hardly see them any more.'),
        pip('There’s a giant kind in the Amazon that opens white on its first night, shuts a beetle in until the next one, and opens again in pink. I have questions. So does the beetle.'),
      ),
      build('frog', 'glimpse', 'Read quickly'),
      scene('frog', pip('He’s back! He hasn’t said where he’s been.'), pip('I’ve decided his name is Gerald. He hasn’t complained.')),
    ],
  },
  {
    title: 'The stars',
    epigraph: 'Some things are only late because they set off from so far away.',
    hour: 'night',
    tasks: [
      opener('late', 'moonflower', pip('Most flowers are asleep by now. This one’s only just getting up.')),
      build('moonflower', 'glimpse', 'Read quickly'),
      scene(
        'moonflower',
        pip('They open so fast you can see it happen. One deep breath, and there’s a flower. It’s for the hawk moths, who can’t abide mornings either.'),
        note('Moonflower. Opens at dusk, and is gone by noon. I used to sit up for it. I was never the only one.'),
      ),
      scene(
        'sky',
        pip('It’s a good sky. But nobody’s joined it up. It’s all just… dots.'),
        pip('There ought to be a small bear. Pandas are bears, you know. Real ones. So whoever’s up there is somebody’s cousin.'),
      ),
      puzzle(
        'stars',
        'The small bear',
        'Every star says how many threads are tied to it. They run straight across or straight down to the next star, two between the same pair at most, and they never cross. Pull on any one, and the whole sky should move.',
      ),
      scene(
        'stars-found',
        pip('There! That one at the tip of its tail is the North Star. Everything else goes round it all night, and it hardly moves at all.'),
        pip('The light you’re looking at left there more than four hundred years ago. When it set off, nobody had made a telescope yet. It came anyway.'),
      ),
      build('telescope', 'photograph', 'Work from the photographs'),
      scene(
        'telescope',
        pip('I looked. It’s all still there, only bigger.'),
        pip('Also I can see right into next door’s garden. It isn’t as nice as ours.'),
      ),
      build('edelweiss', 'mirrored', 'Read the stained page'),
      scene(
        'edelweiss',
        note('Edelweiss. The white parts are not petals at all, only leaves in woolly coats. The flowers are the small yellow buttons in the middle. They say people used to climb up dreadful cliffs to fetch one for somebody.'),
        pip('In some places you’re not allowed to pick it any more. I think it’s the best kind of present. You just have to say where it is, and go and look at it together.'),
      ),
    ],
  },
  {
    title: 'The butterflies',
    epigraph: 'Nothing that flies begins by flying.',
    hour: 'dawn',
    tasks: [
      opener('first-light', 'passion-flower', pip('It’s getting light! We’ve been up all night, and I regret nothing.'), pip('This next one looks as if somebody designed it on purpose. With a ruler.')),
      build('passion-flower', 'photograph', 'Work from the photographs'),
      scene(
        'passion-flower',
        pip('Butterflies lay their eggs on the vine, and then the caterpillars eat it. So some of them grow tiny yellow dots that look exactly like eggs. A butterfly sees them, thinks it’s taken, and goes somewhere else.'),
        pip('A plant that tells fibs! To a butterfly! And it can’t even see.'),
      ),
      scene(
        'holes',
        pip('Oh dear. The next page has holes in it.'),
        note('A caterpillar got into this journal. I did not have the heart to move it. It ate some of the numbers, but it was about to be something else, and I thought that was more important.'),
      ),
      puzzle(
        'butterflies',
        'The caterpillar’s page',
        'The numbers say how long the dark stretches are in each row and each column, in order, with a gap between them. Where there are no numbers, there used to be. It has eaten them. You won’t need them.',
      ),
      scene(
        'butterflies-found',
        pip('It was a butterfly all along. Of course it was.'),
        pip('Inside the chrysalis nearly all of a caterpillar turns to soup. But people taught some caterpillars to dislike a smell, and when they came out as moths, they still disliked it. So some of it gets through. Somehow it still knows who it was.'),
        pip('A lot of butterflies all together is called a kaleidoscope. I’ve been waiting all night to say that.'),
      ),
      build('monarch', 'glimpse', 'Read quickly'),
      scene(
        'monarch',
        pip('Every autumn they fly from Canada to the same few hills in Mexico. None of them has ever been there before. The last ones who went were their great-grandparents.'),
        note('Nobody knows quite how they find the way. I think that if somebody is waiting for you, you find it.'),
      ),
      build('bamboo', 'faded', 'One with company'),
      scene(
        'bamboo',
        pip({
          any: 'There’s somebody in the bamboo. Nobody tell them they’re supposed to be rare. They’ve only just sat down.',
          panda: 'There’s somebody in the bamboo! They look like me. They look exactly like me, only rounder. I didn’t know I could get rounder.',
        }),
        pip('Some bamboo grows nearly a metre in a day. And some flowers only once in about a hundred and twenty years, everywhere in the world at the same time, as if it had been counting.'),
      ),
    ],
  },
  {
    title: 'The letter',
    epigraph: 'The last page is not instructions.',
    hour: 'dawn',
    tasks: [
      opener('saved', 'rosebuds', pip('I’ve been saving this page. I’m terrible at waiting, so you know it matters.')),
      build('rosebuds', 'mirrored', 'Read the stained page'),
      scene(
        'rosebuds',
        note('Rosebud, red. In the language of flowers: pure and lovely. I counted four of them into the bag, and one heart. I know a heart isn’t a flower. It can stay.'),
        pip('Roses don’t have thorns, by the way. Those are prickles. They only grow out of the skin, so they snap straight off. All that fuss, and it was never very deep.'),
      ),
      scene(
        'last-page',
        pip('There’s one page left, and it isn’t instructions.'),
        pip('It’s written in flowers. Every kind of flower is a letter, and always the same letter. The gardener never said which.'),
        pip('I’ve carried it about for years, and I can’t read it. I don’t think it was ever meant for me.'),
      ),
      puzzle('letter', 'The last page', 'You will know what to do.'),
      scene('letter-found', pip('Oh.'), pip('So that’s what it says.'), pip('Then let’s finish this properly.')),
      build('rose-arch', 'photograph', 'Build the arch'),
      scene('arch', pip('Somebody could walk under that. Two somebodies, if they stood close.')),
      build('red-rose', 'glimpse', 'Read quickly'),
      scene('rose', note('Rose, red. I don’t think this one needs the book.')),
      build('grand-bouquet', 'photograph', 'One last set of photographs'),
      scene(
        'finale',
        tell('There is a garden here.'),
        pip('It remembers everything now. Even me.'),
        pip('I asked the gardener once who all the questions were for. “Somebody who won’t want the easy version,” they said.'),
        pip('That’s you{, name}. It was always you.'),
        note(`${personal.letter}\n\n${personal.from}`),
        ...(HAS_SECRET
          ? [
              pip({
                any: '…What? Yes. All right. It was me. I’m the gardener. How did you think I always knew what came next?',
                self: '…You wrote that. I know you did, because I’m you, and I held the pen.',
              }),
            ]
          : []),
        pip('I’m not crying. {Kinds} don’t cry. It’s dew.'),
        pip('…Can we just sit here for a bit{, name}?'),
      ),
    ],
  },
]

/** Anything built from a file the story does not mention yet turns up at the end. */
const mentioned = new Set<string>(STORY.flatMap(({ tasks }) => tasks.flatMap((task) => (task.kind === 'build' ? [task.model] : []))))
const extra = MODELS.filter(({ id }) => !mentioned.has(id))

export const CHAPTERS: readonly Chapter[] =
  extra.length === 0
    ? STORY
    : [...STORY, { title: 'New shoots', epigraph: 'A garden is never finished.', tasks: extra.map(({ id }) => build(id, 'faded', 'Turn the page')) }]

export const TASKS: readonly Task[] = CHAPTERS.flatMap(({ tasks }) => tasks)

/** Whether a task is behind somebody, given what they have done. */
export const isPast = (task: Task, done: Readonly<Record<string, number>>): boolean =>
  !!done[task.id] || (task.kind === 'scene' && !!task.opens && !!done[task.opens])

/**
 * What somebody who is behind hasn't been told yet, up to the last thing that was done before
 * the next thing to do. Two people side by side are never more than a scene or two apart.
 */
export function untold(done: Readonly<Record<string, number>>): Task[] {
  const next = TASKS.findIndex((task) => task.kind !== 'scene' && !done[task.id])
  const before = next < 0 ? TASKS : TASKS.slice(0, next)
  const last = before.findLastIndex(({ kind }) => kind !== 'scene')
  return before.slice(0, Math.max(0, last)).filter((task) => !isPast(task, done))
}

export const buildTask = (model: string) =>
  TASKS.find((task) => task.kind === 'build' && task.model === partInStory(model)) as Extract<Task, { kind: 'build' }>

export const twistOf = (model: string): Twist => buildTask(model).twist

export const chapterOf = (task: Task): number => CHAPTERS.findIndex(({ tasks }) => tasks.includes(task))

/** Why a page is hard to read, in the gardener's own words, for the pages after the first. */
export const SHORT_NOTES: Record<Twist, string> = {
  guided: '',
  clear: '',
  faded: '',
  mirrored: 'Printed the wrong way round.',
  glimpse: 'Look quickly, it fades.',
  photograph: 'Any order will do, if it holds.',
}

/** The same, in full. */
export const TWIST_NOTES: Record<Twist, string> = {
  guided: '',
  clear: '',
  faded: 'Rain got to this page. The numbers are gone.',
  mirrored: 'I shut the book while the ink was wet. This is the print it left opposite, so everything is the wrong way round.',
  glimpse: 'Iron ink. It fades in daylight, so look quickly.',
  photograph: 'I never drew this one, but I took a photograph after every step. Any order will do, if it holds.',
}
