import { useEffect, useState } from 'react'

/**
 * Whether nothing has worked for a while: a long time without getting anywhere, or
 * several mistakes in a row. `progress` starts it over whenever it changes.
 */
export function useStuck(progress: unknown, mistakes: number, { seconds, inARow }: { seconds: number; inARow: number }): boolean {
  const [since, setSince] = useState({ progress, mistakes })
  const [late, setLate] = useState(false)
  if (since.progress !== progress) {
    setSince({ progress, mistakes })
    setLate(false)
  }
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), seconds * 1000)
    return () => clearTimeout(timer)
  }, [progress, seconds])
  return late || mistakes - since.mistakes >= inARow
}
