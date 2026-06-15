import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector, useBreakpoint } from '../../shared/hooks'
import { toggleSidebar } from '../../store/slices/uiSlice'
import { setRole } from '../../store/slices/authSlice'
import { ThemeToggle } from '../../shared/components/ui'
import {
  HomeIcon, MapIcon, ClipboardDocumentListIcon, CalendarDaysIcon,
  ArchiveBoxIcon, Squares2X2Icon, UserGroupIcon, TruckIcon,
  BeakerIcon, Bars3Icon, XMarkIcon, ArrowRightOnRectangleIcon
} from '@heroicons/react/24/outline'

const OVERVIEW_NAV = [
  { to: '/admin/dashboard', icon: HomeIcon,                   label: 'Dashboard' },
  { to: '/admin/map',       icon: MapIcon,                    label: 'Fleet map' },
  { to: '/admin/orders',    icon: ClipboardDocumentListIcon,  label: 'Orders' },
  { to: '/admin/allocation',icon: CalendarDaysIcon,           label: 'Allocation' },
  { to: '/admin/inventory', icon: ArchiveBoxIcon,             label: 'Inventory' },
]

const MASTER_NAV = [
  { to: '/admin/products', icon: BeakerIcon,     label: 'Products' },
  { to: '/admin/hubs',     icon: Squares2X2Icon, label: 'Hubs' },
  { to: '/admin/drivers',  icon: UserGroupIcon,  label: 'Drivers' },
  { to: '/admin/vehicles', icon: TruckIcon,      label: 'Vehicles' },
]

export default function AdminLayout() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { isMobile } = useBreakpoint()
  const sidebarOpen = useAppSelector(s => s.ui.sidebarOpen)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${isActive
      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400 font-medium'
      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'}`

  const switchToDriver = () => { dispatch(setRole('driver')); navigate('/driver/shift') }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {/* Sidebar — desktop only */}
      {!isMobile && (
        <aside className={`${sidebarOpen ? 'w-56' : 'w-14'} flex-shrink-0 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 flex flex-col transition-all duration-200`}>
          <div className="flex items-center gap-2 px-3 py-4 border-b border-gray-200 dark:border-gray-800">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
              <TruckIcon className="w-5 h-5 text-white" />
            </div>
            {sidebarOpen && <span className="font-semibold text-gray-900 dark:text-white text-sm">FleetPanda</span>}
          </div>

          <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
            {sidebarOpen && <p className="px-3 py-1 text-xs font-medium text-gray-400 uppercase tracking-wider">Overview</p>}
            {OVERVIEW_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={linkClass}>
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && label}
              </NavLink>
            ))}
            {sidebarOpen && <p className="px-3 py-1 mt-2 text-xs font-medium text-gray-400 uppercase tracking-wider">Master data</p>}
            {MASTER_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={linkClass}>
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && label}
              </NavLink>
            ))}
          </nav>

          <div className="border-t border-gray-200 dark:border-gray-800 p-2 space-y-1">
            <ThemeToggle size="sm" />
            <button onClick={switchToDriver} title="Switch to driver view" className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <ArrowRightOnRectangleIcon className="w-4 h-4 flex-shrink-0" />
              {sidebarOpen && 'Driver view'}
            </button>
            <button onClick={() => dispatch(toggleSidebar())} aria-label="Toggle sidebar" className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              {sidebarOpen ? <XMarkIcon className="w-4 h-4" /> : <Bars3Icon className="w-4 h-4" />}
              {sidebarOpen && 'Collapse'}
            </button>
          </div>
        </aside>
      )}

      <div className={`flex-1 flex flex-col min-w-0 overflow-hidden ${isMobile ? 'pb-28' : ''}`}>
        <Outlet />
      </div>

      {/* Bottom nav — mobile */}
      {isMobile && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
          {/* Master data strip */}
          <div className="flex items-center gap-1 px-2 py-1.5 border-b border-gray-100 dark:border-gray-800 overflow-x-auto scrollbar-none">
            <span className="flex-shrink-0 text-[10px] font-medium text-gray-400 uppercase tracking-wider pr-1">Data</span>
            {MASTER_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} className={({ isActive }) =>
                `flex-shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors ${isActive
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400 font-medium'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`
              }>
                <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>
          {/* Main tabs */}
          <nav role="tablist" className="flex">
            {OVERVIEW_NAV.map(({ to, icon: Icon, label }) => (
              <NavLink key={to} to={to} role="tab" className={({ isActive }) =>
                `flex-1 flex flex-col items-center py-2 text-xs gap-1 transition-colors ${isActive ? 'text-brand-600 dark:text-brand-400' : 'text-gray-500 dark:text-gray-400'}`
              }>
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </div>
  )
}
