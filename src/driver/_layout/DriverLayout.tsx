import { useState, useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAppSelector, useAppDispatch } from '../../shared/hooks'
import { ThemeToggle } from '../../shared/components/ui'
import { setRole } from '../../store/slices/authSlice'
import { setSelectedDriver } from '../../store/slices/driverSlice'
import { api } from '../../store/endpoints'
import type { Driver } from '../../shared/types'
import { ClipboardDocumentListIcon, MapIcon, ClockIcon, TruckIcon } from '@heroicons/react/24/outline'

export default function DriverLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const activeShift = useAppSelector(s => s.driver.activeShift)
  const selectedDriverId = useAppSelector(s => s.driver.selectedDriverId)
  const [drivers, setDrivers] = useState<Driver[]>([])

  useEffect(() => { api.getDrivers().then(setDrivers) }, [])

  const switchToAdmin = () => { dispatch(setRole('admin')); navigate('/admin/dashboard') }

  const tabs = [
    { to: '/driver/shift',   icon: ClipboardDocumentListIcon, label: 'Shift' },
    { to: '/driver/map',     icon: MapIcon,                   label: 'Map' },
    { to: '/driver/history', icon: ClockIcon,                 label: 'History' },
  ]

  return (
    <div className="h-screen bg-gray-50 dark:bg-gray-950 flex flex-col max-w-md mx-auto relative">
      <div className="bg-brand-600 dark:bg-brand-800 text-white px-4 py-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center">
            <TruckIcon className="w-4 h-4" />
          </div>
          <div>
            <p className="text-sm font-semibold">FleetPanda Driver</p>
            <p className="text-xs text-white/70">
              {activeShift ? `Shift active · ${activeShift.vehicleId}` : 'No active shift'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedDriverId}
            onChange={e => dispatch(setSelectedDriver(e.target.value))}
            className="text-xs bg-white/20 text-white border border-white/30 rounded-lg px-2 py-1 outline-none cursor-pointer"
          >
            {drivers.map(driver => (
              <option key={driver.id} value={driver.id} className="text-gray-900 bg-white">
                {driver.name}
              </option>
            ))}
          </select>
          <ThemeToggle size="sm" />
          <button onClick={switchToAdmin} className="text-xs text-white/70 hover:text-white px-2 py-1 rounded transition-colors">
            Admin
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pb-16">
        <Outlet />
      </div>

      <nav role="tablist" className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 flex z-40">
        {tabs.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to} to={to} role="tab"
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center py-2.5 text-xs gap-1 transition-colors ${
                isActive ? 'text-brand-600 dark:text-brand-400' : 'text-gray-500 dark:text-gray-400'
              }`
            }
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
            <span className="font-medium">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
