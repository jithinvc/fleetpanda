import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { ThemeToggle } from '../../shared/components/ui'

interface Props {
  selectedDate: string
  onPrevDay:    () => void
  onNextDay:    () => void
}

export default function AllocationTopbar({ selectedDate, onPrevDay, onNextDay }: Props) {
  const dateLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day:     '2-digit',
    month:   'short',
    year:    'numeric',
  })

  return (
    <div className="sticky top-0 z-10 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4 flex items-center justify-between">
      <h1 className="text-lg font-semibold text-gray-900 dark:text-white">Vehicle allocation</h1>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <button
          onClick={onPrevDay}
          aria-label="Previous day"
          className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <ChevronLeftIcon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
        </button>
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[170px] text-center">
          {dateLabel}
        </span>
        <button
          onClick={onNextDay}
          aria-label="Next day"
          className="p-1.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <ChevronRightIcon className="w-4 h-4 text-gray-600 dark:text-gray-400" />
        </button>
      </div>
    </div>
  )
}
