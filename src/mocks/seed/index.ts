import type { Allocation, Driver, Hub, Order, Product, Shift, Vehicle, VehiclePosition } from '../../shared/types'

export const products: Product[] = [
  { id: 'prod-1', name: 'Diesel', unit: 'litres', isActive: true },
  { id: 'prod-2', name: 'Petrol', unit: 'litres', isActive: true },
  { id: 'prod-3', name: 'CNG', unit: 'kg', isActive: true },
]

export const hubs: Hub[] = [
  { id: 'hub-1', name: 'Downtown Hub', type: 'hub', address: '123 Main St, City',
    coordinates: { lat: 40.7128, lng: -74.006 },
    inventory: { 'prod-1': 15000, 'prod-2': 12000 },
    capacity: { 'prod-1': 20000, 'prod-2': 20000 } },
  { id: 'hub-2', name: 'East Hub', type: 'hub', address: '88 Port Rd, City',
    coordinates: { lat: 40.73, lng: -73.95 },
    inventory: { 'prod-1': 18400, 'prod-2': 9800 },
    capacity: { 'prod-1': 20000, 'prod-2': 14000 } },
  { id: 'hub-3', name: 'West Hub', type: 'hub', address: '5 Industrial Ave, City',
    coordinates: { lat: 40.72, lng: -74.1 },
    inventory: { 'prod-1': 9000, 'prod-2': 8500 },
    capacity: { 'prod-1': 18000, 'prod-2': 14000 } },
  { id: 'term-1', name: 'North Terminal', type: 'terminal', address: '45 Ring Rd, City',
    coordinates: { lat: 40.75, lng: -73.99 },
    inventory: { 'prod-1': 8200, 'prod-2': 3100 },
    capacity: { 'prod-1': 15000, 'prod-2': 17000 } },
  { id: 'term-2', name: 'South Terminal', type: 'terminal', address: '7 Bypass Rd, City',
    coordinates: { lat: 40.69, lng: -74.02 },
    inventory: { 'prod-1': 1800, 'prod-2': 4400 },
    capacity: { 'prod-1': 20000, 'prod-2': 10000 } },
  { id: 'term-3', name: 'Central Terminal', type: 'terminal', address: '22 Central Ave, City',
    coordinates: { lat: 40.71, lng: -74.01 },
    inventory: { 'prod-1': 11000, 'prod-2': 7200 },
    capacity: { 'prod-1': 15000, 'prod-2': 12000 } },
  { id: 'term-4', name: 'Port Terminal', type: 'terminal', address: '99 Harbour Rd, City',
    coordinates: { lat: 40.68, lng: -74.04 },
    inventory: { 'prod-1': 6500, 'prod-2': 5800 },
    capacity: { 'prod-1': 12000, 'prod-2': 10000 } },
]

export const drivers: Driver[] = [
  { id: 'driver-1', name: 'Ravi Shankar', license: 'DL-100001', phone: '+1-555-0101' },
  { id: 'driver-2', name: 'Priya Mehta', license: 'DL-100002', phone: '+1-555-0102' },
  { id: 'driver-3', name: 'Arjun Joshi', license: 'DL-100003', phone: '+1-555-0103' },
  { id: 'driver-4', name: 'Suresh Nair', license: 'DL-100004', phone: '+1-555-0104' },
  { id: 'driver-5', name: 'Kavitha Rao', license: 'DL-100005', phone: '+1-555-0105' },
]

export const vehicles: Vehicle[] = [
  { id: 'vehicle-1', registration: 'TRK-101', capacity: 8000, type: 'Tanker' },
  { id: 'vehicle-2', registration: 'TRK-102', capacity: 6000, type: 'Tanker' },
  { id: 'vehicle-3', registration: 'TRK-103', capacity: 10000, type: 'Articulated' },
  { id: 'vehicle-4', registration: 'TRK-104', capacity: 5000, type: 'Rigid' },
  { id: 'vehicle-5', registration: 'TRK-105', capacity: 8000, type: 'Tanker' },
  { id: 'vehicle-6', registration: 'TRK-106', capacity: 7000, type: 'Rigid' },
]

const today = new Date().toISOString().split('T')[0]
const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]
const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

export const orders: Order[] = [
  { id: 'order-1',  sourceId: 'term-3', destinationId: 'term-2', product: 'prod-1', quantity: 5000, deliveryDate: today,     assignedDriverId: 'driver-1', assignedVehicleId: 'vehicle-1', status: 'in_transit', createdAt: yesterday },
  { id: 'order-2',  sourceId: 'term-4', destinationId: 'hub-2',  product: 'prod-2', quantity: 3200, deliveryDate: today,     assignedDriverId: 'driver-2', assignedVehicleId: 'vehicle-2', status: 'in_transit', createdAt: yesterday },
  { id: 'order-3',  sourceId: 'term-3', destinationId: 'term-1', product: 'prod-1', quantity: 7500, deliveryDate: tomorrow,  assignedDriverId: 'driver-3', assignedVehicleId: 'vehicle-5', status: 'assigned',   createdAt: today },
  { id: 'order-4',  sourceId: 'term-4', destinationId: 'hub-3',  product: 'prod-2', quantity: 2000, deliveryDate: tomorrow,  status: 'pending',  createdAt: today },
  { id: 'order-5',  sourceId: 'term-1', destinationId: 'term-3', product: 'prod-1', quantity: 6000, deliveryDate: yesterday, assignedDriverId: 'driver-4', assignedVehicleId: 'vehicle-4', status: 'failed',     failReason: 'Customer site locked', createdAt: yesterday },
  { id: 'order-6',  sourceId: 'term-1', destinationId: 'term-4', product: 'prod-2', quantity: 4000, deliveryDate: yesterday, assignedDriverId: 'driver-1', assignedVehicleId: 'vehicle-3', status: 'completed',  createdAt: yesterday },
  { id: 'order-7',  sourceId: 'term-2', destinationId: 'hub-1',  product: 'prod-1', quantity: 8000, deliveryDate: tomorrow,  status: 'pending',  createdAt: today },
  { id: 'order-8',  sourceId: 'term-3', destinationId: 'term-2', product: 'prod-2', quantity: 3500, deliveryDate: tomorrow,  assignedDriverId: 'driver-2', status: 'assigned',   createdAt: today },
  { id: 'order-9',  sourceId: 'term-4', destinationId: 'term-1', product: 'prod-1', quantity: 5000, deliveryDate: yesterday, assignedDriverId: 'driver-3', assignedVehicleId: 'vehicle-6', status: 'completed',  createdAt: yesterday },
  { id: 'order-10', sourceId: 'term-2', destinationId: 'hub-2',  product: 'prod-1', quantity: 6500, deliveryDate: tomorrow,  status: 'pending',  createdAt: today },
]

export const allocations: Allocation[] = [
  // TRK-101 today — two back-to-back bookings (no conflict)
  { id: 'alloc-1',  vehicleId: 'vehicle-1', driverId: 'driver-1', date: today,    startTime: '08:00', endTime: '13:00', orderId: 'order-1' },
  { id: 'alloc-1b', vehicleId: 'vehicle-1', driverId: 'driver-3', date: today,    startTime: '14:00', endTime: '18:00' },
  // TRK-102 today — single morning booking
  { id: 'alloc-2',  vehicleId: 'vehicle-2', driverId: 'driver-2', date: today,    startTime: '07:00', endTime: '12:00', orderId: 'order-2' },
  // TRK-105 tomorrow — full day
  { id: 'alloc-3',  vehicleId: 'vehicle-5', driverId: 'driver-3', date: tomorrow, startTime: '08:00', endTime: '16:00', orderId: 'order-3' },
  // TRK-104 tomorrow — CONFLICT: Ravi 08:00–13:00 and Suresh 10:00–15:00 overlap 10:00–13:00
  { id: 'alloc-4',  vehicleId: 'vehicle-4', driverId: 'driver-1', date: tomorrow, startTime: '08:00', endTime: '13:00' },
  { id: 'alloc-5',  vehicleId: 'vehicle-4', driverId: 'driver-4', date: tomorrow, startTime: '10:00', endTime: '15:00' },
]

export const shifts: Shift[] = [
  { id: 'shift-1', driverId: 'driver-1', vehicleId: 'vehicle-1', date: today, startedAt: new Date().toISOString(), orderIds: ['order-1'] },
  { id: 'shift-2', driverId: 'driver-2', vehicleId: 'vehicle-2', date: today, orderIds: ['order-2'] },
  { id: 'shift-old-1', driverId: 'driver-1', vehicleId: 'vehicle-3', date: yesterday, startedAt: new Date(Date.now()-86400000).toISOString(), endedAt: new Date(Date.now()-82800000).toISOString(), orderIds: ['order-6'] },
]

export const vehiclePositions: VehiclePosition[] = [
  { vehicleId: 'vehicle-1', driverId: 'driver-1', lat: 40.705, lng: -74.012, heading: 45, updatedAt: new Date().toISOString() },
  { vehicleId: 'vehicle-2', driverId: 'driver-2', lat: 40.718, lng: -73.98, heading: 90, updatedAt: new Date().toISOString() },
  { vehicleId: 'vehicle-3', driverId: 'driver-3', lat: 40.730, lng: -73.965, heading: 180, updatedAt: new Date().toISOString() },
  { vehicleId: 'vehicle-4', driverId: 'driver-4', lat: 40.695, lng: -74.003, heading: 270, updatedAt: new Date().toISOString() },
  { vehicleId: 'vehicle-5', driverId: 'driver-5', lat: 40.722, lng: -74.055, heading: 135, updatedAt: new Date().toISOString() },
]
