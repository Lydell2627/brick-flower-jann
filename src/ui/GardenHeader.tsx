import { heartCount, useIsDone, useNextTask, useStoryStore } from '../state/storyStore'
import { useGardenStore } from '../state/gardenStore'
import { useViewStore } from '../state/viewStore'
import { CHAPTERS, chapterOf } from '../story/chapters'
import { Company } from './Company'
import { Icon } from './Icon'
import { Hearts } from './Hearts'
import { SoundButton } from './SoundButton'

/** Where you are in the story, and the way to the journal. */
export function GardenHeader() {
  const awake = useIsDone('scene:wake')
  const settled = useGardenStore((state) => state.settled)
  const next = useNextTask()
  const done = useStoryStore((state) => state.done)
  const { won } = heartCount(done)
  return (
    <header className="garden-header" data-quiet={!settled}>
      {!awake && (
        <h1>
          <Company />
        </h1>
      )}
      {awake && (
        <>
          <button
            type="button"
            className="round-button"
            aria-label="Open the journal"
            title="The journal"
            onClick={() => useViewStore.getState().showScreen('journal')}
          >
            <Icon name="book" />
          </button>
          <h1>
            {next ? CHAPTERS[chapterOf(next)]!.title : 'Your garden'}
            <small>
              <Hearts won={1} of={1} /> {won}
            </small>
            <Company />
          </h1>
        </>
      )}
      <SoundButton />
    </header>
  )
}
