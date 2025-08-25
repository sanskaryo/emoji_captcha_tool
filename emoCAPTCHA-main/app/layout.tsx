import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Pacifico } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import './globals.css'
import ClientThemeToggle from '@/components/ClientThemeToggle'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })
const pacifico = Pacifico({ variable: '--font-pacifico', weight: '400', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'emoCAPTCHA — Emotion + Emoji CAPTCHA',
  description:
    'CAPTCHA-like authentication: mimic a shown emoji with your face to pass verification. On-device (MediaPipe) or Gemini Vision scoring.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${pacifico.variable} antialiased`}
      >
        <header className="site-header">
          <div className="site-inner container">
            <div className="hero-title">Emoji Match Captcha</div>
            <div>
              <ClientThemeToggle />
            </div>
          </div>
        </header>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
