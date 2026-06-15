import { useState, useEffect } from 'react'
import { every, filter, find, includes, isEmpty, keyBy, map } from 'lodash-es'
import { useAppDispatch, useAppSelector } from '../../shared/hooks'
import { setActiveShift, clearShift } from '../../store/slices/driverSlice'
import { api } from '../../store/endpoints'
import StatusBadge from '../../shared/components/StatusBadge'
import Modal from '../../shared/components/Modal'
import { SkeletonLoader } from '../../shared/components/ui'
import { CheckCircleIcon, XCircleIcon, PlayIcon, StopIcon, TruckIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import type { Shift, Order, Vehicle, Hub, Product, Allocation } from '../../shared/types'
const today = new Date().toISOString().split('T')[0]

// if there are multiple shifts for the day we should show multiple shifts in the UI and allow starting/ending each one separately, but for simplicity we'll just pick the first one (if any) for now

export default function ShiftPage() {
  const dispatch = useAppDispatch()
  const activeShift = useAppSelector(state => state.driver.activeShift)
  const selectedDriverId = useAppSelector(state => state.driver.selectedDriverId)

  const [shifts, setShifts] = useState<Shift[]>([])
  const [todayAllocation, setTodayAllocation] = useState<Allocation | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [hubs, setHubs] = useState<Hub[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [ending, setEnding] = useState(false)
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null)
  const [failOrderId, setFailOrderId] = useState<string | null>(null)
  const [failReason, setFailReason] = useState('')

  useEffect(() => {
    setLoading(true)
    Promise.all([
      api.getShifts({ driverId: selectedDriverId, date: today }),
      api.getAllocations({ driverId: selectedDriverId, date: today }),
      api.getOrders({ driverId: selectedDriverId }),
      api.getVehicles(), api.getHubs(), api.getProducts(),
    ]).then(([fetchedShifts, fetchedAllocations, fetchedOrders, fetchedVehicles, fetchedHubs, fetchedProducts]) => {
      setShifts(fetchedShifts)
      setTodayAllocation(fetchedAllocations[0] ?? null)
      setOrders(fetchedOrders); setVehicles(fetchedVehicles); setHubs(fetchedHubs); setProducts(fetchedProducts)
    }).finally(() => setLoading(false))
  }, [selectedDriverId])

  const reloadShifts = () => api.getShifts({ driverId: selectedDriverId, date: today }).then(setShifts)
  const reloadOrders = () => api.getOrders({ driverId: selectedDriverId }).then(setOrders)

  const vehiclesById = keyBy(vehicles, 'id')
  const hubsById = keyBy(hubs, 'id')
  const productsById = keyBy(products, 'id')

  const shift = activeShift ?? find(shifts, record => record.driverId === selectedDriverId && !record.endedAt) ?? null
  const allocatedVehicleId = shift?.vehicleId ?? todayAllocation?.vehicleId
  const vehicle = allocatedVehicleId ? vehiclesById[allocatedVehicleId] : null
  const shiftOrders = shift
    ? filter(orders, order => includes(shift.orderIds, order.id))
    : filter(orders, order => includes(['assigned', 'in_transit', 'completed', 'failed'], order.status) && order.assignedDriverId === selectedDriverId)
  const canStart = !!(todayAllocation || !isEmpty(shifts))
  const allResolved = every(shiftOrders, order => includes(['completed', 'failed'], order.status))

  const handleStart = async () => {
    setStarting(true)
    try {
      const vehicleId = todayAllocation?.vehicleId ?? shifts[0]?.vehicleId ?? 'vehicle-1'
      const newShift = await api.startShift({ driverId: selectedDriverId, vehicleId, date: today, orderIds: map(shiftOrders, 'id') })
      dispatch(setActiveShift(newShift))
      await reloadShifts()
      toast.success('Shift started!')
    } catch (err) { toast.error((err as { message?: string })?.message ?? 'Failed to start shift') }
    finally { setStarting(false) }
  }

  const handleEnd = async () => {
    if (!shift) return
    setEnding(true)
    try {
      await api.endShift(shift.id)
      dispatch(clearShift())
      await reloadShifts()
      toast.success('Shift ended. Great work!')
    } catch (err) { toast.error((err as { message?: string })?.message ?? 'Complete all deliveries first') }
    finally { setEnding(false) }
  }

  const handleStartDelivery = async (order: Order) => {
    if (processingOrderId) return
    setProcessingOrderId(order.id)
    try {
      await api.updateOrder(order.id, { status: 'in_transit' })
      await reloadOrders()
      toast.success('Delivery started!')
    } catch (err) { toast.error((err as { message?: string })?.message ?? 'Failed to start delivery') }
    finally { setProcessingOrderId(null) }
  }

  const handleComplete = async (order: Order) => {
    if (processingOrderId) return
    setProcessingOrderId(order.id)
    try {
      await api.updateOrder(order.id, { status: 'completed' })
      await api.updateHubInventory(order.destinationId, { product: order.product, amount: order.quantity, operation: 'increment' })
      await reloadOrders()
      toast.success('Delivery completed! Inventory updated.')
    } catch (err) { toast.error((err as { message?: string })?.message ?? 'Failed to complete delivery') }
    finally { setProcessingOrderId(null) }
  }

  const handleFail = async () => {
    if (!failOrderId || !failReason.trim() || processingOrderId) return
    setProcessingOrderId(failOrderId)
    try {
      await api.updateOrder(failOrderId, { status: 'failed', failReason })
      await reloadOrders()
      toast.error('Delivery marked as failed')
      setFailOrderId(null); setFailReason('')
    } catch { toast.error('Failed to update order') }
    finally { setProcessingOrderId(null) }
  }

  if (loading) return <div className="p-4"><SkeletonLoader variant="card" count={3} /></div>

  return (
    <div className="p-4 space-y-4">
      <div className="bg-brand-600 dark:bg-brand-800 rounded-2xl p-4 text-white">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h2 className="font-semibold">{shift ? 'Active shift' : "Today's shift"}</h2>
            <p className="text-white/70 text-sm">{today}</p>
          </div>
          {shift?.startedAt && (
            <span className="text-xs bg-white/20 px-2 py-1 rounded-full">
              Started {new Date(shift.startedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white/15 rounded-xl p-3">
            <p className="text-white/70 text-xs mb-1">Vehicle</p>
            <p className="font-semibold text-sm">{vehicle?.registration ?? shift?.vehicleId ?? '—'}</p>
          </div>
          <div className="bg-white/15 rounded-xl p-3">
            <p className="text-white/70 text-xs mb-1">Deliveries</p>
            <p className="font-semibold text-sm">{shiftOrders.length} assigned</p>
          </div>
        </div>
        <div className="flex gap-2">
          {!shift ? (
            <button onClick={handleStart} disabled={!canStart || starting} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white text-brand-700 rounded-xl font-medium text-sm disabled:opacity-50 active:scale-95 transition-all">
              <PlayIcon className="w-4 h-4" />
              {starting ? 'Starting…' : canStart ? 'Start shift' : 'No allocation today'}
            </button>
          ) : (
            <button onClick={handleEnd} disabled={!allResolved || ending} className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-white/20 hover:bg-white/30 text-white rounded-xl font-medium text-sm disabled:opacity-40 active:scale-95 transition-all">
              <StopIcon className="w-4 h-4" />
              {ending ? 'Ending…' : 'End shift'}
            </button>
          )}
        </div>
        {!canStart && !shift && <p className="text-xs text-white/60 text-center mt-2">No vehicle allocated for today</p>}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Deliveries</h3>
        {isEmpty(shiftOrders) ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">No deliveries assigned</p>
        ) : (
          <div className="space-y-3">
            {shiftOrders.map(order => {
              const hub = hubsById[order.destinationId]
              const product = productsById[order.product]
              const borderColor = order.status === 'completed' ? 'border-l-green-500' : order.status === 'failed' ? 'border-l-red-500' : 'border-l-brand-400'
              return (
                <div key={order.id} className={`bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 border-l-4 ${borderColor} rounded-xl p-4`}>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm text-gray-900 dark:text-white">{hub?.name ?? order.destinationId}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{product?.name ?? order.product} · {order.quantity.toLocaleString()} {product?.unit ?? 'L'}</p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Pickup: {hubsById[order.sourceId]?.name ?? order.sourceId}</p>
                    </div>
                    <StatusBadge status={order.status} size="sm" />
                  </div>
                  {order.failReason && <p className="text-xs text-red-600 dark:text-red-400 mb-2">Reason: {order.failReason}</p>}
                  {shift && order.status === 'assigned' && (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => handleStartDelivery(order)} disabled={!!processingOrderId} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-brand-50 dark:bg-brand-900/20 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-800 rounded-lg text-xs font-medium active:scale-95 transition-all disabled:opacity-50">
                        <TruckIcon className={`w-4 h-4 ${processingOrderId === order.id ? 'animate-spin' : ''}`} />
                        {processingOrderId === order.id ? 'Starting…' : 'Start delivery'}
                      </button>
                    </div>
                  )}
                  {shift && order.status === 'in_transit' && (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => handleComplete(order)} disabled={!!processingOrderId} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800 rounded-lg text-xs font-medium active:scale-95 transition-all disabled:opacity-50">
                        <CheckCircleIcon className={`w-4 h-4 ${processingOrderId === order.id ? 'animate-spin' : ''}`} />
                        {processingOrderId === order.id ? 'Completing…' : 'Complete'}
                      </button>
                      <button onClick={() => { setFailOrderId(order.id); setFailReason('') }} disabled={!!processingOrderId} className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 rounded-lg text-xs font-medium active:scale-95 transition-all disabled:opacity-50">
                        <XCircleIcon className="w-4 h-4" /> Failed
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Modal isOpen={!!failOrderId} onClose={() => setFailOrderId(null)} title="Mark delivery as failed"
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => setFailOrderId(null)} className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
            <button onClick={handleFail} disabled={!failReason.trim() || !!processingOrderId} className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50">
              {processingOrderId ? 'Saving…' : 'Mark failed'}
            </button>
          </div>
        }
      >
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Reason for failure</label>
        <textarea value={failReason} onChange={e => setFailReason(e.target.value)} rows={3} placeholder="e.g. Customer site closed, no one on premises…" className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none" />
      </Modal>
    </div>
  )
}
