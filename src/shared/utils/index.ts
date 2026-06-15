import { filter, find, fromPairs, groupBy, includes, keys, pickBy, some, times } from 'lodash-es'
import type { Allocation, AllocationGrid, Hub, LatLng, OrderStatus, StockLevel, Theme } from '../types'

export function isVehicleAvailable(
  allocations: Allocation[],
  vehicleId: string,
  date: string,
  startTime: string,
  endTime: string,
): boolean {
  return !some(allocations, a =>
    a.vehicleId === vehicleId &&
    a.date === date &&
    a.startTime < endTime &&
    a.endTime > startTime,
  )
}

export function getStockLevel(current: number, capacity: number): StockLevel {
  if (capacity === 0) return 'critical'
  const pct = current / capacity
  if (pct >= 0.3) return 'ok'
  if (pct >= 0.1) return 'low'
  return 'critical'
}

export function canTransitionStatus(from: OrderStatus, to: OrderStatus): boolean {
  const allowed: Partial<Record<OrderStatus, OrderStatus[]>> = {
    pending:    ['assigned'],
    assigned:   ['in_transit'],
    in_transit: ['completed', 'failed'],
  }
  return includes(allowed[from], to)
}

export function calculateLowStock(hub: Hub, threshold = 0.2): string[] {
  return keys(pickBy(hub.inventory, (qty, product) => {
    const cap = hub.capacity[product] ?? 0
    return cap > 0 && qty / cap < threshold
  }))
}

export function groupAllocationsByVehicle(
  allocations: Allocation[], vehicleIds: string[], week: string[]
): AllocationGrid {
  const byVehicle = groupBy(
    filter(allocations, a => includes(week, a.date)),
    'vehicleId'
  )
  return fromPairs(vehicleIds.map(vid => [
    vid,
    fromPairs(week.map(date => [date, find(byVehicle[vid], { date }) ?? null]))
  ])) as AllocationGrid
}

export function simulateGPSMovement(current: LatLng, destination?: LatLng): LatLng {
  if (!destination) {
    return { lat: current.lat + (Math.random() - 0.5) * 0.002, lng: current.lng + (Math.random() - 0.5) * 0.002 }
  }
  const jitter = () => (Math.random() - 0.5) * 0.0005
  return {
    lat: current.lat + Math.sign(destination.lat - current.lat) * 0.002 + jitter(),
    lng: current.lng + Math.sign(destination.lng - current.lng) * 0.002 + jitter(),
  }
}

export function formatQuantity(n: number): string { return `${n.toLocaleString()} L` }

export function getWeekDates(weekStart: string): string[] {
  const d = new Date(weekStart)
  return times(7, i => {
    const day = new Date(d)
    day.setDate(d.getDate() + i)
    return day.toISOString().split('T')[0]
  })
}

export function getMondayOfWeek(date: Date): string {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  return d.toISOString().split('T')[0]
}

export function applyDarkClass(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
}
