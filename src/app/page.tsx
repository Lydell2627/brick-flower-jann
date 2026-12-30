'use client'

import dynamic from 'next/dynamic'

// The game needs WebGL and localStorage, so all of it only ever runs in the browser.
const Front = dynamic(() => import('../ui/Front'), {
  ssr: false,
  loading: () => <main className="front" />,
})

export default function Page() {
  return <Front />
}
