const waiting = new Set<() => void>()
let running = false

function next() {
  const [task] = waiting
  running = task !== undefined
  if (!task) return
  waiting.delete(task)
  task()
  setTimeout(next)
}

/**
 * Runs slow little jobs, such as taking pictures, one per turn of the event loop, so the
 * page can draw and respond in between. Returns a way to call the job off.
 */
export function inTurn(task: () => void): () => void {
  waiting.add(task)
  if (!running) {
    running = true
    setTimeout(next)
  }
  return () => void waiting.delete(task)
}
