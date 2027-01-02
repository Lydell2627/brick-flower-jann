/*
 * The honey jars. Eleven of twelve weigh the same. One is a fake: a little too heavy or a
 * little too light. The scales can be used as often as anybody likes.
 *
 * The scales are not left to luck. Nothing is decided in advance: each time they answer in
 * whichever way leaves the most possibilities open, so only real reasoning gets there.
 */

export const JARS = 12
/** The fewest weighings that always find it, however unhelpful the scales are. */
export const FEWEST = 3

export interface Suspect {
  jar: number
  heavy: boolean
}
export type Tilt = 'left' | 'level' | 'right'

export const everySuspect = (): Suspect[] =>
  Array.from({ length: JARS }, (_, jar) => [{ jar, heavy: true }, { jar, heavy: false }]).flat()

export function tiltFor({ jar, heavy }: Suspect, left: readonly number[], right: readonly number[]): Tilt {
  if (left.includes(jar)) return heavy ? 'left' : 'right'
  if (right.includes(jar)) return heavy ? 'right' : 'left'
  return 'level'
}

/** Weighs jars and answers as unhelpfully as the facts allow. */
export function weigh(suspects: readonly Suspect[], left: readonly number[], right: readonly number[]): { tilt: Tilt; suspects: Suspect[] } {
  const answers = (['level', 'left', 'right'] as const).map((tilt) => ({
    tilt,
    suspects: suspects.filter((suspect) => tiltFor(suspect, left, right) === tilt),
  }))
  return answers.reduce((worst, answer) => (answer.suspects.length > worst.suspects.length ? answer : worst))
}
