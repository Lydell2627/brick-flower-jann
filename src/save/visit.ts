import type { Personal } from '../story/personal'
import type { Save } from './save'

/** What the server says to someone at the gate. */
export type Arrival =
  | { state: 'locked'; clientId: string; nonce: string }
  | {
      state: 'open'
      words: Partial<Personal>
      /** Null while signing in is not set up, when everything stays on this device. */
      account: string | null
      kept: { save: Save; tag: string } | null
    }
