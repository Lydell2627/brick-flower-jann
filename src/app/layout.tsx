import '@fontsource-variable/caveat/wght.css'
import '@fontsource-variable/nunito/wght.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './globals.css'

export const metadata: Metadata = {
  title: 'Our garden',
  description: 'It has forgotten nearly everything, and it’s been waiting for the two of us.',
  // On an iPhone's home screen or in a Mac's Dock it opens like an app, without the browser round it.
  appleWebApp: { capable: true, title: 'Our garden', statusBarStyle: 'black-translucent' },
  // Made for two people. It has no business in search results.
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
