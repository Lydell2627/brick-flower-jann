/**
 * How finely curves are cut. Parts seen close up are smooth; the same parts far away in
 * the garden get by with a fraction of the triangles.
 */
let share = 1

/** Builds something with only this share of the usual curve steps. */
export function atDetail<T>(detail: number, build: () => T): T {
  const before = share
  share = detail
  try {
    return build()
  } finally {
    share = before
  }
}

/** Steps to cut a curve into, given how many it has at full detail. */
export const steps = (full: number, least: number) => Math.min(full, Math.max(least, Math.round(full * share)))
