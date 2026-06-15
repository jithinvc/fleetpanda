import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { filter, orderBy, includes } from 'lodash-es'
import { Search, Pencil, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { api } from '../../store/endpoints'
import DataTable from '../../shared/components/DataTable'
import Modal, { ConfirmModal } from '../../shared/components/Modal'
import { ThemeToggle } from '../../shared/components/ui'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import toast from 'react-hot-toast'
import type { ColumnDef, Hub, Product } from '../../shared/types'

const SELECT_CLASS = 'flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'

interface HubFormFields {
  name: string
  type: 'hub' | 'terminal'
  address: string
  lat: string
  lng: string
}

interface HubFormProps {
  products: Product[]
  defaultValues?: Hub
  onSubmit: (data: Partial<Hub>) => Promise<void>
  isSubmitting: boolean
  submitLabel: string
}

function HubForm({ products, defaultValues, onSubmit, isSubmitting, submitLabel }: HubFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<HubFormFields>({
    defaultValues: {
      name:    defaultValues?.name ?? '',
      type:    defaultValues?.type ?? 'hub',
      address: defaultValues?.address ?? '',
      lat:     defaultValues?.coordinates?.lat != null ? String(defaultValues.coordinates.lat) : '',
      lng:     defaultValues?.coordinates?.lng != null ? String(defaultValues.coordinates.lng) : '',
    },
  })

  const [inventory, setInventory] = useState<Record<string, number>>(defaultValues?.inventory ?? {})
  const [capacity, setCapacity]   = useState<Record<string, number>>(defaultValues?.capacity ?? {})

  const activeProducts = filter(products, 'isActive')

  function handleFormSubmit(fields: HubFormFields) {
    const lat = parseFloat(fields.lat)
    const lng = parseFloat(fields.lng)
    onSubmit({
      name:        fields.name,
      type:        fields.type,
      address:     fields.address,
      coordinates: { lat: isNaN(lat) ? 0 : lat, lng: isNaN(lng) ? 0 : lng },
      inventory,
      capacity,
    })
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          {...register('name', { required: 'Name required' })}
          placeholder="Downtown Hub"
          className={cn(errors.name && 'border-destructive focus-visible:ring-destructive')}
        />
        {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="type">Type</Label>
        <select
          id="type"
          {...register('type', { required: 'Type required' })}
          className={cn(SELECT_CLASS, errors.type && 'border-destructive focus-visible:ring-destructive')}
        >
          <option value="hub">Hub</option>
          <option value="terminal">Terminal</option>
        </select>
        {errors.type && <p className="text-xs text-destructive">{errors.type.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          {...register('address', { required: 'Address required' })}
          placeholder="123 Main St, City"
          className={cn(errors.address && 'border-destructive focus-visible:ring-destructive')}
        />
        {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="lat">Latitude</Label>
          <Input id="lat" type="number" step="any" {...register('lat')} placeholder="40.7128" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lng">Longitude</Label>
          <Input id="lng" type="number" step="any" {...register('lng')} placeholder="-74.006" />
        </div>
      </div>

      {activeProducts.length > 0 && (
        <div className="border-t pt-4 space-y-2">
          <p className="text-sm font-medium">Inventory &amp; capacity</p>
          <div className="grid grid-cols-[1fr_110px_110px] gap-x-3 gap-y-1 items-center">
            <span className="text-xs text-muted-foreground">Product</span>
            <span className="text-xs text-muted-foreground">Stock</span>
            <span className="text-xs text-muted-foreground">Capacity</span>

            {activeProducts.map(product => (
              <React.Fragment key={product.id}>
                <span className="text-sm">
                  {product.name}
                  <span className="text-muted-foreground text-xs ml-1">({product.unit})</span>
                </span>
                <Input
                  type="number"
                  min="0"
                  value={inventory[product.id] ?? ''}
                  onChange={e => setInventory(prev => ({ ...prev, [product.id]: parseInt(e.target.value) || 0 }))}
                  placeholder="0"
                  className="h-8 text-sm"
                />
                <Input
                  type="number"
                  min="0"
                  value={capacity[product.id] ?? ''}
                  onChange={e => setCapacity(prev => ({ ...prev, [product.id]: parseInt(e.target.value) || 0 }))}
                  placeholder="0"
                  className="h-8 text-sm"
                />
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && (
            <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
          )}
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

export default function HubsPage() {
  const [hubs, setHubs]       = useState<Hub[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')

  const [creating, setCreating]   = useState(false)
  const [editItem, setEditItem]   = useState<Hub | null>(null)
  const [deleteItem, setDeleteItem] = useState<Hub | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting]   = useState(false)

  const load = () => api.getHubs().then(setHubs)

  useEffect(() => {
    Promise.all([api.getHubs(), api.getProducts()])
      .then(([fetchedHubs, fetchedProducts]) => { setHubs(fetchedHubs); setProducts(fetchedProducts) })
      .finally(() => setLoading(false))
  }, [])

  const filtered = search
    ? filter(hubs, h => includes(h.name.toLowerCase(), search.toLowerCase()))
    : hubs
  const sorted = orderBy(filtered, ['type', 'name'], ['asc', 'asc'])

  const columns: ColumnDef<Hub>[] = [
    {
      key: 'name', header: 'Name',
      renderCell: h => <span className="font-medium text-sm text-gray-900 dark:text-white">{h.name}</span>,
    },
    {
      key: 'type', header: 'Type', width: '100px',
      renderCell: h => (
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${h.type === 'hub' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'}`}>
          {h.type}
        </span>
      ),
    },
    {
      key: 'address', header: 'Address',
      renderCell: h => <span className="text-sm text-gray-500 dark:text-gray-400">{h.address}</span>,
    },
    {
      key: '_actions', header: '', width: '80px',
      renderCell: h => (
        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
          <Button variant="ghost" size="icon" onClick={() => setEditItem(h)} aria-label="Edit hub" className="h-8 w-8 text-muted-foreground hover:text-foreground">
            <Pencil className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDeleteItem(h)} aria-label="Delete hub" className="h-8 w-8 text-muted-foreground hover:text-destructive">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ]

  const handleCreate = async (data: Partial<Hub>) => {
    setSubmitting(true)
    try {
      await api.createHub(data)
      toast.success('Hub created')
      await load()
      setCreating(false)
    } catch (err) {
      toast.error((err as { message?: string })?.message ?? 'Failed to create hub')
    } finally { setSubmitting(false) }
  }

  const handleUpdate = async (data: Partial<Hub>) => {
    if (!editItem) return
    setSubmitting(true)
    try {
      await api.updateHub(editItem.id, data)
      toast.success('Hub updated')
      await load()
      setEditItem(null)
    } catch (err) {
      toast.error((err as { message?: string })?.message ?? 'Failed to update hub')
    } finally { setSubmitting(false) }
  }

  const handleDelete = async () => {
    if (!deleteItem) return
    setDeleting(true)
    try {
      await api.deleteHub(deleteItem.id)
      toast.success('Hub deleted')
      await load()
      setDeleteItem(null)
    } catch (err) {
      toast.error((err as { message?: string })?.message ?? 'Cannot delete — hub has active orders')
      setDeleteItem(null)
    } finally { setDeleting(false) }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="sticky top-0 z-10 bg-background border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold">Hubs &amp; terminals</h1>
          <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{hubs.length}</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button size="sm" onClick={() => setCreating(true)}>+ Add hub</Button>
        </div>
      </div>

      <div className="px-6 py-4">
        <div className="relative max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search hubs…"
            className="pl-9"
          />
        </div>
      </div>

      <div className="px-6 pb-6">
        <Card className="overflow-hidden">
          <DataTable
            columns={columns}
            data={sorted}
            isLoading={loading}
            emptyMessage="No hubs or terminals found. Add your first one."
          />
        </Card>
      </div>

      <Modal isOpen={creating} onClose={() => setCreating(false)} title="Add hub or terminal" size="lg">
        <HubForm
          products={products}
          onSubmit={handleCreate}
          isSubmitting={submitting}
          submitLabel="Create hub"
        />
      </Modal>

      <Modal isOpen={!!editItem} onClose={() => setEditItem(null)} title="Edit hub or terminal" size="lg">
        {editItem && (
          <HubForm
            key={editItem.id}
            products={products}
            defaultValues={editItem}
            onSubmit={handleUpdate}
            isSubmitting={submitting}
            submitLabel="Save changes"
          />
        )}
      </Modal>

      <ConfirmModal
        isOpen={!!deleteItem}
        onCancel={() => setDeleteItem(null)}
        onConfirm={handleDelete}
        title="Delete hub or terminal"
        description="Are you sure you want to delete this hub or terminal? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        isLoading={deleting}
      />
    </div>
  )
}
