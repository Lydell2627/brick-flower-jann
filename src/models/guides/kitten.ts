import { all } from '../layout'
import { defineFlower } from '../types'
import { behind, body, head, onChest, onHead, onTop } from './body'

export default defineFlower({ id: 'kitten', name: 'Kitten' }, [
  { title: 'Four paws, probably', bag: 'Start with the small one', pieces: [...body('white', 'peach', 'white', 'peach', 'white')] },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wingPair', color: 'teal' }, [behind(1, 0.6), behind(-1, 0.6)]),
      ...all({ partType: 'paw', color: 'white' }, [onChest(58, 0.62), onChest(-58, 0.62)]),
      { partType: 'bow', color: 'scarlet', ...onChest(0, 0.72) },
      { partType: 'tail', color: 'peach', ...onChest(180, 0.4) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      head('peach'),
      ...all({ partType: 'eye', color: 'charcoal' }, [onHead(26, 1.42), onHead(-26, 1.42)]),
      { partType: 'nose', color: 'pink', ...onHead(0, 1.12, 1.93) },
      { partType: 'smile', color: 'charcoal', ...onHead(0, 0.68, 1.89) },
      ...all({ partType: 'cheek', color: 'blush' }, [onHead(50, 0.78, 1.94), onHead(-50, 0.78, 1.94)]),
      ...all({ partType: 'whiskers', color: 'white' }, [onHead(76, 1.14), onHead(-76, 1.14)]),
    ],
  },
  { title: 'Ears', pieces: [...all({ partType: 'earPointed', color: 'peach' }, onTop())] },
])
