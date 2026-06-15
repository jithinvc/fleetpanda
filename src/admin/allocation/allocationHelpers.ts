import type { Allocation, CalendarEvent, Driver } from '../../shared/types'

export interface CalendarResource {
  resourceId:    string
  resourceTitle: string
}

export function findConflictIds(allocations: Allocation[]): Set<string> {
  const conflictIds = new Set<string>()

  for (let outer = 0; outer < allocations.length; outer++) {
    for (let inner = outer + 1; inner < allocations.length; inner++) {
      const first  = allocations[outer]
      const second = allocations[inner]

      const sameVehicleAndDay = first.vehicleId === second.vehicleId && first.date === second.date
      const timesOverlap      = first.startTime < second.endTime && first.endTime > second.startTime

      if (sameVehicleAndDay && timesOverlap) {
        conflictIds.add(first.id)
        conflictIds.add(second.id)
      }
    }
  }

  return conflictIds
}

export function allocationToCalendarEvent(
  allocation: Allocation,
  driversById: Record<string, Driver>,
  conflictIds: Set<string>,
): CalendarEvent {
  return {
    id:           allocation.id,
    title:        driversById[allocation.driverId]?.name ?? allocation.driverId,
    start:        new Date(`${allocation.date}T${allocation.startTime}:00`),
    end:          new Date(`${allocation.date}T${allocation.endTime}:00`),
    resourceId:   allocation.vehicleId,
    allocationId: allocation.id,
    driverId:     allocation.driverId,
    hasConflict:  conflictIds.has(allocation.id),
  }
}
