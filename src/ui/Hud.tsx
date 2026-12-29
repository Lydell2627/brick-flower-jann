import { useViewStore } from '../state/viewStore'

export function Hud({ title }: { title: string }) {
  const resetView = useViewStore((state) => state.resetView)
  return (
    <div className="hud">
      <h1>{title}</h1>
      <button type="button" className="button" onClick={resetView}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
        </svg>
        Reset view
      </button>
    </div>
  )
}
