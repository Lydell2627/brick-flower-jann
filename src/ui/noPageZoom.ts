/** Somewhere to read, where zooming in on the page is a reasonable thing to want. */
const READING = '.journal, .puzzle'

/**
 * Keeps a pinch from zooming the page itself, on a trackpad or a screen. Zoomed in by
 * accident, half the controls are out of reach.
 */
export function noPageZoom(): () => void {
  const isReading = (event: Event) => event.target instanceof Element && event.target.closest(READING) !== null
  const stop = (event: Event) => {
    if (!isReading(event)) event.preventDefault()
  }
  const wheel = (event: WheelEvent) => {
    if (event.ctrlKey) stop(event)
  }
  const eager = { passive: false } as const
  document.addEventListener('gesturestart', stop, eager)
  document.addEventListener('gesturechange', stop, eager)
  document.addEventListener('wheel', wheel, eager)
  return () => {
    document.removeEventListener('gesturestart', stop)
    document.removeEventListener('gesturechange', stop)
    document.removeEventListener('wheel', wheel)
  }
}
