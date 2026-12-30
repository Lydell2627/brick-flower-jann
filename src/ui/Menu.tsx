import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSoundStore } from '../state/soundStore'
import { Icon } from './Icon'

/** Everything that isn't needed every minute: music, sounds, and whatever the screen adds. */
export function Menu({ children }: { children?: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const { muted, music, toggleSounds, toggleMusic } = useSoundStore()
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close()
    }
    const escape = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') close()
    }
    window.addEventListener('pointerdown', outside, true)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('pointerdown', outside, true)
      window.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div className="menu" ref={root}>
      <button type="button" className="round-button" aria-label="Menu" title="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="more" />
      </button>
      {open && (
        <div className="menu-panel">
          {children?.(close)}
          <button type="button" role="switch" aria-checked={music} onClick={toggleMusic}>
            <Icon name="music" />
            Music
            <i />
          </button>
          <button type="button" role="switch" aria-checked={!muted} onClick={toggleSounds}>
            <Icon name="sound" />
            Sounds
            <i />
          </button>
        </div>
      )}
    </div>
  )
}
