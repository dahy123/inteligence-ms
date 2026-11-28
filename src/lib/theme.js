import { useEffect, useState } from 'react'

export const THEME_STORAGE_KEY = 'smart-capital-theme'
const THEME_COLORS = { dark: '#050a14', light: '#f2f5fa' }

export function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Private browsing: the choice just isn't remembered.
  }
  window.dispatchEvent(new CustomEvent('smart-capital-theme', { detail: theme }))
}

export function useTheme() {
  const [theme, setTheme] = useState(currentTheme)
  useEffect(() => {
    const sync = () => setTheme(currentTheme())
    window.addEventListener('smart-capital-theme', sync)
    return () => window.removeEventListener('smart-capital-theme', sync)
  }, [])
  return [theme, () => applyTheme(theme === 'light' ? 'dark' : 'light')]
}
