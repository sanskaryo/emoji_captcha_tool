'use client'

import dynamic from 'next/dynamic'

const ThemeToggle = dynamic(() => import('@/components/ThemeToggle'), { ssr: false })

export default function ClientThemeToggle() {
  return <ThemeToggle />
}
