'use client'

import dynamic from 'next/dynamic'

// The game needs WebGL and localStorage, so it only ever runs in the browser.
const Game = dynamic(() => import('../Game'), {
  ssr: false,
  loading: () => <p className="notice">Getting the bricks out…</p>,
})

export default function Page() {
  return <Game />
}
