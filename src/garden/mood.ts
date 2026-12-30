import { Color, type IUniform } from 'three'
import { nextTask, type Hearts } from '../state/storyStore'
import { CHAPTERS } from '../story/chapters'
import { air } from './air'
import { growth } from './growth'

type Done = Readonly<Record<string, Hearts>>

/* Light */

interface Mood {
  sun: Color
  sky: Color
  earth: Color
  haze: Color
  glare: Color
  low: Color
  high: Color
  band: Color
  /** Strength of the sun itself, of its rays, and of all colour. */
  disc: number
  sunny: number
  colour: number
  /** How dark it is, for lamps and fireflies. */
  dark: number
}

const lit = (hex: string, strength = 1) => new Color(hex).multiplyScalar(strength)

const MOODS = {
  grey: {
    sun: lit('#cfd0ca', 1.05), sky: lit('#b7bfc2', 1.15), earth: lit('#77786e', 0.62), haze: lit('#b4b9b8'), glare: lit('#c6c8c4'),
    low: lit('#b1b8ba'), high: lit('#8f989d'), band: lit('#000000'), disc: 0.05, sunny: 0, colour: 0.14, dark: 0,
  },
  golden: {
    sun: lit('#ffcf8a', 2.9), sky: lit('#b4cbd6', 0.95), earth: lit('#7d8a4a', 0.6), haze: lit('#cbd3c3'), glare: lit('#ffd995', 1.2),
    low: new Color(0.4, 0.62, 0.78), high: new Color(0.11, 0.31, 0.55), band: new Color(1, 0.74, 0.46), disc: 1, sunny: 1, colour: 1, dark: 0,
  },
  dusk: {
    sun: lit('#ff9a66', 1.25), sky: lit('#7d86c4', 0.78), earth: lit('#4a5470', 0.5), haze: lit('#8a83b4', 0.72), glare: lit('#ff9d78', 0.95),
    low: new Color(0.3, 0.26, 0.5), high: new Color(0.035, 0.05, 0.2), band: new Color(1, 0.42, 0.3), disc: 0.3, sunny: 0.32, colour: 0.95, dark: 1,
  },
} satisfies Record<string, Mood>

const EVENING = CHAPTERS.findIndex(({ title }) => title === 'The lanterns')

/** The light the story calls for: grey until the sundial, evening for the lanterns, then a last bright morning. */
export function moodFor(done: Done, sunBack: boolean): Mood {
  if (!sunBack) return MOODS.grey
  const next = nextTask(done)
  const chapter = next ? CHAPTERS.findIndex(({ tasks }) => tasks.includes(next)) : CHAPTERS.length
  return chapter >= EVENING && !done['build:grand-bouquet'] ? MOODS.dusk : MOODS.golden
}

/** Moves the light a share of the way towards a mood. */
export function lean(mood: Mood, share: number) {
  air.uSunColor.value.lerp(mood.sun, share)
  air.uSkyColor.value.lerp(mood.sky, share)
  air.uEarthColor.value.lerp(mood.earth, share)
  air.uHaze.value.lerp(mood.haze, share)
  air.uHazeSun.value.lerp(mood.glare, share)
  air.uSkyLow.value.lerp(mood.low, share)
  air.uSkyHigh.value.lerp(mood.high, share)
  air.uBand.value.lerp(mood.band, share)
  const nudge = (uniform: IUniform<number>, to: number) => {
    uniform.value += (to - uniform.value) * share
  }
  nudge(air.uDisc, mood.disc)
  nudge(air.uSunny, mood.sunny)
  nudge(air.uColour, mood.colour)
  nudge(air.uDark, mood.dark)
  air.uLamps.value = growth.lamps.value * air.uDark.value
  air.uWood.value = growth.orchard.value * 0.55 + growth.oak.value * 0.45
}
