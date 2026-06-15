import { configureStore } from '@reduxjs/toolkit'
import orderReducer from './slices/orderSlice'
import vehicleReducer from './slices/vehicleSlice'
import driverReducer from './slices/driverSlice'
import uiReducer from './slices/uiSlice'
import authReducer from './slices/authSlice'

export const store = configureStore({
  reducer: {
    orders: orderReducer,
    vehicles: vehicleReducer,
    driver: driverReducer,
    ui: uiReducer,
    auth: authReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
