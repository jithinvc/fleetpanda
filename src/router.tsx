import { createBrowserRouter, Navigate } from 'react-router-dom'

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/admin/dashboard" replace /> },
  {
    path: '/admin',
    lazy: async () => ({ Component: (await import('./admin/_layout/AdminLayout')).default }),
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', lazy: async () => ({ Component: (await import('./admin/dashboard/DashboardPage')).default }) },
      { path: 'map',       lazy: async () => ({ Component: (await import('./admin/fleet-map/FleetMapPage')).default }) },
      { path: 'orders',    lazy: async () => ({ Component: (await import('./admin/orders/OrdersPage')).default }) },
      { path: 'allocation',lazy: async () => ({ Component: (await import('./admin/allocation/AllocationPage')).default }) },
      { path: 'inventory', lazy: async () => ({ Component: (await import('./admin/inventory/InventoryPage')).default }) },
      { path: 'products',  lazy: async () => { const m = await import('./admin/master-data/MasterDataPages'); return { Component: m.ProductsPage } } },
      { path: 'hubs',      lazy: async () => { const m = await import('./admin/master-data/MasterDataPages'); return { Component: m.HubsPage } } },
      { path: 'drivers',   lazy: async () => { const m = await import('./admin/master-data/MasterDataPages'); return { Component: m.DriversPage } } },
      { path: 'vehicles',  lazy: async () => { const m = await import('./admin/master-data/MasterDataPages'); return { Component: m.VehiclesPage } } },
    ],
  },
  {
    path: '/driver',
    lazy: async () => ({ Component: (await import('./driver/_layout/DriverLayout')).default }),
    children: [
      { index: true, element: <Navigate to="/driver/shift" replace /> },
      { path: 'shift',   lazy: async () => ({ Component: (await import('./driver/shift/ShiftPage')).default }) },
      { path: 'map',     lazy: async () => ({ Component: (await import('./driver/map/DriverMapPage')).default }) },
      { path: 'history', lazy: async () => ({ Component: (await import('./driver/history/ShiftHistoryPage')).default }) },
    ],
  },
])
