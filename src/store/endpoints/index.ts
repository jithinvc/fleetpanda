import type { Order, Product, Hub, Vehicle, VehiclePosition, Allocation, Driver, Shift, LatLng } from '../../shared/types'

async function req(url: string, options?: RequestInit) {
  const res = await fetch('/api' + url, options)
  if (!res.ok) throw await res.json().catch(() => ({ message: 'Request failed' }))
  return res.status === 204 ? undefined : res.json()
}

function body(data: unknown): RequestInit {
  return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
}

export const api = {
  // Orders
  getOrders: (f: { status?: string; driverId?: string; search?: string } = {}): Promise<Order[]> => {
    const p = new URLSearchParams()
    if (f.status && f.status !== 'all') p.set('status', f.status)
    if (f.driverId) p.set('driverId', f.driverId)
    if (f.search) p.set('search', f.search)
    return req(`/orders?${p}`)
  },
  createOrder: (data: Partial<Order>): Promise<Order> => req('/orders', { method: 'POST', ...body(data) }),
  updateOrder: (id: string, patch: Partial<Order>): Promise<Order> => req(`/orders/${id}`, { method: 'PATCH', ...body(patch) }),
  assignDriver: (orderId: string, driverId: string): Promise<Order> => req(`/orders/${orderId}`, { method: 'PATCH', ...body({ assignedDriverId: driverId, status: 'assigned' }) }),

  // Products
  getProducts: (): Promise<Product[]> => req('/products'),
  createProduct: (data: Partial<Product>): Promise<Product> => req('/products', { method: 'POST', ...body(data) }),
  updateProduct: (id: string, patch: Partial<Product>): Promise<Product> => req(`/products/${id}`, { method: 'PATCH', ...body(patch) }),
  deleteProduct: (id: string): Promise<void> => req(`/products/${id}`, { method: 'DELETE' }),

  // Hubs
  getHubs: (): Promise<Hub[]> => req('/hubs'),
  createHub: (data: Partial<Hub>): Promise<Hub> => req('/hubs', { method: 'POST', ...body(data) }),
  updateHub: (id: string, patch: Partial<Hub>): Promise<Hub> => req(`/hubs/${id}`, { method: 'PATCH', ...body(patch) }),
  deleteHub: (id: string): Promise<void> => req(`/hubs/${id}`, { method: 'DELETE' }),
  updateHubInventory: (hubId: string, patch: { product: string; amount: number; operation: 'decrement' | 'increment' }): Promise<Hub> =>
    req(`/hubs/${hubId}/inventory`, { method: 'PATCH', ...body(patch) }),

  // Vehicles
  getVehicles: (): Promise<Vehicle[]> => req('/vehicles'),
  createVehicle: (data: Partial<Vehicle>): Promise<Vehicle> => req('/vehicles', { method: 'POST', ...body(data) }),
  updateVehicle: (id: string, patch: Partial<Vehicle>): Promise<Vehicle> => req(`/vehicles/${id}`, { method: 'PATCH', ...body(patch) }),
  deleteVehicle: (id: string): Promise<void> => req(`/vehicles/${id}`, { method: 'DELETE' }),
  getVehiclePositions: (): Promise<VehiclePosition[]> => req('/vehicles/positions'),
  updateVehicleLocation: (id: string, pos: LatLng): Promise<VehiclePosition> => req(`/vehicles/${id}/location`, { method: 'PATCH', ...body(pos) }),

  // Drivers
  getDrivers: (): Promise<Driver[]> => req('/drivers'),
  createDriver: (data: Partial<Driver>): Promise<Driver> => req('/drivers', { method: 'POST', ...body(data) }),
  updateDriver: (id: string, patch: Partial<Driver>): Promise<Driver> => req(`/drivers/${id}`, { method: 'PATCH', ...body(patch) }),
  deleteDriver: (id: string): Promise<void> => req(`/drivers/${id}`, { method: 'DELETE' }),

  // Allocations
  getAllocations: (f: { weekStart?: string; vehicleId?: string; driverId?: string; date?: string } = {}): Promise<Allocation[]> => {
    const p = new URLSearchParams()
    if (f.weekStart) p.set('weekStart', f.weekStart)
    if (f.vehicleId) p.set('vehicleId', f.vehicleId)
    if (f.driverId) p.set('driverId', f.driverId)
    if (f.date) p.set('date', f.date)
    return req(`/allocations?${p}`)
  },
  createAllocation: (data: Partial<Allocation>): Promise<Allocation> => req('/allocations', { method: 'POST', ...body(data) }),
  deleteAllocation: (id: string): Promise<void> => req(`/allocations/${id}`, { method: 'DELETE' }),

  // Shifts
  getShifts: (f: { driverId?: string; date?: string } = {}): Promise<Shift[]> => {
    const p = new URLSearchParams()
    if (f.driverId) p.set('driverId', f.driverId)
    if (f.date) p.set('date', f.date)
    return req(`/shifts?${p}`)
  },
  startShift: (data: Partial<Shift>): Promise<Shift> => req('/shifts', { method: 'POST', ...body(data) }),
  endShift: (id: string): Promise<Shift> => req(`/shifts/${id}/end`, { method: 'PATCH' }),
}
