import { JUMP } from '../story/jump'
import { useTogetherStore } from './together'

/** Lets the garden get going before anything is fetched that isn't needed yet, in ms. */
const LATER = 6000

/**
 * Puts a copy of the whole game on the device. Everything has to be loaded once for that,
 * so the parts she hasn't reached are fetched too.
 */
export function keepForOffline(): () => void {
  if (process.env.NODE_ENV !== 'production' || JUMP > 0 || !('serviceWorker' in navigator)) return () => {}
  const timer = setTimeout(() => void keep().catch(() => {}), LATER)
  return () => clearTimeout(timer)
}

async function keep() {
  // With no connection the copy is what is running.
  if (navigator.onLine === false) return
  await import('../garden/Garden')
  await document.fonts.ready
  await navigator.serviceWorker.register('/sw.js')
  const { active } = await navigator.serviceWorker.ready
  // Asks the browser not to clear it away when space runs short.
  void navigator.storage?.persist?.().catch(() => {})

  const parts = performance
    .getEntriesByType('resource')
    .map(({ name }) => name)
    .filter((name) => name.startsWith(`${location.origin}/_next/static/`))
  const { port1, port2 } = new MessageChannel()
  port1.onmessage = ({ data }: MessageEvent<{ ready: boolean }>) => useTogetherStore.setState({ offline: data.ready })
  active?.postMessage({ keep: [...new Set(parts)] }, [port2])
}
