import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { OrderStatus } from '../../shared/types'
interface OrderState { selectedOrderId: string|null; statusFilter: OrderStatus|'all'; searchQuery: string }
const initialState: OrderState = { selectedOrderId: null, statusFilter: 'all', searchQuery: '' }
const orderSlice = createSlice({ name:'orders', initialState, reducers: {
  setSelectedOrder: (s, a: PayloadAction<string|null>) => { s.selectedOrderId = a.payload },
  setStatusFilter: (s, a: PayloadAction<OrderStatus|'all'>) => { s.statusFilter = a.payload },
  setSearchQuery: (s, a: PayloadAction<string>) => { s.searchQuery = a.payload },
}})
export const { setSelectedOrder, setStatusFilter, setSearchQuery } = orderSlice.actions
export default orderSlice.reducer
