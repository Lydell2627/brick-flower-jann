import { create } from 'zustand'
import { forgetEveryone, readSave, readStep, writeSave, writeStep } from '../save/device'
import { merge, tidy } from '../save/save'
import { JUMP } from '../story/jump'
import { takeInBuilds } from './buildStore'
import { useStoryStore } from './storyStore'

/*
 * Keeps the server's copy in step with this device. The game saves to the device as it
 * always has; this looks every few seconds whether anything has changed, and sends it.
 */

interface SyncState {
  /** `here`: on this device only. `away`: signed in, but the server can't be reached. */
  status: 'here' | 'saved' | 'saving' | 'away'
}

export const useSyncStore = create<SyncState>()(() => ({ status: 'here' }))
const tell = (status: SyncState['status']) => {
  if (useSyncStore.getState().status !== status) useSyncStore.setState({ status })
}

const EVERY = 2500
let sending = false

async function send(leaving = false): Promise<void> {
  const step = readStep()
  if (!step || sending) return
  const save = readSave()
  const text = JSON.stringify(save)
  if (text === step.save) return tell('saved')
  sending = true
  tell('saving')
  try {
    const response = await fetch('/api/garden', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ save, tag: step.tag || null }),
      keepalive: leaving,
    })
    if (response.ok) {
      const { tag } = (await response.json()) as { tag: string }
      writeStep({ ...step, tag, save: text })
      return tell('saved')
    }
    if (response.status !== 409) return tell('away')

    // Another device wrote first. Put the two together; the next look sends the result.
    const kept = (await response.json()) as { save: unknown; tag: string } | null
    if (!kept) return tell('away')
    const theirs = tidy(kept.save)
    const both = merge(readSave(), theirs)
    writeStep({ ...step, tag: kept.tag, save: JSON.stringify(theirs) })
    if (both.story.life !== save.story.life) {
      writeSave(both)
      return window.location.reload()
    }
    useStoryStore.setState({ done: both.story.done as never, seen: both.story.seen, work: both.story.work })
    takeInBuilds(both.builds)
  } catch {
    tell('away')
  } finally {
    sending = false
  }
}

/** Starts keeping the garden safe, if anyone is signed in. Returns a way to stop. */
export function startSync(): () => void {
  if (JUMP > 0 || !readStep()) return () => {}
  void send()
  const timer = setInterval(() => void send(), EVERY)
  // The last moment a phone gives a page before putting it away.
  const leave = () => document.visibilityState === 'hidden' && void send(true)
  document.addEventListener('visibilitychange', leave)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', leave)
  }
}

/** Sends whatever is left, then leaves nothing on this device. */
export async function signOut() {
  await send()
  await fetch('/api/session', { method: 'DELETE' }).catch(() => {})
  forgetEveryone()
  window.location.replace('/')
}
