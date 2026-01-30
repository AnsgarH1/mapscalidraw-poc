/**
 * useTheme hook - Manages application theme (light/dark mode).
 *
 * Persists theme preference to localStorage and syncs with system preference.
 * Applies the 'dark' class to the document root for Tailwind CSS dark mode.
 */

import { useCallback, useEffect, useState } from 'react'

import { useMapStore } from '@/stores'

export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'mapscalidraw-theme'

/**
 * Get the initial theme from localStorage or system preference.
 */
const getInitialTheme = (): Theme => {
  // Check localStorage first
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') {
      return stored
    }
  }
  catch (e) {
    console.error('Failed to read theme from localStorage:', e)
  }

  // Fall back to system preference
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  return 'light'
}

/**
 * Apply theme to document root (adds/removes 'dark' class).
 */
const applyThemeToDocument = (theme: Theme): void => {
  if (typeof document !== 'undefined') {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    }
    else {
      document.documentElement.classList.remove('dark')
    }
  }
}

export interface UseThemeReturn {
  /** Current theme */
  theme: Theme
  /** Set theme explicitly */
  setTheme: (theme: Theme) => void
  /** Toggle between light and dark */
  toggleTheme: () => void
  /** Whether current theme is dark */
  isDark: boolean
}

/**
 * Hook to manage application theme.
 *
 * Usage:
 * ```tsx
 * const { theme, toggleTheme, isDark } = useTheme()
 * ```
 */
export const useTheme = (): UseThemeReturn => {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme)
  const syncStyleWithTheme = useMapStore(state => state.syncStyleWithTheme)

  // Apply theme to document on mount and when theme changes
  useEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  // Listen for system preference changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia)
      return

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const handleChange = (e: MediaQueryListEvent) => {
      // Only auto-switch if user hasn't set a preference
      const stored = localStorage.getItem(STORAGE_KEY)
      if (!stored) {
        setThemeState(e.matches ? 'dark' : 'light')
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme)
    try {
      localStorage.setItem(STORAGE_KEY, newTheme)
    }
    catch (e) {
      console.error('Failed to save theme to localStorage:', e)
    }
  }, [])

  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    // Only sync tile server with theme when explicitly toggling
    syncStyleWithTheme(newTheme)
  }, [theme, setTheme, syncStyleWithTheme])

  return {
    theme,
    setTheme,
    toggleTheme,
    isDark: theme === 'dark',
  }
}
