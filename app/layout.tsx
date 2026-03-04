import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'TALONS AI — 9-Engine Intelligence',
  description: 'Multi-provider AI chat with automatic fallback across 9 free LLM APIs. Zero downtime, always responding.',
  themeColor: '#030308',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="scanline" aria-hidden="true" />
        {children}
      </body>
    </html>
  )
}
