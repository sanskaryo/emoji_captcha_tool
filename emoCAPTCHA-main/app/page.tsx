'use client';

import EmoCaptcha from '../components/EmoCaptcha'
import { useState } from 'react';

export default function Home() {
  const [isVerified, setIsVerified] = useState(false);

  return (
    <div className="min-h-screen w-full bg-gray-50 dark:bg-slate-900">
      <div className="w-full max-w-6xl mx-auto py-8 px-4">
        <header className="mb-8 flex flex-col items-center text-center">
          <h1 className="text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
            emoCAPTCHA
          </h1>
          <p className="mt-3 text-lg text-slate-600 dark:text-slate-300">
            Match the emoji with your face to prove you&apos;re human.
          </p>
        </header>

        <EmoCaptcha onVerified={() => setIsVerified(true)} />

        {isVerified && (
          <div className="w-full max-w-5xl mx-auto mt-8 p-4 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 border border-emerald-300 dark:border-emerald-700/30 text-center">
            <p className="font-semibold text-emerald-800 dark:text-emerald-200">
              ✅ Verification successful! You can now proceed.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
