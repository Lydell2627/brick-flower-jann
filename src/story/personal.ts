/*
 * The parts of the story that are meant for one person.
 *
 * Set them as environment variables (in Vercel: Settings, Environment Variables) so they
 * stay out of the public repository. Anyone who digs through the finished site's code can
 * still read them, so keep them sweet rather than secret.
 */

const said = (value: string | undefined, otherwise: string) => value?.trim() || otherwise

export const personal = {
  /** What Pip calls her. Leave empty and Pip manages without. */
  name: said(process.env.NEXT_PUBLIC_STORY_NAME, ''),
  /** Who the gardener turns out to be. */
  from: said(process.env.NEXT_PUBLIC_STORY_FROM, 'The gardener'),
  /** The sentence hidden in the last puzzle. Letters, spaces and simple punctuation; 25 to 60 letters works best. */
  secret: said(process.env.NEXT_PUBLIC_STORY_SECRET, 'Every garden is a love letter written slowly'),
  /** The note at the very end. */
  letter: said(
    process.env.NEXT_PUBLIC_STORY_LETTER,
    'I never needed a garden. I wanted to find out what would happen if I gave one to the person who always asks one more question. You looked closely, you got things wrong, you kept going, and look: everything grew. It was always going to be you.',
  ),
}
