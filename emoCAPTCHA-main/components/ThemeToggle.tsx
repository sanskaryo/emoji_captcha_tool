'use client'

import { useEffect, useState } from 'react'

import React from 'react'

export default function ThemeToggle(): React.ReactElement {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return document.documentElement.classList.contains('dark')
  })

  useEffect(() => {
    try {
      const saved = localStorage.getItem('theme')
      if (saved === 'dark') {
        document.documentElement.classList.add('dark')
        setIsDark(true)
      } else if (saved === 'light') {
        document.documentElement.classList.remove('dark')
        setIsDark(false)
      }
    } catch {
      // ignore
    }
  }, [])

  const toggle = () => {
    const nowDark = document.documentElement.classList.toggle('dark')
    try {
      localStorage.setItem('theme', nowDark ? 'dark' : 'light')
    } catch {
      // ignore
    }
    setIsDark(nowDark)
  }

  return (
    <button
      type="button"
      aria-pressed={isDark}
      className="theme-toggle-btn"
      onClick={toggle}
      title={isDark ? 'Switch to light' : 'Switch to dark'}
    >
      {isDark ? '🌙' : '🌞'}
    </button>
  )
}
