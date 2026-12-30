/** Marks out of three, as petals. */
export function Petals({ won, of = 3 }: { won: number; of?: number }) {
  return (
    <span className="petals" role="img" aria-label={`${won} of ${of} petals`}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" data-won={i < won} aria-hidden="true">
          <path d="M10 2.5c4.3 2.7 6.3 6 5.3 9.7-.9 3.2-3 5.1-5.3 5.3-2.3-.2-4.4-2.1-5.3-5.3-1-3.7 1-7 5.3-9.7Z" />
        </svg>
      ))}
    </span>
  )
}
