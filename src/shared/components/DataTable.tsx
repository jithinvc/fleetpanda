import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { ColumnDef } from '../types'
import { EmptyState } from './ui'
import { useBreakpoint } from '../hooks'

interface DataTableProps<T extends { id: string }> {
  columns: ColumnDef<T>[]
  data: T[]
  isLoading?: boolean
  onRowClick?: (row: T) => void
  emptyMessage?: string
  pageSize?: number
}

export default function DataTable<T extends { id: string }>({ columns, data, isLoading, onRowClick, emptyMessage = 'No data found.', pageSize = 10 }: DataTableProps<T>) {
  const [page, setPage] = useState(0)
  const { isMobile } = useBreakpoint()

  if (isLoading) return (
    <div className="space-y-2 p-4">
      {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
    </div>
  )
  if (!data.length) return <EmptyState title={emptyMessage} />

  if (isMobile) return <CardList columns={columns} data={data} onCardClick={onRowClick} />

  const totalPages = Math.ceil(data.length / pageSize)
  const slice = data.slice(page * pageSize, (page + 1) * pageSize)

  return (
    <div>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map(col => (
              <TableHead key={col.key} style={col.width ? { width: col.width } : undefined}>
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {slice.map(row => (
            <TableRow
              key={row.id}
              onClick={() => onRowClick?.(row)}
              className={onRowClick ? 'cursor-pointer' : ''}
            >
              {columns.map(col => (
                <TableCell key={col.key}>{col.renderCell(row)}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground">
            {page * pageSize + 1}–{Math.min((page + 1) * pageSize, data.length)} of {data.length}
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} aria-label="Previous page">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            {Array.from({ length: totalPages }, (_, i) => (
              <Button key={i} variant={i === page ? 'default' : 'ghost'} size="sm" onClick={() => setPage(i)} className="w-8 h-8 p-0 text-xs">
                {i + 1}
              </Button>
            ))}
            <Button variant="ghost" size="icon" onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} aria-label="Next page">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

interface CardListProps<T extends { id: string }> {
  columns: ColumnDef<T>[]; data: T[]
  onCardClick?: (row: T) => void; isLoading?: boolean; emptyMessage?: string
}
export function CardList<T extends { id: string }>({ columns, data, onCardClick, isLoading, emptyMessage = 'No items found.' }: CardListProps<T>) {
  if (isLoading) return <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
  if (!data.length) return <EmptyState title={emptyMessage} />
  return (
    <div className="divide-y divide-border">
      {data.map(row => (
        <div key={row.id} onClick={() => onCardClick?.(row)} className={`px-4 py-3 ${onCardClick ? 'cursor-pointer hover:bg-muted/50' : ''}`}>
          {columns.slice(0, 4).map((col, i) => (
            <div key={col.key} className={i === 0 ? 'font-medium text-sm mb-1' : 'text-xs text-muted-foreground flex items-center gap-1'}>
              {i > 0 && <span className="text-muted-foreground/60">{col.header}:</span>}
              {col.renderCell(row)}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
