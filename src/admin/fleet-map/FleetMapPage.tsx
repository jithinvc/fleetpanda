import { lazy, Suspense, useState, useEffect, useCallback } from 'react'
import { filter, first, fromPairs, map } from 'lodash-es'
import { api } from '../../store/endpoints'
import { useTheme, useCountdown } from '../../shared/hooks'
import { SkeletonLoader, ThemeToggle } from '../../shared/components/ui'
import { ArrowPathIcon, FunnelIcon } from '@heroicons/react/24/outline'
import type { VehiclePosition, Hub, Driver, Vehicle, FleetFilters } from '../../shared/types'

const MapContainer = lazy(() => import('../../shared/components/MapContainer'))
const today = new Date().toISOString().split('T')[0]

export default function FleetMapPage() {
  const { isDark } = useTheme()
  const [filters, setFilters] = useState<FleetFilters>({})
  const [showFilters, setShowFilters] = useState(false)
  const [positions, setPositions] = useState<VehiclePosition[]>([])
  const [hubs, setHubs] = useState<Hub[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [allocatedVehicleIds, setAllocatedVehicleIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [fetching, setFetching] = useState(false)

  const loadPositions = useCallback(() => {
    setFetching(true)
    api.getVehiclePositions()
      .then(setPositions)
      .finally(() => { setLoading(false); setFetching(false) })
  }, [])

  useEffect(() => {
    Promise.all([api.getHubs(), api.getDrivers(), api.getVehicles(), api.getAllocations({ date: today })])
      .then(([fetchedHubs, fetchedDrivers, fetchedVehicles, fetchedAllocations]) => {
        setHubs(fetchedHubs); setDrivers(fetchedDrivers); setVehicles(fetchedVehicles)
        setAllocatedVehicleIds(new Set(map(fetchedAllocations, 'vehicleId')))
      })
    loadPositions()
  }, [loadPositions])

  useEffect(() => {
    const id = setInterval(() => { if (!document.hidden) loadPositions() }, 30000)
    return () => clearInterval(id)
  }, [loadPositions])

  const driverNames: Record<string, string> = fromPairs(
    map(drivers, driver => [driver.id, driver.name])
  )

  const seconds = useCountdown(positions)
  const filtered = filter(positions, position => {
    if (!allocatedVehicleIds.has(position.vehicleId)) return false
    if (filters.vehicleId && position.vehicleId !== filters.vehicleId) return false
    if (filters.driverId && position.driverId !== filters.driverId) return false
    return true
  })
  const center = first(positions) ?? { lat: 40.7128, lng: -74.006 }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Live fleet map</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">{filtered.length} vehicles · Updated {seconds}s ago</p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setShowFilters(prev => !prev)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <FunnelIcon className="w-4 h-4" /> Filters
          </button>
          <button onClick={loadPositions} disabled={fetching} aria-label="Refresh" className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50">
            <ArrowPathIcon className={`w-4 h-4 ${fetching ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800 px-6 py-3 flex flex-wrap gap-3">
          <select value={filters.driverId || ''} onChange={e => setFilters(prev => ({ ...prev, driverId: e.target.value || undefined }))} className="px-3 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">
            <option value="">All drivers</option>
            {drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
          </select>
          <select value={filters.vehicleId || ''} onChange={e => setFilters(prev => ({ ...prev, vehicleId: e.target.value || undefined }))} className="px-3 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300">
            <option value="">All vehicles</option>
            {vehicles.map(vehicle => <option key={vehicle.id} value={vehicle.id}>{vehicle.registration}</option>)}
          </select>
          <button onClick={() => setFilters({})} className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 transition-colors">Clear</button>
        </div>
      )}

      <div className="flex-1 p-4">
        {loading ? <SkeletonLoader variant="map" /> : (
          <Suspense fallback={<SkeletonLoader variant="map" />}>
            <MapContainer center={{ lat: center.lat, lng: center.lng }} zoom={12} vehicles={filtered} hubs={hubs} darkMode={isDark} height="100%" onVehicleClick={() => {}} driverNames={driverNames} />
          </Suspense>
        )}
      </div>

      <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 px-6 py-2 flex gap-4 flex-shrink-0">
        {[{ color: 'bg-brand-500', label: `Active (${filtered.length})` }, { color: 'bg-blue-500', label: 'Hubs' }, { color: 'bg-red-500', label: 'Destination' }].map(item => (
          <div key={item.label} className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
            <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  )
}
