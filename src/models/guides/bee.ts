import { all } from '../layout'
import { defineFlower } from '../types'
import { body, head, onChest, onHead, onTop } from './body'

export default defineFlower({ id: 'bee', name: 'Bee' }, [
  { title: 'Stripes', bag: 'Start with the small one', pieces: [...body('charcoal', 'sunshine', 'charcoal', 'sunshine', 'charcoal')] },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wing', color: 'white' }, [onChest(118, 0.6, 0.1), onChest(-118, 0.6, 0.1)]),
      { partType: 'bow', color: 'pink', ...onChest(0, 0.72) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      head('sunshine'),
      ...all({ partType: 'eye', color: 'charcoal' }, [onHead(26, 1.38), onHead(-26, 1.38)]),
      { partType: 'smile', color: 'charcoal', ...onHead(0, 0.88, 1.89) },
      ...all({ partType: 'cheek', color: 'blush' }, [onHead(52, 0.86, 1.94), onHead(-52, 0.86, 1.94)]),
    ],
  },
  { title: 'Feelers', pieces: [...all({ partType: 'antenna', color: 'pink' }, onTop(25))] },
])
