import { all } from '../layout'
import { defineFlower } from '../types'
import { behind, body, head, onChest, onHead, onTop } from './body'

export default defineFlower({ id: 'bunny', name: 'Bunny' }, [
  { title: 'Something soft', bag: 'Start with the small one', pieces: [...body('blossom', 'white', 'blossom', 'white', 'blossom')] },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wingPair', color: 'lilac' }, [behind(1, 0.6), behind(-1, 0.6)]),
      { partType: 'bow', color: 'pink', ...onChest(0, 0.72) },
      { partType: 'pompom', color: 'white', ...onChest(180, 0.44) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      head('blossom'),
      ...all({ partType: 'eye', color: 'charcoal' }, [onHead(26, 1.42), onHead(-26, 1.42)]),
      { partType: 'nose', color: 'pink', ...onHead(0, 1.12, 1.93) },
      { partType: 'smile', color: 'charcoal', ...onHead(0, 0.68, 1.89) },
      ...all({ partType: 'cheek', color: 'pink' }, [onHead(52, 0.84, 1.94), onHead(-52, 0.84, 1.94)]),
    ],
  },
  { title: 'Ears', pieces: [...all({ partType: 'earLong', color: 'blossom' }, onTop())] },
])
