export interface LatLng { lat: number; lng: number }

export type OrderStatus = 'pending' | 'assigned' | 'in_transit' | 'completed' | 'failed'
export type VehicleType = 'Tanker' | 'Rigid' | 'Articulated'
export type HubType = 'hub' | 'terminal'
export type StockLevel = 'ok' | 'low' | 'critical'
export type Theme = 'light' | 'dark'

export interface Product {
  id: string; name: string; unit: string
  description?: string; isActive: boolean
}

export interface Hub {
  id: string; name: string; type: HubType
  address: string; coordinates: LatLng
  inventory: Record<string, number>
  capacity: Record<string, number>
}

export interface Driver {
  id: string; name: string; license: string; phone: string
}

export interface Vehicle {
  id: string; registration: string; capacity: number; type: VehicleType
}

export interface Order {
  id: string; sourceId: string; destinationId: string; product: string
  quantity: number; deliveryDate: string
  assignedDriverId?: string; assignedVehicleId?: string
  status: OrderStatus; createdAt: string
  failReason?: string
}

export interface Allocation {
  id: string; vehicleId: string; driverId: string
  date: string; startTime: string; endTime: string
  orderId?: string
}

// react-big-calendar event shape
export interface CalendarEvent {
  id: string
  title: string
  start: Date
  end: Date
  resourceId: string
  allocationId: string
  driverId: string
  hasConflict: boolean
}

export interface Shift {
  id: string; driverId: string; vehicleId: string
  date: string; startedAt?: string; endedAt?: string
  orderIds: string[]
}

export interface VehiclePosition {
  vehicleId: string; driverId: string
  lat: number; lng: number
  heading?: number; updatedAt: string
}

export interface FleetFilters {
  driverId?: string; vehicleId?: string; status?: OrderStatus
}

export type AllocationGrid = Record<string, Record<string, Allocation | null>>

export interface ColumnDef<T> {
  key: string; header: string
  sortable?: boolean
  renderCell: (row: T) => React.ReactNode
  width?: string
}