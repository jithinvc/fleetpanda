import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
type Role = 'admin'|'driver'
interface AuthState { role: Role }
const initialState: AuthState = { role: 'admin' }
const authSlice = createSlice({ name:'auth', initialState, reducers: {
  setRole: (s, a: PayloadAction<Role>) => { s.role = a.payload },
}})
export const { setRole } = authSlice.actions
export default authSlice.reducer
