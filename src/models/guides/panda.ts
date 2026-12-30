import { all } from '../layout'
import { defineFlower } from '../types'
import { behind, body, head, onChest, onHead, onTop } from './body'

export default defineFlower({ id: 'panda', name: 'Panda' }, [
  { title: 'A round tummy', bag: 'Start with the small one', pieces: [...body('charcoal', 'charcoal', 'white', 'white', 'charcoal')] },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wingPair', color: 'pink' }, [behind(1, 0.6), behind(-1, 0.6)]),
      ...all({ partType: 'paw', color: 'charcoal' }, [onChest(58, 0.62), onChest(-58, 0.62)]),
      { partType: 'heart', color: 'scarlet', ...onChest(0, 0.62) },
      { partType: 'pompom', color: 'white', ...onChest(180, 0.44) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      head('white'),
      { partType: 'patch', color: 'charcoal', ...onHead(27, 1.42) },
      { partType: 'patchLeft', color: 'charcoal', ...onHead(-27, 1.42) },
      { partType: 'nose', color: 'charcoal', ...onHead(0, 1.16, 1.93) },
      { partType: 'smile', color: 'charcoal', ...onHead(0, 0.7, 1.89) },
      ...all({ partType: 'cheek', color: 'blush' }, [onHead(56, 0.8, 1.94), onHead(-56, 0.8, 1.94)]),
    ],
  },
  { title: 'Ears', pieces: [...all({ partType: 'earRound', color: 'charcoal' }, onTop())] },
])
