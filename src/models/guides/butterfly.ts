import { all } from '../layout'
import { defineFlower } from '../types'
import { behind, body, head, onChest, onHead, onTop } from './body'

export default defineFlower({ id: 'butterfly', name: 'Butterfly' }, [
  { title: 'Something slender', bag: 'Start with the small one', pieces: [...body('violet', 'lavender', 'violet', 'lavender', 'violet')] },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wingUpper', color: 'pink' }, [behind(1, 0.9, 24), behind(-1, 0.9, 24)]),
      ...all({ partType: 'wingLower', color: 'tangerine' }, [behind(1, 0.4, 32, 128), behind(-1, 0.4, 32, 128)]),
      { partType: 'heart', color: 'scarlet', ...onChest(0, 0.62) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      head('lavender'),
      ...all({ partType: 'eye', color: 'charcoal' }, [onHead(26, 1.38), onHead(-26, 1.38)]),
      { partType: 'smile', color: 'charcoal', ...onHead(0, 0.88, 1.89) },
      ...all({ partType: 'cheek', color: 'pink' }, [onHead(52, 0.86, 1.94), onHead(-52, 0.86, 1.94)]),
    ],
  },
  { title: 'Feelers', pieces: [...all({ partType: 'antenna', color: 'violet' }, onTop(25))] },
])
