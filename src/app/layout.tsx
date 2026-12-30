import '@fontsource-variable/caveat/wght.css'
import '@fontsource-variable/nunito/wght.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'A garden for you',
  description: 'It has forgotten nearly everything, and it’s been waiting for someone exactly like you.',
  // Made for one person. It has no business in search results.
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fdeef2',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
