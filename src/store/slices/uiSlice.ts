import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Theme } from '../../shared/types'
import { applyDarkClass } from '../../shared/utils'

interface UIState { sidebarOpen: boolean; theme: Theme }

const saved = (typeof localStorage !== 'undefined' ? localStorage.getItem('theme') as Theme : null) || 'light'
const initialState: UIState = { sidebarOpen: true, theme: saved }

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (s) => { s.sidebarOpen = !s.sidebarOpen },
    setTheme: (s, a: PayloadAction<Theme>) => {
      s.theme = a.payload
      localStorage.setItem('theme', a.payload)
      applyDarkClass(a.payload)
    },
  },
})

export const { toggleSidebar, setTheme } = uiSlice.actions
export default uiSlice.reducer
