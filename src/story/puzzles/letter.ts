import { seeded } from '../../models/pile'

/* The letter. Every kind of flower stands for one letter of the alphabet. */

export const lettersOf = (secret: string) => [...new Set(secret.toUpperCase().replace(/[^A-Z]/g, ''))]

/** Which flower stands for which letter: always the same for the same secret. */
export function cipherOf(secret: string): Map<string, number> {
  const random = seeded(`cipher ${secret}`)
  const letters = lettersOf(secret)
  const flowers = letters.map((_, i) => i)
  for (let i = flowers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[flowers[i], flowers[j]] = [flowers[j]!, flowers[i]!]
  }
  return new Map(letters.map((letter, i) => [letter, flowers[i]!]))
}

/** The secret as words of flowers. Anything that is not a letter is kept as it is. */
export function encode(secret: string): (number | string)[][] {
  const cipher = cipherOf(secret)
  return secret
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [...word].map((letter) => cipher.get(letter) ?? letter))
}

/** Whether every flower has been given its right letter. */
export const isRead = (secret: string, guesses: Readonly<Record<number, string>>) =>
  [...cipherOf(secret)].every(([letter, flower]) => guesses[flower] === letter)
