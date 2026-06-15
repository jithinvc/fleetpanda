import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { OrderStatus } from '../types'
import { STATUS_CONFIG, STATUS_SIZE } from './constants'

interface Props { status: OrderStatus; size?: 'sm' | 'md' | 'lg' }

export default function StatusBadge({ status, size = 'md' }: Props) {
  const { label, className } = STATUS_CONFIG[status]
  return (
    <Badge className={cn(STATUS_SIZE[size], className)}>
      {label}
    </Badge>
  )
}
