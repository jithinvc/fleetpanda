import type { OrderStatus } from '../../shared/types'

export const ORDER_TABS: { label: string; value: OrderStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Assigned', value: 'assigned' },
  { label: 'In transit', value: 'in_transit' },
  { label: 'Completed', value: 'completed' },
  { label: 'Failed', value: 'failed' },
]
