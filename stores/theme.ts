import { defineStore } from 'pinia'

export const useThemeStore = defineStore('theme', () => {
  const isDark = ref(false)
  const primaryColor = ref('#0ea5e9')

  const toggleTheme = () => {
    isDark.value = !isDark.value
    updateTheme()
  }

  const setTheme = (dark: boolean) => {
    isDark.value = dark
    updateTheme()
  }

  const updateTheme = () => {
    if (typeof document === 'undefined') return
    
    if (isDark.value) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    
    localStorage.setItem('theme', JSON.stringify({
      isDark: isDark.value,
      primaryColor: primaryColor.value
    }))
  }

  const loadTheme = () => {
    if (typeof window === 'undefined') return
    
    try {
      const stored = localStorage.getItem('theme')
      if (stored) {
        const theme = JSON.parse(stored)
        isDark.value = theme.isDark
        primaryColor.value = theme.primaryColor || '#0ea5e9'
      } else {
        // Default to system preference
        isDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches
      }
      updateTheme()
    } catch (error) {
      console.error('Failed to load theme:', error)
    }
  }

  return {
    isDark,
    primaryColor,
    toggleTheme,
    setTheme,
    loadTheme
  }
})