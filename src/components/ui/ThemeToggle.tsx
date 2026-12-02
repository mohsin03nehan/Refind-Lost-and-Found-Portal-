import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'

type Theme = 'light' | 'dark'

/** localStorage key shared with the no-flash inline script in index.html. */
export const THEME_STORAGE_KEY = 'refind-theme'

function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') return stored
  } catch {
    // Storage unavailable (private mode etc.) — fall through to system.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

interface ThemeToggleProps {
  /**
   * 'light' — button styled for navy bars (navbar, admin sidebar).
   * 'dark' — button styled for light surfaces (dashboard sidebar).
   */
  tone?: 'light' | 'dark'
  className?: string
}

/**
 * Dark/light mode toggle. Flips the `.dark` class on <html> (Tailwind
 * v4 class-based dark mode) and persists the choice in localStorage.
 * First visit follows the system preference.
 */
export function ThemeToggle({ tone = 'light', className = '' }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Non-fatal: the toggle still works for this session.
    }
  }, [theme])

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
        tone === 'light'
          ? 'text-white/85 hover:bg-white/10 hover:text-white'
          : 'text-navy hover:bg-navy/5 hover:text-navy dark:text-slate-200 dark:hover:bg-white/10 dark:hover:text-white'
      } ${className}`}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  )
}
