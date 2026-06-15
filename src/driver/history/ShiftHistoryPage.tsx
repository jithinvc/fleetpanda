import { useState, useEffect } from 'react'
import { filter, includes, isEmpty, keyBy, orderBy, round } from 'lodash-es'
import { useAppSelector } from '../../shared/hooks'
import { api } from '../../store/endpoints'
import { SkeletonLoader, EmptyState } from '../../shared/components/ui'
import { ClockIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline'
import type { Shift, Vehicle, Order } from '../../shared/types'

export default function ShiftHistoryPage() {
  const selectedDriverId = useAppSelector(state => state.driver.selectedDriverId)

  const [shifts, setShifts] = useState<Shift[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.getShifts({ driverId: selectedDriverId }),
      api.getVehicles(),
      api.getOrders({ driverId: selectedDriverId }),
    ]).then(([s, v, o]) => { setShifts(s); setVehicles(v); setOrders(o) })
      .finally(() => setLoading(false))
  }, [selectedDriverId])

  const vehiclesById = keyBy(vehicles, 'id')
  const pastShifts = orderBy(filter(shifts, 'endedAt'), ['endedAt'], ['desc'])

  if (loading) return <div className="p-4"><SkeletonLoader variant="card" count={4} /></div>

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">Shift history</h2>
        <span className="text-xs text-gray-500 dark:text-gray-400">{pastShifts.length} shifts</span>
      </div>

      {isEmpty(pastShifts) ? (
        <EmptyState title="No past shifts" description="Your completed shifts will appear here." icon={<ClockIcon className="w-6 h-6" />} />
      ) : (
        <div className="space-y-3">
          {pastShifts.map(shift => {
            const vehicle = vehiclesById[shift.vehicleId]
            const shiftOrders = filter(orders, o => includes(shift.orderIds, o.id))
            const completed = filter(shiftOrders, { status: 'completed' }).length
            const failed = filter(shiftOrders, { status: 'failed' }).length
            const duration = shift.startedAt && shift.endedAt
              ? round((new Date(shift.endedAt).getTime() - new Date(shift.startedAt).getTime()) / 60000)
              : null
            return (
              <div key={shift.id} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-medium text-sm text-gray-900 dark:text-white">{shift.date}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{vehicle?.registration ?? shift.vehicleId} · {vehicle?.type}</p>
                  </div>
                  {duration && <span className="text-xs text-gray-400 dark:text-gray-500">{duration} min</span>}
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                    <CheckCircleIcon className="w-4 h-4" />
                    <span className="text-sm font-medium">{completed} completed</span>
                  </div>
                  {failed > 0 && (
                    <div className="flex items-center gap-1.5 text-red-500 dark:text-red-400">
                      <XCircleIcon className="w-4 h-4" />
                      <span className="text-sm font-medium">{failed} failed</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
