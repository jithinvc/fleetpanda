import { ExclamationCircleIcon, XMarkIcon } from '@heroicons/react/24/outline'

interface Props {
  message:   string
  onDismiss: () => void
}

export default function ConflictBanner({ message, onDismiss }: Props) {
  return (
    <div className="mx-6 mt-4 flex items-center gap-2 px-4 py-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
      <ExclamationCircleIcon className="w-5 h-5 text-red-500 flex-shrink-0" />
      <p className="text-sm text-red-700 dark:text-red-400">{message}</p>
      <button onClick={onDismiss} className="ml-auto text-red-500 hover:text-red-700">
        <XMarkIcon className="w-4 h-4" />
      </button>
    </div>
  )
}
