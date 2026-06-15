import { find } from 'lodash-es'
import Modal from '../../shared/components/Modal'
import type { Driver, Vehicle } from '../../shared/types'
import { TIME_SLOTS } from './allocationConstants'

export interface BookingModalState {
  vehicleId: string
  date:      string
  startTime: string
  endTime:   string
  driverId:  string
}

interface Props {
  modal:             BookingModalState | null
  vehicles:          Vehicle[]
  drivers:           Driver[]
  creating:          boolean
  onClose:           () => void
  onSubmit:          () => void
  onStartTimeChange: (time: string) => void
  onEndTimeChange:   (time: string) => void
  onDriverChange:    (driverId: string) => void
}

export default function BookingModal({
  modal, vehicles, drivers, creating,
  onClose, onSubmit, onStartTimeChange, onEndTimeChange, onDriverChange,
}: Props) {
  const selectedVehicle = find(vehicles, { id: modal?.vehicleId })
  const endTimeOptions  = modal ? TIME_SLOTS.filter(slot => slot > modal.startTime) : TIME_SLOTS
  const dateLabel = modal
    ? new Date(`${modal.date}T12:00:00`).toLocaleDateString('en-GB', {
        weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      })
    : ''

  const selectClass = 'w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white'
  const labelClass  = 'block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1'

  return (
    <Modal
      isOpen={!!modal}
      onClose={onClose}
      title="Book vehicle slot"
      footer={
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            disabled={!modal?.driverId || creating}
            className="px-4 py-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {creating ? 'Booking…' : 'Book'}
          </button>
        </div>
      }
    >
      {modal && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            <strong className="text-gray-900 dark:text-white">{selectedVehicle?.registration}</strong>
            {' on '}
            <strong className="text-gray-900 dark:text-white">{dateLabel}</strong>
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start time</label>
              <select value={modal.startTime} onChange={e => onStartTimeChange(e.target.value)} className={selectClass}>
                {TIME_SLOTS.slice(0, -1).map(slot => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClass}>End time</label>
              <select value={modal.endTime} onChange={e => onEndTimeChange(e.target.value)} className={selectClass}>
                {endTimeOptions.map(slot => <option key={slot} value={slot}>{slot}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass}>Assign driver</label>
            <select value={modal.driverId} onChange={e => onDriverChange(e.target.value)} className={selectClass}>
              <option value="">Select driver…</option>
              {drivers.map(driver => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
            </select>
          </div>
        </div>
      )}
    </Modal>
  )
}
