import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { Shift, LatLng } from '../../shared/types'
interface DriverState { activeShift: Shift|null; currentLocation: LatLng|null; selectedDriverId: string }
const initialState: DriverState = { activeShift: null, currentLocation: null, selectedDriverId: 'driver-1' }
const driverSlice = createSlice({ name:'driver', initialState, reducers: {
  setActiveShift: (s, a: PayloadAction<Shift|null>) => { s.activeShift = a.payload },
  updateLocation: (s, a: PayloadAction<LatLng>) => { s.currentLocation = a.payload },
  clearShift: (s) => { s.activeShift = null; s.currentLocation = null },
  setSelectedDriver: (s, a: PayloadAction<string>) => { s.selectedDriverId = a.payload; s.activeShift = null; s.currentLocation = null },
}})
export const { setActiveShift, updateLocation, clearShift, setSelectedDriver } = driverSlice.actions
export default driverSlice.reducer
