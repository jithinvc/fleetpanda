import { useContext } from 'react'
import type { EventProps } from 'react-big-calendar'
import { format } from 'date-fns'
import { ExclamationCircleIcon, XMarkIcon } from '@heroicons/react/24/outline'
import type { CalendarEvent } from '../../shared/types'
import { AllocationDeleteCtx } from './allocationConstants'

export default function AllocationEventTile({ event }: EventProps<CalendarEvent>) {
  const onDelete = useContext(AllocationDeleteCtx)

  function handleDeleteClick(clickEvent: React.MouseEvent) {
    clickEvent.stopPropagation()
    onDelete(event.allocationId)
  }

  return (
    <div className="h-full px-1.5 py-1 flex flex-col gap-0.5 relative group min-w-0">
      <div className="flex items-center gap-1 min-w-0">
        {event.hasConflict && (
          <ExclamationCircleIcon className="w-3 h-3 text-red-200 flex-shrink-0" aria-label="Conflict" />
        )}
        <span className="text-xs font-medium truncate leading-tight">{event.title}</span>
      </div>
      <span className="text-[10px] opacity-75 leading-none">
        {format(event.start, 'HH:mm')}–{format(event.end, 'HH:mm')}
      </span>
      <button
        onClick={handleDeleteClick}
        aria-label="Remove allocation"
        className="absolute top-0.5 right-0.5 opacity-0 group-hover:opacity-100 transition-opacity rounded text-white/80 hover:text-white"
      >
        <XMarkIcon className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
