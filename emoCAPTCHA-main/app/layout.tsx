import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Pacifico } from 'next/font/google'
import { Analytics } from '@vercel/analytics/react'
import './globals.css'
import './animations.css'
import ClientThemeToggle from '@/components/ClientThemeToggle'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })
const pacifico = Pacifico({ variable: '--font-pacifico', weight: '400', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Emoji Match Captcha — Fun Human Verification',
  description:
    'CAPTCHA-like authentication: mimic a shown emoji with your face to pass verification. On-device (MediaPipe) or Gemini Vision scoring.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `
            (function() {
              try {
                const storedTheme = localStorage.getItem('theme');
                if (storedTheme === 'dark') {
                  document.documentElement.classList.add('dark');
                  document.documentElement.classList.remove('light');
                } else if (storedTheme === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                } else {
                  // Check system preference
                  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  if (prefersDark) {
                    document.documentElement.classList.add('dark');
                    document.documentElement.classList.remove('light');
                    localStorage.setItem('theme', 'dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light');
                    localStorage.setItem('theme', 'light');
                  }
                }
              } catch (e) {
                // Fallback to light mode
                document.documentElement.classList.remove('dark');
                document.documentElement.classList.add('light');
              }
            })();
          `
        }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${pacifico.variable} antialiased bg-white dark:bg-slate-950 text-slate-900 dark:text-white`}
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
