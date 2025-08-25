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
      // Check local storage first
      const savedTheme = localStorage.getItem('theme')
      
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark')
        document.documentElement.classList.remove('light')
        setIsDark(true)
      } else if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark')
        document.documentElement.classList.add('light')
        setIsDark(false)
      } else {
        // If no saved theme, check system preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        if (prefersDark) {
          document.documentElement.classList.add('dark')
          document.documentElement.classList.remove('light')
          setIsDark(true)
          localStorage.setItem('theme', 'dark')
        } else {
          document.documentElement.classList.remove('dark')
          document.documentElement.classList.add('light')
          setIsDark(false)
          localStorage.setItem('theme', 'light')
        }
      }
    } catch {
      // Fallback to light mode if localStorage is not available
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
      setIsDark(false)
    }
  }, [])

  const toggle = () => {
    const nowDark = !isDark
    
    if (nowDark) {
      document.documentElement.classList.add('dark')
      document.documentElement.classList.remove('light')
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
    }
    
    try {
      localStorage.setItem('theme', nowDark ? 'dark' : 'light')
    } catch {
      // ignore localStorage errors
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
