import { useSoundStore } from '../state/soundStore'
import { Icon } from './Icon'

export function SoundButton() {
  const { muted, toggle } = useSoundStore()
  return (
    <button
      type="button"
      className="round-button"
      aria-label="Sound"
      aria-pressed={!muted}
      title={muted ? 'Sound off' : 'Sound on'}
      onClick={toggle}
    >
      <Icon name={muted ? 'muted' : 'sound'} />
    </button>
  )
}
