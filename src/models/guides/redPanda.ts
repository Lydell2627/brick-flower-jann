import { all } from '../layout'
import { defineFlower } from '../types'
import { behind, body, head, onChest, onHead, onTop } from './body'

export default defineFlower({ id: 'red-panda', name: 'Red panda' }, [
  { title: 'A warm coat', bag: 'Start with the small one', pieces: [...body('soil', 'soil', 'clay', 'clay', 'soil')] },
  {
    title: 'Hold on, are those wings?',
    pieces: [
      ...all({ partType: 'wingPair', color: 'butter' }, [behind(1, 0.6), behind(-1, 0.6)]),
      ...all({ partType: 'paw', color: 'soil' }, [onChest(58, 0.62), onChest(-58, 0.62)]),
      { partType: 'heart', color: 'pink', ...onChest(0, 0.62) },
      { partType: 'tailBushy', color: 'clay', ...onChest(180, 0.4) },
    ],
  },
  {
    title: 'A head for ideas',
    bag: 'The rest of whoever this is',
    pieces: [
      head('clay'),
      ...all({ partType: 'fluff', color: 'white' }, [onHead(54, 0.8), onHead(-54, 0.8)]),
      ...all({ partType: 'eye', color: 'charcoal' }, [onHead(25, 1.46), onHead(-25, 1.46)]),
      ...all({ partType: 'brow', color: 'white' }, [onHead(27, 2.3), onHead(-27, 2.3)]),
      { partType: 'nose', color: 'charcoal', ...onHead(0, 1.16, 1.93) },
      { partType: 'smile', color: 'charcoal', ...onHead(0, 0.7, 1.89) },
    ],
  },
  { title: 'Ears', pieces: [...all({ partType: 'earRound', color: 'white' }, onTop())] },
])
