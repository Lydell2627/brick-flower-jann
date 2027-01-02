import { Color, Vector3, type IUniform } from 'three'
import { hourOf, type Hour } from '../state/hour'
import type { Hearts } from '../state/storyStore'
import { air } from './air'
import { growth } from './growth'
import { SUN } from './land'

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
  /** How much of the night sky there is: the moon and the Milky Way. */
  night: number
  /** Where the light comes from. */
  from: Vector3
}

const SUNWARD = new Vector3(...SUN)
/** The moon stands over the middle of the path, where everybody can see it. */
const MOONWARD = new Vector3(-0.15, 0.3, -0.94).normalize()
/** Lower than it will be later, and further round. */
const DAWNWARD = new Vector3(0.3, 0.17, -0.94).normalize()

const lit = (hex: string, strength = 1) => new Color(hex).multiplyScalar(strength)

const MOODS = {
  grey: {
    sun: lit('#cfd0ca', 1.05), sky: lit('#b7bfc2', 1.15), earth: lit('#77786e', 0.62), haze: lit('#b4b9b8'), glare: lit('#c6c8c4'),
    low: lit('#b1b8ba'), high: lit('#8f989d'), band: lit('#000000'), disc: 0.05, sunny: 0, colour: 0.14, dark: 0, night: 0, from: SUNWARD,
  },
  golden: {
    sun: lit('#ffcf8a', 2.9), sky: lit('#b4cbd6', 0.95), earth: lit('#7d8a4a', 0.6), haze: lit('#cbd3c3'), glare: lit('#ffd995', 1.2),
    low: new Color(0.4, 0.62, 0.78), high: new Color(0.11, 0.31, 0.55), band: new Color(1, 0.74, 0.46), disc: 1, sunny: 1, colour: 1, dark: 0, night: 0, from: SUNWARD,
  },
  dusk: {
    sun: lit('#ff9a66', 1.25), sky: lit('#7d86c4', 0.78), earth: lit('#4a5470', 0.5), haze: lit('#8a83b4', 0.72), glare: lit('#ff9d78', 0.95),
    low: new Color(0.3, 0.26, 0.5), high: new Color(0.035, 0.05, 0.2), band: new Color(1, 0.42, 0.3), disc: 0.3, sunny: 0.32, colour: 0.95, dark: 1, night: 0, from: SUNWARD,
  },
  night: {
    sun: lit('#a9bdf2', 1.15), sky: lit('#4c5ba6', 0.62), earth: lit('#27345c', 0.55), haze: lit('#3b487f', 0.6), glare: lit('#93a8e6', 0.62),
    low: new Color(0.075, 0.1, 0.25), high: new Color(0.008, 0.014, 0.065), band: new Color(0.14, 0.19, 0.42), disc: 0, sunny: 0.22, colour: 0.86, dark: 1, night: 1, from: MOONWARD,
  },
  dawn: {
    sun: lit('#ffb79a', 2.3), sky: lit('#cbbfe4', 0.95), earth: lit('#80795f', 0.6), haze: lit('#e8cbd4', 0.96), glare: lit('#ffcfa8', 1.18),
    low: new Color(0.74, 0.62, 0.8), high: new Color(0.22, 0.34, 0.62), band: new Color(1, 0.58, 0.52), disc: 0.8, sunny: 0.86, colour: 1, dark: 0.08, night: 0, from: DAWNWARD,
  },
} satisfies Record<Hour, Mood>

/** The light the story calls for. */
export const moodFor = (done: Done, sunBack: boolean): Mood => MOODS[hourOf(done, sunBack)]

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
  nudge(air.uNight, mood.night)
  air.uSun.value.lerp(mood.from, share).normalize()
  air.uLamps.value = growth.lamps.value * air.uDark.value
  air.uWood.value = growth.orchard.value * 0.55 + growth.oak.value * 0.45
}
