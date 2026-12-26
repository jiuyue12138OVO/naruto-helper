export type Theme = 'dark' | 'warm'

export const THEME_STORAGE_KEY = 'naruto_theme'

export function getStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'warm' || stored === 'light') return 'warm'
  } catch {
    // 忽略读取失败
  }
  return 'dark'
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('warm', theme === 'warm')
  root.style.colorScheme = theme === 'warm' ? 'light' : 'dark'
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // 忽略写入失败
  }
}
