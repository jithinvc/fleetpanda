import { lazy, Suspense, useState, useEffect } from 'react'
import { find, keyBy } from 'lodash-es'
import { useAppDispatch, useAppSelector, useTheme } from '../../shared/hooks'
import { updateLocation } from '../../store/slices/driverSlice'
import { api } from '../../store/endpoints'
import { simulateGPSMovement } from '../../shared/utils'
import { SkeletonLoader } from '../../shared/components/ui'
import { ArrowPathIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import type { Hub, Order } from '../../shared/types'

const MapContainer = lazy(() => import('../../shared/components/MapContainer'))

export default function DriverMapPage() {
  const dispatch = useAppDispatch()
  const { isDark } = useTheme()
  const activeShift = useAppSelector(state => state.driver.activeShift)
  const currentLocation = useAppSelector(state => state.driver.currentLocation) ?? { lat: 40.7128, lng: -74.006 }
  const selectedDriverId = useAppSelector(state => state.driver.selectedDriverId)

  const [hubs, setHubs] = useState<Hub[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    Promise.all([api.getHubs(), api.getOrders({ driverId: selectedDriverId })])
      .then(([fetchedHubs, fetchedOrders]) => { setHubs(fetchedHubs); setOrders(fetchedOrders) })
  }, [selectedDriverId])

  const hubsById = keyBy(hubs, 'id')
  const activeOrder = find(orders, { status: 'in_transit' })
  const destination = activeOrder ? hubsById[activeOrder.destinationId] : undefined

  const handleGPSUpdate = async () => {
    if (!activeShift) { toast.error('Start your shift first'); return }
    const newPos = simulateGPSMovement(currentLocation, destination?.coordinates)
    dispatch(updateLocation(newPos))
    setUpdating(true)
    try {
      await api.updateVehicleLocation(activeShift.vehicleId, newPos)
      toast.success('GPS location updated')
    } catch { toast.error('Failed to update GPS') }
    finally { setUpdating(false) }
  }

  return (
    <div className="p-4 flex flex-col h-full gap-4">
      {destination && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-900 dark:text-white">{destination.name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Current destination · {destination.address}</p>
          </div>
          <span className="text-xs bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-400 px-2 py-1 rounded-lg">In transit</span>
        </div>
      )}

      <div className="flex-1 rounded-xl overflow-hidden min-h-[300px]">
        <Suspense fallback={<SkeletonLoader variant="map" />}>
          <MapContainer
            center={currentLocation} zoom={14}
            driverLocation={currentLocation}
            hubs={destination ? [destination] : hubs}
            destinationId={destination?.id}
            showRoute={!!destination}
            darkMode={isDark} height="100%"
          />
        </Suspense>
      </div>

      <div>
        <button onClick={handleGPSUpdate} disabled={updating || !activeShift} className="w-full flex items-center justify-center gap-2 py-3 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl font-medium text-sm active:scale-95 transition-all">
          <ArrowPathIcon className={`w-5 h-5 ${updating ? 'animate-spin' : ''}`} />
          {updating ? 'Updating…' : 'Send GPS update'}
        </button>
        {!activeShift && <p className="text-xs text-gray-400 text-center mt-1.5">Start your shift to send GPS updates</p>}
      </div>
    </div>
  )
}
