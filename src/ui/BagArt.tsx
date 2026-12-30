/** A paper bag with its number on the front. The strip along the top tears off. */
export function BagArt({ number }: { number: number }) {
  return (
    <svg className="bag-art" viewBox="0 0 120 144" aria-hidden="true">
      <path
        className="bag-paper"
        d="M10 30 16 24l7 6 7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 4-4c1 32-2 62 1 104 0 5-3 9-8 9-28 2-60 1-88-1-5 0-8-4-8-9 3-40-1-70 0-100Z"
      />
      {/* Creases: light catching one side of each fold. */}
      <path className="bag-crease" d="M11 44c30 6 66 5 97-2M20 141c5-15 6-27 4-42M98 141c-6-13-6-24-3-38" />
      <path className="bag-shine" d="M30 52 24 96l12-22zM92 58l6 40-14-20zM40 126l34 5-20-14z" />
      <path className="bag-shade" d="M10 128c28 5 70 5 99 0v7c0 5-3 9-8 9-28 2-60 1-88-1-5 0-8-4-8-9z" />
      <path
        className="bag-strip"
        d="M10 30 16 24l7 6 7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 7-6 7 6 4-4V8c0-3-2-5-5-5-32-2-64-1-93 0-3 0-5 2-5 5z"
      />
      <text x="60" y="104" textAnchor="middle">
        {number}
      </text>
    </svg>
  )
}
