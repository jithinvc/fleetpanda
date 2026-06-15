import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { countBy, filter, round, take, toPairs } from 'lodash-es'
import { api } from '../../store/endpoints'
import { MetricCard, SkeletonLoader } from '../../shared/components/ui'
import StatusBadge from '../../shared/components/StatusBadge'
import { ThemeToggle } from '../../shared/components/ui'
import { formatDate, calculateLowStock } from '../../shared/utils'
import type { Order, Hub, VehiclePosition } from '../../shared/types'

export default function DashboardPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [positions, setPositions] = useState<VehiclePosition[]>([])
  const [hubs, setHubs] = useState<Hub[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getOrders(), api.getVehiclePositions(), api.getHubs()])
      .then(([fetchedOrders, fetchedPositions, fetchedHubs]) => {
        setOrders(fetchedOrders); setPositions(fetchedPositions); setHubs(fetchedHubs)
      })
      .finally(() => setLoading(false))
  }, [])

  const statusCounts = countBy(orders, 'status')
  const completed = statusCounts.completed ?? 0
  const completionPct = round(orders.length > 0 ? (completed / orders.length) * 100 : 0)
  const lowStockAlerts = filter(hubs, hub => calculateLowStock(hub).length > 0)

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Dashboard</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/admin/orders" className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors">
            + New order
          </Link>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard label="Active vehicles" value={positions.length} sub={`${statusCounts.in_transit ?? 0} in transit`} isLoading={loading} />
          <MetricCard label="Orders today" value={orders.length} sub={`${statusCounts.pending ?? 0} pending assignment`} isLoading={loading} />
          <MetricCard label="Completion rate" value={`${completionPct}%`} sub={`${completed} completed`} isLoading={loading} />
          <MetricCard
            label="Low stock alerts" value={lowStockAlerts.length}
            sub={lowStockAlerts.length > 0 ? 'Needs attention' : 'All good'}
            variant={lowStockAlerts.length > 2 ? 'critical' : lowStockAlerts.length > 0 ? 'warning' : 'default'}
            isLoading={loading}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Recent orders</h2>
              <Link to="/admin/orders" className="text-xs text-brand-600 dark:text-brand-400 hover:underline">View all →</Link>
            </div>
            {loading ? <SkeletonLoader count={5} /> : (
              <div className="divide-y divide-gray-50 dark:divide-gray-800">
                {take(orders, 6).map(order => (
                  <div key={order.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{order.id}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{order.destinationId} · {order.product}</p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={order.status} size="sm" />
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(order.deliveryDate)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Inventory snapshot</h2>
              <Link to="/admin/inventory" className="text-xs text-brand-600 dark:text-brand-400 hover:underline">Full inventory →</Link>
            </div>
            {loading ? <SkeletonLoader count={4} /> : (
              <div className="divide-y divide-gray-50 dark:divide-gray-800">
                {take(hubs, 5).flatMap(hub =>
                  toPairs(hub.inventory).map(([prod, qty]) => {
                    const cap = hub.capacity[prod] ?? 0
                    const pct = cap > 0 ? round((qty / cap) * 100) : 0
                    const color = pct >= 30 ? 'bg-green-500' : pct >= 10 ? 'bg-amber-400' : 'bg-red-500'
                    return (
                      <div key={`${hub.id}-${prod}`} className="flex items-center gap-3 px-5 py-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{hub.name}</p>
                          <p className="text-xs text-gray-400">{prod}</p>
                        </div>
                        <div className="flex items-center gap-2 w-32">
                          <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full">
                            <div className={`h-1.5 rounded-full ${color}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs text-gray-500 dark:text-gray-400 w-12 text-right">{qty.toLocaleString()}</span>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
