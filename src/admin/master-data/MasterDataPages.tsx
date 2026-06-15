import { useState, useEffect } from 'react'
import { countBy, includes, orderBy } from 'lodash-es'
import { api } from '../../store/endpoints'
import EntityPage from './EntityPage'
import type { Driver, Vehicle, Product } from '../../shared/types'

export { default as HubsPage } from './HubsPage'

export function DriversPage() {
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const load = () => api.getDrivers().then(setDrivers)
  useEffect(() => { load().finally(() => setLoading(false)) }, [])

  const sorted = orderBy(drivers, 'name', 'asc')

  return (
    <EntityPage<Driver>
      title="Drivers" data={sorted} isLoading={loading}
      columns={[
        { key: 'name', header: 'Name', renderCell: d => <div><p className="font-medium text-sm text-gray-900 dark:text-white">{d.name}</p><p className="text-xs text-gray-500">{d.phone}</p></div> },
        { key: 'license', header: 'License', width: '130px', renderCell: d => <span className="font-mono text-sm text-gray-700 dark:text-gray-300">{d.license}</span> },
      ]}
      fields={[
        { name: 'name', label: 'Full name', type: 'text', placeholder: 'John Smith', rules: { required: 'Name required' } },
        { name: 'license', label: 'License number', type: 'text', placeholder: 'DL-123456', rules: { required: 'License required' } },
        { name: 'phone', label: 'Phone', type: 'text', placeholder: '+1-555-0100', rules: { required: 'Phone required' } },
      ]}
      onCreate={async d => { await api.createDriver(d as Partial<Driver>); await load() }}
      onUpdate={async (id, d) => { await api.updateDriver(id, d as Partial<Driver>); await load() }}
      onDelete={async id => { await api.deleteDriver(id); await load() }}
      searchable={(d, q) => includes(d.name.toLowerCase(), q.toLowerCase()) || includes(d.license, q)}
    />
  )
}

export function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const load = () => api.getVehicles().then(setVehicles)
  useEffect(() => { load().finally(() => setLoading(false)) }, [])

  const sorted = orderBy(vehicles, ['type', 'registration'], ['asc', 'asc'])

  return (
    <EntityPage<Vehicle>
      title="Vehicles" data={sorted} isLoading={loading}
      columns={[
        { key: 'registration', header: 'Registration', renderCell: v => <span className="font-mono font-medium text-sm text-gray-900 dark:text-white">{v.registration}</span> },
        { key: 'type', header: 'Type', width: '110px', renderCell: v => <span className="text-sm text-gray-700 dark:text-gray-300">{v.type}</span> },
        { key: 'capacity', header: 'Capacity', width: '100px', renderCell: v => <span className="text-sm text-gray-500">{v.capacity.toLocaleString()} L</span> },
      ]}
      fields={[
        { name: 'registration', label: 'Registration', type: 'text', placeholder: 'TRK-101', rules: { required: 'Registration required' } },
        { name: 'type', label: 'Type', type: 'select', options: [{ value: 'Tanker', label: 'Tanker' }, { value: 'Rigid', label: 'Rigid' }, { value: 'Articulated', label: 'Articulated' }], rules: { required: 'Type required' } },
        { name: 'capacity', label: 'Capacity (litres)', type: 'number', placeholder: '8000', rules: { required: 'Capacity required', min: { value: 1, message: 'Must be positive' }, valueAsNumber: true } },
      ]}
      onCreate={async d => { await api.createVehicle(d as Partial<Vehicle>); await load() }}
      onUpdate={async (id, d) => { await api.updateVehicle(id, d as Partial<Vehicle>); await load() }}
      onDelete={async id => { await api.deleteVehicle(id); await load() }}
      searchable={(v, q) => includes(v.registration.toLowerCase(), q.toLowerCase())}
    />
  )
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const load = () => api.getProducts().then(setProducts)
  useEffect(() => { load().finally(() => setLoading(false)) }, [])

  const activeCount = countBy(products, p => p.isActive ? 'active' : 'inactive')
  const sorted = orderBy(products, [p => !p.isActive, 'name'], ['asc', 'asc'])

  return (
    <EntityPage<Product>
      title={`Products (${activeCount.active ?? 0} active)`} data={sorted} isLoading={loading}
      columns={[
        { key: 'name', header: 'Name', renderCell: p => <span className="font-medium text-sm text-gray-900 dark:text-white">{p.name}</span> },
        { key: 'unit', header: 'Unit', width: '90px', renderCell: p => <span className="text-sm text-gray-500">{p.unit}</span> },
        { key: 'description', header: 'Description', renderCell: p => <span className="text-sm text-gray-500">{p.description ?? '—'}</span> },
        { key: 'isActive', header: 'Status', width: '80px', renderCell: p => <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${p.isActive ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>{p.isActive ? 'Active' : 'Inactive'}</span> },
      ]}
      fields={[
        { name: 'name', label: 'Product name', type: 'text', placeholder: 'e.g. Diesel', rules: { required: 'Name required' } },
        { name: 'unit', label: 'Unit', type: 'text', placeholder: 'litres', rules: { required: 'Unit required' } },
        { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Optional description' },
        { name: 'isActive', label: 'Active', type: 'checkbox', placeholder: 'Available for new orders' },
      ]}
      onCreate={async d => { await api.createProduct({ ...d, isActive: (d.isActive as boolean) ?? true } as Partial<Product>); await load() }}
      onUpdate={async (id, d) => { await api.updateProduct(id, d as Partial<Product>); await load() }}
      onDelete={async id => { await api.deleteProduct(id); await load() }}
      searchable={(p, q) => includes(p.name.toLowerCase(), q.toLowerCase())}
    />
  )
}
