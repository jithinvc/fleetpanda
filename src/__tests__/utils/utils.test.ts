import {
  isVehicleAvailable, getStockLevel, canTransitionStatus, groupAllocationsByVehicle,
  calculateLowStock, getWeekDates, getMondayOfWeek, formatDate, formatShortDate,
  formatQuantity, simulateGPSMovement, applyDarkClass,
} from '../../shared/utils'
import type { Allocation, Hub } from '../../shared/types'

const alloc = (vehicleId: string, date: string, startTime = '08:00', endTime = '16:00'): Allocation =>
  ({ id: 'a1', vehicleId, driverId: 'd1', date, startTime, endTime })

// ── isVehicleAvailable ────────────────────────────────────────────────────────
describe('isVehicleAvailable', () => {
  it('returns true when allocations is empty', () => {
    expect(isVehicleAvailable([], 'v1', '2025-11-25', '08:00', '12:00')).toBe(true)
  })
  it('returns false when booking fully contains the requested slot', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','08:00','16:00')], 'v1', '2025-11-25', '09:00', '11:00')).toBe(false)
  })
  it('returns false on partial overlap — new booking starts inside existing', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','08:00','12:00')], 'v1', '2025-11-25', '10:00', '14:00')).toBe(false)
  })
  it('returns false on partial overlap — new booking ends inside existing', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','10:00','14:00')], 'v1', '2025-11-25', '08:00', '12:00')).toBe(false)
  })
  it('returns true for back-to-back bookings (no gap needed)', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','08:00','13:00')], 'v1', '2025-11-25', '13:00', '17:00')).toBe(true)
  })
  it('returns true for same vehicle different date', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','08:00','12:00')], 'v1', '2025-11-26', '08:00', '12:00')).toBe(true)
  })
  it('returns true for different vehicle same date and time', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','08:00','12:00')], 'v2', '2025-11-25', '08:00', '12:00')).toBe(true)
  })
  it('returns true for booking entirely before existing', () => {
    expect(isVehicleAvailable([alloc('v1','2025-11-25','12:00','16:00')], 'v1', '2025-11-25', '08:00', '12:00')).toBe(true)
  })
  it('returns false among many allocations when one overlaps', () => {
    const allocs = [alloc('v1','2025-11-25','06:00','09:00'), alloc('v1','2025-11-25','14:00','18:00')]
    expect(isVehicleAvailable(allocs, 'v1', '2025-11-25', '08:00', '12:00')).toBe(false)
  })
})

// ── getStockLevel ─────────────────────────────────────────────────────────────
describe('getStockLevel', () => {
  it('returns ok at 50%',                   () => expect(getStockLevel(10000, 20000)).toBe('ok'))
  it('returns ok at exactly 30%',           () => expect(getStockLevel(6000,  20000)).toBe('ok'))
  it('returns low at 15%',                  () => expect(getStockLevel(3000,  20000)).toBe('low'))
  it('returns low at exactly 10%',          () => expect(getStockLevel(2000,  20000)).toBe('low'))
  it('returns critical below 10%',          () => expect(getStockLevel(1999,  20000)).toBe('critical'))
  it('returns critical at 5%',              () => expect(getStockLevel(1000,  20000)).toBe('critical'))
  it('returns critical at 0',               () => expect(getStockLevel(0,     20000)).toBe('critical'))
  it('returns critical when capacity is 0', () => expect(getStockLevel(0,         0)).toBe('critical'))
  it('returns critical at 100% when full',  () => expect(getStockLevel(20000, 20000)).toBe('ok'))
})

// ── canTransitionStatus ───────────────────────────────────────────────────────
describe('canTransitionStatus', () => {
  it('allows pending→assigned',     () => expect(canTransitionStatus('pending',    'assigned'  )).toBe(true))
  it('allows assigned→in_transit',  () => expect(canTransitionStatus('assigned',   'in_transit')).toBe(true))
  it('allows in_transit→completed', () => expect(canTransitionStatus('in_transit', 'completed' )).toBe(true))
  it('allows in_transit→failed',    () => expect(canTransitionStatus('in_transit', 'failed'    )).toBe(true))
  it('blocks completed→pending',    () => expect(canTransitionStatus('completed',  'pending'   )).toBe(false))
  it('blocks assigned→completed',   () => expect(canTransitionStatus('assigned',   'completed' )).toBe(false))
  it('blocks pending→completed',    () => expect(canTransitionStatus('pending',    'completed' )).toBe(false))
  it('blocks failed→anything',      () => expect(canTransitionStatus('failed',     'pending'   )).toBe(false))
  it('blocks pending→in_transit',   () => expect(canTransitionStatus('pending',    'in_transit')).toBe(false))
})

// ── calculateLowStock ─────────────────────────────────────────────────────────
describe('calculateLowStock', () => {
  const hub: Hub = {
    id: 'h1', name: 'Test Hub', type: 'hub', address: '1 St',
    inventory: { diesel: 1000, petrol: 8000, lng: 50 },
    capacity:  { diesel: 10000, petrol: 10000, lng: 10000 },
    coordinates: { lat: 0, lng: 0 },
  }

  it('flags products below 20% threshold (default)', () => {
    const low = calculateLowStock(hub)
    expect(low).toContain('diesel')   // 10% → low
    expect(low).toContain('lng')      // 0.5% → critical
    expect(low).not.toContain('petrol') // 80% → ok
  })

  it('flags nothing when all stock is above threshold', () => {
    const richHub: Hub = { ...hub, inventory: { diesel: 5000, petrol: 9000 } }
    expect(calculateLowStock(richHub)).toHaveLength(0)
  })

  it('respects custom threshold', () => {
    const low = calculateLowStock(hub, 0.1)  // only below 10%
    expect(low).toContain('lng')
    expect(low).not.toContain('diesel') // 10% is exactly at threshold, not below
  })

  it('ignores products with 0 capacity', () => {
    const h: Hub = { ...hub, inventory: { diesel: 0 }, capacity: { diesel: 0 } }
    expect(calculateLowStock(h)).not.toContain('diesel')
  })
})

// ── groupAllocationsByVehicle ─────────────────────────────────────────────────
describe('groupAllocationsByVehicle', () => {
  const week = ['2025-11-24','2025-11-25','2025-11-26']
  it('returns null for unallocated slots', () => {
    const grid = groupAllocationsByVehicle([], ['v1'], week)
    expect(grid['v1']['2025-11-24']).toBeNull()
  })
  it('fills the correct vehicle+date cell', () => {
    const a = alloc('v1', '2025-11-25')
    const grid = groupAllocationsByVehicle([a], ['v1'], week)
    expect(grid['v1']['2025-11-25']).toEqual(a)
    expect(grid['v1']['2025-11-24']).toBeNull()
  })
  it('handles multiple vehicles', () => {
    const a = alloc('v2', '2025-11-26')
    const grid = groupAllocationsByVehicle([a], ['v1','v2'], week)
    expect(grid['v1']['2025-11-26']).toBeNull()
    expect(grid['v2']['2025-11-26']).toEqual(a)
  })
  it('vehicle with no allocations has all nulls', () => {
    const grid = groupAllocationsByVehicle([], ['v3'], week)
    week.forEach(d => expect(grid['v3'][d]).toBeNull())
  })
  it('ignores allocations outside the week range', () => {
    const a = alloc('v1', '2025-11-20')
    const grid = groupAllocationsByVehicle([a], ['v1'], week)
    week.forEach(d => expect(grid['v1'][d]).toBeNull())
  })
})

// ── getWeekDates ──────────────────────────────────────────────────────────────
describe('getWeekDates', () => {
  it('returns 7 dates', () => {
    expect(getWeekDates('2025-11-24')).toHaveLength(7)
  })
  it('starts on the given date', () => {
    expect(getWeekDates('2025-11-24')[0]).toBe('2025-11-24')
  })
  it('ends 6 days later', () => {
    expect(getWeekDates('2025-11-24')[6]).toBe('2025-11-30')
  })
  it('returns ISO date strings (YYYY-MM-DD)', () => {
    getWeekDates('2025-11-24').forEach(d => {
      expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    })
  })
  it('handles month rollover', () => {
    const dates = getWeekDates('2025-11-28')
    expect(dates[6]).toBe('2025-12-04')
  })
})

// ── getMondayOfWeek ───────────────────────────────────────────────────────────
describe('getMondayOfWeek', () => {
  it('returns the same date when input is already Monday', () => {
    expect(getMondayOfWeek(new Date('2025-11-24'))).toBe('2025-11-24') // Monday
  })
  it('returns Monday from a Wednesday', () => {
    expect(getMondayOfWeek(new Date('2025-11-26'))).toBe('2025-11-24')
  })
  it('returns Monday from a Sunday', () => {
    expect(getMondayOfWeek(new Date('2025-11-30'))).toBe('2025-11-24')
  })
  it('returns Monday from a Friday', () => {
    expect(getMondayOfWeek(new Date('2025-11-28'))).toBe('2025-11-24')
  })
})

// ── formatDate ────────────────────────────────────────────────────────────────
describe('formatDate', () => {
  it('formats ISO date to readable string', () => {
    expect(formatDate('2025-11-24')).toBe('24 Nov 2025')
  })
  it('handles end of month', () => {
    expect(formatDate('2025-01-31')).toBe('31 Jan 2025')
  })
})

describe('formatShortDate', () => {
  it('formats without year', () => {
    expect(formatShortDate('2025-11-24')).toBe('24 Nov')
  })
})

// ── formatQuantity ────────────────────────────────────────────────────────────
describe('formatQuantity', () => {
  it('formats with L suffix', () => {
    expect(formatQuantity(5000)).toBe('5,000 L')
  })
  it('handles zero', () => {
    expect(formatQuantity(0)).toBe('0 L')
  })
  it('formats large numbers with comma separator', () => {
    expect(formatQuantity(1000000)).toBe('1,000,000 L')
  })
})

// ── simulateGPSMovement ───────────────────────────────────────────────────────
describe('simulateGPSMovement', () => {
  it('returns an object with lat and lng', () => {
    const pos = simulateGPSMovement({ lat: 40.71, lng: -74.01 })
    expect(pos).toHaveProperty('lat')
    expect(pos).toHaveProperty('lng')
  })
  it('moves towards destination when provided', () => {
    const current = { lat: 40.70, lng: -74.00 }
    const dest    = { lat: 40.75, lng: -74.05 }
    const next = simulateGPSMovement(current, dest)
    expect(next.lat).toBeGreaterThan(current.lat)
    expect(next.lng).toBeLessThan(current.lng)
  })
  it('returns slightly different position on each call without destination', () => {
    const pos = { lat: 40.71, lng: -74.01 }
    const a = simulateGPSMovement(pos)
    const b = simulateGPSMovement(pos)
    const same = a.lat === b.lat && a.lng === b.lng
    // random — vanishingly unlikely to be identical twice
    expect(same).toBe(false)
  })
})

// ── applyDarkClass ────────────────────────────────────────────────────────────
describe('applyDarkClass', () => {
  afterEach(() => {
    document.documentElement.classList.remove('dark')
  })
  it('adds dark class when theme is dark', () => {
    applyDarkClass('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
  it('removes dark class when theme is light', () => {
    document.documentElement.classList.add('dark')
    applyDarkClass('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
