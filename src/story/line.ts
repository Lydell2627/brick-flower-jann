import { personal, fill } from './personal'

/* What the guide says depends on who the guide turned out to be, and on who is listening. */

export type Kind = 'panda' | 'butterfly' | 'red-panda' | 'bunny' | 'kitten' | 'bee'

/** The same thing said by different animals. `any` is for whoever has nothing of their own to say. */
export type Line =
  | string
  | ({ any: string } & Partial<Record<Kind, string>> & {
        /** Said to somebody with the same name as the guide. */
        self?: string
      })

export interface Animal {
  /** "a panda" */
  one: string
  /** "panda", as in "a very small panda" */
  name: string
  /** "Pandas" */
  many: string
  /** Said about it when it is being chosen. */
  about: string
}

export const ANIMALS: Record<Kind, Animal> = {
  panda: { one: 'a panda', name: 'panda', many: 'Pandas', about: 'Mostly hugs. The rest is snacks.' },
  butterfly: { one: 'a butterfly', name: 'butterfly', many: 'Butterflies', about: 'Can’t sit still. Always comes back to you.' },
  'red-panda': { one: 'a red panda', name: 'red panda', many: 'Red pandas', about: 'Small, warm, and definitely not asleep just now.' },
  bunny: { one: 'a bunny', name: 'bunny', many: 'Bunnies', about: 'All ears, and every one of them is for you.' },
  kitten: { one: 'a kitten', name: 'kitten', many: 'Kittens', about: 'Acts as if it doesn’t care. Cares enormously.' },
  bee: { one: 'a bee', name: 'bee', many: 'Bees', about: 'Busy, loyal, and a little bit fuzzy.' },
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Whether somebody has the very name the guide goes by. */
export const isNamesake = (name: string) => name !== '' && sameName(name, personal.guide)

/** What a line comes to, said by this animal to whoever is playing. */
export function told(line: Line, kind: Kind): string {
  const { one, name, many } = ANIMALS[kind]
  const text = typeof line === 'string' ? line : ((isNamesake(personal.name) ? line.self : undefined) ?? line[kind] ?? line.any)
  return fill(text).replaceAll('{a kind}', one).replaceAll('{kind}', name).replaceAll('{Kinds}', many)
}
