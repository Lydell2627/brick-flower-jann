/**
 * Longest step the garden takes in one frame, so a stutter never skips part of a scene.
 * `?step=0.5` in the address lets slow machines, such as test browsers, keep up.
 */
const LONGEST = Number(new URLSearchParams(window.location.search).get('step')) || 0.05

export const tick = (delta: number) => Math.min(delta, LONGEST)
