export const HEART = 'M10 17.5C4.2 13.4 1.5 10.3 1.5 6.9 1.5 4.2 3.5 2.5 5.9 2.5c1.7 0 3.2.9 4.1 2.4.9-1.5 2.4-2.4 4.1-2.4 2.4 0 4.4 1.7 4.4 4.4 0 3.4-2.7 6.5-8.5 10.6Z'

/** Marks out of three, as hearts. */
export function Hearts({ won, of = 3 }: { won: number; of?: number }) {
  return (
    <span className="hearts" role="img" aria-label={`${won} of ${of} hearts`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" data-won={i < won} aria-hidden="true">
          <path d={HEART} />
        </svg>
      ))}
    </span>
  )
}
