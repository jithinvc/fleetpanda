import { http, HttpResponse, delay } from 'msw'
import { find, findIndex, filter, includes, map, orderBy, some } from 'lodash-es'
import { isVehicleAvailable, canTransitionStatus } from '../../shared/utils'
import type { Allocation, Hub, Order, Product, Shift, Vehicle, VehiclePosition, Driver } from '../../shared/types'

import * as seed from '../seed'
let products: Product[] = [...seed.products]
let hubs: Hub[] = seed.hubs.map(hub => ({ ...hub, inventory: { ...hub.inventory }, capacity: { ...hub.capacity } }))
let drivers: Driver[] = [...seed.drivers]
let vehicles: Vehicle[] = [...seed.vehicles]
const orders: Order[] = [...seed.orders]
let allocations: Allocation[] = [...seed.allocations]
const shifts: Shift[] = [...seed.shifts]
let vehiclePositions: VehiclePosition[] = seed.vehiclePositions.map(position => ({ ...position }))

let idCounter = 1000
const nextId = (prefix: string) => `${prefix}-${++idCounter}`
const LAT = () => (Math.random() - 0.5) * 0.002

export const handlers = [

  http.get('/api/products', async () => {
    await delay(200)
    return HttpResponse.json(products)
  }),
  http.post('/api/products', async ({ request }) => {
    await delay(300)
    const body = await request.json() as Partial<Product>
    if (find(products, p => p.name.toLowerCase() === body.name?.toLowerCase())) {
      return HttpResponse.json({ message: 'Product name already exists' }, { status: 409 })
    }
    const product: Product = { id: nextId('prod'), name: body.name!, unit: body.unit || 'litres', description: body.description, isActive: body.isActive ?? true }
    products.push(product)
    return HttpResponse.json(product, { status: 201 })
  }),
  http.patch('/api/products/:id', async ({ request, params }) => {
    await delay(200)
    const body = await request.json() as Partial<Product>
    const idx = findIndex(products, p => p.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    products[idx] = { ...products[idx], ...body }
    return HttpResponse.json(products[idx])
  }),
  http.delete('/api/products/:id', async ({ params }) => {
    await delay(200)
    const hasOrders = some(orders, o => o.product === params.id && includes(['pending', 'assigned', 'in_transit'], o.status))
    if (hasOrders) return HttpResponse.json({ message: 'Product has active orders' }, { status: 409 })
    products = filter(products, p => p.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/orders', async ({ request }) => {
    await delay(250)
    const url = new URL(request.url)
    let result = [...orders]
    const status = url.searchParams.get('status')
    const driverId = url.searchParams.get('driverId')
    const search = url.searchParams.get('search')
    if (status && status !== 'all') result = filter(result, o => o.status === status)
    if (driverId) result = filter(result, { assignedDriverId: driverId })
    if (search) result = filter(result, o => includes(o.id, search) || includes(o.destinationId, search))
    return HttpResponse.json(orderBy(result, ['createdAt'], ['desc']))
  }),
  http.get('/api/orders/:id', async ({ params }) => {
    await delay(150)
    const order = find(orders, o => o.id === params.id)
    if (!order) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    return HttpResponse.json(order)
  }),
  http.post('/api/orders', async ({ request }) => {
    await delay(400)
    const body = await request.json() as Partial<Order>
    const order: Order = { id: nextId('order'), sourceId: body.sourceId!, destinationId: body.destinationId!, product: body.product!, quantity: body.quantity!, deliveryDate: body.deliveryDate!, status: 'pending', createdAt: new Date().toISOString() }
    orders.push(order)
    return HttpResponse.json(order, { status: 201 })
  }),
  http.patch('/api/orders/:id', async ({ request, params }) => {
    await delay(300)
    const body = await request.json() as Partial<Order>
    const idx = findIndex(orders, o => o.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    if (body.status && !canTransitionStatus(orders[idx].status, body.status)) {
      return HttpResponse.json({ message: `Cannot transition from ${orders[idx].status} to ${body.status}` }, { status: 400 })
    }
    orders[idx] = { ...orders[idx], ...body }
    if (body.assignedDriverId) {
      const activeShift = find(shifts, s => s.driverId === body.assignedDriverId && !s.endedAt)
      if (activeShift && !includes(activeShift.orderIds, params.id as string)) {
        activeShift.orderIds = [...activeShift.orderIds, params.id as string]
      }
    }
    return HttpResponse.json(orders[idx])
  }),

  http.get('/api/allocations', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    let result = [...allocations]
    const weekStart = url.searchParams.get('weekStart')
    const vehicleId = url.searchParams.get('vehicleId')
    const driverId = url.searchParams.get('driverId')
    const date = url.searchParams.get('date')
    if (weekStart) {
      const start = new Date(weekStart)
      const end = new Date(start); end.setDate(end.getDate() + 7)
      result = filter(result, a => { const d = new Date(a.date); return d >= start && d < end })
    }
    if (vehicleId) result = filter(result, { vehicleId })
    if (driverId) result = filter(result, { driverId })
    if (date) result = filter(result, { date })
    return HttpResponse.json(result)
  }),
  http.post('/api/allocations', async ({ request }) => {
    await delay(350)
    const body = await request.json() as Partial<Allocation>
    if (!isVehicleAvailable(allocations, body.vehicleId!, body.date!, body.startTime!, body.endTime!)) {
      const foundVehicle = find(vehicles, { id: body.vehicleId })
      const conflict = find(allocations, a =>
        a.vehicleId === body.vehicleId &&
        a.date === body.date &&
        a.startTime < body.endTime! &&
        a.endTime > body.startTime!
      )
      return HttpResponse.json({
        message: `${foundVehicle?.registration ?? body.vehicleId} is already booked ${conflict?.startTime}–${conflict?.endTime} on ${body.date}`,
      }, { status: 409 })
    }
    const alloc: Allocation = {
      id: nextId('alloc'),
      vehicleId: body.vehicleId!, driverId: body.driverId!,
      date: body.date!, startTime: body.startTime!, endTime: body.endTime!,
      orderId: body.orderId,
    }
    allocations.push(alloc)
    return HttpResponse.json(alloc, { status: 201 })
  }),
  http.delete('/api/allocations/:id', async ({ params }) => {
    await delay(200)
    allocations = filter(allocations, a => a.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/vehicles', async () => {
    await delay(200)
    return HttpResponse.json(vehicles)
  }),
  http.post('/api/vehicles', async ({ request }) => {
    await delay(300)
    const body = await request.json() as Partial<typeof vehicles[0]>
    if (find(vehicles, { registration: body.registration })) {
      return HttpResponse.json({ message: 'Registration already exists' }, { status: 409 })
    }
    const vehicle = { id: nextId('vehicle'), registration: body.registration!, capacity: body.capacity!, type: body.type! }
    vehicles.push(vehicle)
    return HttpResponse.json(vehicle, { status: 201 })
  }),
  http.patch('/api/vehicles/:id', async ({ request, params }) => {
    await delay(200)
    const body = await request.json() as Partial<typeof vehicles[0]>
    const idx = findIndex(vehicles, v => v.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    vehicles[idx] = { ...vehicles[idx], ...body }
    return HttpResponse.json(vehicles[idx])
  }),
  http.delete('/api/vehicles/:id', async ({ params }) => {
    await delay(200)
    const hasActive = some(allocations, { vehicleId: params.id })
    if (hasActive) return HttpResponse.json({ message: 'Vehicle has active allocations' }, { status: 409 })
    vehicles = filter(vehicles, v => v.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),
  http.get('/api/vehicles/positions', async () => {
    await delay(300)
    vehiclePositions = map(vehiclePositions, p => ({ ...p, lat: p.lat + LAT(), lng: p.lng + LAT(), updatedAt: new Date().toISOString() }))
    return HttpResponse.json(vehiclePositions)
  }),
  http.patch('/api/vehicles/:id/location', async ({ request, params }) => {
    await delay(150)
    const body = await request.json() as { lat: number; lng: number }
    const idx = findIndex(vehiclePositions, p => p.vehicleId === params.id)
    if (idx !== -1) vehiclePositions[idx] = { ...vehiclePositions[idx], ...body, updatedAt: new Date().toISOString() }
    return HttpResponse.json(vehiclePositions[idx] ?? {})
  }),

  http.get('/api/drivers', async () => {
    await delay(200)
    return HttpResponse.json(drivers)
  }),
  http.post('/api/drivers', async ({ request }) => {
    await delay(300)
    const body = await request.json() as Partial<Driver>
    if (find(drivers, { license: body.license })) {
      return HttpResponse.json({ message: 'License already exists' }, { status: 409 })
    }
    const driver = { id: nextId('driver'), name: body.name!, license: body.license!, phone: body.phone! }
    drivers.push(driver)
    return HttpResponse.json(driver, { status: 201 })
  }),
  http.patch('/api/drivers/:id', async ({ request, params }) => {
    await delay(200)
    const body = await request.json() as Partial<Driver>
    const idx = findIndex(drivers, d => d.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    drivers[idx] = { ...drivers[idx], ...body }
    return HttpResponse.json(drivers[idx])
  }),
  http.delete('/api/drivers/:id', async ({ params }) => {
    await delay(200)
    drivers = filter(drivers, d => d.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/hubs', async () => {
    await delay(250)
    return HttpResponse.json(hubs)
  }),
  http.post('/api/hubs', async ({ request }) => {
    await delay(350)
    const body = await request.json() as Partial<Hub>
    const hub: Hub = { id: nextId('hub'), name: body.name!, type: body.type!, address: body.address!, coordinates: body.coordinates!, inventory: body.inventory ?? {}, capacity: body.capacity ?? {} }
    hubs.push(hub)
    return HttpResponse.json(hub, { status: 201 })
  }),
  http.patch('/api/hubs/:id', async ({ request, params }) => {
    await delay(250)
    const body = await request.json() as Partial<Hub>
    const idx = findIndex(hubs, h => h.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    hubs[idx] = { ...hubs[idx], ...body }
    return HttpResponse.json(hubs[idx])
  }),
  http.patch('/api/hubs/:id/inventory', async ({ request, params }) => {
    await delay(300)
    const body = await request.json() as { product: string; amount: number; operation: 'decrement' | 'increment' }
    const idx = findIndex(hubs, h => h.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    const current = hubs[idx].inventory[body.product] ?? 0
    if (body.operation === 'decrement' && current < body.amount) {
      return HttpResponse.json({ message: 'Insufficient stock at this hub' }, { status: 400 })
    }
    hubs[idx].inventory[body.product] = body.operation === 'decrement' ? current - body.amount : current + body.amount
    return HttpResponse.json(hubs[idx])
  }),
  http.delete('/api/hubs/:id', async ({ params }) => {
    await delay(200)
    const hasOrders = some(orders, o => o.destinationId === params.id && includes(['pending', 'assigned', 'in_transit'], o.status))
    if (hasOrders) return HttpResponse.json({ message: 'Hub has active orders' }, { status: 409 })
    hubs = filter(hubs, h => h.id !== params.id)
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('/api/shifts', async ({ request }) => {
    await delay(200)
    const url = new URL(request.url)
    const driverId = url.searchParams.get('driverId')
    const date = url.searchParams.get('date')
    let result = [...shifts]
    if (driverId) result = filter(result, { driverId })
    if (date) result = filter(result, { date })
    return HttpResponse.json(result)
  }),
  http.post('/api/shifts', async ({ request }) => {
    await delay(300)
    const body = await request.json() as Partial<Shift>
    const existing = find(shifts, s => s.driverId === body.driverId && s.date === body.date && !s.endedAt)
    if (existing) return HttpResponse.json({ message: 'Shift already active' }, { status: 409 })
    const shift: Shift = { id: nextId('shift'), driverId: body.driverId!, vehicleId: body.vehicleId!, date: body.date!, startedAt: new Date().toISOString(), orderIds: body.orderIds ?? [] }
    shifts.push(shift)
    return HttpResponse.json(shift, { status: 201 })
  }),
  http.patch('/api/shifts/:id/end', async ({ params }) => {
    await delay(250)
    const idx = findIndex(shifts, s => s.id === params.id)
    if (idx === -1) return HttpResponse.json({ message: 'Not found' }, { status: 404 })
    const shiftOrders = filter(orders, o => includes(shifts[idx].orderIds, o.id))
    const hasOpen = some(shiftOrders, o => includes(['pending', 'assigned', 'in_transit'], o.status))
    if (hasOpen) return HttpResponse.json({ message: 'Complete or fail all deliveries before ending shift' }, { status: 400 })
    shifts[idx] = { ...shifts[idx], endedAt: new Date().toISOString() }
    return HttpResponse.json(shifts[idx])
  }),
]
