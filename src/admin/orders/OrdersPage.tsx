import { useState, useEffect } from 'react'
import { filter, keyBy } from 'lodash-es'
import { api } from '../../store/endpoints'
import { useAppDispatch, useAppSelector, useDebounce } from '../../shared/hooks'
import { setStatusFilter, setSearchQuery } from '../../store/slices/orderSlice'
import DataTable from '../../shared/components/DataTable'
import StatusBadge from '../../shared/components/StatusBadge'
import Modal from '../../shared/components/Modal'
import FormBuilder from '../../shared/components/FormBuilder'
import { ThemeToggle } from '../../shared/components/ui'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import type { Order, Hub, Product, Driver } from '../../shared/types'
import { formatDate } from '../../shared/utils'
import toast from 'react-hot-toast'
import { ORDER_TABS } from './orderConstants'

export default function OrdersPage() {
  const dispatch = useAppDispatch()
  const statusFilter = useAppSelector(state => state.orders.statusFilter)
  const searchQuery = useAppSelector(state => state.orders.searchQuery)
  const debouncedSearch = useDebounce(searchQuery, 300)

  const [orders, setOrders] = useState<Order[]>([])
  const [hubs, setHubs] = useState<Hub[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null)
  const [assignDriverId, setAssignDriverId] = useState('')

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    Promise.all([api.getHubs(), api.getProducts(), api.getDrivers()])
      .then(([fetchedHubs, fetchedProducts, fetchedDrivers]) => {
        setHubs(fetchedHubs); setProducts(fetchedProducts); setDrivers(fetchedDrivers)
      })
  }, [])

  useEffect(() => {
    setLoading(true)
    api.getOrders({ status: statusFilter, search: debouncedSearch })
      .then(setOrders)
      .finally(() => setLoading(false))
  }, [statusFilter, debouncedSearch])

  const reloadOrders = () =>
    api.getOrders({ status: statusFilter, search: debouncedSearch }).then(setOrders)

  const hubsById = keyBy(hubs, 'id')
  const productsById = keyBy(products, 'id')
  const driversById = keyBy(drivers, 'id')
  const activeProducts = filter(products, 'isActive')

  const handleCreate = async (data: Record<string, unknown>) => {
    setCreating(true)
    try {
      await api.createOrder(data as Partial<Order>)
      await reloadOrders()
      toast.success('Order created')
      setShowCreate(false)
    } catch { toast.error('Failed to create order') }
    finally { setCreating(false) }
  }

  const handleAssign = async () => {
    if (!assignOrderId || !assignDriverId) return
    setAssigning(true)
    try {
      await api.assignDriver(assignOrderId, assignDriverId)
      await reloadOrders()
      toast.success('Driver assigned')
      setAssignOrderId(null)
    } catch { toast.error('Failed to assign driver') }
    finally { setAssigning(false) }
  }

  const columns = [
    { key: 'id', header: 'Order ID', width: '100px', renderCell: (order: Order) => <span className="font-mono text-xs font-medium">{order.id}</span> },
    { key: 'source', header: 'Source', renderCell: (order: Order) => <span className="text-sm text-gray-500">{hubsById[order.sourceId]?.name ?? order.sourceId}</span> },
    { key: 'dest', header: 'Destination', renderCell: (order: Order) => <span className="text-sm">{hubsById[order.destinationId]?.name ?? order.destinationId}</span> },
    { key: 'product', header: 'Product', width: '90px', renderCell: (order: Order) => <span className="text-sm capitalize">{productsById[order.product]?.name ?? order.product}</span> },
    { key: 'qty', header: 'Qty', width: '90px', renderCell: (order: Order) => <span className="text-sm">{order.quantity.toLocaleString()} L</span> },
    { key: 'date', header: 'Delivery', width: '100px', renderCell: (order: Order) => <span className="text-sm text-gray-500">{formatDate(order.deliveryDate)}</span> },
    { key: 'driver', header: 'Driver', renderCell: (order: Order) => order.assignedDriverId
      ? <span className="text-sm">{driversById[order.assignedDriverId]?.name ?? '—'}</span>
      : <span className="text-gray-400 text-sm">Unassigned</span>
    },
    { key: 'status', header: 'Status', width: '110px', renderCell: (order: Order) => <StatusBadge status={order.status} /> },
    { key: 'actions', header: '', width: '80px', renderCell: (order: Order) => (
      order.status === 'pending' ? (
        <button onClick={e => { e.stopPropagation(); setAssignOrderId(order.id) }} className="px-2 py-1 text-xs text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 rounded hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors">
          Assign
        </button>
      ) : null
    )},
  ]

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Orders</h1>
          <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded-full">{orders.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button onClick={() => setShowCreate(true)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors">
            + Create order
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 flex-1 min-w-0 max-w-xs">
          <MagnifyingGlassIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <input value={searchQuery} onChange={e => dispatch(setSearchQuery(e.target.value))} placeholder="Search orders…" className="bg-transparent text-sm text-gray-700 dark:text-gray-300 placeholder-gray-400 outline-none w-full" />
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {ORDER_TABS.map(tab => (
            <button key={tab.value} onClick={() => dispatch(setStatusFilter(tab.value))} className={`px-3 py-1.5 text-xs rounded-lg whitespace-nowrap transition-colors ${statusFilter === tab.value ? 'bg-brand-600 text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 m-6 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden">
        <DataTable columns={columns} data={orders} isLoading={loading} emptyMessage="No orders found. Create your first order." />
      </div>

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create order" size="md">
        <FormBuilder
          fields={[
            { name: 'sourceId', label: 'Source', type: 'select', options: hubs.map(hub => ({ value: hub.id, label: `${hub.name} (${hub.type})` })), rules: { required: 'Select a source' } },
            { name: 'destinationId', label: 'Destination', type: 'select', options: hubs.map(hub => ({ value: hub.id, label: `${hub.name} (${hub.type})` })), rules: { required: 'Select a destination' } },
            { name: 'product', label: 'Product', type: 'select', options: activeProducts.map(product => ({ value: product.id, label: product.name })), rules: { required: 'Select a product' } },
            { name: 'quantity', label: 'Quantity (litres)', type: 'number', placeholder: 'e.g. 5000', rules: { required: 'Required', min: { value: 1, message: 'Must be positive' }, valueAsNumber: true } },
            { name: 'deliveryDate', label: 'Delivery date', type: 'date', rules: { required: 'Select a date', validate: (date: string) => new Date(date) >= new Date(today) || 'Date cannot be in the past' } },
          ]}
          onSubmit={handleCreate}
          isSubmitting={creating}
          submitLabel="Create order"
        />
      </Modal>

      <Modal isOpen={!!assignOrderId} onClose={() => setAssignOrderId(null)} title="Assign driver"
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => setAssignOrderId(null)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={handleAssign} disabled={!assignDriverId || assigning} className="px-4 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors disabled:opacity-50">
              {assigning ? 'Assigning…' : 'Assign driver'}
            </button>
          </div>
        }
      >
        <select value={assignDriverId} onChange={e => setAssignDriverId(e.target.value)} className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white">
          <option value="">Select a driver…</option>
          {drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
        </select>
      </Modal>
    </div>
  )
}
