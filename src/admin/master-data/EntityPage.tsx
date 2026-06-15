import { useState } from 'react'
import { Search, Pencil, Trash2 } from 'lucide-react'
import DataTable from '../../shared/components/DataTable'
import Modal, { ConfirmModal } from '../../shared/components/Modal'
import FormBuilder from '../../shared/components/FormBuilder'
import { ThemeToggle } from '../../shared/components/ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import type { ColumnDef } from '../../shared/types'
import toast from 'react-hot-toast'

interface EntityPageProps<T extends { id: string }> {
  title: string
  data: T[]
  isLoading?: boolean
  columns: ColumnDef<T>[]
  fields: Parameters<typeof FormBuilder>[0]['fields']
  onCreate: (data: Record<string, unknown>) => Promise<void>
  onUpdate: (id: string, data: Record<string, unknown>) => Promise<void>
  onDelete: (id: string) => Promise<void>
  searchable?: (item: T, q: string) => boolean
}

export default function EntityPage<T extends { id: string }>({ title, data, isLoading, columns, fields, onCreate, onUpdate, onDelete, searchable }: EntityPageProps<T>) {
  const [search, setSearch] = useState('')
  const [editItem, setEditItem] = useState<T | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteItem, setDeleteItem] = useState<T | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const filtered = search && searchable ? data.filter(item => searchable(item, search)) : data

  const actionColumns: ColumnDef<T>[] = [
    ...columns,
    {
      key: '_actions', header: '', width: '80px',
      renderCell: (item) => (
        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
          <Button variant="ghost" size="icon" onClick={() => setEditItem(item)} aria-label={`Edit ${title}`} className="h-8 w-8 text-muted-foreground hover:text-foreground">
            <Pencil className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteItem(item)} aria-label={`Delete ${title}`} className="h-8 w-8 text-muted-foreground hover:text-destructive">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ]

  const handleCreate = async (formData: Record<string, unknown>) => {
    setSubmitting(true)
    try {
      await onCreate(formData)
      toast.success(`${title} created`)
      setCreating(false)
    } catch (err: unknown) {
      toast.error((err as { message?: string })?.message ?? `Failed to create ${title.toLowerCase()}`)
    } finally { setSubmitting(false) }
  }

  const handleUpdate = async (formData: Record<string, unknown>) => {
    if (!editItem) return
    setSubmitting(true)
    try {
      await onUpdate(editItem.id, formData)
      toast.success(`${title} updated`)
      setEditItem(null)
    } catch (err: unknown) {
      toast.error((err as { message?: string })?.message ?? `Failed to update ${title.toLowerCase()}`)
    } finally { setSubmitting(false) }
  }

  const handleDelete = async () => {
    if (!deleteItem) return
    setDeleting(true)
    try {
      await onDelete(deleteItem.id)
      toast.success(`${title} deleted`)
      setDeleteItem(null)
    } catch (err: unknown) {
      toast.error((err as { message?: string })?.message ?? `Cannot delete — item has active references`)
      setDeleteItem(null)
    } finally { setDeleting(false) }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-background border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold">{title}</h1>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{data.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button size="sm" onClick={() => setCreating(true)}>+ Add {title.toLowerCase()}</Button>
        </div>
      </div>

      {searchable && (
        <div className="px-6 py-4">
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()}…`} className="pl-9" />
          </div>
        </div>
      )}

      <div className={`${searchable ? '' : 'mt-4'} px-6 pb-6`}>
        <Card className="overflow-hidden">
          <DataTable columns={actionColumns} data={filtered} isLoading={isLoading} emptyMessage={`No ${title.toLowerCase()} found. Add your first one.`} />
        </Card>
      </div>

      <Modal isOpen={creating} onClose={() => setCreating(false)} title={`Add ${title}`} size="md">
        <FormBuilder fields={fields} onSubmit={handleCreate} isSubmitting={submitting} submitLabel={`Create ${title.toLowerCase()}`} />
      </Modal>

      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title={`Edit ${title}`} size="md">
        {editItem && <FormBuilder fields={fields} onSubmit={handleUpdate} defaultValues={editItem as Record<string, unknown>} isSubmitting={submitting} submitLabel="Save changes" />}
      </Modal>

      <ConfirmModal isOpen={!!deleteItem} onCancel={() => setDeleteItem(null)} onConfirm={handleDelete} title={`Delete ${title.toLowerCase()}`} description={`Are you sure you want to delete this ${title.toLowerCase()}? This action cannot be undone.`} confirmLabel="Delete" variant="danger" isLoading={deleting} />
    </div>
  )
}
