import { useState, useEffect, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from '../../store'
import { setTheme } from '../../store/slices/uiSlice'

export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector = <T>(selector: (state: RootState) => T) => useSelector(selector)

export function useBreakpoint() {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  const [isTablet, setIsTablet] = useState(window.innerWidth < 1024)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const handler = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        setIsMobile(window.innerWidth < 768)
        setIsTablet(window.innerWidth < 1024)
      }, 100)
    }
    window.addEventListener('resize', handler)
    return () => { window.removeEventListener('resize', handler); clearTimeout(timer) }
  }, [])
  return { isMobile, isTablet }
}

export function useTheme() {
  const dispatch = useAppDispatch()
  const theme = useAppSelector(s => s.ui.theme)
  const toggleTheme = useCallback(() => dispatch(setTheme(theme === 'light' ? 'dark' : 'light')), [dispatch, theme])
  return { theme, toggleTheme, isDark: theme === 'dark' }
}

export function useDebounce<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

export function useCountdown(resetKey?: unknown) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => { setSeconds(0) }, [resetKey])
  useEffect(() => {
    const t = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(t)
  }, [])
  return seconds
}
