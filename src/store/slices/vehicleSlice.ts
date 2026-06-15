import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
interface VehicleState { conflictError: string|null; selectedDate: string }
const today = new Date().toISOString().split('T')[0]
const initialState: VehicleState = { conflictError: null, selectedDate: today }
const vehicleSlice = createSlice({ name:'vehicles', initialState, reducers: {
  setConflictError: (s, a: PayloadAction<string|null>) => { s.conflictError = a.payload },
  clearConflict: (s) => { s.conflictError = null },
  setSelectedDate: (s, a: PayloadAction<string>) => { s.selectedDate = a.payload },
}})
export const { setConflictError, clearConflict, setSelectedDate } = vehicleSlice.actions
export default vehicleSlice.reducer
