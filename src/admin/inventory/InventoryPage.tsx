import { useState, useEffect } from 'react'
import { filter, includes, map, some, toPairs } from 'lodash-es'
import { api } from '../../store/endpoints'
import { getStockLevel, calculateLowStock } from '../../shared/utils'
import { MetricCard, StockBar, ThemeToggle, SkeletonLoader } from '../../shared/components/ui'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import type { Hub, Product } from '../../shared/types'

export default function InventoryPage() {
  const [hubs, setHubs] = useState<Hub[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | 'hub' | 'terminal'>('all')
  const [levelFilter, setLevelFilter] = useState<'all' | 'ok' | 'low' | 'critical'>('all')

  useEffect(() => {
    Promise.all([api.getHubs(), api.getProducts()])
      .then(([fetchedHubs, fetchedProducts]) => { setHubs(fetchedHubs); setProducts(fetchedProducts) })
      .finally(() => setLoading(false))
  }, [])

  const alerts = filter(hubs, hub => calculateLowStock(hub).length > 0)
  const critical = filter(hubs, hub => calculateLowStock(hub, 0.1).length > 0)

  const filtered = filter(hubs, hub => {
    if (search && !includes(hub.name.toLowerCase(), search.toLowerCase())) return false
    if (typeFilter !== 'all' && hub.type !== typeFilter) return false
    if (levelFilter !== 'all') {
      const levels = map(toPairs(hub.inventory), ([prod, qty]) => getStockLevel(qty, hub.capacity[prod] ?? 0))
      if (levelFilter === 'critical' && !includes(levels, 'critical')) return false
      if (levelFilter === 'low' && !some(levels, level => level === 'low' || level === 'critical')) return false
      if (levelFilter === 'ok' && some(levels, level => level !== 'ok')) return false
    }
    return true
  })

  const rowBg = (hub: Hub) => {
    const levels = map(toPairs(hub.inventory), ([prod, qty]) => getStockLevel(qty, hub.capacity[prod] ?? 0))
    if (includes(levels, 'critical')) return 'bg-red-50 dark:bg-red-900/10'
    if (includes(levels, 'low')) return 'bg-amber-50 dark:bg-amber-900/10'
    return ''
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Inventory</h1>
          {alerts.length > 0 && <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-0.5 rounded-full">{alerts.length} alerts</span>}
        </div>
        <ThemeToggle />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 px-6 py-4">
        <MetricCard label="Total locations" value={hubs.length} isLoading={loading} />
        <MetricCard label="Low stock" value={alerts.length} variant={alerts.length > 0 ? 'warning' : 'default'} isLoading={loading} />
        <MetricCard label="Critical" value={critical.length} variant={critical.length > 0 ? 'critical' : 'default'} isLoading={loading} />
      </div>

      <div className="px-6 pb-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 flex-1 min-w-0 max-w-xs">
          <MagnifyingGlassIcon className="w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search hubs…" className="bg-transparent text-sm text-gray-700 dark:text-gray-300 placeholder-gray-400 outline-none w-full" />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as 'all' | 'hub' | 'terminal')} className="px-3 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300">
          <option value="all">All types</option>
          <option value="hub">Hubs</option>
          <option value="terminal">Terminals</option>
        </select>
        <select value={levelFilter} onChange={e => setLevelFilter(e.target.value as 'all' | 'ok' | 'low' | 'critical')} className="px-3 py-1.5 text-sm bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300">
          <option value="all">All levels</option>
          <option value="critical">Critical</option>
          <option value="low">Low stock</option>
          <option value="ok">Healthy</option>
        </select>
      </div>

      <div className="px-6 pb-6">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
          {loading ? <SkeletonLoader count={5} /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Location</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">Type</th>
                    {products.map(product => (
                      <th key={product.id} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">{product.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filtered.map(hub => (
                    <tr key={hub.id} className={rowBg(hub)}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{hub.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{hub.address}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${hub.type === 'hub' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'}`}>{hub.type}</span>
                      </td>
                      {products.map(product => {
                        const qty = hub.inventory[product.id] ?? 0
                        const cap = hub.capacity[product.id] ?? 0
                        return (
                          <td key={product.id} className="px-4 py-3 min-w-[160px]">
                            {cap > 0 ? <StockBar current={qty} capacity={cap} /> : <span className="text-xs text-gray-400">N/A</span>}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
