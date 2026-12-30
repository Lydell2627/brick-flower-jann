import { savePicture } from '../scene/picture'
import { useBuildStore, useFlower, useLevels } from '../state/buildStore'
import { useViewStore } from '../state/viewStore'
import { Icon } from './Icon'

/** Takes the tray's place once every block is on. */
export function Finish() {
  const flower = useFlower()
  const next = useLevels().find((level) => level.flower.level === flower.level + 1)?.flower
  const { openLevel } = useBuildStore.getState()
  const { showScreen } = useViewStore.getState()
  return (
    <div className="finish">
      <p>
        <strong>{flower.name} is built</strong>
        {next ? `Level ${next.level} is open: ${next.name}, ${next.pieces.length} blocks` : 'That was the last level'}
      </p>
      <div className="finish-actions">
        <button type="button" className="button" onClick={() => void savePicture(flower.name)}>
          <Icon name="picture" />
          Save picture
        </button>
        {next ? (
          <button type="button" className="button primary" onClick={() => openLevel(next)}>
            Next level
            <Icon name="forward" />
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => showScreen('levels')}>
            All levels
          </button>
        )}
      </div>
    </div>
  )
}
