'use client';

import EmoCaptcha from '../components/EmoCaptcha'
import { useState } from 'react';

export default function Home() {
  const [isVerified, setIsVerified] = useState(false);

  return (
    <div className="min-h-screen w-full bg-gray-50 dark:bg-slate-950 transition-colors duration-200 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute top-0 left-0 w-full h-[70vh] bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5 pointer-events-none"></div>
      <div className="absolute -top-20 -left-20 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>
      
      <div className="w-full max-w-6xl mx-auto py-8 px-4 relative z-10">
        <header className="mb-8 flex flex-col items-center text-center fade-in-up">
          <h1 className="text-5xl font-bold tracking-tight text-slate-900 dark:text-white bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-400 dark:to-purple-400">
            Making Captcha Fun
          </h1>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-300 max-w-2xl">
            A modern, fun and accessible way to verify you&apos;re human by matching facial expressions with emojis.
          </p>
        </header>

        <EmoCaptcha onVerified={() => setIsVerified(true)} />

        {isVerified && (
          <div className="w-full max-w-5xl mx-auto mt-8 p-6 rounded-xl bg-gradient-to-r from-emerald-50 to-emerald-100 dark:from-emerald-900/30 dark:to-emerald-800/20 border border-emerald-200 dark:border-emerald-700/30 text-center shadow-lg animate-fade-in-up transition-all duration-300">
            <div className="flex items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-800/40 flex items-center justify-center">
                <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="font-semibold text-lg text-emerald-800 dark:text-emerald-200">
                Verification successful! You can now proceed.
              </p>
            </div>
          </div>
        )}

        <footer className="mt-20 text-center text-sm text-slate-500 dark:text-slate-400">
          <p>Powered by MediaPipe Face Landmark Detection and Next.js</p>
          <p className="mt-1">© {new Date().getFullYear()} Emoji Match Captcha - A Human Verification Solution</p>
        </footer>
      </div>
    </div>
  )
}
