import { useState, useEffect, useCallback, useMemo } from 'react'
import { Calendar, Views } from 'react-big-calendar'
import type { SlotInfo } from 'react-big-calendar'
import { format } from 'date-fns'
import { keyBy, times } from 'lodash-es'
import toast from 'react-hot-toast'
import 'react-big-calendar/lib/css/react-big-calendar.css'

import { useAppDispatch, useAppSelector } from '../../shared/hooks'
import { setConflictError, clearConflict, setSelectedDate } from '../../store/slices/vehicleSlice'
import { api } from '../../store/endpoints'
import type { Allocation, CalendarEvent, Driver, Vehicle } from '../../shared/types'

import { localizer, TIME_SLOTS, AllocationDeleteCtx, EVENT_STYLE_NORMAL, EVENT_STYLE_CONFLICT } from './allocationConstants'
import { findConflictIds, allocationToCalendarEvent } from './allocationHelpers'
import type { CalendarResource } from './allocationHelpers'
import AllocationEventTile from './AllocationEventTile'
import AllocationTopbar from './AllocationTopbar'
import ConflictBanner from './ConflictBanner'
import BookingModal from './BookingModal'
import type { BookingModalState } from './BookingModal'

// react-big-calendar's generic event component type doesn't accept our custom props directly
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const calendarComponents = { event: AllocationEventTile as any }

export default function AllocationPage() {
  const dispatch = useAppDispatch()
  const selectedDate = useAppSelector(state => state.vehicles.selectedDate)
  const conflictError = useAppSelector(state => state.vehicles.conflictError)

  const [allocations, setAllocations] = useState<Allocation[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [bookingModal, setBookingModal] = useState<BookingModalState | null>(null)

  const driversById = useMemo(() => keyBy(drivers, 'id'), [drivers])
  const conflictIds = useMemo(() => findConflictIds(allocations), [allocations])
  const calendarEvents = useMemo<CalendarEvent[]>(
    () => allocations.map(allocation => allocationToCalendarEvent(allocation, driversById, conflictIds)),
    [allocations, driversById, conflictIds],
  )
  const calendarResources = useMemo<CalendarResource[]>(
    () => vehicles.map(vehicle => ({ resourceId: vehicle.id, resourceTitle: `${vehicle.registration} · ${vehicle.type}` })),
    [vehicles],
  )

  useEffect(() => {
    Promise.all([api.getVehicles(), api.getDrivers()])
      .then(([fetchedVehicles, fetchedDrivers]) => { setVehicles(fetchedVehicles); setDrivers(fetchedDrivers) })
  }, [])

  useEffect(() => {
    setLoading(true)
    api.getAllocations({}).then(setAllocations).finally(() => setLoading(false))
  }, [])

  function shiftSelectedDay(direction: number) {
    const date = new Date(selectedDate)
    date.setDate(date.getDate() + direction)
    dispatch(setSelectedDate(date.toISOString().split('T')[0]))
  }

  const handleSlotSelect = useCallback((slot: SlotInfo) => {
    const resourceId = (slot as SlotInfo & { resourceId?: string }).resourceId
    if (!resourceId) return
    dispatch(clearConflict())
    const startTime = format(slot.start as Date, 'HH:mm')
    const rawEndTime = format(slot.end as Date, 'HH:mm')
    const endTime = rawEndTime > startTime ? rawEndTime : (TIME_SLOTS[TIME_SLOTS.indexOf(startTime) + 2] ?? '22:00')
    setBookingModal({ vehicleId: resourceId, date: format(slot.start as Date, 'yyyy-MM-dd'), startTime, endTime, driverId: '' })
  }, [dispatch])

  const handleAllocationDelete = useCallback(async (allocationId: string) => {
    await api.deleteAllocation(allocationId)
    setAllocations(prev => prev.filter(allocation => allocation.id !== allocationId))
    toast.success('Allocation removed')
  }, [])

  async function handleBookingSubmit() {
    if (!bookingModal?.driverId) return
    setCreating(true)
    try {
      const created = await api.createAllocation(bookingModal)
      setAllocations(prev => [...prev, created])
      toast.success('Vehicle allocated')
      setBookingModal(null)
    } catch (err) {
      const message = (err as { message?: string })?.message ?? 'Allocation conflict'
      dispatch(setConflictError(message))
      toast.error(message)
    } finally {
      setCreating(false)
    }
  }

  function handleStartTimeChange(newStartTime: string) {
    const nextEndTime = TIME_SLOTS.find(slot => slot > newStartTime) ?? '22:00'
    setBookingModal(prev => prev ? { ...prev, startTime: newStartTime, endTime: nextEndTime } : prev)
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <AllocationTopbar
        selectedDate={selectedDate}
        onPrevDay={() => shiftSelectedDay(-1)}
        onNextDay={() => shiftSelectedDay(1)}
      />

      {conflictError && (
        <ConflictBanner message={conflictError} onDismiss={() => dispatch(clearConflict())} />
      )}

      <div className="flex-1 p-4 min-h-0 overflow-hidden">
        {loading ? (
          <div className="space-y-2 p-6">
            {times(4, index => <div key={index} className="h-12 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />)}
          </div>
        ) : (
          <AllocationDeleteCtx.Provider value={handleAllocationDelete}>
            <Calendar<CalendarEvent, CalendarResource>
              localizer={localizer}
              events={calendarEvents}
              resources={calendarResources}
              resourceIdAccessor="resourceId"
              resourceTitleAccessor="resourceTitle"
              date={new Date(`${selectedDate}T12:00:00`)}
              onNavigate={date => dispatch(setSelectedDate(format(date, 'yyyy-MM-dd')))}
              defaultView={Views.DAY}
              views={[Views.DAY]}
              selectable
              onSelectSlot={handleSlotSelect}
              eventPropGetter={(event: CalendarEvent) => ({ style: event.hasConflict ? EVENT_STYLE_CONFLICT : EVENT_STYLE_NORMAL })}
              components={calendarComponents}
              min={new Date(1970, 0, 1, 6, 0)}
              max={new Date(1970, 0, 1, 22, 0)}
              step={30}
              timeslots={1}
              style={{ height: '100%' }}
            />
          </AllocationDeleteCtx.Provider>
        )}
      </div>

      <BookingModal
        modal={bookingModal}
        vehicles={vehicles}
        drivers={drivers}
        creating={creating}
        onClose={() => setBookingModal(null)}
        onSubmit={handleBookingSubmit}
        onStartTimeChange={handleStartTimeChange}
        onEndTimeChange={endTime => setBookingModal(prev => prev ? { ...prev, endTime } : prev)}
        onDriverChange={driverId => setBookingModal(prev => prev ? { ...prev, driverId } : prev)}
      />
    </div>
  )
}
