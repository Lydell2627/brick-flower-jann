import { keepPicture } from '../garden/Keepsake'
import { FLOWERS } from '../models'
import { useBuildStore } from '../state/buildStore'
import { useGardenStore, usePlanted } from '../state/gardenStore'
import { useViewStore } from '../state/viewStore'
import { Icon } from './Icon'
import { SoundButton } from './SoundButton'

/** What is written over the garden: where you are, and the way on. */
export function GardenControls() {
  const planted = usePlanted().length
  const { arriving, settled, closeUp, lookAt } = useGardenStore()
  const leave = (screen: 'levels' | 'build') => {
    keepPicture()
    useViewStore.getState().showScreen(screen)
  }
  const flower = FLOWERS.find(({ id }) => id === (closeUp ?? arriving))
  const newest = FLOWERS.find(({ id }) => id === arriving)
  const next = newest && FLOWERS[FLOWERS.indexOf(newest) + 1]

  const build = (level = next) => {
    if (level) useBuildStore.getState().openLevel(level)
    leave(level ? 'build' : 'levels')
  }

  return (
    <div className="garden-controls" data-quiet={!settled}>
      <header>
        <button type="button" className="round-button" aria-label="All levels" title="All levels" onClick={() => leave('levels')}>
          <Icon name="levels" />
        </button>
        <h1>
          Your garden
          <small>
            {planted} of {FLOWERS.length} flowers
          </small>
        </h1>
        <SoundButton />
      </header>
      {planted === 0 ? (
        <section className="garden-card">
          <p>
            <strong>Nothing planted yet</strong>
            Finish a flower and it will come and live here
          </p>
          <button type="button" className="button primary" onClick={() => leave('levels')}>
            Start building
          </button>
        </section>
      ) : closeUp && flower ? (
        <section className="garden-card" key={flower.id}>
          <p>
            <strong>{flower.name}</strong>
            {flower.pieces.length} blocks, and a meadow of its own
          </p>
          <button type="button" className="button" onClick={() => lookAt(null)}>
            Whole garden
          </button>
        </section>
      ) : (
        newest &&
        settled && (
          <section className="garden-card" key={newest.id}>
            <p role="status">
              <strong>{newest.name} is home</strong>
              {next ? `Next: ${next.name}, ${next.pieces.length} blocks` : 'Your garden is complete'}
            </p>
            {next && (
              <button type="button" className="button primary" onClick={() => build()}>
                Next level
                <Icon name="forward" />
              </button>
            )}
          </section>
        )
      )}
    </div>
  )
}
