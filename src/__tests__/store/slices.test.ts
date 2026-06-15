import orderReducer, { setStatusFilter, setSearchQuery, setSelectedOrder } from '../../store/slices/orderSlice'
import vehicleReducer, { setConflictError, clearConflict, setSelectedDate } from '../../store/slices/vehicleSlice'
import driverReducer, { setActiveShift, updateLocation, clearShift, setSelectedDriver } from '../../store/slices/driverSlice'
import authReducer, { setRole } from '../../store/slices/authSlice'
import uiReducer, { toggleSidebar, setTheme } from '../../store/slices/uiSlice'
import type { Shift } from '../../shared/types'

const mockShift: Shift = { id: 's1', driverId: 'd1', vehicleId: 'v1', date: '2025-11-25', orderIds: [] }

// ── orderSlice ────────────────────────────────────────────────────────────────
describe('orderSlice', () => {
  it('has correct initial state', () => {
    const s = orderReducer(undefined, { type: '@@init' })
    expect(s.statusFilter).toBe('all')
    expect(s.searchQuery).toBe('')
    expect(s.selectedOrderId).toBeNull()
  })
  it('setStatusFilter updates filter', () => {
    expect(orderReducer(undefined, setStatusFilter('pending')).statusFilter).toBe('pending')
  })
  it('setStatusFilter accepts all statuses', () => {
    const statuses = ['all', 'pending', 'assigned', 'in_transit', 'completed', 'failed'] as const
    statuses.forEach(s => {
      expect(orderReducer(undefined, setStatusFilter(s)).statusFilter).toBe(s)
    })
  })
  it('setSearchQuery updates query', () => {
    expect(orderReducer(undefined, setSearchQuery('hub-south')).searchQuery).toBe('hub-south')
  })
  it('setSearchQuery clears query when empty string', () => {
    let s = orderReducer(undefined, setSearchQuery('test'))
    s = orderReducer(s, setSearchQuery(''))
    expect(s.searchQuery).toBe('')
  })
  it('setSelectedOrder sets id', () => {
    expect(orderReducer(undefined, setSelectedOrder('order-1')).selectedOrderId).toBe('order-1')
  })
  it('setSelectedOrder null clears id', () => {
    let s = orderReducer(undefined, setSelectedOrder('order-1'))
    s = orderReducer(s, setSelectedOrder(null))
    expect(s.selectedOrderId).toBeNull()
  })
})

// ── vehicleSlice ──────────────────────────────────────────────────────────────
describe('vehicleSlice', () => {
  it('setConflictError sets message', () => {
    const s = vehicleReducer(undefined, setConflictError('TRK-104 already allocated'))
    expect(s.conflictError).toBe('TRK-104 already allocated')
  })
  it('clearConflict resets to null', () => {
    let s = vehicleReducer(undefined, setConflictError('some error'))
    s = vehicleReducer(s, clearConflict())
    expect(s.conflictError).toBeNull()
  })
  it('setSelectedDate updates the selected date', () => {
    const s = vehicleReducer(undefined, setSelectedDate('2025-12-05'))
    expect(s.selectedDate).toBe('2025-12-05')
  })
})

// ── driverSlice ───────────────────────────────────────────────────────────────
describe('driverSlice', () => {
  it('has correct initial state', () => {
    const s = driverReducer(undefined, { type: '@@init' })
    expect(s.activeShift).toBeNull()
    expect(s.currentLocation).toBeNull()
    expect(s.selectedDriverId).toBe('driver-1')
  })
  it('setActiveShift stores shift', () => {
    const s = driverReducer(undefined, setActiveShift(mockShift))
    expect(s.activeShift?.id).toBe('s1')
    expect(s.activeShift?.vehicleId).toBe('v1')
  })
  it('setActiveShift with null clears shift', () => {
    let s = driverReducer(undefined, setActiveShift(mockShift))
    s = driverReducer(s, setActiveShift(null))
    expect(s.activeShift).toBeNull()
  })
  it('updateLocation stores coordinates', () => {
    const s = driverReducer(undefined, updateLocation({ lat: 40.71, lng: -74.01 }))
    expect(s.currentLocation?.lat).toBe(40.71)
    expect(s.currentLocation?.lng).toBe(-74.01)
  })
  it('updateLocation overwrites previous location', () => {
    let s = driverReducer(undefined, updateLocation({ lat: 40.71, lng: -74.01 }))
    s = driverReducer(s, updateLocation({ lat: 51.5, lng: -0.12 }))
    expect(s.currentLocation?.lat).toBe(51.5)
  })
  it('clearShift resets activeShift and location', () => {
    let s = driverReducer(undefined, setActiveShift(mockShift))
    s = driverReducer(s, updateLocation({ lat: 40, lng: -74 }))
    s = driverReducer(s, clearShift())
    expect(s.activeShift).toBeNull()
    expect(s.currentLocation).toBeNull()
  })
  it('setSelectedDriver changes the selected driver id', () => {
    const s = driverReducer(undefined, setSelectedDriver('driver-3'))
    expect(s.selectedDriverId).toBe('driver-3')
  })
  it('setSelectedDriver resets activeShift and currentLocation', () => {
    let s = driverReducer(undefined, setActiveShift(mockShift))
    s = driverReducer(s, updateLocation({ lat: 40, lng: -74 }))
    s = driverReducer(s, setSelectedDriver('driver-2'))
    expect(s.selectedDriverId).toBe('driver-2')
    expect(s.activeShift).toBeNull()
    expect(s.currentLocation).toBeNull()
  })
})

// ── authSlice ─────────────────────────────────────────────────────────────────
describe('authSlice', () => {
  it('defaults to admin role', () => {
    expect(authReducer(undefined, { type: '@@init' }).role).toBe('admin')
  })
  it('setRole switches to driver', () => {
    expect(authReducer(undefined, setRole('driver')).role).toBe('driver')
  })
  it('setRole switches back to admin', () => {
    let s = authReducer(undefined, setRole('driver'))
    s = authReducer(s, setRole('admin'))
    expect(s.role).toBe('admin')
  })
})

// ── uiSlice ───────────────────────────────────────────────────────────────────
describe('uiSlice', () => {
  it('defaults to light theme and sidebar open', () => {
    const s = uiReducer(undefined, { type: '@@init' })
    expect(s.theme).toBe('light')
    expect(s.sidebarOpen).toBe(true)
  })
  it('toggleSidebar closes open sidebar', () => {
    const s = uiReducer(undefined, toggleSidebar())
    expect(s.sidebarOpen).toBe(false)
  })
  it('toggleSidebar re-opens closed sidebar', () => {
    let s = uiReducer(undefined, toggleSidebar())
    s = uiReducer(s, toggleSidebar())
    expect(s.sidebarOpen).toBe(true)
  })
  it('setTheme updates theme and writes to localStorage', () => {
    const s = uiReducer(undefined, setTheme('dark'))
    expect(s.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
  })
  it('setTheme back to light updates state', () => {
    let s = uiReducer(undefined, setTheme('dark'))
    s = uiReducer(s, setTheme('light'))
    expect(s.theme).toBe('light')
  })
})
