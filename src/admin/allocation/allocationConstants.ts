import { createContext } from 'react'
import { dateFnsLocalizer } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { enUS } from 'date-fns/locale'

export const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales: { 'en-US': enUS },
})

export const TIME_SLOTS = Array.from({ length: 33 }, (_, index) => {
  const hour   = Math.floor(index / 2) + 6
  const minute = index % 2 === 0 ? '00' : '30'
  return `${String(hour).padStart(2, '0')}:${minute}`
}) // 06:00 .. 22:00

export const AllocationDeleteCtx = createContext<(allocationId: string) => void>(() => {})

export const EVENT_STYLE_NORMAL = { backgroundColor: '#167A5A', borderColor: '#0f5e44', color: '#fff' }
export const EVENT_STYLE_CONFLICT = { backgroundColor: '#dc2626', borderColor: '#b91c1c', color: '#fff' }
