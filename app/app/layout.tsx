import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import { BRAND } from '@/brand'
import './globals.css'
import './screen.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' })

export const metadata: Metadata = {
  title: `${BRAND.name} · Proposals`,
  description: 'Interactive client growth proposals.',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${display.variable}`} suppressHydrationWarning>
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
